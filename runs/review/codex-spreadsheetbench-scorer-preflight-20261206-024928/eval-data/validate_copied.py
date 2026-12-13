import contextlib
import hashlib
import importlib.util
import io
import json
from datetime import datetime, timezone
from pathlib import Path
import subprocess
import sys

import openpyxl

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "checks-v2"
OUT.mkdir(exist_ok=False)
REVISION = "e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"
case = json.loads((ROOT / "case.json").read_text(encoding="utf-8"))
answer = ROOT / "answer.xlsx"
source_input = ROOT / "input.xlsx"
evaluator_path = ROOT / "evaluation.py"
spec = importlib.util.spec_from_file_location("spreadsheetbench_official_evaluation", evaluator_path)
official = importlib.util.module_from_spec(spec)
spec.loader.exec_module(official)


def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def compare(output):
    with contextlib.redirect_stdout(io.StringIO()):
        return official.compare_workbooks(
            str(answer), str(output), case["instruction_type"], case["answer_position"]
        )


answer_pass, _ = compare(answer)
input_pass, _ = compare(source_input)
missing_pass, missing_detail = compare(OUT / "not-created.xlsx")

blank = OUT / "blank.xlsx"
openpyxl.Workbook().save(blank)
blank_pass, _ = compare(blank)

wb_answer = openpyxl.load_workbook(answer, data_only=True)
target = None
for part in case["answer_position"].split(","):
    if "!" in part:
        sheet, cell_range = part.split("!", 1)
        sheet = sheet.strip().strip("'")
    else:
        sheet, cell_range = wb_answer.sheetnames[0], part
    for address in official.generate_cell_names(cell_range.strip().strip("'")):
        value = wb_answer[sheet][address].value
        if value is not None and value != "":
            target = (sheet, address, value)
            break
    if target:
        break
if not target:
    raise RuntimeError("No populated target cell found for the mutation check")

wrong = OUT / "one-cell-wrong.xlsx"
wb_wrong = openpyxl.load_workbook(answer, data_only=True)
old_value = wb_wrong[target[0]][target[1]].value
wb_wrong[target[0]][target[1]] = (
    old_value + " [WRONG]" if isinstance(old_value, str) else "INTENTIONALLY_WRONG"
)
wb_wrong.save(wrong)
wrong_pass, _ = compare(wrong)

equivalence_dir = ROOT / "493-18"
equivalence_case = json.loads((equivalence_dir / "case.json").read_text(encoding="utf-8"))
equivalence_answer = equivalence_dir / "answer.xlsx"
wb_equivalence_answer = openpyxl.load_workbook(equivalence_answer, data_only=True)
numeric = None
for part in equivalence_case["answer_position"].split(","):
    if "!" in part:
        sheet, cell_range = part.split("!", 1)
        sheet = sheet.strip().strip("'")
    else:
        sheet, cell_range = wb_equivalence_answer.sheetnames[0], part
    for address in official.generate_cell_names(cell_range.strip().strip("'")):
        value = wb_equivalence_answer[sheet][address].value
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            numeric = (sheet, address, value)
            break
    if numeric:
        break
if not numeric:
    raise RuntimeError("No numeric target cell found for equivalence check")

equivalent = OUT / "equivalent-numeric-string.xlsx"
wb_equivalent = openpyxl.load_workbook(equivalence_answer, data_only=True)
wb_equivalent[numeric[0]][numeric[1]] = str(numeric[2])
wb_equivalent.save(equivalent)
with contextlib.redirect_stdout(io.StringIO()):
    equivalent_pass, _ = official.compare_workbooks(
        str(equivalence_answer), str(equivalent),
        equivalence_case["instruction_type"], equivalence_case["answer_position"]
    )

diagnostic = OUT / "one-cell-wrong-diagnostic.json"
subprocess_result = subprocess.run(
    [
        sys.executable,
        str(ROOT / "diagnose.py"),
        "--case", str(ROOT / "case.json"),
        "--answer", str(answer),
        "--input", str(source_input),
        "--output", str(wrong),
        "--evaluator", str(evaluator_path),
        "--out", str(diagnostic),
    ],
    capture_output=True,
    text=True,
    encoding="utf-8",
)
if subprocess_result.returncode != 0:
    raise RuntimeError(subprocess_result.stderr[-1000:])

checks = {
    "record_version": "1.0",
    "kind": "evaluator_only_validation_not_product_run",
    "created_at_utc": datetime.now(timezone.utc).isoformat(),
    "official_revision": REVISION,
    "evaluator_sha256": sha(evaluator_path),
    "case_id": case["case_id"],
    "answer_position": case["answer_position"],
    "inputs": {"input_sha256": sha(source_input), "answer_sha256": sha(answer)},
    "checks": {
        "official_answer_passes": answer_pass,
        "original_input_does_not_pass": not input_pass,
        "missing_output_does_not_pass": not missing_pass,
        "blank_workbook_does_not_pass": not blank_pass,
        "single_scored_cell_error_fails": not wrong_pass,
        "numeric_string_equivalent_passes": equivalent_pass,
        "missing_output_detail": missing_detail,
        "mutated_cell": {"sheet": target[0], "address": target[1]},
        "equivalence_sample": {
            "sheet": numeric[0], "address": numeric[1],
            "answer_type": type(numeric[2]).__name__, "output_value": str(numeric[2]),
        },
        "cell_diff_diagnostic": {
            "returncode": subprocess_result.returncode,
            "summary": json.loads(diagnostic.read_text(encoding="utf-8")).get("summary"),
            "sha256": sha(diagnostic),
        },
    },
    "product_run": "none",
    "codex_received_synthetic_samples": False,
}
checks["all_checks_passed"] = all(
    checks["checks"][name]
    for name in (
        "official_answer_passes",
        "original_input_does_not_pass",
        "missing_output_does_not_pass",
        "blank_workbook_does_not_pass",
        "single_scored_cell_error_fails",
        "numeric_string_equivalent_passes",
    )
) and checks["checks"]["cell_diff_diagnostic"]["returncode"] == 0

result_path = OUT / "scoring-preflight.json"
result_path.write_text(json.dumps(checks, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"result": str(result_path), "checks": checks["checks"], "all_checks_passed": checks["all_checks_passed"]}, ensure_ascii=False, indent=2))
