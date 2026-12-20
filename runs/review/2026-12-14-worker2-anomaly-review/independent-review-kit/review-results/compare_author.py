import json,pathlib
root=pathlib.Path(r'F:\大学\大三上\Harness评测-交付\runs\review\2026-12-14-worker2-anomaly-review\58296-recalc');
for p in sorted((root/'records').glob('*.json')):
 d=json.loads(p.read_text(encoding='utf-8')); print(p.name,d.get('verdict'),d.get('official_score'),d.get('reason'))
for p in sorted(root.glob('calibration-instance-*.json')):
 d=json.loads(p.read_text(encoding='utf-8')); print(p.name, d)
