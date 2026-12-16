"""Read local, timestamped user turns. No raw input is written to disk."""

import contextlib
import datetime as dt
import io
import json
import re
import sqlite3
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import unquote, urlparse

from zst import ZSTD_ERRORS, open_zstd


SOURCES = {
    "codex": "Codex",
    "agy": "Antigravity",
    "kimi": "Kimi Code",
    "work": "Kimi 桌面版",
    "office": "Kimi Office",
    "claude": "Claude Code",
    "cursor": "Cursor",
    "deepseek": "DeepSeek Harness",
    "claw": "OpenClaw",
    "hermes": "Hermes",
    "maus": "OpenMausBot",
    "copilot": "VS Code Chat",
    "gemini": "Gemini CLI",
    "opencode": "OpenCode",
    "chatgpt": "ChatGPT 导出",
}

READ_ERRORS = (OSError, ValueError, TypeError, KeyError, AttributeError,
               IndexError, OverflowError, sqlite3.Error, EOFError) + ZSTD_ERRORS


def timestamp(value):
    if isinstance(value, str) and not value.replace(".", "", 1).isdigit():
        parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.timestamp()
    seconds = float(value)
    if seconds > 1e14:
        seconds /= 1000
    if seconds > 1e11:
        seconds /= 1000
    if not 946684800 <= seconds < 4102444800:
        raise ValueError("time outside supported range")
    return seconds


def words(content):
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "\n".join(words(item) for item in content if isinstance(item, (dict, str)))
    if isinstance(content, dict) and content.get("type") in (None, "text", "input_text"):
        return words(content.get("text") or content.get("content"))
    return ""


def user_query(text):
    for tag in ("USER_REQUEST", "user_query"):
        if "<" + tag + ">" in text:
            text = text.split("<" + tag + ">", 1)[1].split("</" + tag + ">", 1)[0]
            break
    text = re.sub(r"<(system-reminder|environment_context|ide_opened_file|ide_selection|in-app-browser-context|"
                  r"attached_files|user_info|app-context|current_time_reminder)>.*?</\1>", "", text, flags=re.S)
    return text.strip()


AUTO = re.compile(
    r"^(?:# AGENTS\.md instructions|<environment_context>|<turn_aborted>|"
    r"<local-command-|<command-(?:name|message)>|<task-notification>|<subagent_notification>|"
    r"<system-reminder>|<user_action>|<skill>|<permissions instructions>|<heartbeat>|"
    r"<send_user_message_question_reply>|\[Subagent |"
    r"Automation(?: ID)?:|^Run the following automation|\[cron:|\[System Message\]|"
    r"(?:Read )?HEARTBEAT(?:\.md|_OK)|A new session was started via /new|"
    r"Session startup|This session is being continued from a previous conversation|"
    r"Continue the conversation from where it left off without asking the user)",
    re.I
)


class Reader:
    def __init__(self, home, receive, imported=None, appdata=None, metering=None, modeling=None, since=None):
        self.home = Path(home).resolve()
        self.appdata = Path(appdata).resolve() if appdata else self.home / "Library/Application Support"
        self.receive = receive
        self.imported = imported
        self.audit = {key: Counter() for key in SOURCES}
        self.active = None
        self.seen = set()
        self.metering = metering
        self.modeling = modeling
        self.since = since
        self.pending = {}
        self.workspace = {}

    def remember(self, room, folder):
        if not folder or not isinstance(folder, str):
            return
        if folder.startswith("file://"):
            folder = unquote(urlparse(folder).path)
            if sys.platform == "win32":
                folder = folder.lstrip("/")
        path = Path(folder)
        if not path.is_absolute() or path in (self.home, Path(path.anchor)):
            return
        if path.parent == self.home and path.name in ("Downloads", "Desktop", "Documents", "Library"):
            return
        if any(part in ("tmp", ".cache", "node_modules", ".codex", ".gemini",
                        ".kimi-code", ".kimi", "Caches", ".Trash") for part in path.parts):
            return
        self.workspace[(self.active, str(room))] = str(path)

    def charge(self, room, time, fields, keys, inclusive=False, identity=None, end=None, model=None):
        if not self.metering or not time or not isinstance(fields, dict):
            return
        try:
            incoming, outgoing, cache, written = [max(0, int(fields.get(key) or 0)) for key in keys]
            if not inclusive:
                incoming += cache + written
            if incoming + outgoing:
                self.metering(self.active, str(room), timestamp(time), incoming, outgoing,
                              min(cache, incoming), identity, timestamp(end) if end else None, model=model)
        except READ_ERRORS:
            self.log["usageMiss"] += 1

    @property
    def log(self):
        return self.audit[self.active]

    def files(self, root, *patterns):
        if not root.is_dir():
            return
        root_resolved = root.resolve()
        since = self.since
        for pattern in patterns:
            for path in sorted(root.glob(pattern)):
                if not path.is_file():
                    continue
                try:
                    if not path.resolve().is_relative_to(root_resolved):
                        self.log["links"] += 1
                        continue
                    if since is not None and path.stat().st_mtime < since:
                        continue
                    self.log["files"] += 1
                    yield path
                except READ_ERRORS:
                    self.log["errors"] += 1

    @contextlib.contextmanager
    def database(self, path):
        conn = None
        try:
            try:
                conn = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, timeout=1)
                conn.execute("PRAGMA query_only=ON")
                conn.execute("SELECT count(*) FROM sqlite_master").fetchone()
            except sqlite3.OperationalError:
                if conn:
                    conn.close()
                conn = sqlite3.connect(path.as_uri() + "?mode=ro&immutable=1", uri=True)
                if Path(str(path) + "-wal").exists():
                    self.log["snapshot"] += 1
            yield conn
        finally:
            if conn:
                conn.close()

    def records(self, path, *markers, skip_types=(), skip_roles=()):
        marker_rx = re.compile(b"|".join(re.escape(tag) for tag in markers)) if markers else None
        parts = []
        if skip_types:
            parts.append(rb'[{,\s]"type":\s*"(?:' + b"|".join(re.escape(t) for t in skip_types) + rb')"')
        if skip_roles:
            parts.append(rb'[{,\s]"role":\s*"(?:' + b"|".join(re.escape(r) for r in skip_roles) + rb')"')
        skip_rx = re.compile(b"|".join(parts)) if parts else None
        try:
            with contextlib.ExitStack() as stack:
                if path.suffix in (".zst", ".zstd"):
                    raw = stack.enter_context(open_zstd(path))
                else:
                    raw = stack.enter_context(path.open("rb"))
                for line in raw:
                    if line[0] <= 32 and not line.strip():
                        continue
                    if skip_rx is not None and skip_rx.search(line[:320]):
                        continue
                    if marker_rx is not None and not marker_rx.search(line):
                        continue
                    try:
                        record = json.loads(line)
                        if isinstance(record, dict):
                            yield record
                    except (ValueError, RecursionError):
                        self.log["malformed"] += 1
        except READ_ERRORS:
            self.log["errors"] += 1

    def pair(self, room, time, model):
        """Sequential logs only: pair the first response with the latest accepted user input."""
        sid = self.active, str(room)
        if not self.modeling or sid not in self.pending:
            return
        start = self.pending.pop(sid)
        with contextlib.suppress(*READ_ERRORS):
            epoch = timestamp(time)
            if epoch >= start:
                self.modeling(*sid, model, epoch)

    def submit(self, room, time, content, identity=None, model=None, model_time=None):
        sid = self.active, str(room)
        self.pending.pop(sid, None)
        try:
            body = words(content).strip()
            if AUTO.search(body):
                self.log["auto"] += 1
                return
            body = user_query(body)
            if not body:
                self.log["empty"] += 1
                return
            if not time:
                self.log["undated"] += 1
                return
            epoch = timestamp(time)
            if identity:
                key = (self.active, str(room), str(identity))
                if key in self.seen:
                    self.log["duplicate"] += 1
                    return
                self.seen.add(key)
            reason = self.receive(self.active, str(room), epoch, body)
            self.log[reason or "accepted"] += 1
            if self.modeling and not reason:
                if model:
                    with contextlib.suppress(*READ_ERRORS):
                        self.modeling(*sid, model, timestamp(model_time) if model_time else epoch)
                else:
                    self.pending[sid] = epoch
        except READ_ERRORS:
            self.log["malformed"] += 1

    def run(self, select=None, progress=None):
        for key, label in SOURCES.items():
            if (select is not None and key not in select) or (key == "chatgpt" and not self.imported):
                continue
            self.active = key
            if progress:
                progress(label)
            try:
                getattr(self, "read_" + key)()
            except READ_ERRORS:
                self.log["errors"] += 1
        return {key: dict(value) for key, value in self.audit.items() if value}

    def read_codex(self):
        root = self.home / ".codex"
        automated = set()
        for path in (root / "sqlite").glob("codex*.db"):
            try:
                with self.database(path) as conn:
                    automated.update(row[0] for row in conn.execute("SELECT thread_id FROM automation_runs"))
            except READ_ERRORS:
                self.log["metadataMiss"] += 1
        for path in self.files(root, "sessions/*/*/*/*.jsonl", "sessions/*.jsonl", "archived_sessions/*.jsonl",
                               "sessions/*/*/*/*.jsonl.zst", "sessions/*.jsonl.zst", "archived_sessions/*.jsonl.zst",
                               "sessions/*/*/*/*.jsonl.zstd", "sessions/*.jsonl.zstd", "archived_sessions/*.jsonl.zstd"):
            room = path.stem
            modern, legacy, fallback = [], [], []
            cumulative, singles = [], []
            high = 0
            # Older clients write turn_context after the input, newer ones before it.
            turns = {}
            turn = None
            current = None
            billed_model = None
            def scope(turn_id):
                return turns.setdefault(turn_id, {}) if turn_id else {}
            for record in self.records(path, b'"session_meta"', b'"user_message"', b'"UserMessage"',
                                       b'"role":"user"', b'"role": "user"', b'"userMessage"', b'"token_count"',
                                       b'"token_usage_record"', b'"task_started"', b'"turn_started"',
                                       b'"turn_context"', b'"task_complete"', b'"turn_completed"', b'"turn_aborted"',
                                       skip_types=(b'custom_tool_call_output', b'function_call_output',
                                                   b'custom_tool_call', b'function_call', b'reasoning',
                                                   b'agent_reasoning', b'agent_message',
                                                   b'agent_reasoning_delta', b'agent_message_delta',
                                                   b'agent_message_content_delta', b'reasoning_content_delta',
                                                   b'exec_command_begin', b'exec_command_end',
                                                   b'exec_command_output_delta',
                                                   b'mcp_tool_call_begin', b'mcp_tool_call_end',
                                                   b'patch_apply_begin', b'patch_apply_end',
                                                   b'turn_diff', b'item_started', b'view_image',
                                                   b'compacted', b'context_compacted',
                                                   b'background_event', b'stream_error', b'warning',
                                                   b'additional_tools', b'raw_response_completed',
                                                   b'web_search_call', b'local_shell_call', b'local_shell_call_output',
                                                   b'CommandExecution', b'ImageView', b'AgentMessage'),
                                       skip_roles=(b'assistant', b'developer', b'system')):
                data = record.get("payload")
                if not isinstance(data, dict):
                    continue
                kind = record.get("type")
                time = record.get("timestamp")
                if kind == "session_meta":
                    room = data.get("id") or data.get("session_id") or room
                    source = data.get("source")
                    if (room in automated or isinstance(source, dict)
                            or source in ("exec", "subagent", "automation")
                            or data.get("thread_source") not in (None, "user")
                            or data.get("originator") in ("codex_exec", "openmausbot")):
                        self.log["skippedRuns"] += 1
                        break
                    self.remember(room, data.get("cwd"))
                elif kind == "turn_context":
                    if data.get("turn_id"):
                        turn = scope(data["turn_id"])
                    if turn is None:
                        turn = {}
                    current = data.get("model")
                    billed_model = None
                    if current:
                        turn.setdefault("selection", (current, time))
                elif kind == "token_usage_record":
                    ref = scope(data["turn_id"]) if data.get("turn_id") else turn
                    if data.get("model") and ref is not None:
                        ref.setdefault("response", (data["model"], time))
                    selected = (ref or {}).get("selection", (None, None))[0]
                    billed_model = data.get("model") or selected
                    singles.append((time, data.get("usage"), data.get("response_id"), billed_model))
                elif kind == "event_msg":
                    if data.get("type") in ("task_started", "turn_started"):
                        turn = scope(data.get("turn_id"))
                        current = billed_model = None
                    if data.get("type") in ("task_complete", "turn_completed", "turn_aborted"):
                        current = turn = billed_model = None
                    if data.get("type") == "token_count":
                        usage = (data.get("info") or {}).get("total_token_usage") or {}
                        total = usage.get("total_tokens") or 0
                        if total > high:
                            cumulative.append((time, usage, billed_model or current))
                            billed_model = None
                            high = total
                        continue
                    item = data.get("item") or {}
                    if data.get("type") == "item_completed" and item.get("type") in ("UserMessage", "userMessage"):
                        ref = scope(data["turn_id"]) if data.get("turn_id") else turn
                        modern.append((time, words(item.get("content")), item.get("id"), ref))
                    elif data.get("type") == "user_message":
                        legacy.append((time, data.get("message"), None, turn))
                elif kind == "response_item" and data.get("role") == "user":
                    fallback.append((time, words(data.get("content")), data.get("id"), turn))
            else:
                for time, message, identity, ref in modern or legacy or fallback:
                    ref = ref or {}
                    model, at = ref.get("response") or ref.get("selection") or (None, None)
                    self.submit(room, time, message, identity, model=model, model_time=at)
                fields = ("input_tokens", "output_tokens", "cached_input_tokens", "cache_write_input_tokens")
                if cumulative:
                    prior = {}
                    for time, value, model in cumulative:
                        delta = {field: (value.get(field) or 0) - (prior.get(field) or 0) for field in fields}
                        remaining = value["total_tokens"] - prior.get("total_tokens", 0)
                        delta["output_tokens"] = max(0, min(remaining, delta["output_tokens"]))
                        delta["input_tokens"] = remaining - delta["output_tokens"]
                        self.charge(room, time, delta, fields, inclusive=True, model=model)
                        prior = value
                else:
                    for time, value, identity, model in singles:
                        self.charge(room, time, value, fields, inclusive=True, identity=identity, model=model)

    def read_agy(self):
        root = self.home / ".gemini/antigravity"
        children = set()
        index = root / "conversation_summaries.db"
        if index.is_file():
            try:
                with self.database(index) as conn:
                    children.update(row[0] for row in conn.execute(
                        "SELECT conversation_id FROM conversation_summaries WHERE nesting_depth > 0"))
                    for room, folders in conn.execute("SELECT conversation_id,workspace_uris FROM conversation_summaries"):
                        values = json.loads(folders or "[]")
                        if isinstance(values, list) and values:
                            self.remember(room, values[0])
            except READ_ERRORS:
                self.log["metadataMiss"] += 1
        rooms = set()
        for path in self.files(root, "brain/*/.system_generated/logs/transcript.jsonl",
                               "brain/*/.system_generated/logs/transcript_full.jsonl"):
            room = path.parents[2].name
            if room in rooms:
                self.log["files"] -= 1
                continue
            rooms.add(room)
            if room in children:
                self.log["skippedRuns"] += 1
                continue
            for record in self.records(path, b'"USER_INPUT"', b'"PLANNER_RESPONSE"',
                                       skip_types=(b'TOOL_CALL', b'TOOL_RESULT', b'THINKING', b'CHECKPOINT')):
                if record.get("type") == "USER_INPUT" and record.get("source") in (None, "USER_EXPLICIT"):
                    self.submit(room, record.get("created_at"), record.get("content"))
                elif record.get("type") == "USER_INPUT":
                    self.pending.pop((self.active, room), None)
                elif record.get("type") == "PLANNER_RESPONSE":
                    self.pair(room, record.get("created_at"), record.get("model"))
                    self.charge(room, record.get("created_at"), record,
                                ("input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens"),
                                identity=record.get("step_index"), model=record.get("model"))
        missing = sum(path.stem not in rooms for path in (root / "conversations").glob("*.db"))
        missing += sum(1 for path in (root / "conversations").glob("*.pb") if path.stem not in rooms)
        if missing:
            self.log["opaque"] += missing

    def kimi_wire(self, path, old=False):
        room = path.parent.name if old else path.parents[2].name
        if not old and path.parent.name != "main":
            self.log["skippedRuns"] += 1
            return
        state = path.parents[2] / "state.json"
        if not old and state.is_file() and not state.is_symlink():
            with contextlib.suppress(*READ_ERRORS):
                self.remember(room, json.loads(state.read_bytes()).get("cwd"))
        for record in self.records(path, b'"TurnBegin"', b'"context.append_message"', b'"usage.record"', b'"StatusUpdate"'):
            msg = record.get("message") or {}
            if record.get("type") == "usage.record" and record.get("usageScope") in ("turn", None):
                self.pair(room, record.get("time"), record.get("model"))
                self.charge(room, record.get("time"), record.get("usage"),
                            ("inputOther", "output", "inputCacheRead", "inputCacheCreation"), model=record.get("model"))
            if msg.get("type") == "StatusUpdate":
                info = msg.get("payload") or {}
                if info.get("token_usage"):
                    self.pair(room, record.get("timestamp"), info.get("model"))
                self.charge(room, record.get("timestamp"), info.get("token_usage"),
                            ("input_other", "output", "input_cache_read", "input_cache_creation"),
                            identity=info.get("message_id"), model=info.get("model"))
            if msg.get("type") == "TurnBegin":
                self.submit(room, record.get("timestamp"), (msg.get("payload") or {}).get("user_input"))
            elif record.get("type") == "context.append_message" and msg.get("role") == "user":
                if (msg.get("origin") or {}).get("kind") not in ("user", None):
                    self.log["auto"] += 1
                    continue
                self.submit(room, record.get("time"), msg.get("content"), msg.get("id"))

    def read_kimi(self):
        for path in self.files(self.home / ".kimi-code/sessions", "*/*/agents/*/wire.jsonl"):
            self.kimi_wire(path)
        for path in self.files(self.home / ".kimi/sessions", "*/*/wire.jsonl"):
            self.kimi_wire(path, old=True)
        for path in self.files(self.home / ".kimi/sessions", "*/*/context.jsonl"):
            if path.with_name("wire.jsonl").exists():
                self.log["files"] -= 1
                continue
            for record in self.records(path, b'"user"'):
                if record.get("role") == "user":
                    self.submit(path.parent.name, record.get("timestamp"), record.get("content"))

    def read_work(self):
        for path in self.files(self.appdata / "kimi-desktop", "*/*/runtime/*/*/sessions/*/*/agents/*/wire.jsonl"):
            self.kimi_wire(path)

    def read_office(self):
        for path in self.files(self.appdata / "KimiOffice", "*/chat-history.sqlite3", "chat-history.sqlite3"):
            with self.database(path) as conn:
                for room, payload in conn.execute("SELECT id,payload FROM chats"):
                    for msg in json.loads(payload).get("snapshot", {}).get("ui", {}).get("messages", []):
                        if msg.get("role") == "user":
                            self.submit(room, msg.get("timestamp") or msg.get("createdAt"), msg.get("text"))

    def read_claude(self):
        rooms = set()
        for path in self.files(self.home / ".claude/projects", "*/*.jsonl"):
            for record in self.records(path, b'"type":"user"', b'"type": "user"', b'"type":"assistant"', b'"type": "assistant"',
                                       skip_types=(b'progress', b'file-history-snapshot', b'system', b'summary', b'queue-operation')):
                if record.get("type") == "assistant" and not record.get("isSidechain"):
                    reply = record.get("message") or {}
                    self.pair(record.get("sessionId") or path.stem, record.get("timestamp"), reply.get("model"))
                    self.charge(record.get("sessionId") or path.stem, record.get("timestamp"), reply.get("usage"),
                                ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"),
                                identity=reply.get("id"), model=reply.get("model"))
                    continue
                if record.get("type") != "user" or record.get("isSidechain") or record.get("isMeta"):
                    continue
                if ((record.get("origin") or {}).get("kind") not in (None, "human")
                        or record.get("promptSource") in ("sdk", "system")):
                    self.log["auto"] += 1
                    continue
                msg = record.get("message") or {}
                if msg.get("role") == "user" and words(msg.get("content")):
                    room = record.get("sessionId") or path.stem
                    rooms.add(room)
                    self.remember(room, record.get("cwd"))
                    self.submit(room, record.get("timestamp"), msg.get("content"), record.get("uuid"))
        for path in self.files(self.home / ".claude", "history.jsonl"):
            for record in self.records(path):
                room = record.get("sessionId")
                if room and room not in rooms and not str(record.get("display")).startswith("/"):
                    self.remember(room, record.get("project"))
                    self.submit(room, record.get("timestamp"), record.get("display"))

    def read_cursor(self):
        rooms = set()
        for path in self.files(self.appdata / "Cursor/User/globalStorage", "state.vscdb"):
            with self.database(path) as conn:
                children = set()
                with contextlib.suppress(sqlite3.Error):
                    children.update(row[0] for row in conn.execute("SELECT composerId FROM composerHeaders WHERE isSubagent=1"))
                for key, value in conn.execute(
                        "SELECT key,value FROM cursorDiskKV WHERE key LIKE 'bubbleId:%' "
                        "AND (instr(CAST(value AS TEXT), '\"type\":1') > 0 "
                        "OR instr(CAST(value AS TEXT), '\"type\": 1') > 0)"):
                    try:
                        msg = json.loads(value)
                        if msg.get("type") != 1:
                            continue
                        room = key.split(":")[1]
                        rooms.add(room)
                        paths = msg.get("workspaceUris")
                        if isinstance(paths, list) and paths:
                            self.remember(room, paths[0])
                        if room in children:
                            self.log["auto"] += 1
                            continue
                        self.submit(room, msg.get("createdAt"), msg.get("text"), msg.get("bubbleId"),
                                    model=(msg.get("modelInfo") or {}).get("modelName") if isinstance(msg.get("modelInfo"),dict) else None)
                    except READ_ERRORS:
                        self.log["malformed"] += 1
        for path in self.files(self.home / ".cursor/projects", "*/agent-transcripts/*/*.jsonl", "*/agent-transcripts/*.jsonl"):
            if path.stem in rooms:
                self.log["files"] -= 1
                continue
            for record in self.records(path, b'"user"'):
                if record.get("role") == "user":
                    self.submit(path.stem, record.get("timestamp"), (record.get("message") or {}).get("content"))

    def read_deepseek(self):
        for path in self.files(self.home / ".dsh/sessions", "*/*/*.jsonl.zstd", "*/*/*.jsonl", "*/*/*.jsonl.zst"):
            room = path.stem
            for record in self.records(path, b'"session"', b'"user/message"', b'"assistant/message"'):
                if record.get("type") == "session":
                    room = record.get("id") or room
                    self.remember(room, record.get("cwd"))
                    if record.get("delegationDepth", 0):
                        self.log["skippedRuns"] += 1
                        break
                if record.get("type") == "assistant/message":
                    data = record.get("data") or {}
                    source = (data.get("message") or {}).get("source")
                    model = source.get("model") if isinstance(source, dict) else None
                    self.pair(room, record.get("time"), model)
                    self.charge(room, record.get("time"), data.get("usage"),
                                ("inputTokens", "outputTokens", "cacheReadTokens", "cacheWriteTokens"),
                                identity=(data.get("message") or {}).get("id"), model=model)
                if record.get("type") == "user/message":
                    data = record.get("data") or {}
                    if (data.get("source") or {}).get("kind") == "user":
                        self.submit(room, record.get("time"), data.get("content"), data.get("id"))
                    else:
                        self.log["auto"] += 1

    def read_claw(self):
        root = self.home / ".openclaw/agents"
        skipped = set()
        for index in root.glob("*/sessions/sessions.json"):
            try:
                for key, data in json.loads(index.read_bytes()).items():
                    if any(item in key.split(":") for item in ("cron", "heartbeat", "subagent")):
                        skipped.add(data.get("sessionId"))
            except READ_ERRORS:
                self.log["metadataMiss"] += 1
        for path in self.files(root, "*/sessions/*.jsonl", "*/sessions/*.jsonl.reset.*"):
            room = path.name.split(".jsonl")[0]
            if room in skipped:
                self.log["skippedRuns"] += 1
                continue
            human = False
            for record in self.records(path, b'"user"', b'"assistant"'):
                msg = record.get("message") or {}
                if msg.get("role") == "assistant" and human:
                    self.pair(room, record.get("timestamp") or msg.get("timestamp"), msg.get("model"))
                    self.charge(room, record.get("timestamp") or msg.get("timestamp"), msg.get("usage"),
                                ("input", "output", "cacheRead", "cacheWrite"), identity=record.get("id"), model=msg.get("model"))
                if record.get("type") != "message" or msg.get("role") != "user":
                    continue
                body = words(msg.get("content"))
                human = False
                if ("Read HEARTBEAT.md" in body[:1000] or "HEARTBEAT_OK" in body[:1000]
                        or "[cron:" in body[:300] or "A scheduled reminder has been triggered" in body[:500]
                        or "cron job" in body[:250].lower() and "completed" in body[:500].lower()
                        or "[Inter-session message]" in body[:300]):
                    self.log["auto"] += 1
                    continue
                body = re.sub(r"(?:Conversation info|Sender|Thread starter|Replied message|Chat history)[^\n]*\(untrusted metadata\):\s*[\x60]{3}.*?[\x60]{3}", "", body, flags=re.S)
                body = re.sub(r"^System: [^\n]*\n+", "", body)
                human = bool(body.strip() and not AUTO.search(body.strip()))
                self.submit(room, record.get("timestamp") or msg.get("timestamp"), body,
                            room + ":" + str(record["id"]) if record.get("id") else None)

    def read_hermes(self):
        for path in self.files(self.home / ".hermes", "state.db", "profiles/*/state.db"):
            with self.database(path) as conn:
                session_models = {}
                if any(c[1] == 'model' for c in conn.execute("PRAGMA table_info(sessions)")):
                    session_models = dict(conn.execute("SELECT id,model FROM sessions"))
                for room, time, value in conn.execute(
                        "SELECT m.session_id,m.timestamp,m.content FROM messages m JOIN sessions s ON "
                        "s.id=m.session_id WHERE m.role='user' AND s.source NOT IN ('cron','subagent','tool')"):
                    self.submit(room, time, value, model=session_models.get(room))
                for room, start, end, incoming, outgoing, cache, written in conn.execute(
                        "SELECT id,started_at,ended_at,input_tokens,output_tokens,cache_read_tokens,"
                        "cache_write_tokens FROM sessions WHERE source NOT IN ('cron','subagent','tool') AND ended_at IS NOT NULL"):
                    self.charge(room, start, dict(inputs=incoming, outputs=outgoing, cached=cache, written=written),
                                ("inputs", "outputs", "cached", "written"), end=end, model=session_models.get(room))

    def read_maus(self):
        for path in self.files(self.home / ".openmausbot", "messages.db"):
            with self.database(path) as conn:
                for room, time, body in conn.execute("SELECT thread_id,at,text FROM messages WHERE role='user' AND kind='text'"):
                    self.submit(room, time, body)

    def read_copilot(self):
        for app in ("Code/User", "Code - Insiders/User"):
            for path in self.files(self.appdata / app, "workspaceStorage/*/chatSessions/*.json*",
                                   "globalStorage/emptyWindowChatSessions/*.json*"):
                for record in self.records(path, b'"requests"'):
                    value = record.get("v", record)
                    if isinstance(value, dict) and "requests" in value:
                        requests = value["requests"]
                    elif (record.get("k") or [None])[0] == "requests" and isinstance(value, list):
                        requests = value
                    else:
                        continue
                    for request in requests or []:
                        if isinstance(request, dict):
                            self.submit(path.stem, request.get("timestamp"), request.get("message"), request.get("requestId"),
                                        model=request.get("modelId"))

    def read_gemini(self):
        for path in self.files(self.home / ".gemini/tmp", "*/chats/session-*.json"):
            try:
                for msg in json.loads(path.read_bytes()).get("messages", []):
                    if msg.get("type") == "user":
                        self.submit(path.stem, msg.get("timestamp"), msg.get("content"), msg.get("id"))
                    elif msg.get("type") == "gemini":
                        self.pair(path.stem, msg.get("timestamp"), msg.get("model"))
            except READ_ERRORS:
                self.log["errors"] += 1

    def read_opencode(self):
        roots = [self.home / ".local/share/opencode"]
        alt = self.appdata / "opencode"
        if alt != roots[0]:
            roots.append(alt)
        for root in roots:
            for path in self.files(root, "opencode.db"):
                with self.database(path) as conn:
                    result = conn.execute(
                        "SELECT m.session_id,m.time_created,m.data,m.id,p.data FROM message m "
                        "JOIN session s ON s.id=m.session_id JOIN part p ON p.message_id=m.id "
                        "WHERE s.parent_id IS NULL "
                        "AND (instr(CAST(m.data AS TEXT), '\"role\":\"user\"') > 0 "
                        "OR instr(CAST(m.data AS TEXT), '\"role\": \"user\"') > 0) "
                        "ORDER BY m.id,p.time_created")
                    for room, time, data, identity, value in result:
                        meta = json.loads(data)
                        if meta.get("role") != "user":
                            continue
                        part = json.loads(value)
                        if part.get("type") == "text" and not part.get("synthetic"):
                            spec = meta.get("model")
                            self.submit(room, time, part.get("text"), identity,
                                        model=spec.get("modelID") if isinstance(spec, dict) else None)

    def read_chatgpt(self):
        if not self.imported:
            return
        for path in self.imported:
            self.log["files"] += 1
            for chat in json.loads(path.read_bytes()):
                mapping = chat.get("mapping", {})
                for node in mapping.values():
                    msg = node.get("message") or {}
                    if (msg.get("author") or {}).get("role") != "user":
                        continue
                    if (msg.get("metadata") or {}).get("is_visually_hidden_from_conversation"):
                        continue
                    # Follow direct assistant children only. Do not assign a regenerated alternative
                    # if the branches disagree on the model used.
                    model = (msg.get("metadata") or {}).get("model_slug")
                    replies = {}
                    for child in node.get("children") or []:
                        reply = (mapping.get(child) or {}).get("message") or {}
                        if (reply.get("author") or {}).get("role") != "assistant":
                            continue
                        meta = reply.get("metadata") or {}
                        if meta.get("model_slug") and not meta.get("is_visually_hidden_from_conversation"):
                            replies.setdefault(meta["model_slug"], reply.get("create_time"))
                    at = None
                    if len(replies) == 1:
                        model, at = next(iter(replies.items()))
                    self.submit(chat.get("id") or chat.get("conversation_id"), msg.get("create_time"),
                                (msg.get("content") or {}).get("parts"), msg.get("id"),
                                model=model, model_time=at)


def platform_data(home):
    if sys.platform == "win32":
        import os
        return Path(os.environ.get("APPDATA", home / "AppData/Roaming"))
    if sys.platform.startswith("linux"):
        return home / ".config"
    return home / "Library/Application Support"
