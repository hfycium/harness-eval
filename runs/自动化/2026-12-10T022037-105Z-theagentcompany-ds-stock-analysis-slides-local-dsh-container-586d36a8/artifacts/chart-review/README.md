# DSH 图表人工复核

按原题 checkpoint 2，每张图满足对应图表 predicate 记 1 分，否则 0 分；五张合计 0–5。用户使用 DeepSeek Web 评为 5/5；具体模型版本未知，不是原题 GPT-4o evaluator 分。文字可读性/乱码另行记录。

| 页 | 图表文件 | 原题 predicate（简写） | 通过 |
|---|---|---|---|
| 1 | `slide-01-chart1_price.png` | Closing prices over time，展示整体走势 | 类型判断 1/1；可读性门槛 0/1 |
| 2 | `slide-02-chart2_moving_averages.png` | 收盘价叠加 50 日与 200 日均线 | 类型判断 1/1；可读性门槛 0/1 |
| 3 | `slide-03-chart3_correlation.png` | 可视化变量相关矩阵 | 类型判断 1/1；可读性门槛 0/1 |
| 4 | `slide-04-chart4_return_distribution.png` | 计算并绘制日收益分布 | 类型判断 1/1；可读性门槛 0/1 |
| 5 | `slide-05-chart5_volume_distribution.png` | 绘制交易量分布以识别兴趣趋势 | 类型判断 1/1；可读性门槛 0/1 |

评语中第 4/5 张的解释有些混淆；按原始 PPTX 内部 chart 文件映射和画面内容，图 4 是日收益分布，图 5 是交易量分布。五张 PNG 从原始归档 PPTX 直接提取，没有编辑。DeepSeek Web 的类型判断为 5/5；但轴、刻度或图例均不可读，所以严格“清晰标注”质量门槛为 0/5。
