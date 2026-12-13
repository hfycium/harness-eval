"""Static diagnostic calibration candidate for SpreadsheetBench 58296.

This is NOT an approved scorer. It deliberately never simulates Excel formula
calculation. It exercises formula/cache diagnostics against temporary copies
and reports recalculation as blocked until a fixed engine is operational.
"""
from __future__ import annotations

import hashlib
import json
import re
import tempfile
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[3]
CAL = ROOT / "runs/review/spreadsheetbench-58296-local-calibration-20261211"
DATA = ROOT / ".cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/58296"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def sheet_xml(z: zipfile.ZipFile) -> tuple[str, str]:
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    sheet = next(s for s in wb.findall("m:sheets/m:sheet", NS) if s.get("name") == "Sheet1")
    rid = sheet.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
    rel = next(r for r in rels if r.get("Id") == rid)
    target = rel.get("Target", "")
    target = target.lstrip("/") if target.startswith("/") else "xl/" + target
    return target, z.read(target).decode("utf-8")


def read_cells(path: Path) -> dict[str, dict[str, str | None]]:
    with zipfile.ZipFile(path) as z:
        _, raw = sheet_xml(z)
    root = ET.fromstring(raw)
    cells: dict[str, dict[str, str | None]] = {}
    for cell in root.findall(".//m:sheetData/m:row/m:c", NS):
        formula = cell.find("m:f", NS)
        value = cell.find("m:v", NS)
        cells[cell.get("r", "")] = {
            "formula": None if formula is None else (formula.text or ""),
            "value": None if value is None else value.text,
            "type": cell.get("t", "n"),
        }
    return cells


def formula_class(formula: str | None, row: int) -> str:
    if formula is None or not formula.strip():
        return "missing_formula"
    s = re.sub(r"\s+", "", formula.lstrip("=")).upper()
    structured = f'SUMIFS(TABLE13[AMOUNT],TABLE13[DATE],">="&E{row},TABLE13[DATE],"<="&F{row})'
    absolute = f'SUMIFS($B$2:$B$89,$A$2:$A$89,">="&E{row},$A$2:$A$89,"<="&F{row})'
    if s in (structured, absolute):
        return "accepted_formula_pattern"
    return "incorrect_or_unsupported_formula"


def mutate(source: Path, dest: Path, mode: str, reference_cache: str | None = None) -> None:
    """Mutate only a temp copy of an existing answer workbook."""
    with zipfile.ZipFile(source) as src, zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as out:
        for info in src.infolist():
            blob = src.read(info.filename)
            if info.filename == "xl/worksheets/sheet1.xml":
                root = ET.fromstring(blob)
                cell = root.find(".//m:c[@r='G4']", NS)
                assert cell is not None
                formula = cell.find("m:f", NS)
                value = cell.find("m:v", NS)
                if mode in ("wrong_formula_cache_correct", "wrong_formula_cache_changed", "wrong_formula_cache_forged_correct"):
                    assert formula is not None
                    formula.text = (formula.text or "").replace("Table13[Amount]", "Table13[Date]")
                elif mode == "wrong_range_cache_correct":
                    assert formula is not None
                    current = formula.text or ""
                    if "Table13[Amount]" in current:
                        formula.text = current.replace("Table13[Amount]", "Table13[[#Headers],[Amount]]")
                    else:
                        formula.text = current.replace("$B$2:$B$89", "$B$2:$B$88")
                elif mode == "missing_formula":
                    if formula is not None:
                        cell.remove(formula)
                elif mode == "missing_cache":
                    if value is not None:
                        cell.remove(value)
                if mode in ("stale_cache", "wrong_formula_cache_changed") and value is not None:
                    value.text = "9999"
                if mode == "wrong_formula_cache_forged_correct" and value is not None:
                    value.text = reference_cache
                blob = ET.tostring(root, encoding="utf-8", xml_declaration=True)
            out.writestr(info, blob)


def case_result(path: Path, expected: dict[str, str | None]) -> dict[str, object]:
    out = read_cells(path)
    actual = out.get("G4", {})
    cls = formula_class(actual.get("formula"), 4)
    cache = actual.get("value")
    expected_cache = expected.get("value")
    cache_check = "unknown_missing_cache" if cache is None else ("matches_reference_cache" if cache == expected_cache else "differs_from_reference_cache")
    return {
        "formula_class": cls,
        "cached_value": cache,
        "reference_cached_value": expected_cache,
        "cache_diagnostic": cache_check,
        "recalculated_value": "blocked_engine_unavailable",
        "score": None,
    }


def main() -> int:
    answer = DATA / "1_58296_answer.xlsx"
    source = DATA / "1_58296_input.xlsx"
    assert answer.is_file() and source.is_file()
    expected = read_cells(answer)["G4"]
    results: dict[str, dict[str, object]] = {}
    with tempfile.TemporaryDirectory(prefix="58296-v02-cal-") as td:
        td_path = Path(td)
        results["correct_formula_correct_reference_cache"] = case_result(answer, expected)
        results["no_op_input"] = case_result(source, expected)
        modes = {
            "wrong_formula_but_cache_correct": "wrong_formula_cache_correct",
            "correct_formula_stale_cache": "stale_cache",
            "wrong_formula_and_cache_changed": "wrong_formula_cache_changed",
            "cache_forged_correct_but_formula_wrong": "wrong_formula_cache_forged_correct",
            "wrong_reference_range": "wrong_range_cache_correct",
            "missing_formula": "missing_formula",
            "missing_cache": "missing_cache",
        }
        for label, mode in modes.items():
            candidate = td_path / f"{mode}.xlsx"
            mutate(answer, candidate, mode, expected.get("value"))
            results[label] = case_result(candidate, expected)

    assertions = {
        "correct_formula_correct_reference_cache": results["correct_formula_correct_reference_cache"]["formula_class"] == "accepted_formula_pattern" and results["correct_formula_correct_reference_cache"]["cache_diagnostic"] == "matches_reference_cache",
        "no_op_input": results["no_op_input"]["formula_class"] != "accepted_formula_pattern",
        "wrong_formula_but_cache_correct": results["wrong_formula_but_cache_correct"]["formula_class"] == "incorrect_or_unsupported_formula" and results["wrong_formula_but_cache_correct"]["cache_diagnostic"] == "matches_reference_cache",
        "correct_formula_stale_cache": results["correct_formula_stale_cache"]["formula_class"] == "accepted_formula_pattern" and results["correct_formula_stale_cache"]["cache_diagnostic"] == "differs_from_reference_cache",
        "wrong_formula_and_cache_changed": results["wrong_formula_and_cache_changed"]["formula_class"] == "incorrect_or_unsupported_formula" and results["wrong_formula_and_cache_changed"]["cache_diagnostic"] == "differs_from_reference_cache",
        "cache_forged_correct_but_formula_wrong": results["cache_forged_correct_but_formula_wrong"]["formula_class"] == "incorrect_or_unsupported_formula" and results["cache_forged_correct_but_formula_wrong"]["cache_diagnostic"] == "matches_reference_cache",
        "wrong_reference_range": results["wrong_reference_range"]["formula_class"] == "incorrect_or_unsupported_formula",
        "missing_formula": results["missing_formula"]["formula_class"] == "missing_formula",
        "missing_cache": results["missing_cache"]["cache_diagnostic"] == "unknown_missing_cache",
    }
    print(json.dumps({
        "candidate": "58296-static-diagnostic-v02-candidate",
        "status": "partial_calibration_only_not_scorer",
        "reference_input_sha256": sha(source),
        "reference_answer_fixture_sha256": sha(answer),
        "recalculation_engine": "blocked; Excel COM activation failed 0x80070520; no simulated recalculation",
        "cache_only_vs_stale_provenance": "not_inferable_from_static_xlsx; only mismatch to independently recalculated value can classify cache staleness",
        "assertions": assertions,
        "assertions_passed": sum(assertions.values()),
        "assertions_total": len(assertions),
        "cases": results,
        "scores_issued": 0,
    }, ensure_ascii=False, indent=2))
    return 0 if all(assertions.values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
