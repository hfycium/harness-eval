import hashlib
import calendar
import json
import math
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8-sig"))

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def match(a, b):
    try:
        return math.isclose(float(a), float(b), abs_tol=1e-6, rel_tol=0)
    except (TypeError, ValueError):
        return False

def independent_sums(snapshot):
    cells = next(iter(snapshot.values()))["cells"]
    start = datetime.fromisoformat(cells["E4"]["value"])
    totals = {}
    for row in range(4, 12):
        assert cells[f"F{row}"]["value"] == f"=EOMONTH(E{row},0)"
        if row > 4:
            assert cells[f"E{row}"]["value"] == f"=F{row - 1}+1"
        end = start.replace(day=calendar.monthrange(start.year, start.month)[1])
        totals[f"G{row}"] = math.fsum(cells[f"B{i}"]["value"] for i in range(2, 90)
                                      if start <= datetime.fromisoformat(cells[f"A{i}"]["value"]) <= end)
        start = end + timedelta(days=1)
    return totals

source = read("01-source-inspection.json")
oracle = {n: independent_sums(data["input"]) for n, data in source["references"].items()}
assert source["hashes"] == read("02-source-hashes-after.json")["hashes"]
predictions = ["pass_content"] * 3 + ["fail_formula"] * 3 + [
    "values_ok_formula_needs_review", "fail_input_rewrite", "delivery_error",
]
rows = []
for name, case in source["cases"].items():
    n = int(name[0]) if name[0].isdigit() else int(name.split("_")[-2])
    expected = (predictions[int(name.split("-")[1]) - 1] if name[0].isdigit()
                else "fail_input_rewrite" if name.startswith("WorkBuddy-tc2") else "pass_content")
    record = read(f"02-results/{name}.json")
    assert record["official_score"] is None and record["score"] is None
    values = record.get("recalc", {})
    inputs = record.get("input", {})
    summary = record.get("summary", {})
    row = {"case": name, "expected": expected, "actual": record["verdict"],
           "artifact_matches": None, "frozen_matches": None,
           "material": inputs.get("material_differences", []),
           "structure": inputs.get("structural_differences", []),
           "header": inputs.get("header_cell_differences", []),
           "cache_missing": values.get("cache_missing_before", []),
           "cache_stale": values.get("cache_stale", []),
           "source_outside_target": case.get("outside_target", [])}
    if values:
        reference = oracle[str(n)]
        assert all(match(x, reference[c]) for c, x in values["reference_values"].items())
        meta = values["engine_record"]
        assert meta["profile_sha256"] == meta["profile_pre_run_sha256"]
        output = Path(meta["recalculated"])
        assert digest(output) == meta["recalculated_sha256"]
        audit = read(f"02-audit/{name}.json")
        row["artifact_matches"] = sum(match(x, reference[c]) for c, x in values["artifact_values"].items())
        assert row["artifact_matches"] == summary["cells_matched"]
        row["recalculated_outside_target"] = audit["recalculated_outside_target"]
        if values["frozen_input_values"] is not None:
            row["frozen_matches"] = sum(match(x, reference[c]) for c, x in audit["counterfactual_values"].items())
            assert audit["counterfactual_values"] == values["frozen_input_values"]
            assert digest(output.parent / "frozen-recalc.xlsx") == audit["counterfactual_sha256"]
    rows.append(row)

extras = {}
for path in sorted((ROOT / "02-results").glob("*.json")):
    if path.stem in source["cases"] or path.stem.startswith("selftest-"):
        continue
    result = read(path.relative_to(ROOT))
    extras[path.stem] = {"verdict": result["verdict"], "summary": result.get("summary"),
                         "phase": result.get("failure", {}).get("phase")}
report = {"recorded_at": datetime.now().astimezone().isoformat(), "independent_sums": oracle,
          "cases": rows, "extra_cases": extras}
(ROOT / "02-independent-results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
for row in rows:
    print(row["case"], row["expected"], row["actual"], row["artifact_matches"], row["frozen_matches"],
          ",".join(row["cache_missing"]) or "-", ",".join(row["cache_stale"]) or "-",
          len(row.get("recalculated_outside_target", [])))
print(json.dumps(extras, ensure_ascii=False))

