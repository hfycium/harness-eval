"""Build a diagnostic copy of the Yuanbao workbook.

Only change: add the missing ``xmlns:vt`` declaration on the root element of
``docProps/custom.xml``. Every other ZIP member is copied byte-for-byte, in the
original order, with its original compress type and metadata. The original file
is opened read-only and is never written to.

Writes ``diagnostic-copy.xlsx`` plus ``repair-record.json`` in this directory.
"""
from __future__ import annotations

import hashlib
import json
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
ORIGINAL = ROOT / "runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao/respondent_counts.xlsx"
COPY = HERE / "diagnostic-copy.xlsx"
RECORD = HERE / "repair-record.json"

EXPECTED_ORIGINAL_SHA256 = "5c519a7af39e5de7cea6f292802016d3cabd848da7d79d171795d64669cd8f57"
TARGET_MEMBER = "docProps/custom.xml"
VT_NS = "http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"
OLD_ROOT = b'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties">'
NEW_ROOT = (b'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties"'
            b' xmlns:vt="' + VT_NS.encode() + b'">')


def sha_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha_file(path: Path) -> str:
    return sha_bytes(path.read_bytes())


def parse_state(raw: bytes) -> dict:
    try:
        ET.fromstring(raw)
        return {"status": "well_formed", "error": None}
    except ET.ParseError as exc:
        return {"status": "malformed_xml", "error": str(exc)}


def patch_custom_xml(raw: bytes) -> bytes:
    if raw.count(OLD_ROOT) != 1:
        raise SystemExit(f"expected exactly one unpatched root element, found {raw.count(OLD_ROOT)}")
    if b"xmlns:vt" in raw:
        raise SystemExit("custom.xml already declares xmlns:vt; refusing to double-patch")
    return raw.replace(OLD_ROOT, NEW_ROOT, 1)


def main() -> None:
    original_sha_before = sha_file(ORIGINAL)
    if original_sha_before != EXPECTED_ORIGINAL_SHA256:
        raise SystemExit(f"original sha256 mismatch: {original_sha_before}; stopping without repair")

    with zipfile.ZipFile(ORIGINAL) as zin:
        infos = zin.infolist()
        originals = {info.filename: zin.read(info.filename) for info in infos}
        original_crc = {info.filename: info.CRC for info in infos}

    raw_custom = originals[TARGET_MEMBER]
    patched_custom = patch_custom_xml(raw_custom)

    with zipfile.ZipFile(COPY, "w") as zout:
        for info in infos:
            data = patched_custom if info.filename == TARGET_MEMBER else originals[info.filename]
            new_info = zipfile.ZipInfo(info.filename, date_time=info.date_time)
            new_info.compress_type = info.compress_type
            new_info.external_attr = info.external_attr
            new_info.internal_attr = info.internal_attr
            new_info.create_system = info.create_system
            new_info.comment = info.comment
            new_info.extra = info.extra
            zout.writestr(new_info, data)

    with zipfile.ZipFile(COPY) as zout:
        copy_names = zout.namelist()
        copy_bytes = {name: zout.read(name) for name in copy_names}

    original_sha_after = sha_file(ORIGINAL)

    changed_members = sorted(
        name for name in set(originals) | set(copy_names)
        if name not in originals or name not in copy_bytes or originals[name] != copy_bytes[name]
    )

    record = {
        "status": "diagnostic_repair_only_not_a_product_score",
        "diagnostic_copy_generated": COPY.is_file(),
        "original": {
            "path": ORIGINAL.relative_to(ROOT).as_posix(),
            "bytes": ORIGINAL.stat().st_size,
            "sha256_before": original_sha_before,
            "sha256_after": original_sha_after,
            "unchanged": original_sha_before == original_sha_after,
            "expected_sha256": EXPECTED_ORIGINAL_SHA256,
            "matches_expected": original_sha_before == EXPECTED_ORIGINAL_SHA256,
            "custom_xml_sha256": sha_bytes(raw_custom),
            "custom_xml_bytes": len(raw_custom),
            "custom_xml_parse": parse_state(raw_custom),
        },
        "diagnostic_copy": {
            "path": COPY.relative_to(ROOT).as_posix(),
            "bytes": COPY.stat().st_size,
            "sha256": sha_file(COPY),
            "custom_xml_sha256": sha_bytes(copy_bytes[TARGET_MEMBER]),
            "custom_xml_bytes": len(copy_bytes[TARGET_MEMBER]),
            "custom_xml_parse": parse_state(copy_bytes[TARGET_MEMBER]),
        },
        "patch": {
            "member": TARGET_MEMBER,
            "change": "added missing namespace declaration on the root element only",
            "added_declaration": f'xmlns:vt="{VT_NS}"',
            "bytes_added": len(patched_custom) - len(raw_custom),
            "prefix_uses_in_patched_xml": patched_custom.count(b"<vt:"),
        },
        "zip_members": {
            "original_count": len(originals),
            "copy_count": len(copy_names),
            "same_order": [info.filename for info in infos] == copy_names,
            "changed_members": changed_members,
            "changed_member_count": len(changed_members),
            "per_member": [
                {
                    "name": name,
                    "original_bytes": len(originals.get(name, b"")),
                    "copy_bytes": len(copy_bytes.get(name, b"")),
                    "original_sha256": sha_bytes(originals[name]) if name in originals else None,
                    "copy_sha256": sha_bytes(copy_bytes[name]) if name in copy_bytes else None,
                    "identical": originals.get(name) == copy_bytes.get(name),
                }
                for name in (info.filename for info in infos)
            ],
        },
        "writes_performed": ["diagnostic-copy.xlsx (new file)", "repair-record.json (new file)"],
        "original_written": False,
    }
    record["zip_members"]["original_crc32"] = original_crc
    RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(record, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
