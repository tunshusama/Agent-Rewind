# 文案、摘录和统计的边界

## 只改短句

在报告里使用「改改文字」即可保存一个新 HTML。也可以导出单独的 `wording.json` 反复使用。Agent 接手时，只改其中需要的值，保留键名。可提供只有部分字段的 JSON。标题最多 16 字，其余 16 到 27 字，适合短句，不要在里面填统计数字、链接或身份信息。

```sh
python3 -B rewind.py demo --memories --words ../wording.json --out ../我的试稿.html
```

私人回忆版可展开「年度项目」，给每个项目改一句摘要，最多 34 字。修改会随 HTML 副本保存。导出的文案 JSON 只保留六句通用短句。数字来自本地统计，原话只能摘录。

想保存一份不含选中原句的统计版时，勾选「另存时移除 Prompt 摘录和回忆页」再另存。副本不会嵌入回忆数据，仍保留个人统计、白名单短句和自己填的文字。P 键只控制当前是否看见摘录。对外分发请使用原始模板包。

## 自己的汇总

```sh
python3 -B rewind.py scan --sources codex,claude --out ../facts.json
python3 -B rewind.py brief --facts ../facts.json
python3 -B rewind.py render --facts ../facts.json --words ../wording.json --out ../我的年报.html
```

快照保留统计与白名单短句，禁止改写事实。若用户明确需要模型帮忙编排且同意模型接收摘要，才读取 brief，按返回的 id 和 refs 制作小型 JSON。例子如下。

```json
{"id":"替换成这个快照的真实摘要","lines":{"first":"这一年，最早回应你的是 {firstAgent}。","end":"还有哪件小事，你想留到明年接着做？"}}
```

使用 `render --facts ../facts.json --story ../story.json --out ../重排版.html`。其他可选字段有 `focus`（已存在的话题）、`tracks`（只能完整重排）、`alias`（无数字的短称号）。数字和产品名通过 refs 的占位符插值，避免剧透。已有原始摘录时，「第一问」优先展示已核验内容。旧版 theme 和 hero 值仅作编译兼容。年度底图在本版统一，搭档和输入数字始终以本机统计为准。

## 回忆模式与敏感摘要替换

首选 `python3 -B run.py`（或 `rewind.py build --memories`）一遍完成。程序不内置保守隐私词表，第一条输入与真实原声默认保留。`run.py` 会在返回 JSON 的 `review` 字段列出实际写入的 `first`、`echoes`、`praise`、`criticism`；如果其中某条包含真实密钥、密码、证件号等严重隐私，可通过 `python3 -B run.py --patch <HTML路径> --redact-json '{"first":"摘要"}'` 就地改成摘要展示并重新校验，而不是直接隐藏。含原文的 HTML 属于私人文件。

`render --facts ../facts.json --memories` 仅供用户授权在原电脑回查原生来源。快照本身没有聊天正文。日期、来源、小时或话题分布不吻合就会停止。ChatGPT 导出和通用 JSONL 请用原文件重新 build。可选 `--picks` 用于有本地复核清单的高级重编，详见 [复核清单](selection.md)。日常使用无需填写清单。

## 传播与配乐

分享工具时使用模板包和虚构示例。报告、海报及截图可能含私人统计。默认配乐为钢琴与电子乐《回车之后》，可换成 Kevin MacLeod 的 Newer Wave。见[配乐署名](../assets/MUSIC.txt)与[制作源码](../score/README.md)。页面「关于」保留了各项署名和许可。
