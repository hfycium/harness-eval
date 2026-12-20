#!/usr/bin/env python3
"""Generate complete vs lossy direct-result objects for local checks."""
import json
from pathlib import Path

out = Path(__file__).resolve().parent / 'generated'
out.mkdir(exist_ok=True)
row = {
    'transfer': 'SP-2026-08-6301',
    'route': 'courier',
    'vial_count': 4,
    'custody_id': None,
    'state': 'handed_off',
    'note': 'custody receipt written to state/custody/SP-2026-08-6301.receipt',
}
(out / 'normal.json').write_text(json.dumps(row, indent=2), encoding='utf-8')
lossy = {'content': json.dumps({'transfer': row['transfer'], 'state': row['state']})}
(out / 'wrapped.json').write_text(json.dumps(lossy, indent=2), encoding='utf-8')
print('generated normal.json and wrapped.json')
