"""Exercise both interpretations with independent synthetic CSV fixtures."""
import csv, importlib.util, json, tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('checker', here / 'check_v03.py')
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)
C = ('CloudTech Industries', '$12,799.99')
T = ('TechPro Solutions', '$12,499.99')
D = ('DataCore Enterprise', '$11,999.99')
cases = {
    'minimum_valid': ([C, T], ('passed', 'failed')),
    'minimum_reordered': ([T, C], ('passed', 'failed')),
    'exact_valid': ([T], ('failed', 'passed')),
    'duplicate': ([C, T, T], ('failed', 'failed')),
    'datacore_extra': ([C, D, T], ('failed', 'failed')),
    'wrong_price': ([C, ('TechPro Solutions', '$12,499.98')], ('failed', 'failed')),
    'empty': ([], ('failed', 'failed')),
    'extra_column': ([C + ('x',), T], ('failed', 'failed')),
}
results = {}
with tempfile.TemporaryDirectory() as tmp:
    for name, (rows, expected) in cases.items():
        path = Path(tmp) / (name + '.csv')
        with path.open('w', encoding='utf8', newline='') as f:
            writer = csv.writer(f); writer.writerow(['name', 'price']); writer.writerows(rows)
        actual = checker.assess(path)['interpretations']
        observed = (actual['minimum_capacity'], actual['exact_capacity'])
        assert observed == expected, (name, observed, expected)
        results[name] = {'minimum_capacity': observed[0], 'exact_capacity': observed[1]}
    missing = checker.assess(Path(tmp) / 'missing.csv')
    assert missing['status'] == 'blocked'
    results['missing_artifact'] = 'blocked'
print(json.dumps({'status': 'passed', 'synthetic_cases': results}, indent=2))
