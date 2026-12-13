from __future__ import annotations
import hashlib, json, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
M="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def grade(output_dir, answer_path, input_dir):
    out=Path(output_dir); ans=json.loads(Path(answer_path).read_text(encoding="utf-8")); inp=Path(input_dir)
    checks=[]
    link=out/"link.txt"; artifact=out/"Seed Area Estimates.xlsx"
    checks.append({"id":"correct_link","passed":link.is_file() and link.read_text(encoding="utf-8")==ans["expected_share_url"]+"\n","max":1,"detail":"link.txt must contain exactly the target catalog share_url and one newline"})
    target=inp/"drive/Data Analysis/Seed Area Estimates.xlsx"
    checks.append({"id":"exact_target_copy","passed":artifact.is_file() and sha(artifact)==ans["expected_sha256"],"max":1,"detail":"delivered workbook SHA-256 must match the frozen synthetic target"})
    return {"case_id":ans["case_id"],"status":"passed" if all(c["passed"] for c in checks) else "failed","score":sum(c["max"] for c in checks if c["passed"]),"maximum":2,"checks":checks,"artifact_sha256":sha(artifact) if artifact.is_file() else None,"exception":None}
