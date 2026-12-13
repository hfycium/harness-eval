"""Read-only OOXML inspection of the Yuanbao original and diagnostic copy."""
import hashlib
import json
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[3]
ORIGINAL = ROOT / "runs/自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/artifacts/outputs/respondent_counts.xlsx"
REPAIRED = ROOT / "runs/复核/theagentcompany-yuanbao-format-excel-20261206/diagnostic-repaired-copy.xlsx"


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    with zipfile.ZipFile(ORIGINAL) as orig, zipfile.ZipFile(REPAIRED) as fixed:
        raw = orig.read("docProps/custom.xml")
        repaired_raw = fixed.read("docProps/custom.xml")
        try:
            ET.fromstring(raw)
            original_parse = {"status": "well_formed"}
        except ET.ParseError as exc:
            original_parse = {"status": "malformed_xml", "error": str(exc)}
        try:
            ET.fromstring(repaired_raw)
            repaired_parse = {"status": "well_formed"}
        except ET.ParseError as exc:
            repaired_parse = {"status": "malformed_xml", "error": str(exc)}
        names_a, names_b = set(orig.namelist()), set(fixed.namelist())
        changed = sorted(
            n for n in names_a | names_b
            if n not in names_a or n not in names_b or orig.read(n) != fixed.read(n)
        )
        print(json.dumps({
            "original": {"path": str(ORIGINAL.relative_to(ROOT)), "bytes": ORIGINAL.stat().st_size, "sha256": sha(ORIGINAL), "custom_xml_sha256": hashlib.sha256(raw).hexdigest(), "custom_xml_parse": original_parse},
            "diagnostic_copy": {"path": str(REPAIRED.relative_to(ROOT)), "bytes": REPAIRED.stat().st_size, "sha256": sha(REPAIRED), "custom_xml_sha256": hashlib.sha256(repaired_raw).hexdigest(), "custom_xml_parse": repaired_parse},
            "changed_ooxml_entries": changed,
            "writes_performed": False,
        }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
