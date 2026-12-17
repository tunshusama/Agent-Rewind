# Codex Wrapped 和 Claude Code 年度报告怎么合并？

[Agent Rewind](../../README.md) 可以在一台电脑上读取两种工具的本地历史，按同一时区生成一份离线 HTML。想知道「今年从哪月开始更多用 Claude Code」，先看每月的 Agent 排名。想知道「哪个模型用得最多」，再看模型榜。两者的统计对象不同。

## 分开跑一次，再合并

在包含 `run.py` 的目录执行。下列示例回顾 2025 年，去掉 `--year 2025` 即统计当年。Windows 用 `py -3` 替换 `python3`。

```sh
python3 -B run.py --year 2025 --sources codex --stats
python3 -B run.py --year 2025 --sources claude --stats
python3 -B run.py --year 2025 --sources codex,claude --stats
```

先比较三次输出里的 `agents` 和 `inputs`。例如两边各有一条有效输入，合并后应看到两个 Agent 和两条输入。想回看项目和原话，最后一条命令去掉 `--stats`。用 [Cursor 和 Antigravity](cursor-antigravity.md) 的月份也想纳入时，将来源换成 `codex,claude,cursor,agy`。

## Claude Code 历史不全，或 Codex 归档会话没显示？

| 现象 | 先检查什么 |
|---|---|
| 只看到最近几个月 | 在实际使用工具的系统账户下查看日志的日期范围。另一个用户、远程主机或旧电脑上的历史不会自动合入 |
| Claude Code 只有部分对话 | 检查 `~/.claude/projects/` 下项目 JSONL 和 `~/.claude/history.jsonl`。仅有输入时可能没有配套用量 |
| Codex 普通会话有，归档不全 | 检查 `~/.codex/sessions/` 与 `~/.codex/archived_sessions/`。压缩文件可直接读取，留意解压警告。自动化任务可能被过滤 |
| 有聊天却没有模型名 | 日志未必保存响应型号。不要用当前默认模型补填过去的记录 |

程序无法恢复已删除的会话。详见[读取代码](../../sources.py)和[用量算法](token-usage.md)。

## How to combine Codex and Claude Code Wrapped

Run the first two commands to establish each tool’s input count, then compare the third report. Keep the year and operating system account fixed. If a month is missing, check local retention before interpreting a drop as lower activity. Remove `--stats` for a private recap with selected excerpts. [English setup](../../README_EN.md)
