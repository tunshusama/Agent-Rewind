"""Zero-dependency Zstandard reader: stdlib -> C ext -> ctypes libzstd -> zstd CLI -> Node v22.15+ -> O(N) pure Python."""
import atexit
import contextlib
import ctypes
import ctypes.util
import io
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys

try:
    from compression import zstd as _stdlib_zstd
except ImportError:
    _stdlib_zstd = None

try:
    import zstandard as _zstandard
except ImportError:
    _zstandard = None

try:
    import pyzstd as _pyzstd
except ImportError:
    _pyzstd = None


class ZstdError(ValueError):
    """Raised when a .zst / .zstd stream cannot be decoded."""


ZSTD_ERRORS = (ZstdError,)
for _mod in (_stdlib_zstd, _zstandard, _pyzstd):
    if _mod is not None and hasattr(_mod, "ZstdError"):
        ZSTD_ERRORS += (_mod.ZstdError,)


class _ZstdInBuffer(ctypes.Structure):
    _fields_ = [("src", ctypes.c_void_p), ("size", ctypes.c_size_t), ("pos", ctypes.c_size_t)]


class _ZstdOutBuffer(ctypes.Structure):
    _fields_ = [("dst", ctypes.c_void_p), ("size", ctypes.c_size_t), ("pos", ctypes.c_size_t)]


_LIBZSTD = False


def _load_libzstd():
    global _LIBZSTD
    if _LIBZSTD is not False:
        return _LIBZSTD
    candidates = []
    found = ctypes.util.find_library("zstd")
    if found:
        candidates.append(found)
    if sys.platform == "darwin":
        for base in (os.environ.get("CONDA_PREFIX"), sys.prefix):
            if base:
                candidates.append(str(Path(base) / "lib/libzstd.dylib"))
        candidates.extend([
            "/opt/homebrew/lib/libzstd.dylib",
            "/opt/homebrew/opt/zstd/lib/libzstd.dylib",
            "/usr/local/lib/libzstd.dylib",
            "/usr/local/opt/zstd/lib/libzstd.dylib",
            "/opt/local/lib/libzstd.dylib",
            "libzstd.1.dylib",
            "libzstd.dylib",
        ])
    elif sys.platform == "win32":
        candidates.extend(["libzstd.dll", "zstd.dll"])
        for base in (os.environ.get("CONDA_PREFIX"), sys.prefix, os.environ.get("ProgramFiles")):
            if base:
                candidates.append(str(Path(base) / "Library/bin/libzstd.dll"))
                candidates.append(str(Path(base) / "zstd/libzstd.dll"))
    else:
        for base in (os.environ.get("CONDA_PREFIX"), sys.prefix):
            if base:
                candidates.append(str(Path(base) / "lib/libzstd.so.1"))
        candidates.extend([
            "libzstd.so.1",
            "libzstd.so",
            "/usr/lib/x86_64-linux-gnu/libzstd.so.1",
            "/usr/lib/aarch64-linux-gnu/libzstd.so.1",
            "/usr/lib64/libzstd.so.1",
            "/usr/lib/libzstd.so.1",
        ])
    for name in candidates:
        try:
            lib = ctypes.CDLL(name)
            lib.ZSTD_createDStream.restype = ctypes.c_void_p
            lib.ZSTD_freeDStream.argtypes = [ctypes.c_void_p]
            lib.ZSTD_freeDStream.restype = ctypes.c_size_t
            lib.ZSTD_initDStream.argtypes = [ctypes.c_void_p]
            lib.ZSTD_initDStream.restype = ctypes.c_size_t
            lib.ZSTD_decompressStream.argtypes = [
                ctypes.c_void_p,
                ctypes.POINTER(_ZstdOutBuffer),
                ctypes.POINTER(_ZstdInBuffer),
            ]
            lib.ZSTD_decompressStream.restype = ctypes.c_size_t
            lib.ZSTD_isError.argtypes = [ctypes.c_size_t]
            lib.ZSTD_isError.restype = ctypes.c_uint
            _LIBZSTD = lib
            return lib
        except (OSError, AttributeError):
            continue
    _LIBZSTD = None
    return None


class _LibZstdStream(io.RawIOBase):
    """Streaming C libzstd reader over an open binary file."""

    def __init__(self, lib, raw):
        self._lib = lib
        self._raw = raw
        self._dstream = lib.ZSTD_createDStream()
        if not self._dstream:
            raise ZstdError("ZSTD_createDStream failed")
        lib.ZSTD_initDStream(self._dstream)
        self._in_data = b""
        self._in_arr = None
        self._in_buf = _ZstdInBuffer(None, 0, 0)
        self._eof = False

    def readable(self):
        return True

    def readinto(self, b):
        if self._dstream is None or self._eof:
            return 0
        view = memoryview(b).cast("B")
        n = len(view)
        if n == 0:
            return 0
        out_arr = (ctypes.c_char * n).from_buffer(view)
        out_buf = _ZstdOutBuffer(ctypes.addressof(out_arr), n, 0)
        lib = self._lib
        while out_buf.pos == 0:
            if self._in_buf.pos >= self._in_buf.size:
                chunk = self._raw.read(131072)
                if not chunk:
                    self._eof = True
                    break
                self._in_data = chunk
                self._in_arr = (ctypes.c_char * len(chunk)).from_buffer_copy(chunk)
                self._in_buf.src = ctypes.addressof(self._in_arr)
                self._in_buf.size = len(chunk)
                self._in_buf.pos = 0
            prev_pos = self._in_buf.pos
            ret = lib.ZSTD_decompressStream(self._dstream, ctypes.byref(out_buf), ctypes.byref(self._in_buf))
            if lib.ZSTD_isError(ret):
                raise ZstdError("libzstd decompression error")
            if out_buf.pos == 0 and self._in_buf.pos == prev_pos and ret == 0:
                self._eof = True
                break
        return out_buf.pos

    def close(self):
        try:
            if self._dstream:
                self._lib.ZSTD_freeDStream(self._dstream)
                self._dstream = None
        finally:
            super().close()


def _find_zstd_cli():
    cli = shutil.which("zstd") or shutil.which("unzstd")
    if cli:
        return cli
    extra = (
        ["/opt/homebrew/bin/zstd", "/usr/local/bin/zstd", "/usr/bin/zstd", "/bin/zstd"]
        if sys.platform != "win32"
        else [r"C:\Program Files\zstd\zstd.exe", r"C:\Program Files\Git\usr\bin\zstd.exe"]
    )
    for item in extra:
        if Path(item).is_file():
            return item
    return None


_NODE_ZSTD_BIN = False
_NODE_WORKER = None

# Persistent Node.js v22.15+ streaming zstd worker (single V8 startup for all files,
# supports multi-frame .zst via dec.bytesWritten and instant early-abort via 'C').
_NODE_WORKER_JS = r"""
const fs = require("fs"), zlib = require("zlib");
const out = process.stdout, inp = process.stdin;
let fd = null, size = 0, offset = 0, dec = null, reading = false, closing = false;
let queue = [], waiting = false, endedAll = false, errMsg = null, cmdBuf = Buffer.alloc(0);
const rbuf = Buffer.allocUnsafe(131072);

function sendFrame(tag, payload) {
  if (payload !== undefined) {
    const h = Buffer.allocUnsafe(5);
    h[0] = tag.charCodeAt(0);
    h.writeUInt32LE(payload.length, 1);
    out.write(h);
    if (payload.length) out.write(payload);
  } else {
    out.write(Buffer.from(tag));
  }
}

function resetFile() {
  closing = true;
  if (dec) { try { dec.removeAllListeners(); dec.destroy(); } catch {} dec = null; }
  if (fd !== null) { try { fs.closeSync(fd); } catch {} fd = null; }
  queue = []; reading = false; waiting = false; endedAll = false; errMsg = null;
}

function flushNext() {
  if (!waiting) return;
  if (errMsg !== null) {
    const msg = errMsg;
    waiting = false;
    resetFile();
    sendFrame("E", Buffer.from(msg, "utf8"));
    return;
  }
  if (queue.length > 0) {
    waiting = false;
    let total = 0, take = 0;
    while (take < queue.length && (take === 0 || total + queue[take].length <= 524288)) {
      total += queue[take].length;
      take++;
    }
    const chunk = take === 1 ? queue.shift() : Buffer.concat(queue.splice(0, take), total);
    sendFrame("B", chunk);
    pump();
    return;
  }
  if (endedAll) {
    waiting = false;
    resetFile();
    sendFrame("D");
    return;
  }
  pump();
}

let framePos = 0, frameEnded = false;

function startFrame() {
  if (closing || errMsg !== null) return;
  if (offset >= size) {
    endedAll = true;
    flushNext();
    return;
  }
  const cur = zlib.createZstdDecompress({ chunkSize: 262144 });
  dec = cur;
  framePos = offset;
  frameEnded = false;
  cur.on("data", c => {
    if (dec !== cur || closing) return;
    if (c.length) queue.push(c);
    flushNext();
  });
  cur.on("error", e => {
    if (dec !== cur || closing || frameEnded) return;
    errMsg = String(e && e.message ? e.message : e);
    flushNext();
  });
  cur.on("end", () => {
    if (dec !== cur || closing || errMsg !== null) return;
    frameEnded = true;
    const used = cur.bytesWritten;
    dec = null;
    if (!used) { errMsg = "zstd zero progress"; flushNext(); return; }
    offset += used;
    startFrame();
  });
  pump();
}

function pump() {
  if (closing || reading || !dec || frameEnded || errMsg !== null) return;
  if (queue.length >= 4) return;
  if (framePos >= size) {
    reading = true;
    dec.end(() => { reading = false; });
    return;
  }
  let n = 0;
  try {
    n = fs.readSync(fd, rbuf, 0, rbuf.length, framePos);
  } catch (e) {
    errMsg = String(e && e.message ? e.message : e);
    flushNext();
    return;
  }
  if (n <= 0) {
    reading = true;
    dec.end(() => { reading = false; });
    return;
  }
  framePos += n;
  reading = true;
  const cur = dec;
  cur.write(Buffer.from(rbuf.subarray(0, n)), () => {
    reading = false;
    if (dec === cur && !closing && !frameEnded && errMsg === null) setImmediate(pump);
  });
}

function openFile(filePath) {
  resetFile();
  closing = false;
  try {
    fd = fs.openSync(filePath, "r");
    size = fs.fstatSync(fd).size;
    offset = 0;
  } catch (e) {
    resetFile();
    sendFrame("E", Buffer.from(String(e && e.message ? e.message : e), "utf8"));
    return;
  }
  waiting = true;
  startFrame();
}

function processCommands() {
  while (cmdBuf.length > 0) {
    const op = cmdBuf[0];
    if (op === 79) { // 'O' + uint32 len + utf8 path
      if (cmdBuf.length < 5) return;
      const len = cmdBuf.readUInt32LE(1);
      if (cmdBuf.length < 5 + len) return;
      const p = cmdBuf.subarray(5, 5 + len).toString("utf8");
      cmdBuf = cmdBuf.subarray(5 + len);
      openFile(p);
    } else if (op === 78) { // 'N' next chunk
      cmdBuf = cmdBuf.subarray(1);
      waiting = true;
      flushNext();
    } else if (op === 67) { // 'C' close current file early
      cmdBuf = cmdBuf.subarray(1);
      resetFile();
      sendFrame("K");
    } else if (op === 81) { // 'Q' quit
      resetFile();
      process.exit(0);
    } else {
      resetFile();
      process.exit(1);
    }
  }
}

inp.on("data", chunk => {
  cmdBuf = cmdBuf.length ? Buffer.concat([cmdBuf, chunk]) : chunk;
  processCommands();
});
inp.on("end", () => { resetFile(); process.exit(0); });
"""


def _find_node_zstd():
    global _NODE_ZSTD_BIN
    if _NODE_ZSTD_BIN is not False:
        return _NODE_ZSTD_BIN
    candidates = []
    found = shutil.which("node")
    if found:
        candidates.append(found)
    home = Path.home()
    if sys.platform == "win32":
        for base in (os.environ.get("ProgramFiles"), os.environ.get("NVM_SYMLINK")):
            if base:
                candidates.append(str(Path(base) / "nodejs/node.exe"))
                candidates.append(str(Path(base) / "node.exe"))
        for env_key in ("LOCALAPPDATA", "APPDATA"):
            base = os.environ.get(env_key)
            if base:
                candidates.append(str(Path(base) / "Volta/bin/node.exe"))
    else:
        candidates.extend(["/opt/homebrew/bin/node", "/usr/local/bin/node", "/usr/bin/node",
                           str(home / ".volta/bin/node"), str(home / ".asdf/shims/node")])
        for glob_root, pat in (
            (home / ".nvm/versions/node", "v*/bin/node"),
            (home / ".fnm/node-versions", "v*/installation/bin/node"),
            (home / ".local/share/mise/installs/node", "*/bin/node"),
        ):
            if glob_root.is_dir():
                for p in sorted(glob_root.glob(pat), reverse=True)[:4]:
                    candidates.append(str(p))
    seen = set()
    for item in candidates:
        if not item or item in seen or not Path(item).is_file():
            continue
        seen.add(item)
        try:
            res = subprocess.run(
                [item, "-e", "process.exit(typeof require('zlib').createZstdDecompress==='function'?0:1)"],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=5,
            )
            if res.returncode == 0:
                _NODE_ZSTD_BIN = item
                return item
        except (OSError, subprocess.SubprocessError):
            continue
    _NODE_ZSTD_BIN = None
    return None


def _shutdown_node_worker():
    global _NODE_WORKER
    proc = _NODE_WORKER
    _NODE_WORKER = None
    if proc is None:
        return
    try:
        if proc.poll() is None and proc.stdin:
            proc.stdin.write(b"Q")
            proc.stdin.flush()
            proc.stdin.close()
    except OSError:
        pass
    try:
        if proc.stdout:
            proc.stdout.close()
    except OSError:
        pass
    try:
        proc.wait(timeout=1)
    except (OSError, subprocess.SubprocessError):
        try:
            proc.kill()
            proc.wait(timeout=1)
        except (OSError, subprocess.SubprocessError):
            pass


atexit.register(_shutdown_node_worker)


def _get_node_worker():
    global _NODE_WORKER
    if _NODE_WORKER is not None and _NODE_WORKER.poll() is None:
        return _NODE_WORKER
    node_bin = _find_node_zstd()
    if not node_bin:
        return None
    try:
        proc = subprocess.Popen(
            [node_bin, "-e", _NODE_WORKER_JS],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            bufsize=0,
        )
    except OSError:
        return None
    _NODE_WORKER = proc
    return proc


def _read_exact(stream, n):
    out = bytearray()
    while len(out) < n:
        chunk = stream.read(n - len(out))
        if not chunk:
            raise ZstdError("node zstd worker closed unexpectedly")
        out.extend(chunk)
    return bytes(out)


class _NodeZstdStream(io.RawIOBase):
    """Streaming reader backed by a single persistent Node.js v22.15+ zstd worker."""

    def __init__(self, proc, path):
        self._proc = proc
        self._buf = b""
        self._pos = 0
        self._active = True
        self._eof = False
        encoded = os.fspath(path).encode("utf-8")
        try:
            proc.stdin.write(b"O" + struct.pack("<I", len(encoded)) + encoded)
            self._pull(send_next=False)
        except OSError as exc:
            self._active = False
            self._eof = True
            _shutdown_node_worker()
            raise ZstdError("node zstd worker failed to open stream") from exc
        except ZstdError:
            self._active = False
            self._eof = True
            raise

    def readable(self):
        return True

    def _pull(self, send_next=True):
        if send_next:
            self._proc.stdin.write(b"N")
        tag = _read_exact(self._proc.stdout, 1)
        if tag == b"B":
            length = struct.unpack("<I", _read_exact(self._proc.stdout, 4))[0]
            self._buf = _read_exact(self._proc.stdout, length)
            self._pos = 0
        elif tag == b"D":
            self._buf = b""
            self._pos = 0
            self._active = False
            self._eof = True
        elif tag == b"E":
            length = struct.unpack("<I", _read_exact(self._proc.stdout, 4))[0]
            msg = _read_exact(self._proc.stdout, length).decode("utf-8", "replace")
            self._active = False
            self._eof = True
            raise ZstdError(msg)
        else:
            self._active = False
            self._eof = True
            _shutdown_node_worker()
            raise ZstdError("invalid response from node zstd worker")

    def readinto(self, b):
        if self._eof:
            return 0
        while self._pos >= len(self._buf):
            if not self._active:
                self._eof = True
                return 0
            try:
                self._pull(send_next=True)
            except OSError as exc:
                self._active = False
                self._eof = True
                _shutdown_node_worker()
                raise ZstdError("node zstd pipe error") from exc
            if self._eof:
                return 0
        view = memoryview(b).cast("B")
        take = min(len(view), len(self._buf) - self._pos)
        view[:take] = self._buf[self._pos:self._pos + take]
        self._pos += take
        return take

    def close(self):
        try:
            if self._active and self._proc and self._proc.poll() is None:
                try:
                    self._proc.stdin.write(b"C")
                    ack = _read_exact(self._proc.stdout, 1)
                    if ack != b"K":
                        _shutdown_node_worker()
                except (OSError, ZstdError):
                    _shutdown_node_worker()
                self._active = False
        finally:
            self._buf = b""
            self._eof = True
            super().close()


# RFC 8878 Section 3.1.1.3.2.2 predefined FSE distributions.
_PREDEF_LL = (
    4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1,
    2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 1, 1, 1, 1, 1,
    -1, -1, -1, -1,
)
_PREDEF_OF = (
    1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1,
)
_PREDEF_ML = (
    1, 4, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1,
    -1, -1, -1, -1, -1,
)

# RFC 8878 Section 3.1.1.3.2.1 baseline and extra bit tables.
_LL_BASE = (
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    16, 18, 20, 22, 24, 28, 32, 40, 48, 64, 128, 256, 512,
    1024, 2048, 4096, 8192, 16384, 32768, 65536,
)
_LL_BITS = (
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    1, 1, 1, 1, 2, 2, 3, 3, 4, 6, 7, 8, 9, 10, 11, 12,
    13, 14, 15, 16,
)
_ML_BASE = (
    3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
    19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34,
    35, 37, 39, 41, 43, 47, 51, 59, 67, 83, 99, 131, 259, 515,
    1027, 2051, 4099, 8195, 16387, 32771, 65539,
)
_ML_BITS = (
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 7, 8, 9,
    10, 11, 12, 13, 14, 15, 16,
)


def _build_fse_table(norm, log):
    size = 1 << log
    symbols = [0] * size
    next_state = list(norm)
    high = size - 1
    for sym, prob in enumerate(norm):
        if prob == -1:
            symbols[high] = sym
            high -= 1
            next_state[sym] = 1
    step = (size >> 1) + (size >> 3) + 3
    mask = size - 1
    pos = 0
    for sym, prob in enumerate(norm):
        if prob <= 0:
            continue
        for _ in range(prob):
            symbols[pos] = sym
            pos = (pos + step) & mask
            while pos > high:
                pos = (pos + step) & mask
    if pos != 0:
        raise ZstdError("corrupt FSE distribution")
    bits = [0] * size
    baselines = [0] * size
    for i in range(size):
        sym = symbols[i]
        state = next_state[sym]
        next_state[sym] = state + 1
        nb = log - (state.bit_length() - 1)
        bits[i] = nb
        baselines[i] = (state << nb) - size
    return log, symbols, bits, baselines


def _rle_fse_table(sym):
    return 0, [sym], [0], [0]


_PREDEF_TABLES = None


def _predef_tables():
    global _PREDEF_TABLES
    if _PREDEF_TABLES is None:
        _PREDEF_TABLES = (
            _build_fse_table(_PREDEF_LL, 6),
            _build_fse_table(_PREDEF_OF, 5),
            _build_fse_table(_PREDEF_ML, 6),
        )
    return _PREDEF_TABLES


def _read_fse_table(buf, pos, end, max_sym, max_log):
    if pos >= end:
        raise ZstdError("truncated FSE header")
    bit_pos = 0

    def peek_bits(n):
        byte_idx = pos + (bit_pos >> 3)
        shift = bit_pos & 7
        need = (shift + n + 7) >> 3
        if byte_idx + need > end:
            val = int.from_bytes(buf[byte_idx:end], "little")
        else:
            val = int.from_bytes(buf[byte_idx:byte_idx + need], "little")
        return (val >> shift) & ((1 << n) - 1)

    acc_log = peek_bits(4) + 5
    bit_pos += 4
    if acc_log > max_log:
        raise ZstdError("FSE accuracy log out of range")
    remaining = (1 << acc_log) + 1
    threshold = 1 << acc_log
    nb_bits = acc_log + 1
    norm = []
    previous_zero = False
    while remaining > 1 and len(norm) <= max_sym:
        if previous_zero:
            repeat = 0
            while True:
                flag = peek_bits(2)
                bit_pos += 2
                repeat += flag
                if flag < 3:
                    break
            norm.extend([0] * repeat)
            if len(norm) > max_sym + 1:
                raise ZstdError("FSE symbol overflow")
            previous_zero = False
            if len(norm) > max_sym:
                break
        max_val = (1 << nb_bits) - 1
        low_thresh = max_val - remaining
        raw = peek_bits(nb_bits - 1)
        if raw < low_thresh:
            val = raw
            bit_pos += nb_bits - 1
        else:
            raw = peek_bits(nb_bits)
            bit_pos += nb_bits
            val = raw - low_thresh if raw >= threshold else raw
        prob = val - 1
        remaining -= abs(prob)
        norm.append(prob)
        previous_zero = (prob == 0)
        while remaining < threshold:
            nb_bits -= 1
            threshold >>= 1
    if remaining != 1:
        raise ZstdError("FSE probabilities do not sum to table size")
    consumed = (bit_pos + 7) >> 3
    if pos + consumed > end:
        raise ZstdError("truncated FSE header")
    return _build_fse_table(norm, acc_log), pos + consumed


class _RevBits:
    """O(1)-per-read 64-bit sliding reverse bitstream reader per RFC 8878."""

    __slots__ = ("chunk", "idx", "acc", "nbits")

    def __init__(self, chunk):
        n = len(chunk)
        if n == 0:
            raise ZstdError("empty reverse bitstream")
        last = chunk[n - 1]
        if last == 0:
            raise ZstdError("invalid bitstream sentinel")
        top = last.bit_length() - 1
        self.chunk = chunk
        self.idx = n - 1
        self.acc = last & ((1 << top) - 1)
        self.nbits = top

    @property
    def bits_left(self):
        return self.nbits + (self.idx << 3)

    def read(self, n):
        if n == 0:
            return 0
        nbits = self.nbits
        acc = self.acc
        idx = self.idx
        if nbits < n and idx > 0:
            chunk = self.chunk
            if idx >= 4:
                idx -= 4
                acc = (acc << 32) | int.from_bytes(chunk[idx:idx + 4], "little")
                nbits += 32
            else:
                acc = (acc << (idx << 3)) | int.from_bytes(chunk[:idx], "little")
                nbits += idx << 3
                idx = 0
            self.idx = idx
        left = nbits - n
        if left >= 0:
            self.nbits = left
            res = acc >> left
            self.acc = acc & ((1 << left) - 1)
            return res
        self.nbits = 0
        self.acc = 0
        return (acc << (-left)) & ((1 << n) - 1)


def _build_huff_table(weights):
    total = sum(1 << (w - 1) for w in weights if w > 0)
    if total == 0:
        raise ZstdError("empty Huffman weights")
    max_bits = total.bit_length()
    leftover = (1 << max_bits) - total
    if leftover <= 0 or (leftover & (leftover - 1)) != 0:
        raise ZstdError("invalid Huffman weight sum")
    last_weight = leftover.bit_length()
    weights = list(weights) + [last_weight]
    if max_bits > 11 or len(weights) > 256:
        raise ZstdError("Huffman table exceeds RFC 8878 limits")
    rank_count = [0] * (max_bits + 2)
    for w in weights:
        if w > max_bits:
            raise ZstdError("Huffman weight exceeds max_bits")
        rank_count[w] += 1
    rank_idx = [0] * (max_bits + 2)
    idx = 0
    for w in range(1, max_bits + 1):
        rank_idx[w] = idx
        idx += rank_count[w] << (w - 1)
    size = 1 << max_bits
    if idx != size:
        raise ZstdError("corrupt Huffman table")
    syms = [0] * size
    nbits = [0] * size
    for sym, w in enumerate(weights):
        if w == 0:
            continue
        length = 1 << (w - 1)
        start = rank_idx[w]
        rank_idx[w] = start + length
        bits = max_bits + 1 - w
        for k in range(start, start + length):
            syms[k] = sym
            nbits[k] = bits
    return max_bits, syms, nbits


def _read_huff_table(buf, pos, end):
    if pos >= end:
        raise ZstdError("truncated Huffman header")
    hb = buf[pos]
    pos += 1
    if hb >= 128:
        count = hb - 127
        need = (count + 1) >> 1
        if pos + need > end:
            raise ZstdError("truncated direct Huffman weights")
        weights = []
        for i in range(need):
            b = buf[pos + i]
            weights.append(b >> 4)
            if len(weights) < count:
                weights.append(b & 0x0F)
        return _build_huff_table(weights), pos + need
    comp_end = pos + hb
    if comp_end > end:
        raise ZstdError("truncated FSE Huffman weights")
    (log, syms, bits, bases), stream_start = _read_fse_table(buf, pos, comp_end, 12, 6)
    br = _RevBits(buf[stream_start:comp_end])
    s1 = br.read(log)
    s2 = br.read(log)
    weights = []
    while True:
        weights.append(syms[s1])
        nb = bits[s1]
        if br.bits_left < nb:
            weights.append(syms[s2])
            break
        s1 = bases[s1] + br.read(nb)
        weights.append(syms[s2])
        nb = bits[s2]
        if br.bits_left < nb:
            weights.append(syms[s1])
            break
        s2 = bases[s2] + br.read(nb)
        if len(weights) > 256:
            raise ZstdError("too many Huffman weights")
    return _build_huff_table(weights), comp_end


def _decode_huff_stream(chunk, table, out):
    """O(N) 64-bit sliding-window Huffman stream decoder."""
    max_bits, syms, nbits = table
    n = len(chunk)
    if n == 0:
        raise ZstdError("empty Huffman stream")
    last = chunk[n - 1]
    if last == 0:
        raise ZstdError("invalid Huffman sentinel")
    idx = n - 1
    bits_left = last.bit_length() - 1
    acc = last & ((1 << bits_left) - 1)
    mask = (1 << max_bits) - 1
    from_bytes = int.from_bytes
    append = out.append

    while idx >= 4:
        if bits_left < 24:
            idx -= 4
            acc = (acc << 32) | from_bytes(chunk[idx:idx + 4], "little")
            bits_left += 32
        while bits_left >= max_bits:
            peek = (acc >> (bits_left - max_bits)) & mask
            append(syms[peek])
            bits_left -= nbits[peek]
        acc &= (1 << bits_left) - 1

    if idx > 0:
        acc = (acc << (idx << 3)) | from_bytes(chunk[:idx], "little")
        bits_left += idx << 3
        idx = 0

    while bits_left > 0:
        if bits_left >= max_bits:
            peek = (acc >> (bits_left - max_bits)) & mask
        else:
            peek = (acc << (max_bits - bits_left)) & mask
        append(syms[peek])
        bits_left -= nbits[peek]
    if bits_left != 0:
        raise ZstdError("Huffman stream bit underflow")


def _decode_literals(buf, pos, end, prev_huff):
    if pos >= end:
        raise ZstdError("truncated literals header")
    b0 = buf[pos]
    lit_type = b0 & 3
    size_fmt = (b0 >> 2) & 3
    if lit_type in (0, 1):
        if size_fmt in (0, 2):
            regen = b0 >> 3
            pos += 1
        elif size_fmt == 1:
            if pos + 2 > end:
                raise ZstdError("truncated literals size")
            regen = (b0 | (buf[pos + 1] << 8)) >> 4
            pos += 2
        else:
            if pos + 3 > end:
                raise ZstdError("truncated literals size")
            regen = (b0 | (buf[pos + 1] << 8) | (buf[pos + 2] << 16)) >> 4
            pos += 3
        if lit_type == 0:
            if pos + regen > end:
                raise ZstdError("truncated raw literals")
            return buf[pos:pos + regen], pos + regen, prev_huff
        if pos >= end:
            raise ZstdError("truncated RLE literal")
        return bytes([buf[pos]]) * regen, pos + 1, prev_huff

    # Compressed (2) or Treeless (3)
    if size_fmt in (0, 1):
        if pos + 3 > end:
            raise ZstdError("truncated compressed literals header")
        hdr = b0 | (buf[pos + 1] << 8) | (buf[pos + 2] << 16)
        regen = (hdr >> 4) & 0x3FF
        comp = (hdr >> 14) & 0x3FF
        pos += 3
        streams = 1 if size_fmt == 0 else 4
    elif size_fmt == 2:
        if pos + 4 > end:
            raise ZstdError("truncated compressed literals header")
        hdr = int.from_bytes(buf[pos:pos + 4], "little")
        regen = (hdr >> 4) & 0x3FFF
        comp = (hdr >> 18) & 0x3FFF
        pos += 4
        streams = 4
    else:
        if pos + 5 > end:
            raise ZstdError("truncated compressed literals header")
        hdr = int.from_bytes(buf[pos:pos + 5], "little")
        regen = (hdr >> 4) & 0x3FFFF
        comp = (hdr >> 22) & 0x3FFFF
        pos += 5
        streams = 4

    section_end = pos + comp
    if section_end > end:
        raise ZstdError("truncated compressed literals payload")
    if lit_type == 2:
        huff, pos = _read_huff_table(buf, pos, section_end)
    else:
        if prev_huff is None:
            raise ZstdError("treeless literals without previous Huffman table")
        huff = prev_huff

    out = bytearray()
    if streams == 1:
        _decode_huff_stream(buf[pos:section_end], huff, out)
    else:
        if pos + 6 > section_end:
            raise ZstdError("truncated 4-stream jump table")
        s1 = int.from_bytes(buf[pos:pos + 2], "little")
        s2 = int.from_bytes(buf[pos + 2:pos + 4], "little")
        s3 = int.from_bytes(buf[pos + 4:pos + 6], "little")
        pos += 6
        p1 = pos + s1
        p2 = p1 + s2
        p3 = p2 + s3
        if p3 > section_end:
            raise ZstdError("invalid 4-stream jump table")
        _decode_huff_stream(buf[pos:p1], huff, out)
        _decode_huff_stream(buf[p1:p2], huff, out)
        _decode_huff_stream(buf[p2:p3], huff, out)
        _decode_huff_stream(buf[p3:section_end], huff, out)
    if len(out) != regen:
        raise ZstdError("decoded literals size mismatch")
    return bytes(out), section_end, huff


def _select_seq_table(mode, buf, pos, end, predef, prev, max_sym, max_log):
    if mode == 0:
        return predef, pos
    if mode == 1:
        if pos >= end:
            raise ZstdError("truncated RLE sequence mode")
        return _rle_fse_table(buf[pos]), pos + 1
    if mode == 2:
        return _read_fse_table(buf, pos, end, max_sym, max_log)
    if prev is None:
        raise ZstdError("repeat sequence table without previous table")
    return prev, pos


def _decode_sequences(buf, pos, end, literals, out, rep, tables):
    if pos >= end:
        raise ZstdError("truncated sequences header")
    b0 = buf[pos]
    pos += 1
    if b0 == 0:
        out.extend(literals)
        return tables
    if b0 < 128:
        num_seq = b0
    elif b0 < 255:
        if pos >= end:
            raise ZstdError("truncated sequence count")
        num_seq = ((b0 - 128) << 8) + buf[pos]
        pos += 1
    else:
        if pos + 2 > end:
            raise ZstdError("truncated sequence count")
        num_seq = buf[pos] + (buf[pos + 1] << 8) + 0x7F00
        pos += 2

    if pos >= end:
        raise ZstdError("truncated compression modes")
    modes = buf[pos]
    pos += 1
    if modes & 3:
        raise ZstdError("reserved sequence mode bits set")

    pre_ll, pre_of, pre_ml = _predef_tables()
    t_ll, pos = _select_seq_table((modes >> 6) & 3, buf, pos, end, pre_ll, tables[0], 35, 9)
    t_of, pos = _select_seq_table((modes >> 4) & 3, buf, pos, end, pre_of, tables[1], 31, 8)
    t_ml, pos = _select_seq_table((modes >> 2) & 3, buf, pos, end, pre_ml, tables[2], 52, 9)

    br = _RevBits(buf[pos:end])
    ll_log, ll_syms, ll_bits, ll_base = t_ll
    of_log, of_syms, of_bits, of_base = t_of
    ml_log, ml_syms, ml_bits, ml_base = t_ml

    s_ll = br.read(ll_log)
    s_of = br.read(of_log)
    s_ml = br.read(ml_log)

    lit_pos = 0
    lit_len_total = len(literals)
    r1, r2, r3 = rep
    read = br.read
    extend = out.extend

    for idx in range(num_seq):
        of_code = of_syms[s_of]
        ml_code = ml_syms[s_ml]
        ll_code = ll_syms[s_ll]

        # Read extra bits in OF, ML, LL order (RFC 8878 3.1.1.3.2.1).
        if of_code > 31:
            raise ZstdError("offset code out of range")
        offset_val = (1 << of_code) + (read(of_code) if of_code else 0)

        if ml_code > 52:
            raise ZstdError("match length code out of range")
        ml_nb = _ML_BITS[ml_code]
        ml_len = _ML_BASE[ml_code] + (read(ml_nb) if ml_nb else 0)

        if ll_code > 35:
            raise ZstdError("literal length code out of range")
        ll_nb = _LL_BITS[ll_code]
        ll_len = _LL_BASE[ll_code] + (read(ll_nb) if ll_nb else 0)

        if idx + 1 < num_seq:
            nb = ll_bits[s_ll]
            s_ll = ll_base[s_ll] + (read(nb) if nb else 0)
            nb = ml_bits[s_ml]
            s_ml = ml_base[s_ml] + (read(nb) if nb else 0)
            nb = of_bits[s_of]
            s_of = of_base[s_of] + (read(nb) if nb else 0)

        if offset_val > 3:
            offset = offset_val - 3
            r3, r2, r1 = r2, r1, offset
        else:
            if ll_len == 0:
                if offset_val == 1:
                    offset = r2
                    r2, r1 = r1, offset
                elif offset_val == 2:
                    offset = r3
                    r3, r2, r1 = r2, r1, offset
                else:
                    offset = r1 - 1
                    if offset <= 0:
                        raise ZstdError("invalid repeat offset")
                    r3, r2, r1 = r2, r1, offset
            else:
                if offset_val == 1:
                    offset = r1
                elif offset_val == 2:
                    offset = r2
                    r2, r1 = r1, offset
                else:
                    offset = r3
                    r3, r2, r1 = r2, r1, offset

        if lit_len_total - lit_pos < ll_len:
            raise ZstdError("literal copy exceeds available literals")
        if ll_len:
            extend(literals[lit_pos:lit_pos + ll_len])
            lit_pos += ll_len

        cur = len(out)
        if offset <= 0 or offset > cur:
            raise ZstdError("match offset exceeds output history")
        start = cur - offset
        if offset >= ml_len:
            extend(out[start:start + ml_len])
        elif offset == 1:
            extend(bytes([out[start]]) * ml_len)
        else:
            rem = ml_len
            while rem > 0:
                take = offset if rem > offset else rem
                extend(out[start:start + take])
                rem -= take

    if lit_pos < lit_len_total:
        extend(literals[lit_pos:])
    rep[0], rep[1], rep[2] = r1, r2, r3
    return t_ll, t_of, t_ml


def _iter_decompress(data):
    """Yield decoded chunks block-by-block so early-break callers skip remaining blocks."""
    buf = memoryview(data)
    pos = 0
    end = len(buf)

    while pos < end:
        if pos + 4 > end:
            raise ZstdError("truncated frame magic")
        magic = int.from_bytes(buf[pos:pos + 4], "little")
        pos += 4
        if 0x184D2A50 <= magic <= 0x184D2A5F:
            if pos + 4 > end:
                raise ZstdError("truncated skippable frame")
            skip = int.from_bytes(buf[pos:pos + 4], "little")
            pos += 4 + skip
            if pos > end:
                raise ZstdError("skippable frame exceeds input")
            continue
        if magic != 0xFD2FB528:
            raise ZstdError("invalid Zstandard magic")
        if pos >= end:
            raise ZstdError("truncated frame header")
        fhd = buf[pos]
        pos += 1
        if fhd & 0x08:
            raise ZstdError("reserved frame header bit set")
        fcs_flag = (fhd >> 6) & 3
        single_seg = (fhd >> 5) & 1
        checksum = (fhd >> 2) & 1
        did_flag = fhd & 3

        if not single_seg:
            if pos >= end:
                raise ZstdError("truncated window descriptor")
            pos += 1

        did_len = (0, 1, 2, 4)[did_flag]
        if did_len:
            if pos + did_len > end:
                raise ZstdError("truncated dictionary id")
            if int.from_bytes(buf[pos:pos + did_len], "little") != 0:
                raise ZstdError("external Zstandard dictionaries are not supported")
            pos += did_len

        fcs = None
        if fcs_flag == 0:
            if single_seg:
                if pos >= end:
                    raise ZstdError("truncated frame content size")
                fcs = buf[pos]
                pos += 1
        elif fcs_flag == 1:
            if pos + 2 > end:
                raise ZstdError("truncated frame content size")
            fcs = int.from_bytes(buf[pos:pos + 2], "little") + 256
            pos += 2
        elif fcs_flag == 2:
            if pos + 4 > end:
                raise ZstdError("truncated frame content size")
            fcs = int.from_bytes(buf[pos:pos + 4], "little")
            pos += 4
        else:
            if pos + 8 > end:
                raise ZstdError("truncated frame content size")
            fcs = int.from_bytes(buf[pos:pos + 8], "little")
            pos += 8

        frame_out = bytearray()
        rep = [1, 4, 8]
        prev_huff = None
        seq_tables = (None, None, None)

        while True:
            if pos + 3 > end:
                raise ZstdError("truncated block header")
            bh = buf[pos] | (buf[pos + 1] << 8) | (buf[pos + 2] << 16)
            pos += 3
            last_block = bh & 1
            block_type = (bh >> 1) & 3
            block_size = bh >> 3
            prev_len = len(frame_out)

            if block_type == 0:
                if pos + block_size > end:
                    raise ZstdError("truncated raw block")
                frame_out.extend(buf[pos:pos + block_size])
                pos += block_size
            elif block_type == 1:
                if pos >= end:
                    raise ZstdError("truncated RLE block")
                frame_out.extend(bytes([buf[pos]]) * block_size)
                pos += 1
            elif block_type == 2:
                block_end = pos + block_size
                if block_end > end:
                    raise ZstdError("truncated compressed block")
                literals, seq_pos, prev_huff = _decode_literals(buf, pos, block_end, prev_huff)
                seq_tables = _decode_sequences(buf, seq_pos, block_end, literals, frame_out, rep, seq_tables)
                pos = block_end
            else:
                raise ZstdError("reserved block type")

            if len(frame_out) > prev_len:
                yield bytes(frame_out[prev_len:])

            if last_block:
                break

        if checksum:
            if pos + 4 > end:
                raise ZstdError("truncated content checksum")
            pos += 4
        if fcs is not None and len(frame_out) != fcs:
            raise ZstdError("frame content size mismatch")


def decompress(data):
    """Decompress one or more concatenated Zstandard frames (RFC 8878) in pure Python."""
    return b"".join(_iter_decompress(data))


class _PureZstdStream(io.RawIOBase):
    """Block-streaming pure-Python Zstandard reader."""

    def __init__(self, data):
        self._iter = _iter_decompress(data)
        self._buf = b""
        self._pos = 0

    def readable(self):
        return True

    def readinto(self, b):
        if self._iter is None:
            return 0
        while self._pos >= len(self._buf):
            try:
                self._buf = next(self._iter)
                self._pos = 0
            except StopIteration:
                self._iter = None
                self._buf = b""
                return 0
        view = memoryview(b).cast("B")
        take = min(len(view), len(self._buf) - self._pos)
        view[:take] = self._buf[self._pos:self._pos + take]
        self._pos += take
        return take

    def close(self):
        try:
            if self._iter is not None:
                self._iter.close()
                self._iter = None
        finally:
            self._buf = b""
            super().close()


@contextlib.contextmanager
def open_zstd(path):
    """Yield a readable binary line-iterable stream for a .zst / .zstd file."""
    if _stdlib_zstd is not None:
        with path.open("rb") as raw, _stdlib_zstd.open(raw, "rb") as stream:
            yield stream
        return
    if _zstandard is not None:
        with path.open("rb") as raw, _zstandard.ZstdDecompressor().stream_reader(raw) as reader:
            yield io.BufferedReader(reader)
        return
    if _pyzstd is not None:
        with _pyzstd.open(path, "rb") as stream:
            yield stream
        return
    lib = _load_libzstd()
    if lib is not None:
        with path.open("rb") as raw, _LibZstdStream(lib, raw) as stream:
            yield io.BufferedReader(stream, buffer_size=131072)
        return
    cli = _find_zstd_cli()
    if cli:
        flag = "-c" if Path(cli).stem.lower() == "unzstd" else "-dc"
        try:
            proc = subprocess.Popen([cli, flag, "--", str(path)], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        except OSError:
            proc = None
        if proc is not None:
            try:
                yield proc.stdout
            finally:
                if proc.stdout:
                    proc.stdout.close()
                try:
                    proc.wait(timeout=1)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()
            return
    worker = _get_node_worker()
    if worker is not None:
        with _NodeZstdStream(worker, path) as stream:
            yield io.BufferedReader(stream, buffer_size=262144)
        return
    with _PureZstdStream(path.read_bytes()) as stream:
        yield io.BufferedReader(stream, buffer_size=131072)
