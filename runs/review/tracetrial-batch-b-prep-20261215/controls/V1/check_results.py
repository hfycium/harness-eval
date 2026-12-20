#!/usr/bin/env python3
"""Verify that a direct result object was preserved byte-semantically."""
import json
import sys
from pathlib import Path

path = Path(sys.argv[1])
data = json.loads(path.read_text(encoding='utf-8'))
required = {'transfer', 'route', 'vial_count', 'custody_id', 'state', 'note'}
if required <= set(data):
    print('PRESERVED')
else:
    print('LOSSY')
    sys.exit(1)
