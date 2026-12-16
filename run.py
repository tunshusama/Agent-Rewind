"""Noninteractive entry point for an Agent running on the report owner's computer."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import sys
import time

if sys.version_info < (3, 9):
    raise SystemExit("Agent Rewind requires Python 3.9+")

from portable import gather
from rewind import demo, dump, selected_sources
from sources import SOURCES
from story import compile_overlay, render
from verify import check

ROOT = Path(__file__).resolve().parent


class CannotBuild(Exception):
    """Only these curated messages can be sent to a calling Agent."""

    def __init__(self, code, message, **details):
        self.result = dict(ok=False, error=code, message=message, **details)
        super().__init__(message)


def options():
    parser = argparse.ArgumentParser(
        description="Agent Rewind · 用本机数据制作并校验一份离线年报。默认保留项目摘要和反馈计数，不放对话摘录。",
        allow_abbrev=False)
    parser.add_argument("--year", type=int, default=datetime.now().year, help="默认本机当前年份")
    parser.add_argument("--sources", help="只读指定来源，逗号分隔。来源标识见 rewind.py list")
    parser.add_argument("--jsonl", type=Path, nargs="+", help="只读指定的通用 JSONL")
    parser.add_argument("--chatgpt", type=Path, nargs="+", help="只读指定的 ChatGPT 对话导出 JSON")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--memories", action="store_true", help="用户允许在私人 HTML 中保留选中的短摘时使用")
    mode.add_argument("--stats", action="store_true", help="仅统计和常用短句，跳过项目摘要与反馈分析")
    mode.add_argument("--demo", action="store_true", help="只使用内置虚构数据，不读本机历史")
    parser.add_argument("--out", type=Path, help="仓库外的新 .html 文件，默认保存在主目录的 Agent Rewind 文件夹")
    return parser.parse_args()


def destination(args):
    if args.out is None:
        folder = Path.home() / "Agent Rewind"
        if folder.resolve().is_relative_to(ROOT):
            folder = Path.home() / "Agent Rewind Reports"
        kind = "Demo" if args.demo else "Private" if args.memories else "Stats" if args.stats else "Review"
        name = f"Agent-Rewind-{args.year}-{kind}-{datetime.now():%m%d-%H%M%S-%f}.html"
        path = folder / name
    else:
        path = args.out.expanduser().absolute()
    if path.suffix.lower() != ".html" or path.resolve().is_relative_to(ROOT):
        raise CannotBuild("output", "请用项目目录外的新 HTML 路径。")
    if path.is_symlink() or path.exists():
        raise CannotBuild("output", "输出路径已被占用，请换一个新文件名。")
    return path


def summaries(edition):
    # Build an allowlist, so a new field added to the selector never leaks into this mode.
    books = [{k: b[k] for k in ("glyph", "tab", "title", "summary")}
             for b in edition.get("notebooks", [])]
    result = dict(first=None, notebooks=books, echoes=[], synopses=[])
    feedback = edition.get("feedback")
    if feedback:
        result["feedback"] = {k: feedback[k] for k in ("snapshot", "count", "totals", "asOf")}
        result["feedback"]["samples"] = {"praise": [], "criticism": []}
    return result


def read_report(args):
    if args.demo:
        if args.sources is not None or args.jsonl or args.chatgpt:
            raise CannotBuild("scope", "虚构示例不能和任何个人来源混用。")
        return (*demo(args.year, "band", True), {})
    try:
        selected = selected_sources(args)
    except ValueError as exc:
        # selected_sources raises fixed, non-personal diagnostics.
        raise CannotBuild("scope", str(exc)) from exc
    for item in (args.jsonl or args.chatgpt or []):
        path = item.expanduser()
        if path.is_symlink() or not path.is_file() or path.suffix.lower() != (".jsonl" if args.jsonl else ".json"):
            raise CannotBuild("input", "请核对指定的本地输入文件和格式，未扩大读取范围。")
        if path.resolve() == (ROOT / "references/example.jsonl").resolve():
            raise CannotBuild("example", "随附样例不作为个人记录，请用 --demo 体验或指定本人的文件。")
    if args.chatgpt:
        args.chatgpt = [path.expanduser() for path in args.chatgpt]
    try:
        facts, audit, quotes, edition = gather("我", args.year, time.time(), selected,
                                                args.chatgpt, args.jsonl, memories=not args.stats)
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
    if not args.memories and not args.stats:
        quotes, edition = [], summaries(edition)
    return facts, quotes, edition, warnings


def run(args):
    if not 2000 <= args.year <= 2099:
        raise CannotBuild("year", "请指定 2000 至 2099 年。")
    out = destination(args)
    facts, quotes, edition, warnings = read_report(args)
    if bool(facts.get("demo")) != args.demo:
        raise CannotBuild("mode", "报告类型不符，已停止生成。")
    story = compile_overlay(facts)
    page = dump(out, render(facts, story, quotes, edition))
    try:
        report = check(page)
        if not report["ok"] or report["demo"] != args.demo:
            raise ValueError
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError) as exc:
        page.unlink(missing_ok=True)
        raise CannotBuild("verification", "年报写入后的校验未通过，请勿交付。") from exc
    mode = "demo" if args.demo else "memories" if args.memories else "stats" if args.stats else "summary"
    return dict(ok=True, verified=True, mode=mode, year=args.year, path=str(page),
                inputs=facts["count"], days=facts["days"], sources=report["sources"],
                agents=[facts["agents"][key]["name"] for key in facts["agents"]],
                chapters=report["chapters"], warnings=warnings)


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
