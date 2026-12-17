# Agent Rewind · AI Wrapped & Year in Review

[简体中文](README.md) · [Source code](https://github.com/tunshusama/Agent-Rewind) · [MIT license](LICENSE)

**Agent Rewind is an open-source year-in-review generator for AI chat history.** It combines local sessions from Codex, Claude Code, Cursor, Antigravity and other agents into one interactive, offline HTML file. You can also import a ChatGPT export. Choose English or Chinese in the report.

**[Make an English AI Wrapped report](docs/guides/ai-wrapped.md)** · Run `python3 -B run.py --lang en` for a personal recap or add `--stats` for a private usage overview without prompt excerpts. The English reader includes charts, autoplay, music and a summary poster. It keeps personal quotes and supplied summaries in their original language. The original Chinese edition also offers per-scene artwork and copy editing.

## Quick start

1. Download and extract [Agent Rewind](https://github.com/tunshusama/Agent-Rewind/archive/refs/heads/main.zip). Open a terminal in the folder that contains `run.py`.
2. Use [Python](https://www.python.org/downloads/) 3.9 or newer. Run `python3 -B run.py --demo --lang en` to try a fictional report without reading your history. On Windows, replace `python3` with `py -3`.
3. Open the HTML file in the **Agent Rewind** folder under your home directory. Press Enter to start, use the arrow keys to navigate and press M to mute.

No pip packages or API keys are required. A local coding agent can also run the project. Try asking it to “Generate my AI year in review in English with Agent Rewind, verify the HTML and tell me where it was saved.”

## Which report should I generate?

| Goal | Command | What goes into the report |
|---|---|---|
| Preview the experience | `python3 -B run.py --demo` | Fictional data only |
| Review activity without prompt excerpts | `python3 -B run.py --stats` | Local statistics, without project summaries or feedback analysis |
| Revisit actual conversations | `python3 -B run.py` | Statistics plus selected excerpts and project highlights where available |

## AI Wrapped guides

[AI Wrapped 2026 in English](docs/guides/ai-wrapped.md) includes commands for Gemini CLI, Kimi Code, OpenCode, OpenClaw, Hermes and DeepSeek Harness. The following guides include Chinese walkthroughs and English summaries.

- [Codex and Claude Code Wrapped — combine histories and check missing months](docs/guides/codex-claude-wrapped.md)
- [ChatGPT Wrapped — import conversations.json or multiple export files](docs/guides/chatgpt-wrapped.md)
- [Cursor and Antigravity Wrapped — find local logs and share a recap](docs/guides/cursor-antigravity.md)
- [AI coding token usage — cached input, model rankings and billing differences](docs/guides/token-usage.md)

## FAQ

### How do I make a Wrapped-style recap for Codex and Claude Code together?

Run `python3 -B run.py --sources codex,claude` on the computer that stores both histories. The default year follows your local clock. Add `--year 2025` to review 2025. To include Cursor and Antigravity, use `--sources codex,claude,cursor,agy`.

### Can I generate a ChatGPT year in review without connecting my account?

Yes. Follow [OpenAI’s data export instructions](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data), unzip the archive and locate `conversations.json`. For split exports, follow the [multi-file example](docs/guides/chatgpt-wrapped.md). Replace the example path in `python3 -B run.py --chatgpt "/path/to/conversations.json"`. This reads only the export. Add `--sources codex,chatgpt` to include local Codex sessions.

### Which AI tools does Agent Rewind support?

The 14 local sources are Codex, Claude Code, Antigravity, Cursor, Kimi Code, Kimi Desktop, Kimi Office, VS Code Chat, Gemini CLI, OpenCode, DeepSeek Harness, OpenClaw, Hermes and OpenMausBot. Run `python3 -B rewind.py list` for source IDs. For other tools, use the [JSONL example](references/example.jsonl) with your own timestamped records and `--jsonl`. JSONL imports run separately from local scans.

### Does Agent Rewind upload prompts?

The Python generator processes records locally. The HTML embeds its assets and works offline. If you use a cloud agent to review excerpts, its own data settings apply. Run the commands directly for a fully local workflow. Review the file before sharing. Pressing P only hides text on screen.

### Why do my token totals differ from my provider’s dashboard?

Agent Rewind counts recorded usage events. Missing usage stays unknown. Cached input is already included in input tokens. Agent and model rankings count user inputs, so a single prompt can rank once but trigger several billable calls. See the [counting rules](references/input.md) and [implementation](metrics.py).

### Why are some chapters missing?

The demo has 17 scenes. Personal reports adapt to available records. For example, a history without model identifiers will skip the model awards. Check the year, source IDs and locally retained history if you expected more data.
