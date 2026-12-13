"""Inspect ReportLab ASCII85/Flate text streams; not a general PDF parser."""
import base64, hashlib, json, re, zlib
from pathlib import Path

root = Path(__file__).resolve().parents[3]
source = root / 'cases/private/theagentcompany-admin-get-best-vendor-quote/inputs'
out = {}
for path in sorted(source.glob('*.pdf')):
    data = path.read_bytes()
    streams = []
    for obj in re.finditer(rb'\d+\s+\d+\s+obj\s*(.*?)\s*endobj', data, re.S):
        block = obj.group(1)
        if b'/ASCII85Decode' not in block or b'/FlateDecode' not in block:
            continue
        match = re.search(rb'stream\r?\n(.*?)endstream', block, re.S)
        if not match:
            continue
        decoded = zlib.decompress(base64.a85decode(match.group(1).strip(), adobe=True))
        # ReportLab uses literal strings in Tj; preserve literal escape sequences.
        strings = re.findall(rb'\(((?:\\.|[^\\)])*)\)\s*Tj', decoded)
        streams.append([s.decode('latin1') for s in strings])
    out[path.name] = {'sha256': hashlib.sha256(data).hexdigest(), 'text_streams': streams}
print(json.dumps(out, ensure_ascii=True, indent=2))
