"""Score a local adaptation of TheAgentCompany ds-format-excel-sheets.

Two scores are reported side by side and must not be merged:

* ``official_behavior_local_score`` -- an openpyxl reconstruction of the four
  checkpoints in the pinned upstream evaluator
  (workspaces/tasks/ds-format-excel-sheets/evaluator.py,
  commit 98b68ef82a47690c316f42fddb05baafaab56851). Checkpoints 3 and 4 mirror
  the upstream code path statement by statement. Checkpoints 1 and 2 reproduce
  the upstream ``pandas.read_excel(...).equals(...)`` comparison with openpyxl
  value comparison; the upstream call itself is not executed here (no pandas in
  the scoring environment), so the equivalence is code-level, not a run.
* ``strict_local_score`` -- same four checkpoints, but checkpoint 3 also requires
  the 18 listed cells to actually carry a solid #87CEEB fill. The upstream
  evaluator only logs a warning when a listed cell has no solid fill, so a
  workbook with no fills at all still scores checkpoint 3 there.

Neither number is the official benchmark score. The official evaluator can only
run inside the task image, reads the workbook back from OwnCloud, and is not
invoked by this script.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

from openpyxl import load_workbook

REVISION = "98b68ef82a47690c316f42fddb05baafaab56851"
SCORER_VERSION = "0.2"
EVALUATOR_SHA256 = "d2f16e4d2124725fb6b58c4afe3cbe8a7747b4f6ce3d50c36809626994be72e0"
# Upstream: cells_to_modify in evaluator.py grade_checkpoint3().
FILL_CELLS = ("A3", "B3", "B5", "C3", "C4", "D4", "D5", "E5", "F3", "F4", "G4", "G5", "H5", "I3", "I4", "J4", "J5", "K5")
SKYBLUE = "FF87CEEB"
SOURCE_SHEET = "unformatted"
TARGET_SHEET = "formatted"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def grid(ws) -> list[str]:
    """All coordinates of the upstream scan window A1:K21."""
    return [f"{col}{row}" for col in "ABCDEFGHIJK" for row in range(1, 22)]


def value_map(ws, rows: int, cols: int) -> dict[str, object]:
    return {f"{col}{row}": ws.cell(row, col).value for col in range(1, cols + 1) for row in range(1, rows + 1)}


def compare_values(ws_ref, ws_out) -> dict:
    """Compare all values of two sheets over the union of their used ranges.

    The upstream checkpoints compare ``pandas`` DataFrames, whose shape is the
    used range of each sheet; an added row or column therefore fails upstream.
    Comparing over the union range makes the same additions visible here.
    """
    rows = max(ws_ref.max_row or 1, ws_out.max_row or 1)
    cols = max(ws_ref.max_column or 1, ws_out.max_column or 1)
    ref_values = value_map(ws_ref, rows, cols)
    out_values = value_map(ws_out, rows, cols)
    diffs = [coord for coord, value in ref_values.items() if out_values[coord] != value]
    extra_nonempty = [coord for coord, value in out_values.items()
                      if value not in (None, "") and ref_values[coord] in (None, "")]
    return {"equal": not diffs, "value_differences": diffs[:50], "difference_count": len(diffs),
            "added_nonempty_cells": extra_nonempty, "compared_rows": rows, "compared_columns": cols}


def fill_differences(ws_a, ws_b) -> list[dict]:
    """Cells in the A1:K21 window whose fill differs between two sheets."""
    changed = []
    for coord in grid(ws_b):
        a, b = ws_a[coord].fill, ws_b[coord].fill
        if a.fill_type != b.fill_type:
            changed.append({"cell": coord, "left_fill_type": a.fill_type, "right_fill_type": b.fill_type})
        elif a.fill_type == "solid" and str(a.fgColor.rgb or "").upper() != str(b.fgColor.rgb or "").upper():
            changed.append({"cell": coord, "left_rgb": str(a.fgColor.rgb), "right_rgb": str(b.fgColor.rgb)})
    return changed


def checkpoint3(ws_ref, ws_out, strict: bool) -> dict:
    wrong_color, missing_solid, changed_other = [], [], []
    for coord in grid(ws_out):
        cell = ws_out[coord]
        fill = cell.fill
        if coord in FILL_CELLS:
            if fill.fill_type == "solid":
                color = str(fill.fgColor.rgb or "").upper()
                if color != SKYBLUE:
                    wrong_color.append({"cell": coord, "observed": color})
            else:
                # Upstream logs a warning and continues; it does not fail here.
                missing_solid.append(coord)
    for diff in fill_differences(ws_ref, ws_out):
        if diff["cell"] not in FILL_CELLS:
            changed_other.append(diff)
    official = not wrong_color and not changed_other
    strict_pass = official and not missing_solid
    # Same colour with a different alpha prefix (e.g. 0087CEEB) is visually the
    # same fill in most viewers but fails the upstream string comparison.
    encoding_variants = [entry for entry in wrong_color
                         if entry["observed"].endswith("87CEEB")]
    return {"official_passed": official, "strict_passed": strict_pass,
            "wrong_skyblue_color": wrong_color, "equivalent_color_encoding_rejected": encoding_variants,
            "missing_solid_fill": missing_solid, "other_cells_fill_changed": changed_other[:50]}



def checkpoint4(ws_out) -> dict:
    """Upstream scans rows 3-21 only; rows 1-2 are outside every checkpoint."""
    uncentered = []
    for col in "ABCDEFGHIJK":
        for row in range(3, 22):
            cell = ws_out[f"{col}{row}"]
            if cell.value and cell.alignment.horizontal != "center":
                uncentered.append({"cell": cell.coordinate, "horizontal": cell.alignment.horizontal})
    return {"passed": not uncentered, "uncentered_nonempty_cells": uncentered[:50],
            "uncentered_count": len(uncentered)}


def structure(ws_ref, ws_out) -> dict:
    """Descriptive only; the upstream evaluator does not score these."""
    ref_merges = sorted(str(r) for r in ws_ref.merged_cells.ranges)
    out_merges = sorted(str(r) for r in ws_out.merged_cells.ranges)
    return {"merged_ranges_preserved": ref_merges == out_merges,
            "merged_range_count": [len(ref_merges), len(out_merges)],
            "used_range": [ws_out.dimensions],
            "row1_and_row2_outside_checkpoints": True}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", required=True, type=Path, help="Frozen original workbook (unformatted sheet only)")
    parser.add_argument("--answer", required=True, type=Path, help="Product output workbook")
    parser.add_argument("--output", required=True, type=Path, help="New JSON result path")
    args = parser.parse_args()

    result = {"record_version": "0.2", "scorer_version": SCORER_VERSION,
              "scored_at": datetime.now(timezone.utc).isoformat(),
              "dataset": "TheAgentCompany", "task_id": "ds-format-excel-sheets",
              "scope": "single_task_local_adaptation", "official_benchmark_score": None,
              "evaluator_source_revision": REVISION, "evaluator_source_sha256": EVALUATOR_SHA256,
              "scorer_type": "independent_local_adapter_not_official_evaluator",
              "official_behavior_equivalence": {
                  "checkpoint1": "openpyxl value reconstruction of pandas equals(); upstream call not executed here",
                  "checkpoint2": "openpyxl value reconstruction of pandas equals(); upstream call not executed here",
                  "checkpoint3": "upstream statements reproduced, including the warn-only branch for non-solid fills",
                  "checkpoint4": "upstream scan window A3:K21 reproduced"}}

    for label, path in (("reference", args.reference), ("answer", args.answer)):
        result[label] = {"path": str(path.resolve()), "exists": path.is_file()}
        if path.is_file():
            result[label]["sha256"] = sha256(path)
    if not args.reference.is_file() or not args.answer.is_file():
        result.update(status="blocked", reason="input_or_answer_missing")
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 2

    try:
        # Styles follow the upstream evaluator's default load (data_only=False).
        styled = load_workbook(args.answer, data_only=False)
        ref_styled = load_workbook(args.reference, data_only=False)
        # Values follow pandas.read_excel, which reads cached values.
        valued_out = load_workbook(args.answer, data_only=True)
        valued_ref = load_workbook(args.reference, data_only=True)

        def sheet_of(book, name):
            # Upstream load_spreadsheet() returns None for a missing sheet and
            # the dependent checkpoint then simply fails. Mirroring that keeps a
            # structurally incomplete answer at 0-3 points instead of blocked.
            return book[name] if name in book.sheetnames else None

        ref_source_style = sheet_of(ref_styled, SOURCE_SHEET)
        src_style = sheet_of(styled, SOURCE_SHEET)
        tgt_style = sheet_of(styled, TARGET_SHEET)
        ref_source_values = sheet_of(valued_ref, SOURCE_SHEET)
        out_source_values = sheet_of(valued_out, SOURCE_SHEET)
        out_target_values = sheet_of(valued_out, TARGET_SHEET)

        if ref_source_style is None or ref_source_values is None:
            raise KeyError(f"reference workbook lacks sheet '{SOURCE_SHEET}'")

        cp1 = compare_values(ref_source_values, out_source_values) if out_source_values is not None else \
            {"equal": False, "missing_sheet": SOURCE_SHEET}
        cp2 = compare_values(out_source_values, out_target_values) \
            if out_source_values is not None and out_target_values is not None else \
            {"equal": False, "missing_sheet": TARGET_SHEET if out_target_values is None else SOURCE_SHEET}
        # Upstream compares the target sheet against the answer's own
        # "unformatted" sheet, not against the frozen /utils copy.
        if src_style is None or tgt_style is None:
            cp3 = {"official_passed": False, "strict_passed": False, "wrong_skyblue_color": [],
                   "missing_solid_fill": [], "other_cells_fill_changed": [],
                   "missing_sheet": SOURCE_SHEET if src_style is None else TARGET_SHEET}
        else:
            cp3 = checkpoint3(src_style, tgt_style, strict=True)
        cp4 = checkpoint4(tgt_style) if tgt_style is not None else \
            {"passed": False, "uncentered_nonempty_cells": [], "uncentered_count": 0, "missing_sheet": TARGET_SHEET}
        # Observation only: upstream checkpoint 1 compares values, so recolouring
        # the source sheet is invisible to it. Reported, not scored.
        source_fill_changes = fill_differences(ref_source_style, src_style) if src_style is not None else None
        observed_structure = structure(ref_source_style, tgt_style) if tgt_style is not None else \
            {"target_sheet_present": False}

        points = {
            "checkpoint1_source_sheet_values_unchanged": int(cp1["equal"]),
            "checkpoint2_formatted_sheet_values_match": int(cp2["equal"]),
            "checkpoint3_official_fill_behavior": int(cp3["official_passed"]),
            "checkpoint4_nonempty_cells_centered": int(cp4["passed"]),
        }
        strict_points = dict(points)
        strict_points["checkpoint3_official_fill_behavior"] = int(cp3["strict_passed"])

        result.update(
            status="scored",
            official_behavior_local_score=sum(points.values()), strict_local_score=sum(strict_points.values()),
            max_score=4, checkpoints={k: {"points": v, "max_points": 1} for k, v in points.items()},
            checkpoint_evidence={"checkpoint1": cp1, "checkpoint2": cp2, "checkpoint3": cp3,
                                 "checkpoint4": cp4, "structure": observed_structure},
            fills={"required_cells": list(FILL_CELLS), "expected_rgb": SKYBLUE,
                   "missing_solid_fill": cp3.get("missing_solid_fill", []),
                   "wrong_skyblue_color": cp3.get("wrong_skyblue_color", []),
                   "equivalent_color_encoding_rejected": cp3.get("equivalent_color_encoding_rejected", []),
                   "source_sheet_fills_changed_vs_reference_observation_only": source_fill_changes},
            limits=[
                "Official score is reconstructed locally, not produced by the official task evaluator.",
                "Checkpoints 1-2: upstream pandas read_excel/equals is not executed; value equality is compared cell by cell over the union used range.",
                "Checkpoint 3 upstream warns but does not fail when a listed cell has no solid fill; the strict score closes that gap.",
                "Rows 1-2 are not styled-checked, but their values act as pandas column labels in checkpoints 1-2 and are compared here.",
                "Merged ranges, column widths, fonts, number formats, extra sheets and cached formula values are not scored.",
                "The initialized OwnCloud copy of the input is not verified against the extracted image data layer."])
    except Exception as exc:  # noqa: BLE001 - reported as blocked, never as zero
        result.update(status="blocked", reason="workbook_parse_or_structure_error",
                      error=f"{type(exc).__name__}: {exc}")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["status"] == "scored" else 2


if __name__ == "__main__":
    raise SystemExit(main())
