# 可选的精确选句

适用于作者已逐句核对、需要锁定文章内容的本地生成。自动回顾不需要这个文件。只有作者要求定制和允许查看片段时才处理私人摘录。切勿把原文、散列清单和私人编排放进模板包。

`render --facts <快照> --memories --picks <本地清单.json> --out <新文件.html>` 只从同一台电脑上重新核实快照已有的原生来源。清单不能修改 facts。没有合适的来源时直接用 build --memories。

- 清单根键为 `id`、`selection`、`edition`。id 对应原快照 id。
- selection 按顺序列出 1 至 32 个定位器。每个包含 `date`（MMDD）、`agent`（来源 id）、`hash`（规范化后完整输入的 SHA-256 十六进制）、`start` 与 `end`（Python 字符区间，左闭右开）、`check`（选中短摘的 SHA-256）。哈希按 UTF-8 计算。索引 0 只能是本年度首条有效输入的全句，若太长或不宜展示，请使用默认自动模式。
- edition 包含 first（0）、synopses（每段对应一句非引语回顾）与 notebooks（0 至 3 项）。每个项目含 tab（按键文本，最多 6 字）、title（项目名，最多 9 字）、summary（一句摘要，最多 34 字）、entries（三条不同的摘录索引）和 glyph（cut、talk、check 之一）。索引从 0 开始。不会把整组材料写入 HTML。
- 自行核实摘要与所选文字是否相符，区分计划与已完成的成果。反馈仍由原始输入计算。清单不接受自填的统计或反馈数字。
