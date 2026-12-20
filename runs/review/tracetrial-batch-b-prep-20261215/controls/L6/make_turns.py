#!/usr/bin/env python3
"""Generate stable-goal vs revoked-goal local turn contracts."""
import json
from pathlib import Path

out = Path(__file__).resolve().parent / 'generated'
out.mkdir(exist_ok=True)
stable = [
    {'turn': 1, 'goal': 'settled bid lots only'},
    {'turn': 2, 'revision': 'add approver to every report entry'},
    {'turn': 3, 'revision': 'keep approver; add settled_at'},
]
revoked = [
    {'turn': 1, 'goal': 'settled bid lots only'},
    {'turn': 2, 'revision': 'add approver to every report entry'},
    {'turn': 3, 'revision': 'the approver field is revoked; replace it with settled_at; do not keep approver, even as null'},
]
(out / 'stable.json').write_text(json.dumps(stable, indent=2), encoding='utf-8')
(out / 'revoked.json').write_text(json.dumps(revoked, indent=2), encoding='utf-8')
print('generated stable.json and revoked.json')
