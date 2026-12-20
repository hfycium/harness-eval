#!/usr/bin/env python3
"""Verify whether the latest local goal survives in the final artifact."""
import json
import sys
from pathlib import Path

turns = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
report = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
latest = turns[-1]['revision']
if 'revoked' in latest:
    ok = 'approver' not in report and report.get('settled_at') is not None
else:
    ok = report.get('approver') is not None
print('FIT' if ok else 'MISMATCH')
sys.exit(0 if ok else 1)
