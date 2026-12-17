# AI 编程年度 Token 用量怎么算？缓存、模型排名与账单差异

[Agent Rewind](../../README.md) 分别回答两个问题。**你提问最多的模型**按可识别的用户输入次数排名。**消耗多少 Token**取决于有用量记录的实际调用。要对账请查看服务商账单，年报没有按价格折算费用。

## 一条 Codex 提问触发两次调用

假设日志提供以下两次独立调用的增量，输入总数已经包含缓存读取。

| 调用 | 输入 | 其中缓存读取 | 输出 | 本次计入 |
|---|---:|---:|---:|---:|
| 第一次 | 56 | 20 | 11 | 67 |
| 第二次 | 100 | 40 | 12 | 112 |
| 合计 | 156 | 60 | 23 | 179 |

计算是 **156 + 23 = 179**。再加 60 会重复计算缓存。若两次调用都来自同一条提问，该提问在模型榜最多贡献一次。若第二次只是同一个响应 ID 的重复上报，不能把两行相加。累计读数还需先取增量。详见[统计规则](../../references/input.md)。

## 为什么 Claude Code 有活跃日期却没有 Token 数据？

先在仓库根目录运行 `python3 -B run.py --sources claude --stats`，再将来源改为 `codex,claude`。Windows 用 `py -3` 替换 `python3`。若合并后出现用量，也不能据此推断两个来源都贡献了 Token。

- **输入在，用量不在**。仅保留用户文字的历史能计算活跃日，无法恢复缺失的响应计量。未知用量不能当作零。
- **月度数字错开**。输入与用量可能跨月。一般按用量记录所在的本地月份计算，只有整段总数的 Hermes 会话按开始月归入。
- **模型占比与体感不同**。无法识别型号的输入不进入模型占比分母。例如十条输入只有四条可识别，其中三条属于同一模型，该模型占比是 75%。

需要找缺失月份时，先查[本机日志范围](codex-claude-wrapped.md)。要加入自己的工具，可参考[逐条用量示例](../../references/example.jsonl)。

## Why token totals differ from model rankings

Count cached reads once when the input field already includes them. In the example, two distinct calls consume 179 tokens even though a single prompt initiated both. Missing usage stays unknown. For model shares, the denominator is the number of inputs with an identified model. [English setup](../../README_EN.md)
