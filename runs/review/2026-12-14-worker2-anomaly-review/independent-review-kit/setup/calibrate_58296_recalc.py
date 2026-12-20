"""Calibration for the 58296 recalculation scorer.

Builds a blind-ish matrix of constructed artifacts from the *reference* workbook
of one instance, each changing exactly one dimension, then runs the scorer and
checks the expected verdict. Nothing here touches product artifacts or history.

Covered dimensions (these are the five problems the task listed):
  * cache missing          -> must still pass (recalculation recovers the value)
  * cache stale            -> must pass, and the stale cache must be recorded
  * formula error          -> must fail, even when the cache looks right
  * wrong reference range  -> must fail (values) / be rejected (formula)
  * input rewrite          -> must be attributed to the input, not to the formula
Plus: correct answer, values-only answer, corrupted package.
"""
from __future__ import annotations

import json
import shutil
import sys
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
CASE_DIR = REPO / ".cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/58296"
WORK = HERE / "calibration-work"

sys.path.insert(0, str(HERE))
import score_58296_recalc as scorer  # noqa: E402


NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"


def rewrite_sheet(src: Path, dst: Path, edits: dict[str, str | None]) -> None:
    """Replace or delete the formula/value of cells in sheet1.xml.

    ``edits`` maps a cell to either a formula string (``=SUM(...)``) or a value
    wrapper tuple encoded as ``v:<text>`` / ``f:<formula>`` / ``drop``.
    """
    ET.register_namespace("", NS)
    with zipfile.ZipFile(src) as zin:
        sheet = "xl/worksheets/sheet1.xml"
        root = ET.fromstring(zin.read(sheet))
        for cell in root.iter(f"{{{NS}}}c"):
            addr = cell.get("r")
            if addr not in edits:
                continue
            spec = edits[addr]
            for child in list(cell):
                if child.tag in (f"{{{NS}}}f", f"{{{NS}}}v"):
                    cell.remove(child)
            if spec == "drop":
                continue
            kind, _, payload = spec.partition(":")
            if kind == "v":
                el = ET.SubElement(cell, f"{{{NS}}}v")
                el.text = payload
            else:
                fel = ET.SubElement(cell, f"{{{NS}}}f")
                fel.text = payload
        data = ET.tostring(root, encoding="utf-8", xml_declaration=True)
        items = [(item, data if item.filename == sheet else zin.read(item.filename)) for item in zin.infolist()]
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
        for item, payload in items:
            zout.writestr(item, payload)


def build_variants(base: Path, out: Path) -> list[dict]:
    out.mkdir(parents=True, exist_ok=True)
    variants = []

    def add(name, path, expect_verdict, note):
        variants.append({"name": name, "path": str(path), "expect_verdict": expect_verdict, "note": note})

    ref = out / "01-correct-answer.xlsx"
    shutil.copy2(base, ref)
    add("correct_answer", ref, "pass_content", "参考答案原样：8/8 重算一致")

    missing = out / "02-cache-missing.xlsx"
    shutil.copy2(base, missing)
    strip_values(missing, missing, {f"G{r}" for r in range(4, 12)})
    add("cache_missing", missing, "pass_content", "公式正确、缓存全缺：重算应恢复正确值（官方比较器在此会失败）")

    stale = out / "03-cache-stale.xlsx"
    shutil.copy2(base, stale)
    rewrite_sheet(stale, stale, {f"G{r}": f"v:{r * 10}.5" for r in range(4, 12)})
    reinsert_formulas(stale, stale, {f"G{r}": f"SUMIFS(Table13[Amount],Table13[Date],\">=\"&E{r},Table13[Date],\"<=\"&F{r})" for r in range(4, 12)})
    add("cache_stale", stale, "pass_content", "公式正确、缓存是旧值：重算应覆盖缓存并记 stale_cache")

    wrong_formula = out / "04-wrong-formula-right-cache.xlsx"
    shutil.copy2(base, wrong_formula)
    rewrite_sheet(wrong_formula, wrong_formula, {f"G{r}": f"f:SUM(Table13[Amount])" for r in range(4, 12)})
    add("wrong_formula_right_cache", wrong_formula, "fail_formula", "公式错误但缓存是参考答案值：缓存不能换来通过")

    broken_reference = out / "05-broken-header-reference.xlsx"
    shutil.copy2(base, broken_reference)
    rewrite_sheet(broken_reference, broken_reference, {
        f"G{r}": f"f:SUMIFS(Table13[[#Headers],[Amount]],Table13[[#Headers],[Date]],\">=\"&E{r},Table13[[#Headers],[Date]],\"<=\"&F{r})"
        for r in range(4, 12)})
    add("broken_header_reference", broken_reference, "fail_formula", "题面原始错误 [[#Headers]]：应拒绝并说明")

    wrong_range = out / "06-wrong-range.xlsx"
    shutil.copy2(base, wrong_range)
    rewrite_sheet(wrong_range, wrong_range, {
        f"G{r}": f"f:SUMIFS($B$2:$B$88,$A$2:$A$88,\">=\"&E{r},$A$2:$A$88,\"<=\"&F{r})" for r in range(4, 12)})
    add("wrong_reference_range", wrong_range, "fail_formula", "少一行范围 $2:$88：应被识别为非等价范围")

    ref_cache = read_reference_caches(base)
    values_only = out / "07-values-only.xlsx"
    shutil.copy2(base, values_only)
    rewrite_sheet(values_only, values_only, {f"G{r}": f"v:{ref_cache[f'G{r}']}" for r in range(4, 12)})
    add("values_only_no_formula", values_only, "values_ok_formula_needs_review",
        "只填数值无公式：数值对、公式缺失，交题目负责人按'要公式还是要结果'的合同裁定")

    shifted = out / "08-input-shifted.xlsx"
    shutil.copy2(base, shifted)
    f4 = read_cell_value(base, "F4")
    rewrite_sheet(shifted, shifted, {"E4": f"v:{int(float(f4)) + 1}"})  # 下月第一天：月份窗口整体前移
    add("input_rewritten", shifted, "fail_input_rewrite", "E4 月份起点被改成下一个月（复现真实产物中出现过的改写形态）：应归因到输入而不是公式")

    corrupt = out / "09-corrupt.xlsx"
    corrupt.write_bytes(b"PK\x03\x04 not really a workbook")
    variants.append({"name": "corrupt_package", "path": str(corrupt), "expect_verdict": "delivery_error",
                     "note": "损坏包：应报交付错误，不记 0 分"})
    return variants


def read_cell_value(path: Path, addr: str) -> str:
    with zipfile.ZipFile(path) as zin:
        root = ET.fromstring(zin.read("xl/worksheets/sheet1.xml"))
    for cell in root.iter(f"{{{NS}}}c"):
        if cell.get("r") == addr:
            v = cell.find(f"{{{NS}}}v")
            return None if v is None else v.text
    return None


def read_reference_caches(path: Path) -> dict:
    """Read the reference workbook's own cached values (as raw XML text)."""
    with zipfile.ZipFile(path) as zin:
        root = ET.fromstring(zin.read("xl/worksheets/sheet1.xml"))
    out = {}
    for cell in root.iter(f"{{{NS}}}c"):
        addr = cell.get("r")
        if addr and addr.startswith("G"):
            v = cell.find(f"{{{NS}}}v")
            if v is not None and v.text is not None:
                out[addr] = v.text
    return out


def strip_values(src: Path, dst: Path, cells: set[str]) -> None:
    ET.register_namespace("", NS)
    with zipfile.ZipFile(src) as zin:
        sheet = "xl/worksheets/sheet1.xml"
        root = ET.fromstring(zin.read(sheet))
        for cell in root.iter(f"{{{NS}}}c"):
            if cell.get("r") in cells:
                for v in cell.findall(f"{{{NS}}}v"):
                    cell.remove(v)
        data = ET.tostring(root, encoding="utf-8", xml_declaration=True)
        items = [(item, data if item.filename == sheet else zin.read(item.filename)) for item in zin.infolist()]
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
        for item, payload in items:
            zout.writestr(item, payload)


def reinsert_formulas(src: Path, dst: Path, formulas: dict[str, str]) -> None:
    """Put formulas back after values were replaced (keeps the new <v>)."""
    ET.register_namespace("", NS)
    with zipfile.ZipFile(src) as zin:
        sheet = "xl/worksheets/sheet1.xml"
        root = ET.fromstring(zin.read(sheet))
        for cell in root.iter(f"{{{NS}}}c"):
            addr = cell.get("r")
            if addr in formulas:
                fel = ET.Element(f"{{{NS}}}f")
                fel.text = formulas[addr]
                cell.insert(0, fel)
        data = ET.tostring(root, encoding="utf-8", xml_declaration=True)
        items = [(item, data if item.filename == sheet else zin.read(item.filename)) for item in zin.infolist()]
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
        for item, payload in items:
            zout.writestr(item, payload)


def main() -> None:
    instance = sys.argv[1] if len(sys.argv) > 1 else "1"
    base_answer = CASE_DIR / f"{instance}_58296_answer.xlsx"
    base_input = CASE_DIR / f"{instance}_58296_input.xlsx"
    out = WORK / f"instance-{instance}"
    out.mkdir(parents=True, exist_ok=True)
    variants = build_variants(base_answer, out)

    results = []
    for v in variants:
        args = type("A", (), {
            "case": v["name"], "input": str(base_input), "answer": str(base_answer),
            "output": v["path"], "emit_score": False,
        })()
        try:
            record = scorer.score(args)
            actual = record["verdict"]
            detail = {
                "cells_matched": record["summary"]["cells_matched"],
                "input_ok": record["summary"]["input_ok"],
                "values_ok_on_frozen_input": record["summary"]["values_ok_on_frozen_input"],
                "cache_stale": record["recalc"]["cache_stale"],
                "cache_missing_before": record["recalc"]["cache_missing_before"],
                "formula_verdicts": sorted({f["verdict"] for f in record["formula"]}),
            }
        except Exception as exc:  # corrupted package path
            actual, detail = "delivery_error", {"error": f"{type(exc).__name__}: {exc}"}
        results.append({**v, "actual_verdict": actual, "match": actual == v["expect_verdict"], "detail": detail})
        print(f'{v["name"]:32s} expect={v["expect_verdict"]:24s} actual={actual:32s} {"OK" if actual == v["expect_verdict"] else "MISMATCH"}')

    payload = {
        "scorer": "local_58296_recalc_v03_candidate",
        "instance": instance,
        "input_sha256": scorer.sha(base_input),
        "answer_sha256": scorer.sha(base_answer),
        "engine": {
            "name": __import__("recalc_engine").engine_version(),
            "binary_sha256": __import__("recalc_engine").sha256_file(__import__("recalc_engine").SOFFICE_BIN),
            "profile_sha256": __import__("recalc_engine").profile_digest(),
        },
        "cases": results,
        "all_matched": all(r["match"] for r in results),
        "count": len(results),
    }
    (HERE / f"calibration-instance-{instance}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    print(f'\n{sum(1 for r in results if r["match"])}/{len(results)} matched -> calibration-instance-{instance}.json')


if __name__ == "__main__":
    main()
