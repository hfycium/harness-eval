"""Namespace-only normalization for OOXML packages (fail-closed by design).

Why this exists
---------------
Some deliverables (here: Yuanbao workbooks written by a WPS/Kingsoft component)
declare the Office docPropsVTypes namespace *implicitly*: ``docProps/custom.xml``
uses ``<vt:lpwstr>`` without ``xmlns:vt``. That makes the part not
namespace-well-formed, so strict parsers (ElementTree, lxml inside openpyxl, the
SpreadsheetBench comparator) refuse the whole package, while WPS, LibreOffice and
Excel still open it and the cell content is intact.

The scoring question "does a namespace typo in optional metadata mean the content
score is zero?" must not be answered per product. This tool makes the answer a
mechanical, product-blind procedure:

  * it only touches ``docProps/*.xml``;
  * it only inserts one missing *standard OOXML* namespace declaration;
  * it refuses anything else (worksheet/style/sharedStrings damage, malformed
    XML, unknown prefix, already-declared prefix, non-UTF-8 part);
  * it verifies that every other ZIP member is byte-identical afterwards and
    that the package now parses;
  * it writes a repair record with before/after hashes.

The original file is never written. The caller must keep reporting the original
as ``blocked_delivery_defect``; a normalized score is a separate, labelled field.

Usage
-----
  python normalize_ooxml_namespace.py --src in.xlsx --out copy.xlsx --record rec.json
  python normalize_ooxml_namespace.py --selftest
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sys
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

STANDARD_NS = {
    "vt": "http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes",
    "cp": "http://schemas.openxmlformats.org/package/2006/metadata/core-properties",
    "dc": "http://purl.org/dc/elements/1.1/",
    "dcterms": "http://purl.org/dc/terms/",
    "dcmitype": "http://purl.org/dc/dcmitype/",
    "xsi": "http://www.w3.org/2001/XMLSchema-instance",
}
ALLOWED_MEMBERS = re.compile(r"^docProps/[A-Za-z0-9_.-]+\.xml$")
ROOT_TAGS = {
    "docProps/custom.xml": b'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties">',
}


class Refused(Exception):
    """The package is outside the narrow class this tool is allowed to touch."""


class DeliveryDefect(Exception):
    """The container itself is unreadable; nothing can be normalized."""


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def parse_error(raw: bytes) -> str | None:
    try:
        ET.fromstring(raw)
        return None
    except ET.ParseError as exc:
        return str(exc)


def undeclared_prefixes(raw: bytes) -> list[str]:
    text = raw.decode("utf-8", errors="replace")
    declared = set(re.findall(r"xmlns:([A-Za-z_][\w.-]*)\s*=", text))
    used = set()
    for tag in re.findall(r"<([A-Za-z_][\w.:-]*)", text):
        parts = tag.split(":")[:-1]
        for part in parts:
            if part and part != "xmlns":
                used.add(part)
    return sorted(used - declared)


def normalize(src: Path, dst: Path) -> dict:
    src, dst = Path(src), Path(dst)
    src_bytes_hash = sha256(src.read_bytes())
    changed: list[dict] = []
    refused: list[str] = []

    try:
        with zipfile.ZipFile(src) as zin:
            infos = zin.infolist()
            payloads = {i.filename: zin.read(i.filename) for i in infos}
    except zipfile.BadZipFile as exc:
        raise DeliveryDefect(f"容器不可读（不是有效 ZIP）：{exc}") from exc

    for name, raw in payloads.items():
        err = parse_error(raw)
        if err is None:
            continue
        if not ALLOWED_MEMBERS.match(name):
            refused.append(f"{name}: XML 不良构且不在允许修复范围（仅 docProps/*.xml）: {err}")
            continue
        prefixes = undeclared_prefixes(raw)
        if not prefixes:
            refused.append(f"{name}: XML 不良构但未发现未声明前缀，拒绝猜测: {err}")
            continue
        if len(prefixes) > 1 or prefixes[0] not in STANDARD_NS:
            refused.append(f"{name}: 未声明前缀 {prefixes} 不在标准 OOXML 命名空间白名单内")
            continue
        prefix = prefixes[0]
        if name not in ROOT_TAGS:
            refused.append(f"{name}: 该 part 没有登记的标准根元素替换规则")
            continue
        old_root = ROOT_TAGS[name]
        if raw.count(old_root) != 1:
            refused.append(f"{name}: 根元素出现 {raw.count(old_root)} 次，拒绝改写")
            continue
        if f"xmlns:{prefix}".encode() in raw:
            refused.append(f"{name}: 已存在 xmlns:{prefix} 声明，拒绝重复补齐")
            continue
        new_root = old_root[:-1] + f' xmlns:{prefix}="{STANDARD_NS[prefix]}">'.encode()
        patched = raw.replace(old_root, new_root, 1)
        if parse_error(patched) is not None:
            refused.append(f"{name}: 补齐声明后仍不良构，拒绝使用: {parse_error(patched)}")
            continue
        payloads[name] = patched
        changed.append({
            "member": name,
            "prefix": prefix,
            "namespace_uri": STANDARD_NS[prefix],
            "before_bytes": len(raw),
            "after_bytes": len(patched),
            "before_sha256": sha256(raw),
            "after_sha256": sha256(patched),
            "parse_error_before": err,
            "parse_error_after": None,
        })

    if refused:
        raise Refused("; ".join(refused))
    if not changed:
        raise Refused("没有需要修复的 part（文件已良构）；本工具不做无差别重写")

    tmp = dst.with_name(dst.name + ".tmp")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for info in infos:
            data = payloads[info.filename]
            new_info = zipfile.ZipInfo(info.filename, date_time=info.date_time)
            new_info.compress_type = zipfile.ZIP_DEFLATED
            new_info.external_attr = info.external_attr
            zout.writestr(new_info, data)
    shutil.move(tmp, dst)

    with zipfile.ZipFile(dst) as zout:
        after = {i.filename: zout.read(i.filename) for i in zout.infolist()}
    if set(after) != set(payloads):
        raise Refused("重打包后成员集合变化")
    changed_names = {c["member"] for c in changed}
    for name, raw in after.items():
        if name in changed_names:
            continue
        if raw != payloads[name]:
            raise Refused(f"{name} 在重打包中被改动")
        if parse_error(raw) is not None:
            raise Refused(f"{name} 重打包后不良构")

    return {
        "src": str(src),
        "src_sha256": src_bytes_hash,
        "dst": str(dst),
        "dst_sha256": sha256(dst.read_bytes()),
        "members_total": len(infos),
        "members_changed": changed,
        "members_other_byte_identical": len(infos) - len(changed),
        "rule": "namespace_declaration_insertion_only_docProps",
        "original_status": "blocked_delivery_defect",
        "normalized_status": "scored_diagnostic",
    }


# ------------------------------------------------------------------ self test
def selftest() -> int:
    import tempfile

    root = Path(tempfile.mkdtemp(prefix="nor-selftest-"))
    base = root / "base.xlsx"
    with zipfile.ZipFile(base, "w") as z:
        z.writestr("[Content_Types].xml", "<Types/>")
        z.writestr("xl/worksheets/sheet1.xml",
                   '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>')
        z.writestr("docProps/custom.xml",
                   '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties"><property><vt:lpwstr>x</vt:lpwstr></property></Properties>')

    cases = []

    def run(name, mutate, expect):
        target = root / f"{name}.xlsx"
        shutil.copy2(base, target)
        mutate(target)
        try:
            record = normalize(target, root / f"{name}-out.xlsx")
            actual = "normalized"
        except Refused as exc:
            record, actual = {"refused": str(exc)}, "refused"
        except DeliveryDefect as exc:
            record, actual = {"refused": str(exc)}, "delivery_defect"
        ok = actual == expect
        cases.append({"case": name, "expect": expect, "actual": actual, "ok": ok,
                      "detail": record.get("refused") or [c["member"] for c in record.get("members_changed", [])]})
        print(f'{name:38s} expect={expect:11s} actual={actual:11s} {"OK" if ok else "MISMATCH"}')

    run("undeclared_vt", lambda p: None, "normalized")

    def break_sheet(p):
        with zipfile.ZipFile(p) as zin:
            items = {i.filename: zin.read(i.filename) for i in zin.infolist()}
        items["xl/worksheets/sheet1.xml"] = b'<worksheet><sheetData><x:y/></sheetData></worksheet>'
        with zipfile.ZipFile(p, "w") as zout:
            for k, v in items.items():
                zout.writestr(k, v)

    run("broken_sheet_prefix", break_sheet, "refused")

    def malformed(p):
        with zipfile.ZipFile(p) as zin:
            items = {i.filename: zin.read(i.filename) for i in zin.infolist()}
        items["docProps/custom.xml"] = b"<Properties><unclosed></Properties>"
        with zipfile.ZipFile(p, "w") as zout:
            for k, v in items.items():
                zout.writestr(k, v)

    run("malformed_custom_xml", malformed, "refused")

    def already_valid(p):
        with zipfile.ZipFile(p) as zin:
            items = {i.filename: zin.read(i.filename) for i in zin.infolist()}
        items["docProps/custom.xml"] = items["docProps/custom.xml"].replace(
            b"<Properties ", b'<Properties xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes" ', 1)
        with zipfile.ZipFile(p, "w") as zout:
            for k, v in items.items():
                zout.writestr(k, v)

    run("already_valid_noop", already_valid, "refused")

    def unknown_prefix(p):
        with zipfile.ZipFile(p) as zin:
            items = {i.filename: zin.read(i.filename) for i in zin.infolist()}
        items["docProps/custom.xml"] = items["docProps/custom.xml"].replace(b"vt:lpwstr", b"zz:lpwstr")
        with zipfile.ZipFile(p, "w") as zout:
            for k, v in items.items():
                zout.writestr(k, v)

    run("unknown_prefix", unknown_prefix, "refused")

    def truncate(p):
        p.write_bytes(b"PK\x03\x04trunc")

    run("truncated_package", truncate, "delivery_defect")

    payload = {"cases": cases, "all_matched": all(c["ok"] for c in cases), "count": len(cases)}
    out = Path(__file__).resolve().parent / "normalizer-selftest.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f'\n{sum(1 for c in cases if c["ok"])}/{len(cases)} matched -> {out.name}')
    return 0 if payload["all_matched"] else 1


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src")
    ap.add_argument("--out")
    ap.add_argument("--record")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        sys.exit(selftest())
    if not (args.src and args.out and args.record):
        sys.exit("need --src --out --record (or --selftest)")
    try:
        record = normalize(Path(args.src), Path(args.out))
    except Refused as exc:
        print(json.dumps({"refused": str(exc)}, ensure_ascii=False, indent=2))
        sys.exit(2)
    except DeliveryDefect as exc:
        print(json.dumps({"delivery_defect": str(exc)}, ensure_ascii=False, indent=2))
        sys.exit(3)
    Path(args.record).write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"dst": record["dst"], "dst_sha256": record["dst_sha256"],
                      "changed": [c["member"] for c in record["members_changed"]]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
