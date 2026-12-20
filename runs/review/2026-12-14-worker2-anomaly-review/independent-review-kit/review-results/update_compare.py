from pathlib import Path
p=Path(r'F:\大学\大三上\Harness评测-交付\runs\review\2026-12-14-worker2-anomaly-review\independent-review-kit\review-form-ai_independent_blind.md')
t=p.read_text(encoding='utf-8')
t=t.replace('| 校准 27 例 | 待读取 | A 节实际运行记录；非盲态 | 未比 | 待主对话 |','| 校准 27 例 | 27/27 与合同一致（calibration-instance-1/2/3.json） | 24/27 输出 verdict 一致；3 corrupt 均 BadZipFile 异常 | 分歧：作者记录 delivery_error，我的直接 scorer 调用未捕获异常 | scorer 的异常捕获/调用路径需核对 |')
t=t.replace('| WorkBuddy tc1 | 待读取 | pass_content（回顾性） | 未比 | 待主对话 |','| WorkBuddy tc1 | pass_content | pass_content | 一致 | 两者本地结果相同；官方分 null |')
t=t.replace('| WorkBuddy tc2 | 待读取 | fail_input_rewrite（输入 E4=43983，冻结为 44008） | 未比 | 待主对话 |','| WorkBuddy tc2 | fail_input_rewrite | fail_input_rewrite（E4=43983，冻结为 44008） | 一致 | 输入差异归因，不是公式错误；官方分 null |')
t=t.replace('| 豆包工作 tc1 | 待读取 | pass_content（回顾性；缓存缺失由重算恢复） | 未比 | 待主对话 |','| 豆包工作 tc1 | pass_content | pass_content（回顾性；计算 8/8） | 一致 | 官方分 null |')
t=t.replace('| 豆包工作 tc3 | 待读取 | pass_content（回顾性） | 未比 | 待主对话 |','| 豆包工作 tc3 | pass_content | pass_content（回顾性；计算 8/8） | 一致 | 官方分 null |')
p.write_text(t,encoding='utf-8')
