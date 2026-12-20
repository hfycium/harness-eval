"""Scan OOXML packages (xlsx/docx/pptx) for XML parts that are not namespace-well-formed.

Purpose: decide whether the ``docProps/custom.xml`` unbound ``vt`` prefix seen in
Yuanbao deliverables is product-specific, task-specific, or a shared class that a
scoring rule must treat uniformly.

Read-only. Never modifies the scanned files. Emits a JSON report.

Usage:
  python scan_ooxml_defects.py --out report.json <path> [<path> ...]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

OOXML_SUFFIXES = {".xlsx", ".xlsm", ".docx", ".pptx"}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def undeclared_prefixes(raw: bytes) -> list[str]:
    """Return prefixes used in start tags whose xmlns declaration is missing.

    ElementTree reports only the first failure and drops the prefix name, so we
    parse the declarations ourselves to name the offending prefix.
    """
    text = raw.decode("utf-8", errors="replace")
    declared = set(re.findall(r"xmlns:([A-Za-z_][\w.-]*)\s*=", text))
    used = set()
    for tag in re.findall(r"<([A-Za-z_][\w.:-]*)", text):
        for part in tag.split(":")[:-1]:
            if part and part not in ("xmlns",):
                used.add(part)
    return sorted(used - declared)


def scan_zip(path: Path) -> dict:
    result = {
        "path": str(path),
        "sha256": sha256(path),
        "size": path.stat().st_size,
        "package": "zip_ok",
        "xml_error_parts": [],
        "undeclared_prefix_parts": {},
    }
    try:
        with zipfile.ZipFile(path) as zf:
            for info in zf.infolist():
                if not info.filename.endswith((".xml", ".rels")):
                    continue
                raw = zf.read(info.filename)
                try:
                    ET.fromstring(raw)
                except ET.ParseError as exc:
                    result["xml_error_parts"].append({"member": info.filename, "error": str(exc)})
                    prefixes = undeclared_prefixes(raw)
                    if prefixes:
                        result["undeclared_prefix_parts"][info.filename] = prefixes
    except zipfile.BadZipFile as exc:
        result["package"] = f"bad_zip: {exc}"
    result["ok"] = result["package"] == "zip_ok" and not result["xml_error_parts"]
    return result


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("paths", nargs="+")
    ap.add_argument("--out", required=True)
    ap.add_argument("--label", default="")
    args = ap.parse_args()

    targets: list[Path] = []
    for raw in args.paths:
        p = Path(raw)
        if p.is_dir():
            targets.extend(sorted(q for q in p.rglob("*") if q.suffix.lower() in OOXML_SUFFIXES))
        elif p.suffix.lower() in OOXML_SUFFIXES:
            targets.append(p)

    records = [scan_zip(p) for p in targets]
    payload = {
        "label": args.label,
        "scanned": len(records),
        "with_xml_errors": sum(1 for r in records if r["xml_error_parts"]),
        "with_undeclared_prefix": sum(1 for r in records if r["undeclared_prefix_parts"]),
        "records": records,
    }
    Path(args.out).write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: payload[k] for k in ("label", "scanned", "with_xml_errors", "with_undeclared_prefix")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
