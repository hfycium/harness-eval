import hashlib, json, re
from pathlib import Path
run = Path(r'runs/自动化/2026-12-06T025740-889Z-spreadsheetbench-536-37-tc1-codex-container-6adc3510')
out = Path(r'runs/review/codex-536-37-tc1-2026-12-06-official-score/process-review')
pattern = re.compile(r'CHATANYWHERE_API_KEY=[^\\\s"]+')
report = {'run_id': '2026-12-06T025740-889Z-spreadsheetbench-536-37-tc1-codex-container-6adc3510', 'credential_value_recorded_in_original_logs': True, 'credential_values_included': False, 'files': []}
for name in ('stdout.log', 'events.jsonl'):
    source = run / name
    raw = source.read_bytes()
    redacted, count = pattern.subn('CHATANYWHERE_API_KEY=[REDACTED]', raw.decode('utf-8'))
    target_name = name.replace('.log', '.redacted.log') if name.endswith('.log') else 'events.redacted.jsonl'
    target = out / target_name
    target.write_text(redacted, encoding='utf-8')
    report['files'].append({'original': name, 'original_sha256': hashlib.sha256(raw).hexdigest(), 'redacted_copy': str(target), 'redacted_sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'redactions': count})
(out / 'credential-exposure-record.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(report, ensure_ascii=False))
