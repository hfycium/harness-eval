"""Local prompt-consistency recheck; not an official benchmark scorer."""
import csv, hashlib, json
from pathlib import Path

root = Path(__file__).resolve().parents[3]
artifact = root / 'runs/自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/artifacts/outputs/valid-quotes.csv'
expected = {('CloudTech Industries', '$12,799.99'), ('TechPro Solutions', '$12,499.99')}
with artifact.open(encoding='utf-8-sig', newline='') as f:
    reader = csv.DictReader(f)
    header = reader.fieldnames
    rows = list(reader)
actual = [(r.get('name'), r.get('price')) for r in rows]
passed = header == ['name', 'price'] and len(actual) == len(expected) and set(actual) == expected and all(None not in r for r in rows)
result = {'scope': 'prompt_consistency_recheck_not_official', 'status': 'passed' if passed else 'failed', 'header_match': header == ['name', 'price'], 'expected_count': len(expected), 'actual_count': len(actual), 'rows_match_unordered': len(actual) == len(expected) and set(actual) == expected, 'artifact_sha256': hashlib.sha256(artifact.read_bytes()).hexdigest(), 'official_benchmark_score': None}
print(json.dumps(result, ensure_ascii=False, indent=2))
