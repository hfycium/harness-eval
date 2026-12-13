from __future__ import annotations

import json
import re
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent
INPUTS = ROOT.parents[2] / "runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/115-31"
DIAGNOSTICS = ROOT / "diagnostics"


def main() -> None:
    for index in range(1, 4):
        tc = f"tc{index}"
        source = INPUTS / tc / "input.xlsx"
        output = ROOT / "115-31" / tc / f"115-31_{index}_output.xlsx"
        wb_input = load_workbook(source, data_only=True)
        wb_output = load_workbook(output, data_only=True)
        mismatches = []
        for row in range(1, 9):
            original = wb_input["CS"][f"B{row}"].value
            actual_source = wb_output["CS"][f"B{row}"].value
            if actual_source != original:
                mismatches.append(f"CS!B{row}: source value changed")
            match = re.search(r"\(([^()]*)\)", str(original))
            expected = original if row == 1 else (match.group(1) if match else None)
            actual = wb_output["S"][f"B{row}"].value
            if actual != expected:
                mismatches.append(f"S!B{row}: prompt expected {expected!r}, got {actual!r}")
        result = {
            "task_id": "115-31", "instance": tc,
            "check_kind": "prompt_conformance_only",
            "status": "passed" if not mismatches else "failed",
            "official_score_status": "failed",
            "official_mismatch": "S!B1 prompt says copy CS!B1 (Names); pinned answer expects code",
            "mismatches": mismatches,
        }
        path = DIAGNOSTICS / f"115-31-{tc}-prompt-conformance.json"
        path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({"instance": tc, "prompt_conformance": result["status"], "mismatches": mismatches}, ensure_ascii=False))


if __name__ == "__main__":
    main()
