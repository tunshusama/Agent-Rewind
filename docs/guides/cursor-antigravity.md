# Cursor Wrapped 与 Antigravity 年度回顾：读取本地聊天记录

[Agent Rewind](../../README.md) 可以按月对比你向 Cursor 和 Google Antigravity 发出了多少条输入。需要评估工作节奏时看活跃日期和输入分布。代码行数、节省工时和订阅费用无法从这些数字推出。

## 只读一种工具，或合并四种工具

在仓库根目录运行，默认统计当年。Windows 用 `py -3` 替换 `python3`。

| 想要的结果 | 命令 |
|---|---|
| Cursor 年报 | `python3 -B run.py --sources cursor` |
| Antigravity 年报 | `python3 -B run.py --sources agy` |
| 同时看两个编辑器 | `python3 -B run.py --sources cursor,agy` |
| 加入 Codex 和 Claude Code，只看统计 | `python3 -B run.py --sources codex,claude,cursor,agy --stats` |

## 为什么只读到一个编辑器？

1. 用 `python3 -B rewind.py list` 确认标识。Antigravity 对应 `agy`。分别运行表格前两条命令，必要时追加 `--year 2025` 排除年份差异。
2. **Cursor** 的读取器会查找应用数据目录中的 `Cursor/User/globalStorage/state.vscdb` 和 `~/.cursor/projects/` 下的 `agent-transcripts`。同一会话已有数据库记录时，会跳过对应的文本副本。
3. **Antigravity** 的读取器检查 `~/.gemini/antigravity/brain/` 下各会话的 `.system_generated/logs/transcript.jsonl` 或 `transcript_full.jsonl`。只有摘要索引时无法还原完整输入。子任务和工具调用也会影响可计数的范围。

这些是[此版本读取器](../../sources.py)查找的位置。客户端版本和留存情况会影响结果。无需把数据库复制进仓库。

## 导出年报海报时怎样避免带出原话？

先用 `--stats` 生成，打开 HTML 后检查要导出的卡片，特别留意口头禅和项目相关文字。按 P 只改变屏幕显示。对外分享前重新打开导出文件检查一次。另见[四工具合并步骤](codex-claude-wrapped.md)。

## Cursor and Antigravity Wrapped from local history

Use `cursor,agy` to combine both editors. Check each source separately if one is missing. Cursor may store the same conversation in a database and a transcript. Antigravity needs readable session logs. Review the exported card before posting it. [English setup](../../README_EN.md)
