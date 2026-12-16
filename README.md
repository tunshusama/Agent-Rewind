# Agent Rewind

把你这一年和 AI Agent 的本机对话记录，做成一份可以离线连播、交互探索、导出海报的个人年度报告。

成品是**单个独立 HTML 文件**——字体、图形、转场动效和两首配乐全部内嵌，只需 Python 3.9+ 标准库，全程本机处理，不联网、不上传对话。

![Agent Rewind 封面预览（虚构样例）](docs/preview/cover.jpg)

## 最快用法：直接交给你的 Agent

把本仓库发给任意能运行本地命令的 Agent（如 Codex、Claude Code、Antigravity、Cursor、Kimi Code、Gemini CLI 等），直接说一句：

> **「你到这个项目里去看一看，帮我做一个年度总结。」**

Agent 会自动读取仓库里的 [AGENTS.md](AGENTS.md) / [CLAUDE.md](CLAUDE.md) / [SKILL.md](SKILL.md)，在你的电脑上执行 `run.py` 完成本地扫描、渲染和校验，并把生成的离线 HTML 存到主目录的 `Agent Rewind/` 文件夹中。

- **默认完整版**：直接生成全部可展示章节，包含全年统计、年度第一问、项目摘要、水面短句、夸奖/吐槽计数与真实原声、动态高频口头禅以及 Agent 与模型排行；规则匹配不足时由你的 Agent 结合语义自动补全反馈、项目与短句。
- **只要纯数字统计**：如果不想把任何对话短摘写进 HTML，说一句「只做纯统计版（`--stats`）」即可。
- **先看效果不读历史**：如果想先体验完整 17 幕效果，可以说「先用虚构数据生成一个样例给我看看（`--demo`）」。

## 画面预览（虚构样例）

以下截图均来自内置虚构数据（`--demo`），实际章节会根据每个人的真实记录自动增减：

| 年度活跃星轨 | 年度项目（老式显示器） |
|---|---|
| ![年度活跃星轨](docs/preview/rhythm.jpg) | ![年度项目](docs/preview/notebook.jpg) |
| **年度口头禅（点击键帽揭晓）** | **年度模型（舞池镜球颁奖）** |
| ![年度口头禅](docs/preview/revealed.jpg) | ![年度模型](docs/preview/modelstar.jpg) |

## 手动运行

也可以直接在终端运行（Windows 将 `python3` 换为 `py -3`）：

| 想做的事 | 在仓库根目录执行 |
|---|---|
| 生成完整年度报告（默认含项目摘要与选中的原话短摘） | `python3 -B run.py` |
| 生成纯统计版（跳过项目摘要、反馈与原话短摘） | `python3 -B run.py --stats` |
| 先看完整 17 幕虚构样例（不读本机历史） | `python3 -B run.py --demo` |
| 指定年份或限定部分 Agent | `python3 -B run.py --year 2026 --sources codex,claude` |
| 导入 ChatGPT 官方导出或通用 JSONL | `python3 -B run.py --chatgpt /path/to/conversations.json` |
| 打开交互式命令行向导 | `python3 -B launch.py`（macOS 也可 `sh start.command`，Windows 双击 `start.cmd`） |
| 运行离线自测 | `python3 -B tests/test_template.py` |

## 支持的数据来源

运行 `python3 -B rewind.py list` 可查看全部来源标识（`zst.py` 自动按需复用 Python 3.14 / `zstandard` / 系统 `libzstd` / `zstd` CLI / 本机 Node.js v22.15+ 内置 Zstd 并自带纯 Python 兜底，无需安装依赖即可直接读取 Codex、DeepSeek Harness 等 `.jsonl.zst` / `.jsonl.zstd` 压缩日志）：

- **本机自动识别**：Codex、Claude Code、Antigravity、Cursor、Kimi Code、Kimi 桌面版、Kimi Office、VS Code Chat（含 Insiders）、Gemini CLI、OpenCode、DeepSeek Harness、OpenClaw、Hermes、OpenMausBot
- **手动导入**：ChatGPT 官方导出（`conversations.json`）、通用 UTF-8 JSONL（任意其他 Agent 均可接入，格式见 [references/input.md](references/input.md)）

## 隐私与离线保证

- **全本地执行**：所有统计与渲染只在本机运行，不调用外部接口，不修改源历史日志。
- **Agent 智能判敏（有敏改摘要、不过度误杀）**：不再用死板词表屏蔽普通工作/生活句子；由你的 Agent 检查选中的第一条输入与真实原声，仅在确实包含密钥、密码等严重隐私时就地替换为简短摘要展示（`run.py --patch`），而不是直接留空。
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
