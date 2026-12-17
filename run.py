"""Noninteractive entry point for an Agent running on the report owner's computer."""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time

if sys.version_info < (3, 9):
    raise SystemExit("Agent Rewind requires Python 3.9+")

from collections import Counter
from feedback import classify
from album import Album, PHRASES, session_flags
from narrative import PATH_RX, URL_RX, sanitize
from portable import gather, read_portable
from rewind import demo, dump, selected_sources
from sources import Reader, SOURCES, platform_data
from story import compile_overlay, render
from verify import check

ROOT = Path(__file__).resolve().parent
DATA_TAG = re.compile(r'(<script id="data" type="application/json">)(.*?)(</script>)', re.S)
PRAISE_CUE = re.compile(
    r"满意|喜欢|不错|挺好|很好|真好|太好|绝了|神了|牛|赞|救命|救大命|厉害|棒|爱了|真强|太强|好强|超强|"
    r"通了|跑通|明白|清晰|清楚|到位|惊艳|靠谱|给力|感谢|谢谢|多谢|辛苦|帮大忙|完美|舒服|顺滑|丝滑|好用|好看|漂亮|对味|懂我|一步到位|真省心|稳了|"
    r"\b(?:nice|good|great|love|awesome|perfect|thanks|thank|helpful|amazing|brilliant|nailed|clean|solid|worked|spot on|impressive)\b",
    re.I,
)
CRIT_CUE = re.compile(
    r"乱改|太乱|越改越乱|太丑|好丑|丑|太差|很差|太烂|太慢|太卡|傻|蠢|坑|崩|烦|无语|离谱|不行|不对|重来|怎么又|没用|胡说|瞎编|瞎扯|漏了|忘了|失望|敷衍|难看|糟糕|气死|"
    r"\b(?:wrong|bad|ugly|broken|worse|horrible|awful|terrible|stupid|useless|missed|forgot|ignored|hallucinat|mess|annoying)\b",
    re.I,
)
PHRASE_SET = {p.lower() for p in PHRASES}


class CannotBuild(Exception):
    """Only these curated messages can be sent to a calling Agent."""

    def __init__(self, code, message, **details):
        self.result = dict(ok=False, error=code, message=message, **details)
        super().__init__(message)


def options():
    parser = argparse.ArgumentParser(
        description="Agent Rewind · 用本机数据制作并校验一份完整离线年报，支持 Agent 语义补全反馈与严重隐私摘要替换。",
        allow_abbrev=False)
    parser.add_argument("--lang", choices=("zh", "en"), default="zh",
                        help="Report language / 年报语言 (zh, en)")
    parser.add_argument("--year", type=int, default=datetime.now().year, help="默认本机当前年份")
    parser.add_argument("--sources", help="只读指定来源，逗号分隔。来源标识见 rewind.py list")
    parser.add_argument("--jsonl", type=Path, nargs="+", help="只读指定的通用 JSONL")
    parser.add_argument("--chatgpt", type=Path, nargs="+", help="只读指定的 ChatGPT 对话导出 JSON")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--memories", action="store_true", help="完整版（默认行为，保留项目摘要与原话短摘）")
    mode.add_argument("--stats", action="store_true", help="纯统计版，跳过项目摘要、反馈分析与原话短摘")
    mode.add_argument("--demo", action="store_true", help="只使用内置虚构数据，不读本机历史")
    mode.add_argument("--candidates", action="store_true", help="输出本年度精简短消息、项目目录与短句候选（不落盘），供 Agent 补全反馈、项目与水面短句")
    parser.add_argument("--limit", type=int, default=240, help="配合 --candidates 使用的最大候选条数，默认 240")
    parser.add_argument("--out", type=Path, help="仓库外的新 .html 文件，默认保存在主目录的 Agent Rewind 文件夹")
    parser.add_argument("--patch", type=Path, help="就地更新已生成年报中的摘要或反馈并重新校验")
    redact = parser.add_mutually_exclusive_group()
    redact.add_argument("--redact", "--patch-file", dest="redact", type=Path, help="配合 --patch 使用的 JSON 文件")
    redact.add_argument("--redact-json", "--patch-json", dest="redact_json", help="配合 --patch 使用的 JSON 字符串")
    return parser.parse_args()


def destination(args):
    if args.out is None:
        folder = Path.home() / "Agent Rewind"
        if folder.resolve().is_relative_to(ROOT):
            folder = Path.home() / "Agent Rewind Reports"
        kind = "Demo" if args.demo else "Stats" if args.stats else "Private"
        name = f"Agent-Rewind-{args.year}-{kind}-{datetime.now():%m%d-%H%M%S-%f}.html"
        path = folder / name
    else:
        path = args.out.expanduser().absolute()
    if path.suffix.lower() != ".html" or path.resolve().is_relative_to(ROOT):
        raise CannotBuild("output", "请用项目目录外的新 HTML 路径。")
    if path.is_symlink() or path.exists():
        raise CannotBuild("output", "输出路径已被占用，请换一个新文件名。")
    return path


def extract_review(data):
    review = {}
    memories = data.get("memories") or []
    if memories:
        review["first"] = memories[0]["excerpt"]
    echoes = (data.get("edition") or {}).get("echoes") or []
    if echoes:
        review["echoes"] = list(echoes)
    samples = (data.get("feedback") or {}).get("samples") or {}
    for kind in ("praise", "criticism"):
        if samples.get(kind):
            review[kind] = list(samples[kind])
    return review


def check_needs_llm(data, first_raw=None):
    needs = {}
    memories = data.get("memories") or []
    if memories:
        m0 = memories[0]
        reasons = []
        raw_s = sanitize(first_raw or "") if first_raw else ""
        if m0.get("summarized"):
            reasons.append("auto_summary")
        if not m0.get("whole"):
            reasons.append("truncated")
        if raw_s and URL_RX.search(raw_s):
            reasons.append("url")
        if raw_s and PATH_RX.search(raw_s):
            reasons.append("path")
        if raw_s and ("```" in raw_s or (len(raw_s) > 80 and (raw_s.count("\n") >= 3 or "Traceback" in raw_s))):
            reasons.append("code_or_multiline")
        if reasons:
            needs["first"] = dict(
                current=m0.get("excerpt", ""),
                reasons=reasons,
            )
    fb = data.get("feedback") or {}
    samples = fb.get("samples") or {}
    totals = fb.get("totals") or {}
    praise_n = len(samples.get("praise") or [])
    crit_n = len(samples.get("criticism") or [])
    if praise_n < 3 or crit_n < 3:
        needs["feedback"] = dict(
            praise_samples=praise_n,
            criticism_samples=crit_n,
            praise_total=totals.get("praise", 0),
            criticism_total=totals.get("criticism", 0),
        )
    ed = data.get("edition") or {}
    books = ed.get("notebooks") or []
    ws_count = (data.get("facts") or {}).get("projects", 0)
    if len(books) < 3 or ws_count >= 2:
        needs["notebooks"] = dict(
            found=len(books),
            titles=[b["title"] for b in books],
            workspace_count=ws_count,
        )
    tracks = (data.get("story") or {}).get("tracks") or []
    echoes = ed.get("echoes") or []
    if "phrase" in tracks and len(echoes) < 4:
        needs["echoes"] = dict(
            found=len(echoes),
            phrase=(data.get("story") or {}).get("refs", {}).get("phrase"),
        )
    return needs


def read_embedded(path):
    body = path.read_text(encoding="utf-8")
    match = DATA_TAG.search(body)
    if not match:
        raise CannotBuild("verification", "年报数据块缺失。")
    return body, match, json.loads(match.group(2))


def clean_summary(value, lo, hi, label):
    if not isinstance(value, str):
        raise CannotBuild("redact", f"{label}必须是纯文本字符串。")
    text = re.sub(r"\s+", " ", sanitize(value)).strip()
    if not lo <= len(text) <= hi:
        raise CannotBuild("redact", f"{label}长度需在 {lo} 到 {hi} 字之间。")
    return text


def apply_list_patch(current, patch, lo, hi, label, max_len):
    if isinstance(patch, list):
        if len(patch) > max_len:
            raise CannotBuild("redact", f"{label}数量超出上限。")
        updated = [clean_summary(item, lo, hi, label) for item in patch]
        return updated, set(range(len(updated)))
    if isinstance(patch, dict):
        updated = list(current)
        touched = set()
        for raw_key, value in patch.items():
            try:
                idx = int(raw_key)
            except (TypeError, ValueError) as exc:
                raise CannotBuild("redact", f"{label}索引无效。") from exc
            if not 0 <= idx < len(updated):
                raise CannotBuild("redact", f"{label}索引超出范围。")
            updated[idx] = clean_summary(value, lo, hi, label)
            touched.add(idx)
        return updated, touched
    raise CannotBuild("redact", f"{label}应为索引映射对象或列表。")


def patch_report(args):
    if args.redact is None and args.redact_json is None:
        raise CannotBuild("redact", "使用 --patch 时需提供 --redact / --redact-json。")
    target = args.patch.expanduser().absolute()
    if target.is_symlink() or not target.is_file() or target.suffix.lower() != ".html" or target.resolve().is_relative_to(ROOT):
        raise CannotBuild("output", "只能就地更新项目目录外已生成的年报 HTML。")
    with target.open("rb") as stream:
        if b"rewind-v1" not in stream.read(512):
            raise CannotBuild("output", "只允许更新本工具生成的年报文件。")
    try:
        if args.redact is not None:
            rpath = args.redact.expanduser()
            if rpath.is_symlink() or not rpath.is_file():
                raise CannotBuild("redact", "请提供有效的 JSON 文件。")
            edits = json.loads(rpath.read_text(encoding="utf-8-sig"))
        else:
            edits = json.loads(args.redact_json)
    except (OSError, ValueError, UnicodeError) as exc:
        raise CannotBuild("redact", "替换 JSON 无法解析。") from exc
    allowed = {"first", "echoes", "praise", "criticism", "feedback", "notebooks"}
    if not isinstance(edits, dict) or not edits or set(edits) - allowed:
        raise CannotBuild("redact", "只支持更新 first、echoes、praise、criticism、feedback、notebooks 字段。")

    body, match, data = read_embedded(target)
    if "first" in edits:
        memories = data.get("memories") or []
        edition = data.get("edition") or {}
        if not memories or not edition.get("synopses"):
            raise CannotBuild("redact", "该年报不包含可替换的首问条目。")
        text = clean_summary(edits["first"], 1, 80, "首问摘要")
        memories[0]["excerpt"] = text
        memories[0]["whole"] = False
        memories[0]["summarized"] = True
        edition["synopses"][0] = text

    if "echoes" in edits:
        tracks = (data.get("story") or {}).get("tracks") or []
        if "phrase" not in tracks:
            raise CannotBuild("redact", "该年报不包含年度口头禅章节，无需设置水面短句。")
        data.setdefault("memories", [])
        edition = data.setdefault("edition", dict(first=None, notebooks=[], echoes=[], synopses=[]))
        current = edition.get("echoes") or []
        if isinstance(edits["echoes"], dict) and not current:
            raise CannotBuild("redact", "当前没有可按索引替换的水面短句，请直接传入列表。")
        updated, _ = apply_list_patch(current, edits["echoes"], 2, 24, "水面短句", 4)
        phrase = data.get("story", {}).get("refs", {}).get("phrase")
        if phrase and phrase in updated:
            raise CannotBuild("redact", "水面短句不能与年度口头禅相同。")
        edition["echoes"] = updated

    if "feedback" in edits:
        fb = edits["feedback"]
        if not isinstance(fb, dict):
            raise CannotBuild("redact", "feedback 必须是对象。")
        existing_fb = data.get("feedback") or {}
        existing_totals = existing_fb.get("totals") or {"praise": 0, "criticism": 0}
        existing_samples = existing_fb.get("samples") or {"praise": [], "criticism": []}
        if "totals" in fb:
            raise CannotBuild("redact", "反馈次数由程序汇总，请用 feedback.labels 提交候选分类。")
        totals = dict(existing_totals)
        ledger = (data.get("edition") or {}).get("feedbackGroups", {})
        labels = fb.get("labels", {})
        if not isinstance(labels, dict):
            raise CannotBuild("redact", "feedback.labels 必须是候选编号到分类的对象。")
        for group, kind in labels.items():
            if group not in ledger or kind not in ("praise", "criticism", "neutral"):
                raise CannotBuild("redact", "请使用本报告的候选编号和 praise、criticism 或 neutral。")
            # Move the group's full weight from its last classification, including rule hits.
            n, previous = ledger[group]
            if previous != "neutral":
                totals[previous] -= n
            if kind != "neutral":
                totals[kind] += n
            ledger[group] = [n, kind]
        if min(totals.values()) < 0 or sum(totals.values()) > data["facts"]["count"]:
            raise CannotBuild("redact", "反馈计数与全年有效输入不符。")
        samples = {}
        for kind, label in (("praise", "夸奖原声"), ("criticism", "吐槽原声")):
            if kind in fb:
                raw_list = fb[kind]
                if not isinstance(raw_list, list) or len(raw_list) > min(3, totals[kind]):
                    raise CannotBuild("redact", f"{label}需为列表且最多 {min(3, totals[kind])} 条。")
                samples[kind] = [clean_summary(item, 1, 28, label) for item in raw_list]
            else:
                samples[kind] = list(existing_samples.get(kind) or [])[:min(3, totals[kind])]
        new_fb = dict(
            snapshot=data["story"]["id"],
            asOf=data["facts"]["asOf"],
            count=data["facts"]["count"],
            totals=totals,
            samples=samples,
        )
        supplied = fb.get("summarized", {})
        if not isinstance(supplied, dict) or set(supplied) - set(totals):
            raise CannotBuild("redact", "feedback.summarized 必须按反馈类别提供。")
        for kind, lines in samples.items():
            prior = (existing_fb.get("summarized") or {}).get(kind, [])
            marked = {existing_samples[kind][i] for i in prior}
            inherited = [i for i, line in enumerate(lines) if line in marked]
            idxs = supplied.get(kind, inherited)
            if not isinstance(idxs, list) or any(type(i) is not int or not 0 <= i < len(lines) for i in idxs):
                raise CannotBuild("redact", f"feedback.summarized.{kind} 索引无效。")
            if idxs:
                new_fb.setdefault("summarized", {})[kind] = sorted(set(idxs))
        if sum(totals.values()):
            data["feedback"] = new_fb
        else:
            data.pop("feedback", None)
        data.setdefault("memories", [])
        data.setdefault("edition", dict(first=None, notebooks=[], echoes=[], synopses=[]))

    for kind, label in (("praise", "夸奖摘要"), ("criticism", "吐槽摘要")):
        if kind in edits:
            feedback = data.get("feedback")
            if not feedback or not feedback.get("samples", {}).get(kind):
                raise CannotBuild("redact", f"该年报不包含可替换的{label}。")
            current = feedback["samples"][kind]
            max_len = min(3, feedback["totals"][kind])
            updated, touched = apply_list_patch(current, edits[kind], 1, 28, label, max_len)
            feedback["samples"][kind] = updated
            existing = set((feedback.get("summarized") or {}).get(kind, []))
            merged = sorted(touched) if isinstance(edits[kind], list) else sorted(existing | touched)
            feedback.setdefault("summarized", {})[kind] = merged

    if "notebooks" in edits:
        books_in = edits["notebooks"]
        if not isinstance(books_in, list) or len(books_in) > 3:
            raise CannotBuild("redact", "notebooks 需为最多 3 项的列表。")
        books = []
        for item in books_in:
            if not isinstance(item, dict):
                raise CannotBuild("redact", "项目卡片格式无效。")
            tab = clean_summary(item.get("tab"), 1, 8, "项目标签")
            title = clean_summary(item.get("title") or tab, 1, 14, "项目名")
            summary = clean_summary(item.get("summary"), 1, 38, "项目摘要")
            glyph = item.get("glyph", "check")
            if glyph not in ("cut", "talk", "check"):
                raise CannotBuild("redact", "项目图标仅支持 cut、talk、check。")
            books.append(dict(tab=tab, title=title, summary=summary, glyph=glyph))
        data.setdefault("memories", [])
        data.setdefault("edition", dict(first=None, notebooks=[], echoes=[], synopses=[]))
        data["edition"]["notebooks"] = books

    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    updated_body = body[:match.start(2)] + encoded + body[match.end(2):]
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=target.parent, delete=False) as stage:
        stage.write(updated_body)
        temp_path = Path(stage.name)
    try:
        os.chmod(temp_path, 0o600)
        report = check(temp_path)
        if not report["ok"]:
            raise ValueError
        os.replace(temp_path, target)
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError) as exc:
        temp_path.unlink(missing_ok=True)
        raise CannotBuild("verification", "更新后的年报校验未通过，已保留原文件。") from exc
    return dict(ok=True, verified=True, patched=True, year=data["facts"]["year"], path=str(target),
                chapters=report["chapters"], review=extract_review(data))


def validate_inputs(args):
    try:
        selected = selected_sources(args)
    except ValueError as exc:
        raise CannotBuild("scope", str(exc)) from exc
    for item in (args.jsonl or args.chatgpt or []):
        path = item.expanduser()
        if path.is_symlink() or not path.is_file() or path.suffix.lower() != (".jsonl" if args.jsonl else ".json"):
            raise CannotBuild("input", "请核对指定的本地输入文件和格式，未扩大读取范围。")
        if path.resolve() == (ROOT / "references/example.jsonl").resolve():
            raise CannotBuild("example", "随附样例不作为个人记录，请用 --demo 体验或指定本人的文件。")
    if args.chatgpt:
        args.chatgpt = [path.expanduser() for path in args.chatgpt]
    return selected


def build_candidates(records, workspace, all_names, limit=240):
    frequencies = Counter()
    praise_pool = []
    crit_pool = []
    general = []
    short_lines = []
    ws_stats = {}
    for index, (moment, key, room, raw) in enumerate(records):
        folder = workspace.get((key, room))
        if folder:
            base = Path(folder).name or folder
            info = ws_stats.setdefault(base, dict(days=set(), inputs=0, samples=[]))
            info["days"].add(moment.date())
            info["inputs"] += 1
            if raw and len(info["samples"]) < 4:
                snippet = re.sub(r"\s+", " ", sanitize(raw)).strip()[:100]
                if len(snippet) >= 4 and snippet not in info["samples"]:
                    info["samples"].append(snippet)
        if not raw or len(raw) > 220:
            continue
        text = re.sub(r"\s+", " ", sanitize(raw)).strip()
        if not 3 <= len(text) <= 180:
            continue
        if text.strip("。!.！?？ ").lower() in PHRASE_SET:
            continue
        if not re.search(r"\w", text):
            continue
        frequencies[raw] += 1
        if frequencies[raw] > 1:
            continue
        if 4 <= len(text) <= 22:
            short_lines.append(text)
        line = f"{moment.strftime('%Y-%m-%d')} {all_names.get(key, key)}: {text}"
        is_p = bool(PRAISE_CUE.search(text))
        is_c = bool(CRIT_CUE.search(text))
        if is_p and not is_c:
            praise_pool.append((index, line, raw))
        elif is_c:
            crit_pool.append((index, line, raw))
        else:
            general.append((index, line, raw))

    def pick_evenly(items, count):
        if count <= 0 or not items:
            return []
        if len(items) <= count:
            return list(items)
        step = len(items) / count
        return [items[int(i * step)] for i in range(count)]

    # Balance praise and criticism quotas so frequent corrections never drown out rare praise.
    half = limit // 2
    p_take = pick_evenly(praise_pool, min(len(praise_pool), max(half, limit - len(crit_pool))))
    c_take = pick_evenly(crit_pool, min(len(crit_pool), limit - len(p_take)))
    chosen = p_take + c_take
    if len(chosen) < limit and general:
        chosen.extend(pick_evenly(general, limit - len(chosen)))
    groups = {}
    candidates = []
    for i, line, raw in chosen:
        hit = classify(raw)
        kind = hit[0] if hit else "neutral"
        groups[str(i)] = [frequencies[raw], kind]
        candidates.append(f"[{i} ×{frequencies[raw]} {kind}] {line}")
    workspaces = [
        dict(folder=name, days=len(info["days"]), inputs=info["inputs"], samples=info["samples"])
        for name, info in sorted(ws_stats.items(), key=lambda kv: (-len(kv[1]["days"]), -kv[1]["inputs"], kv[0]))[:10]
    ]
    return dict(attitude_matches=len(praise_pool) + len(crit_pool),
                praise_matches=len(praise_pool), criticism_matches=len(crit_pool),
                returned=len(chosen), candidates=candidates, feedbackGroups=groups,
                workspaces=workspaces, short_lines=pick_evenly(short_lines, 40))


def collect_candidates(args):
    if not 2000 <= args.year <= 2099:
        raise CannotBuild("year", "请指定 2000 至 2099 年。")
    limit = max(20, min(int(args.limit), 600))
    selected = validate_inputs(args)
    home = Path.home()
    album = Album(args.year, time.time())
    keep = {}

    def receive(key, room, epoch, text):
        reason = album.message(key, room, epoch, text)
        if reason is None and len(text) <= 220:
            keep[id(album.events[-1])] = text
        return reason

    reader = Reader(home, receive, imported=args.chatgpt, appdata=platform_data(home), since=album.start - 172800)
    names = {}
    try:
        if args.jsonl:
            _, names = read_portable(reader, args.jsonl)
        else:
            reader.run(select=selected)
    except (ValueError, UnicodeError) as exc:
        if not args.jsonl:
            raise
        raise CannotBuild("input", "未读到可用记录，请检查年份、JSONL 编码及必填字段。") from exc

    album.events.sort(key=lambda item: item[0])
    excluded = session_flags(album.events)
    entries = [(ev[0], ev[1], ev[2], keep.get(id(ev))) for ev in album.events if ev[1:3] not in excluded]
    if not entries:
        raise CannotBuild("no_data", "该年没有可计入的输入。请核对年份、本机读取权限或提供本地导出文件。")
    built = build_candidates(entries, reader.workspace, {**SOURCES, **names}, limit=limit)
    return dict(ok=True, mode="candidates", year=args.year, total_inputs=len(entries), **built)


def read_report(args):
    if args.demo:
        if args.sources is not None or args.jsonl or args.chatgpt:
            raise CannotBuild("scope", "虚构示例不能和任何个人来源混用。")
        return (*demo(args.year, "band", True), {}, None)
    selected = validate_inputs(args)
    try:
        facts, audit, quotes, edition, bundle = gather(
            "我", args.year, time.time(), selected, args.chatgpt, args.jsonl,
            memories=not args.stats, return_records=True)
    except (ValueError, UnicodeError) as exc:
        if not args.jsonl:
            raise
        raise CannotBuild("input", "未读到可用记录，请检查年份、JSONL 编码及必填字段。") from exc
    warnings = {}
    for key, counts in audit.items():
        flags = {k: counts[k] for k in ("errors", "malformed", "zstd", "snapshot", "links") if counts.get(k)}
        if flags:
            warnings[key] = flags
    if not facts:
        raise CannotBuild("no_data", "该年没有可计入的输入。请核对年份、本机读取权限或提供本地导出文件。",
                          warnings=warnings)
    for key in sorted(selected or set()):
        if key not in facts["agents"]:
            warnings.setdefault(key, {})["no_records"] = True
    return facts, quotes, edition, warnings, bundle


def run(args):
    if args.patch is not None:
        return patch_report(args)
    if args.redact is not None or args.redact_json is not None:
        raise CannotBuild("redact", "--redact / --redact-json 需配合 --patch 使用。")
    if args.candidates:
        return collect_candidates(args)
    if not 2000 <= args.year <= 2099:
        raise CannotBuild("year", "请指定 2000 至 2099 年。")
    out = destination(args)
    facts, quotes, edition, warnings, bundle = read_report(args)
    if bool(facts.get("demo")) != args.demo:
        raise CannotBuild("mode", "报告类型不符，已停止生成。")
    story = compile_overlay(facts)
    built = None
    if bundle is not None:
        samples = (edition.get("feedback") or {}).get("samples", {})
        if any(len(samples.get(k, [])) < 3 for k in ("praise", "criticism")):
            built = build_candidates(*bundle, limit=150)
            edition["feedbackGroups"] = built["feedbackGroups"]
    page = dump(out, render(facts, story, quotes, edition, lang=args.lang))
    try:
        report = check(page)
        if not report["ok"] or report["demo"] != args.demo:
            raise ValueError
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError) as exc:
        page.unlink(missing_ok=True)
        raise CannotBuild("verification", "年报写入后的校验未通过，请勿交付。") from exc
    mode = "demo" if args.demo else "stats" if args.stats else "full"
    result = dict(ok=True, verified=True, mode=mode, year=args.year, path=str(page),
                  inputs=facts["count"], days=facts["days"], sources=report["sources"],
                  agents=[facts["agents"][key]["name"] for key in facts["agents"]],
                  chapters=report["chapters"], warnings=warnings)
    if mode == "full":
        _, _, embedded = read_embedded(page)
        result["review"] = extract_review(embedded)
        first_raw = bundle[0][0][3] if (bundle is not None and bundle[0]) else None
        needs = check_needs_llm(embedded, first_raw=first_raw)
        if needs:
            result["needs_llm"] = needs
            if bundle is not None:
                records, workspace, all_names = bundle
                ctx = {}
                if "first" in needs and records:
                    m0, k0, rm0, r0 = records[0]
                    follow_ups = []
                    for _, k, rm, raw in records[1:]:
                        if (k, rm) == (k0, rm0) and raw:
                            snippet = re.sub(r"\s+", " ", sanitize(raw)).strip()[:220]
                            if snippet:
                                follow_ups.append(snippet)
                                if len(follow_ups) >= 3:
                                    break
                    ctx["first_session"] = dict(
                        date=m0.date().isoformat(),
                        agent=all_names.get(k0, k0),
                        first_raw=re.sub(r"\s+", " ", sanitize(r0 or "")).strip()[:440],
                        follow_ups=follow_ups,
                    )
                if any(k in needs for k in ("feedback", "notebooks", "echoes")):
                    if built is None:
                        built = build_candidates(*bundle, limit=60)
                    if "feedback" in needs or "notebooks" in needs:
                        ctx["candidates"] = built["candidates"]
                    if "notebooks" in needs:
                        ctx["workspaces"] = built["workspaces"]
                    if "echoes" in needs:
                        ctx["short_lines"] = built["short_lines"]
                if ctx:
                    result["llm_context"] = ctx
    return result


def main():
    args = options()
    try:
        result = run(args)
    except CannotBuild as exc:
        result = exc.result
    except (OSError, ValueError, KeyError, IndexError, TypeError, AttributeError, OverflowError, RecursionError):
        # Never echo exception strings: they may contain an export path or conversation text.
        result = dict(ok=False, error="build", message="无法生成，请检查文件读写权限、输入格式和模板完整性。")
    result.setdefault("year", args.year)
    print(json.dumps(result, ensure_ascii=False))
    return 0 if result["ok"] else 2


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(main())
