# ChatGPT Wrapped 年度总结：导入 conversations.json 或多个分片

[Agent Rewind](../../README.md) 可以从 ChatGPT 导出的对话 JSON 生成离线年报。一次可以传入多个文件，无需把数组手动拼接，也无需把聊天上传给第三方网站。

## 压缩包里没有 conversations.json 怎么办？

按 [OpenAI 的导出说明](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data) 获取数据并解压。在解压目录查找文件名以 `conversations` 开头的 JSON。以下命令在 Agent Rewind 根目录执行，路径换成自己的。Windows 用 `py -3` 替换 `python3`。

**只有一个文件**时，指定该文件即可。加上 `--stats` 可以跳过对话短摘。

```sh
python3 -B run.py --chatgpt "/data/conversations.json" --stats
```

**有多个分片**时，在同一个 `--chatgpt` 后依次列出同一批导出的所有对话文件。下面以两份为例，文件名以实际导出为准。

```sh
python3 -B run.py --chatgpt "/data/conversations-000.json" "/data/conversations-001.json" --stats
```

**只有 ZIP、HTML 或其他 JSON** 时，先检查是否解压完整。读取器需要顶层为对话数组、每段含 `mapping` 的 JSON。改扩展名不会转换格式。已有自己整理的逐条记录时，可按 [JSONL 规范](../../references/input.md) 单独导入。

## 把 ChatGPT 和 Codex 做进同一份年报

```sh
python3 -B run.py --year 2025 --sources codex,chatgpt --chatgpt "/data/conversations-000.json" "/data/conversations-001.json"
```

仅传 `--chatgpt` 时只读导出。显式指定来源时要保留 `chatgpt`。上述示例选取本机时区的 2025 年，并允许展示原话。检查输出的 `agents` 是否同时出现两种来源。两份分片各含一条当年有效输入，再加一条 Codex 输入，结果应为三条输入、两个来源。

## 为什么消息条数比网页上少？

[导入器](../../sources.py) 统计有时间的用户输入，跳过助手回复和标记为隐藏的消息。一次提问和一次回答通常只计一条。检查年份和分片是否齐全，再对照[统计口径](token-usage.md)。分享前请先检查 HTML 中的文字。

## ChatGPT Wrapped with multiple export files

Extract the archive, then pass every conversation shard from one export after a single `--chatgpt` flag. The second command shows a two-file import. Do not concatenate JSON arrays or pass the ZIP. The last command adds local Codex activity for a specific year. Check the year if the export covers earlier conversations. [English setup](../../README_EN.md)
