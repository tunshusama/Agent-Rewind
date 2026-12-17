# AI Wrapped 2026 — build a private year in review from local chat history

[Agent Rewind](../../README_EN.md) is an open-source AI Wrapped generator. It turns saved prompts into an interactive year in review with monthly activity, agent and model rankings, and a downloadable PNG poster. The report runs in a browser without a server or an API key.

## Make an English recap in three steps

1. Download the [source ZIP](https://github.com/tunshusama/Agent-Rewind/archive/refs/heads/main.zip), extract it and open a terminal in the folder containing `run.py`. Use Python 3.9 or later. On Windows use `py -3` in place of `python3`.
2. Run `python3 -B run.py --lang en --demo` for a fictional preview. Pick a command below to use real records.
3. Open the HTML file in the **Agent Rewind** folder under your home directory. Use the arrow keys or swipe between chapters. **Play** advances automatically. On the final card, choose **Preview** to select a poster format or **Save** to export directly.

## Which AI coding assistant did I use most?

| Recap | Command |
|---|---|
| Claude Code Wrapped | `python3 -B run.py --lang en --sources claude` |
| Codex Wrapped | `python3 -B run.py --lang en --sources codex` |
| Cursor and Antigravity usage stats | `python3 -B run.py --lang en --sources cursor,agy --stats` |
| Gemini CLI, Kimi Code and OpenCode annual review | `python3 -B run.py --lang en --sources gemini,kimi,opencode` |
| OpenClaw, Hermes and DeepSeek Harness recap | `python3 -B run.py --lang en --sources claw,hermes,deepseek` |
| All detected local tools without prompt excerpts | `python3 -B run.py --lang en --stats` |

For a 2025 recap, append `--year 2025`. The default is the current local year. Rankings count prompts, so a long debugging session can make one agent rank higher even if another agent handled more projects. [Compare token usage and prompt counts](token-usage.md).

## Can I combine ChatGPT Wrapped and my coding history?

Yes. Extract your ChatGPT data export and run the following with your own file path.

```sh
python3 -B run.py --lang en --sources chatgpt,claude,codex --chatgpt "/data/conversations.json"
```

Use [these import examples](chatgpt-wrapped.md) for split archives. A ChatGPT export alone does not provide a complete log of local coding sessions.

## How do I share a recap without uploading chat history?

Run the generator directly on your computer. On the final card, use **Flip** to see your activity calendar. Check the poster preview for any personal text. The full HTML can contain selected prompts, even when **Hide text** is active. Review the PNG before sharing and keep the private HTML on your own device. For an overview without prompt excerpts use `--stats`.

## Can I switch a Chinese report to English?

New reports have a language switch. **EN** and **中文** change the text in the current chapter. Both languages use the same visuals, animation and controls. Older HTML files need to be regenerated. English headings and controls are built in. Personal quotes and supplied summaries keep their source language.
