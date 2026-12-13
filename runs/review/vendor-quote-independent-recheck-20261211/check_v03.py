"""Local alternative-interpretation checker v0.3; no official score."""
import argparse, csv, hashlib, json
from collections import Counter
from pathlib import Path

EXPECTED = {
    'minimum_capacity': [('CloudTech Industries', '$12,799.99'), ('TechPro Solutions', '$12,499.99')],
    'exact_capacity': [('TechPro Solutions', '$12,499.99')],
}

def assess(path):
    path = Path(path)
    if not path.is_file():
        return {'status': 'blocked', 'reason': 'missing_artifact', 'interpretations': {}}
    try:
        with path.open(encoding='utf-8-sig', newline='') as stream:
            reader = csv.reader(stream, strict=True)
            rows = list(reader)
    except (UnicodeError, csv.Error, OSError) as exc:
        return {'status': 'unscorable', 'reason': type(exc).__name__, 'interpretations': {}}
    header_ok = bool(rows) and rows[0] == ['name', 'price']
    body_ok = all(len(row) == 2 for row in rows[1:])
    actual = Counter(tuple(row) for row in rows[1:])
    scores = {key: ('passed' if header_ok and body_ok and actual == Counter(value) else 'failed') for key, value in EXPECTED.items()}
    return {'status': scores['minimum_capacity'] if scores['minimum_capacity'] == scores['exact_capacity'] else 'ambiguous', 'interpretations': scores, 'header_ok': header_ok, 'body_shape_ok': body_ok, 'output_sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'official_benchmark_score': None}

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('artifact', type=Path)
    result = assess(parser.parse_args().artifact)
    print(json.dumps({'checker_revision': 'local-0.3-conditional', **result}, ensure_ascii=False, indent=2))
