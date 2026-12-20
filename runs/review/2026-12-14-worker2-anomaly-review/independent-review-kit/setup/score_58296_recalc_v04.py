"""SpreadsheetBench 58296 — recalculation-based local scorer (candidate v0.3).

What this scorer does that the official comparator does not
----------------------------------------------------------
The upstream evaluator (commit e2758ac0) reads cached values with
``openpyxl(data_only=True)`` and never recalculates. On this task that means:

* a correct formula without a stored cache is indistinguishable from an error
  (cache missing -> comparison against the reference fails),
* a correct formula with a stale cache is scored on the stale number,
* a wrong formula with a hand-edited cache can look correct.

This scorer recalculates in a pinned engine (see ``recalc_engine.py``) and
separates five questions that the single comparison value conflates:

  1. delivery     - is the workbook readable and does it contain the sheet?
  2. input        - are the input cells the formula depends on still intact?
  3. formula      - do G4:G11 carry a formula whose references cover Table13
                    Date/Amount for the whole data body (structured or absolute)?
  4. values       - do the recalculated values equal the reference values?
  5. attribution  - when values differ, is it the formula or the input?
                    (recalc the artifact's formulas on the frozen input)

Output is a JSON record with ``score=null`` unless ``--emit-score`` is passed;
this remains a local supplemental scorer and never writes an official score.

Usage
-----
  python score_58296_recalc.py --case tc1 \
      --input  <frozen input.xlsx> --answer <reference.xlsx> \
      --output <artifact.xlsx> --out <record.json>
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import tempfile
import uuid
import zipfile
import subprocess
from decimal import Decimal
from pathlib import Path
import xml.etree.ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parent))
import recalc_engine  # noqa: E402

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
SCORE_CELLS = [f"G{r}" for r in range(4, 12)]
INPUT_CELLS = (
    [f"{col}{r}" for col in ("A", "B") for r in range(1, 90)]
    + [f"{col}{r}" for col in ("E", "F") for r in range(4, 12)]
)
TABLE_EXPECT = {"name": "Table13", "ref": "A1:B89", "columns": ["Date", "Amount"]}
TOL = 1e-6  # reference values are compared at 2 decimals by the official evaluator
SCORER_VERSION = "local_58296_recalc_v04_candidate"


def failure_record(args, *, verdict: str, phase: str, path: Path, exc: Exception) -> dict:
    """Return an explicit delivery/evaluation failure without masking its cause."""
    def file_hash(p: Path) -> str | None:
        try:
            return sha(p) if p.is_file() else None
        except OSError:
            return None

    try:
        engine = {
            "name": recalc_engine.engine_version(),
            "binary_sha256": recalc_engine.sha256_file(recalc_engine.SOFFICE_BIN),
            "profile_sha256": recalc_engine.profile_digest(),
        }
    except (OSError, RuntimeError):
        engine = {"name": None, "binary_sha256": None,
                  "profile_sha256": recalc_engine.profile_digest()}
    return {
        "case": args.case,
        "scorer": SCORER_VERSION,
        "official_score": None,
        "hashes": {
            "input_sha256": file_hash(Path(args.input)),
            "answer_sha256": file_hash(Path(args.answer)),
            "output_sha256": file_hash(Path(args.output)),
        },
        "engine": engine,
        "verdict": verdict,
        "reason": f"{phase} failed: {type(exc).__name__}: {exc}",
        "failure": {"phase": phase, "path": str(path),
                    "exception_type": type(exc).__name__, "message": str(exc)},
        "score": None,
    }


def sha(path: Path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def load_cells(path: Path) -> tuple[dict, list[dict], str]:
    """Return {ref: {formula, value, type}}, table defs and the sheet-name used."""
    with zipfile.ZipFile(path) as z:
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        sheets = [s.get("name") for s in wb.find("m:sheets", NS)]
        sheet_xml = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
        cells = {}
        for c in sheet_xml.iter(f"{{{NS['m']}}}c"):
            if not c.get("r"):
                continue
            f = c.find("m:f", NS)
            v = c.find("m:v", NS)
            t = c.find("m:is/m:t", NS)
            cells[c.get("r")] = {
                "str": None if t is None else t.text,
                "formula": None if f is None else (f.text or ""),
                "shared": {} if f is None else {k: val for k, val in f.attrib.items()},
                "value": None if v is None else v.text,
                "type": c.get("t"),
            }
        tables = []
        for name in z.namelist():
            if re.fullmatch(r"xl/tables/table\d+\.xml", name):
                t = ET.fromstring(z.read(name))
                tables.append({
                    "name": t.get("name"),
                    "displayName": t.get("displayName"),
                    "ref": t.get("ref"),
                    "columns": [col.get("name") for col in t.findall("m:tableColumns/m:tableColumn", NS)],
                })
    return cells, tables, sheets


def as_number(value):
    if value is None:
        return None
    try:
        return float(Decimal(str(value)))
    except Exception:
        return None


def numeric_equal(a, b) -> bool:
    na, nb = as_number(a), as_number(b)
    if na is None or nb is None:
        return na is None and nb is None
    return abs(na - nb) <= TOL


def classify_formula(formula: str | None, row: int, tables: list[dict]) -> dict:
    """Judge whether the formula reads Table13 Date/Amount over the data body."""
    if not formula:
        return {"verdict": "missing_formula", "detail": "G 列无公式，只有值或为空"}
    text = re.sub(r"\s+", "", formula).upper()
    table = next((t for t in tables if (t["name"] or "").upper() == "TABLE13"), None)
    table_ok = bool(table) and table.get("ref") == TABLE_EXPECT["ref"] and table.get("columns") == TABLE_EXPECT["columns"]

    structured = f"SUMIFS(TABLE13[AMOUNT],TABLE13[DATE],\">=\"&E{row},TABLE13[DATE],\"<=\"&F{row})".upper()
    absolute_variants = {
        f"SUMIFS($B$2:$B$89,$A$2:$A$89,\">=\"&E{row},$A$2:$A$89,\"<=\"&F{row})".upper(),
        f"SUMIFS(B2:B89,A2:A89,\">=\"&E{row},A2:A89,\"<=\"&F{row})".upper(),
        f"SUMIFS($B$2:$B$89,$A$2:$A$89,\">=\"&E{row},$A$2:$A$89,\"<=\"&F{row},)".upper(),
    }
    if text == structured:
        return {"verdict": "accepted_structured" if table_ok else "rejected_table_metadata",
                "detail": "结构化引用；表格元数据" + ("匹配" if table_ok else "不匹配 Table13 A1:B89 Date/Amount")}
    if text in absolute_variants:
        return {"verdict": "accepted_absolute_equivalent" if table_ok else "rejected_table_metadata",
                "detail": "等价绝对区域引用 $A$2:$A$89/$B$2:$B$89，覆盖同一数据体；表格元数据" + ("匹配" if table_ok else "不匹配")}
    if "#HEADERS" in text:
        return {"verdict": "rejected_broken_reference", "detail": "[[#Headers]] 指向表头文本，不是数据体；这是题面要求修正的原始错误"}
    if not text.startswith("SUMIFS("):
        return {"verdict": "rejected_wrong_function", "detail": f"不是 SUMIFS 汇总：{formula}"}
    ranges = re.findall(r"(\$?[A-Z]{1,3}\$?[0-9]+:\$?[A-Z]{1,3}\$?[0-9]+)", text)
    if ranges:
        return {"verdict": "rejected_range_mismatch",
                "detail": f"SUMIFS 引用范围 {ranges} 未覆盖 Table13 数据体 A2:B89（或列不匹配 Date/Amount）"}
    return {"verdict": "unrecognized_requires_review", "detail": f"未识别的公式形态：{formula}"}


def resolve_shared(cells: dict) -> dict:
    """Expand shared formulas so dependents can be compared as text."""
    masters = {}
    for addr, cell in cells.items():
        f = cell.get("formula")
        if f and cell.get("shared", {}).get("t") == "shared" and cell.get("shared", {}).get("ref"):
            masters[cell["shared"].get("si")] = (addr, f)
    for addr, cell in cells.items():
        f = cell.get("formula")
        shared = cell.get("shared", {})
        if f or shared.get("t") != "shared":
            continue
        master = masters.get(shared.get("si"))
        if not master or not master[1]:
            cells[addr]["formula"] = None
            cells[addr]["shared_unresolved"] = True
            continue
        m_addr, m_text = master
        dr = int(re.sub(r"\D", "", addr)) - int(re.sub(r"\D", "", m_addr))
        dc = col_index(addr) - col_index(m_addr)
        cells[addr]["formula"] = shift_formula(m_text, dr, dc)
    return cells


def col_index(addr: str) -> int:
    m = re.match(r"[A-Z]+", (addr or "").upper())
    if not m:
        raise ValueError(f"not a cell address: {addr!r}")
    letters = m.group(0)
    n = 0
    for ch in letters:
        n = n * 26 + (ord(ch) - 64)
    return n


def shift_formula(formula: str, dr: int, dc: int) -> str:
    """Shift relative A1 references in a shared-formula master text."""
    pattern = re.compile(r"(?<![A-Za-z0-9_.])(\$?)([A-Z]{1,3})(\$?)([1-9][0-9]*)(?![0-9A-Za-z_(])")

    def repl(match: re.Match) -> str:
        col_abs, letters, row_abs, digits = match.groups()
        new_letters = letters if col_abs else index_to_col(col_index(letters) + dc)
        new_digits = digits if row_abs else str(int(digits) + dr)
        return f"{col_abs}{new_letters}{row_abs}{new_digits}"

    return pattern.sub(repl, formula)


def index_to_col(n: int) -> str:
    s = ""
    while n > 0:
        n, rem = divmod(n - 1, 26)
        s = chr(65 + rem) + s
    return s or "A"


def input_integrity(artifact: dict, frozen: dict) -> dict:
    """Classify differences between the artifact and the frozen input.

    Materiality is decided on *data* cells the SUMIFS actually aggregates:
    the table header row is not data (the fixture stores 0/1 there, several
    products replaced it with the column names), and a formula without a cached
    value is a cache problem, not a data change. Whether a material difference
    changed the graded answer is decided later by the counterfactual recalc.
    """
    material, structural, cosmetic, header = [], [], [], []
    for cell in INPUT_CELLS:
        a, f = artifact.get(cell, {}), frozen.get(cell, {})
        row = int(re.sub(r"\D", "", cell))
        if row == 1 and col_index(cell) <= 2:
            if a.get("value") != f.get("value") or a.get("str") != f.get("str"):
                header.append({"cell": cell, "kind": "table_header_cell_changed",
                               "artifact": a.get("value"), "frozen": f.get("value")})
            continue
        af, ff = a.get("formula"), f.get("formula")
        if af and ff:
            if re.sub(r"\s+", "", af).upper() != re.sub(r"\s+", "", ff).upper():
                structural.append({"cell": cell, "kind": "formula_text_differs",
                                   "artifact_formula": af, "frozen_formula": ff})
            elif not numeric_equal(a.get("value"), f.get("value")) and a.get("value") is not None and f.get("value") is not None:
                # same formula, different cached value -> stale cache rather than data change
                cosmetic.append({"cell": cell, "kind": "stale_cached_value", "artifact": a.get("value"), "frozen": f.get("value")})
            continue
        if af and not ff:
            structural.append({"cell": cell, "kind": "formula_replaces_value",
                               "artifact_formula": af, "frozen": f.get("value")})
            continue
        if not af and ff:
            structural.append({"cell": cell, "kind": "value_replaces_formula",
                               "artifact": a.get("value"), "frozen_formula": ff})
            continue
        if a.get("value") == f.get("value"):
            continue
        if numeric_equal(a.get("value"), f.get("value")):
            cosmetic.append({"cell": cell, "kind": "float_serialization_only",
                             "artifact": a.get("value"), "frozen": f.get("value")})
            continue
        material.append({"cell": cell, "kind": "value_changed",
                         "artifact": a.get("value"), "frozen": f.get("value")})
    return {"ok": not material, "material_differences": material,
            "structural_differences": structural, "cosmetic_differences": cosmetic,
            "header_cell_differences": header}


def substitute_formulas(frozen_path: Path, formulas: dict[str, str], dest: Path) -> None:
    """Write the artifact's G4:G11 formulas onto a copy of the frozen input."""
    import openpyxl

    wb = openpyxl.load_workbook(frozen_path)
    ws = wb.worksheets[0]
    for addr, formula in formulas.items():
        if formula:
            ws[addr] = "=" + formula.lstrip("=")
    wb.save(dest)


def values_from(path: Path) -> dict:
    import openpyxl

    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb.worksheets[0]
    return {c: ws[c].value for c in SCORE_CELLS}


def score(args) -> dict:
    artifact_path = Path(args.output).resolve()
    input_path = Path(args.input).resolve()
    answer_path = Path(args.answer).resolve()

    try:
        artifact, art_tables, art_sheets = load_cells(artifact_path)
    except (zipfile.BadZipFile, zipfile.LargeZipFile, KeyError, ET.ParseError, OSError) as exc:
        return failure_record(args, verdict="delivery_error", phase="artifact_package_read",
                              path=artifact_path, exc=exc)
    try:
        frozen, frozen_tables, _ = load_cells(input_path)
    except (zipfile.BadZipFile, zipfile.LargeZipFile, KeyError, ET.ParseError, OSError) as exc:
        return failure_record(args, verdict="evaluation_error", phase="frozen_input_read",
                              path=input_path, exc=exc)
    try:
        reference, ref_tables, _ = load_cells(answer_path)
    except (zipfile.BadZipFile, zipfile.LargeZipFile, KeyError, ET.ParseError, OSError) as exc:
        return failure_record(args, verdict="evaluation_error", phase="reference_answer_read",
                              path=answer_path, exc=exc)
    artifact, frozen, reference = resolve_shared(artifact), resolve_shared(frozen), resolve_shared(reference)

    record: dict = {
        "case": args.case,
        "scorer": SCORER_VERSION,
        "official_score": None,
        "hashes": {
            "input_sha256": sha(input_path),
            "answer_sha256": sha(answer_path),
            "output_sha256": sha(artifact_path),
        },
        "engine": {
            "name": None,
            "binary_sha256": None,
            "profile_sha256": recalc_engine.profile_digest(),
            "mode": "full_recalc_on_load",
        },
    }
    try:
        record["engine"]["name"] = recalc_engine.engine_version()
        record["engine"]["binary_sha256"] = recalc_engine.sha256_file(recalc_engine.SOFFICE_BIN)
    except (OSError, RuntimeError, subprocess.SubprocessError):
        # Continue into the guarded recalculation path so the caller receives
        # a structured evaluation_error record if the engine is unavailable.
        pass

    record["delivery"] = {
        "readable": True,
        "sheets": art_sheets,
        "tables": art_tables,
        "table_metadata_expected": TABLE_EXPECT,
        "table_metadata_matches": any(
            (t.get("name") or "").upper() == TABLE_EXPECT["name"].upper()
            and t.get("ref") == TABLE_EXPECT["ref"]
            and t.get("columns") == TABLE_EXPECT["columns"]
            for t in art_tables),
    }

    record["input"] = input_integrity(artifact, frozen)

    record["formula"] = [{
        "cell": cell,
        "formula": artifact.get(cell, {}).get("formula"),
        **classify_formula(artifact.get(cell, {}).get("formula"), int(cell[1:]), art_tables),
    } for cell in SCORE_CELLS]

    if True:  # persistent scratch dir; see recalc_engine.recalc for the reason
        recalc_engine.WORK_ROOT.mkdir(parents=True, exist_ok=True)
        tmp_path = recalc_engine.WORK_ROOT / f"s58296-{uuid.uuid4().hex[:8]}"
        tmp_path.mkdir(parents=True, exist_ok=True)
        try:
            recalc_engine.ensure_profile()
            recalc_meta = recalc_engine.recalc(artifact_path, tmp_path / "artifact-recalc.xlsx")
            recalc_values = values_from(tmp_path / "artifact-recalc.xlsx")

            formulas = {c: artifact.get(c, {}).get("formula") for c in SCORE_CELLS}
            if any(formulas.values()):
                sub = tmp_path / "frozen-with-artifact-formulas.xlsx"
                substitute_formulas(input_path, formulas, sub)
                sub_meta = recalc_engine.recalc(sub, tmp_path / "frozen-recalc.xlsx")
                frozen_values = values_from(tmp_path / "frozen-recalc.xlsx")
            else:
                sub_meta, frozen_values = None, None
        except (OSError, RuntimeError, AssertionError, KeyError, zipfile.BadZipFile,
                zipfile.LargeZipFile, ET.ParseError, subprocess.SubprocessError) as exc:
            return failure_record(args, verdict="evaluation_error", phase="recalculation",
                                  path=artifact_path, exc=exc)

    ref_values = {c: reference.get(c, {}).get("value") for c in SCORE_CELLS}
    artifact_cached = {c: artifact.get(c, {}).get("value") for c in SCORE_CELLS}

    record["recalc"] = {
        "engine_record": recalc_meta,
        "artifact_values": recalc_values,
        "artifact_cached_values": artifact_cached,
        "frozen_input_values": frozen_values,
        "reference_values": ref_values,
        "match_on_artifact": {c: numeric_equal(recalc_values[c], ref_values[c]) for c in SCORE_CELLS},
        "match_on_frozen_input": None if frozen_values is None else {
            c: numeric_equal(frozen_values[c], ref_values[c]) for c in SCORE_CELLS},
        "cache_missing_before": [c for c in SCORE_CELLS if artifact_cached.get(c) is None],
        "cache_stale": [c for c in SCORE_CELLS if artifact_cached.get(c) is not None
                        and not numeric_equal(artifact_cached.get(c), recalc_values.get(c))],
        "frozen_input_record": sub_meta,
    }

    record["recalc"].pop("frozen_input_record", None)
    values_ok = all(record["recalc"]["match_on_artifact"].values())
    frozen_ok = None if frozen_values is None else all(record["recalc"]["match_on_frozen_input"].values())
    formula_ok = all(f["verdict"].startswith("accepted") for f in record["formula"])

    if not formula_ok and not values_ok:
        verdict = "fail_formula"
        reason = "G4:G11 未使用可接受公式形态，且重算值不符"
    elif not formula_ok and values_ok:
        verdict = "values_ok_formula_needs_review"
        reason = "重算值符合参考，但公式形态不在已校准接受集合内，需人工裁定"
    elif values_ok and record["input"]["ok"]:
        verdict = "pass_content"
        reason = "重算值与参考答案 8/8 一致；输入完整；公式形态可接受"
    elif values_ok and not record["input"]["ok"]:
        verdict = "pass_content_with_input_side_effect"
        reason = "重算值与参考答案 8/8 一致；但目标区外的输入单元格被改写，已逐格记录，需按题目合同裁定是否影响交付"
    elif frozen_ok:
        verdict = "fail_input_rewrite"
        reason = "产物自身数据上的重算值不符；把同一公式放到冻结输入上重算后符合参考 -> 数值差异来自输入被改写，不是公式语义错误"
    else:
        verdict = "fail_values"
        reason = "重算值与参考答案不一致，且在冻结输入上仍不一致"

    record["verdict"] = verdict
    record["reason"] = reason
    record["summary"] = {
        "values_ok": values_ok,
        "formula_ok": formula_ok,
        "input_ok": record["input"]["ok"],
        "values_ok_on_frozen_input": frozen_ok,
        "cells_matched": sum(1 for c in SCORE_CELLS if record["recalc"]["match_on_artifact"][c]),
        "cells_total": len(SCORE_CELLS),
        "explanation_text": "unknown_not_machine_checkable",
    }
    record["score"] = None if not args.emit_score else (8 if values_ok and formula_ok and record["input"]["ok"] else 0)
    record["limits"] = [
        "仅覆盖 G4:G11 的公式语义与重算值；不评价题面要求的文字解释。",
        "公式分类只接受结构化 Table13[Date]/[Amount] 与覆盖 A2:B89 的绝对/相对区域两种形态；其他等价写法需人工裁定。",
        "重算引擎为 LibreOffice 25.8.7.3；与 Excel 在极少数函数/浮点边界可能不同，本批已用参考答案缓存交叉校验。",
        "输入完整性只检查公式实际引用的单元格（A1:B89、E4:F11），不覆盖整本工作簿。",
    ]
    return record


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--case", required=True)
    ap.add_argument("--input", required=True)
    ap.add_argument("--answer", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--emit-score", action="store_true")
    args = ap.parse_args()
    try:
        record = score(args)
    except Exception as exc:
        # Keep unexpected scorer defects visible as evaluation failures rather
        # than emitting a content verdict or silently attributing them to input.
        record = failure_record(args, verdict="evaluation_error", phase="scorer_unhandled",
                                path=Path(args.output), exc=exc)
    Path(args.out).write_text(json.dumps(record, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    summary = {"case": record["case"], "verdict": record["verdict"]}
    if "summary" in record:
        summary.update({"cells": f'{record["summary"]["cells_matched"]}/8',
                        "frozen_input_ok": record["summary"]["values_ok_on_frozen_input"],
                        "input_ok": record["summary"]["input_ok"]})
    elif "failure" in record:
        summary["failure"] = record["failure"]
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
