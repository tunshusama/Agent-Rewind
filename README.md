# Agent Rewind · AI 对话年度报告

[English](README_EN.md) · [GitHub 仓库](https://github.com/tunshusama/Agent-Rewind) · [MIT 许可](LICENSE)

**Agent Rewind 是一款开源的 AI 年度报告生成器。** 它能把 Codex、Claude Code、Cursor、Antigravity 等工具的本机对话记录合成一份交互式年报，也支持导入 ChatGPT 历史。你可以回看年度第一问、活跃日历、常用模型和 Token 用量，或导出海报。

报告是一个可离线连播的 HTML 文件，内嵌字体、图形、动效和两首配乐。生成器只需 [Python 3.9+](https://www.python.org/downloads/)，无需安装第三方包或配置 API Key。

![Agent Rewind 封面预览（虚构样例）](docs/preview/cover.jpg)

## 最快用法：直接交给你的 Agent

1. 把 [Agent Rewind 仓库链接](https://github.com/tunshusama/Agent-Rewind) 发给能在本机运行命令的 Agent。
2. 对它说 **「你到这个项目里去看一看，帮我做一个年度总结。」**
3. 打开主目录下 `Agent Rewind/` 里的 HTML 文件，按回车开始播放。

Agent 可按 [AGENTS.md](AGENTS.md) / [CLAUDE.md](CLAUDE.md) / [SKILL.md](SKILL.md) 执行 `run.py`，完成扫描、生成和校验。

## 完整版、纯统计版和演示版怎么选？

| 你想看什么 | 运行命令 | 数据范围 |
|---|---|---|
| 回顾真实项目、年度第一问和夸奖或吐槽的原话 | `python3 -B run.py` | 默认读取本机记录，按实际内容展示摘要和短摘 |
| 只看统计，不展示对话短摘 | `python3 -B run.py --stats` | 读取本机记录，跳过项目摘要、反馈分析与原话短摘 |
| 先体验完整 17 幕 | `python3 -B run.py --demo` | 只用虚构数据，不读本机历史 |

## AI Wrapped 年度回顾怎么做？

[English edition · 英文版教程](docs/guides/ai-wrapped.md) · 报告右上角点 **EN** 或 **中文** 可切换版本。切换时从封面重新播放。英文版提供英文图表、配乐、连播和年度总结海报，个人原话和已有摘要保留原文。逐幕动效和文案编辑请使用中文版。

| 使用场景 | 命令 |
|---|---|
| 英文 AI 年报，先看虚构样例 | `python3 -B run.py --demo --lang en` |
| 生成个人英文年报 | `python3 -B run.py --lang en` |
| Gemini CLI、Kimi Code、OpenCode 年度使用统计 | `python3 -B run.py --sources gemini,kimi,opencode --stats` |
| OpenClaw、Hermes 与 DeepSeek Harness 年终总结 | `python3 -B run.py --sources claw,hermes,deepseek` |

## 按工具生成年度回顾

- [Codex Wrapped 和 Claude Code 年报怎么合并？排查归档会话和缺失月份](docs/guides/codex-claude-wrapped.md)
- [ChatGPT Wrapped 怎么做？单个 conversations.json 和多个分片的导入示例](docs/guides/chatgpt-wrapped.md)
- [Cursor 和 Antigravity 本地聊天记录在哪？合并统计与海报分享](docs/guides/cursor-antigravity.md)
- [年度 Token 用量怎么算？缓存、模型占比和账单差异](docs/guides/token-usage.md)

## 画面预览（虚构样例）

以下截图均来自内置虚构数据（`--demo`），实际章节会根据每个人的真实记录自动增减：

| 年度活跃星轨 | 年度项目（老式显示器） |
|---|---|
| ![年度活跃星轨](docs/preview/rhythm.jpg) | ![年度项目](docs/preview/notebook.jpg) |
| **年度口头禅（点击键帽揭晓）** | **年度模型（舞池镜球颁奖）** |
| ![年度口头禅](docs/preview/revealed.jpg) | ![年度模型](docs/preview/modelstar.jpg) |

## 手动运行

[下载并解压源码](https://github.com/tunshusama/Agent-Rewind/archive/refs/heads/main.zip)，在含有 `run.py` 的目录打开终端，运行上表中的命令。Windows 将 `python3` 换为 `py -3`。

| 想做的事 | 在仓库根目录执行 |
|---|---|
| 指定年份或限定部分 Agent | `python3 -B run.py --year 2026 --sources codex,claude` |
| 只导入 ChatGPT 历史 | `python3 -B run.py --chatgpt /path/to/conversations.json` |
| 只导入其他工具的通用 JSONL | `python3 -B run.py --jsonl /path/to/history.jsonl` |
| 打开交互式命令行向导 | `python3 -B launch.py`（macOS 也可 `sh start.command`，Windows 双击 `start.cmd`） |
| 运行离线自测 | `python3 -B tests/test_template.py` |

## 支持的数据来源

运行 `python3 -B rewind.py list` 查看来源标识。支持直接读取 Codex、DeepSeek Harness 等工具的 Zstandard 压缩日志，解压方式见 [输入说明](references/input.md)。

- **本机自动识别**：Codex、Claude Code、Antigravity、Cursor、Kimi Code、Kimi 桌面版、Kimi Office、VS Code Chat（含 Insiders）、Gemini CLI、OpenCode、DeepSeek Harness、OpenClaw、Hermes、OpenMausBot
- **手动导入**：ChatGPT 官方导出（`conversations.json`）、通用 UTF-8 JSONL（任意其他 Agent 均可接入，格式见 [references/input.md](references/input.md)）

## 常见问题（FAQ）

<details>
<summary>怎么把 Codex 和 Claude Code 的年度报告合在一起？</summary>

在保存了两份历史的电脑上运行 `python3 -B run.py --sources codex,claude`。默认按本机时区统计当年。要加上 Cursor 和 Antigravity，把来源改成 `codex,claude,cursor,agy`。回顾往年可追加 `--year 2025`。

</details>

<details>
<summary>怎么用 ChatGPT 聊天记录生成年度总结？</summary>

按 [OpenAI 官方说明](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data) 导出数据，解压后找到 `conversations.json`。若只有多个分片，请按[多文件导入示例](docs/guides/chatgpt-wrapped.md)操作。运行 `python3 -B run.py --chatgpt "/实际路径/conversations.json"`，把引号中的路径换成你的文件路径。单独使用这个参数只读取导出文件。要合并本机 Codex 记录，再加 `--sources codex,chatgpt`。

</details>

<details>
<summary>可以完全离线生成吗？对话会上传吗？</summary>

可以。准备好源码、Python 和本机记录后，直接在终端运行即可。Agent Rewind 的 Python 程序不上传对话。如果让云端 Agent 阅读候选原话、补写摘要，相关内容可能进入该服务的上下文。希望原文始终留在电脑上时，请直接运行本地命令。

</details>

<details>
<summary>为什么 Token 总数和账单不同？模型榜按什么排？</summary>

Agent Rewind 只累计日志里实际记录的用量，输入已包含缓存读取，缺失部分不估算。模型榜按能识别型号的用户输入次数排名。一条输入可能触发多次调用，因此榜单名次和 Token 消耗可能不同。详见 [统计口径](references/input.md) 和 [统计代码](metrics.py)。

</details>

<details>
<summary>为什么我的年报没有演示版的 17 幕？</summary>

个人年报只展示有记录支持的章节。例如，日志没有保存模型名时会跳过年度模型揭晓。先检查年份、来源标识和本机历史是否还在，再对照 [章节出现条件](references/input.md)。

</details>

## 隐私与离线保证

- **全本地执行**：所有统计与渲染只在本机运行，不调用外部接口，不修改源历史日志。
- **分享前检查**：完整版可能包含敏感原话。可用 `run.py --patch` 替换相关短摘，或用 `--stats` 重新生成。按 P 只改变屏幕显示，文件仍保留原文。
- **严格离线 HTML**：成品内嵌完整资源并设置 `Content-Security-Policy`（`default-src 'none'`、`connect-src 'none'`），断网也可正常播放。
- **不污染仓库**：默认输出到用户主目录的 `Agent Rewind/`，且禁止把个人报告写入本仓库。
- **随时隐藏或移除原话**：浏览时按 `P` 键即可临时隐藏原文；在末页「改改文字」里勾选「另存时移除 Prompt 摘录和回忆页」可一键导出不含摘录的副本。

## 观看与快捷键

双击生成的 `.html` 文件，建议在桌面浏览器横屏打开：

- `回车`：开机进入报告（自动开始播放配乐）
- `滚轮` / `←` `→`：翻页；悬停或拖动底部进度条可预览跳转
- `A`：开始或暂停连播（自动配乐与转场）
- `C`：打开目录
- `M`：静音或恢复配乐（右上角声音按钮可调音量、切换两首曲目）
- `F`：切换全屏
- `R`：重放指尖彩屑或重新揭晓年度口头禅
- `P`：临时隐藏或显示原始对话短摘

## 更多文档

- [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) · [SKILL.md](SKILL.md) — 给各类 Agent / Skill 的执行协议
- [使用指南](references/start.md) — 常见对话指令、启动器与二次分发打包
- [输入与统计口径](references/input.md) — 各来源读取范围、模型与 Token 计算规则、通用 JSONL 接入
- [改文案与边界](references/edit.md) — 自定义六句通用短句、副本导出与高级重编

## 致谢与许可

交互节奏与视觉编排参考了小红书、网易云音乐、Spotify 等产品的过往年度报告，在此一并致谢。

程序代码采用 [MIT 许可](LICENSE)。内置 [英文字体](assets/OFL-Anton.txt)、[中文字体](assets/OFL-RewindHan.txt)、[图标](assets/marks/README.md) 与 [配乐](assets/MUSIC.txt) 保留各自授权和署名。生成的个人年度报告内容归使用者本人所有。
