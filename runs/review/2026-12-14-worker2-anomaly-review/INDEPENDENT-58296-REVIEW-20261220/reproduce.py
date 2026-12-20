from pathlib import Path
from datetime import datetime
from types import SimpleNamespace
import argparse
import hashlib
import json
import math
import re
import shutil
import sys
import zipfile
import xml.etree.ElementTree as ET

import openpyxl
from openpyxl.utils.datetime import to_excel

HERE = Path(__file__).resolve().parent
KIT = HERE.parent / "independent-review-kit"
M = KIT / "materials"
sys.path.insert(0, str(KIT / "setup"))
import recalc_engine as engine
import score_58296_recalc_v04 as scorer

CELLS = [f"G{r}" for r in range(4, 12)]
FOCUS = {f"{c}{r}" for c in "AB" for r in range(1, 90)} | {f"{c}{r}" for c in "EF" for r in range(4, 12)}
PROFILE = KIT / "setup/lo-profile-frozen-registrymodifications.xcu"
BIN = HERE.parents[3] / ".cache/tools/libreoffice/program/soffice.bin"
engine.SOFFICE_BIN = BIN
engine.PROFILE_DIR = HERE / "runtime/profile"
engine.FROZEN_PROFILE = PROFILE
engine.WORK_ROOT = HERE / "runtime/work"

def now():
    return datetime.now().astimezone().isoformat()

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def save(path, obj):
    path = HERE / path
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2, default=str) + "\n", encoding="utf-8")

def sources():
    paths = [p for folder in ("answers", "inputs", "prompts", "calibration", "artifacts") for p in (M / folder).rglob("*") if p.is_file()]
    paths += [PROFILE, BIN, KIT / "setup/recalc_engine.py", KIT / "setup/score_58296_recalc_v04.py"]
    return {str(p): digest(p) for p in sorted(paths)}

def cases():
    for n in range(1, 4):
        for p in sorted((M / f"calibration/instance-{n}").glob("*.xlsx")):
            yield n, f"{n}-{p.stem}", p
    for p in sorted((M / "artifacts").glob("*.xlsx")):
        yield int(re.search(r"_58296_(\d)_", p.name)[1]), p.stem, p

def workbook(path, cached=False):
    return openpyxl.load_workbook(path, data_only=cached)

def snapshot(wb):
    data = {}
    for ws in wb.worksheets:
        data[ws.title] = {
            "cells": {c.coordinate: {"value": c.value, "type": c.data_type} for row in ws for c in row if c.value is not None},
            "tables": [{"name": t.displayName, "ref": t.ref, "columns": [c.name for c in t.tableColumns]} for t in ws.tables.values()],
            "merged": sorted(str(r) for r in ws.merged_cells.ranges),
        }
    return data

def changes(a, b):
    delta = []
    for sheet in sorted(a.keys() | b.keys()):
        left, right = a.get(sheet, {}), b.get(sheet, {})
        for address in sorted(left.get("cells", {}).keys() | right.get("cells", {}).keys()):
            if address in CELLS and sheet == next(iter(a)):
                continue
            old, new = left.get("cells", {}).get(address), right.get("cells", {}).get(address)
            if old == new:
                continue
            if old and new and old["type"] == new["type"] == "n" and math.isclose(old["value"], new["value"], rel_tol=0, abs_tol=1e-9):
                continue
            delta.append({"sheet": sheet, "cell": address, "frozen": old, "other": new, "scorer_scope": sheet == next(iter(a)) and address in FOCUS})
        for field in ("tables", "merged"):
            if left.get(field) != right.get(field):
                delta.append({"sheet": sheet, "field": field, "frozen": left.get(field), "other": right.get(field)})
    return delta

def targets(wb):
    return {c: wb.worksheets[0][c].value for c in CELLS}

def paths(n):
    return M / f"inputs/{n}_58296_input.xlsx", M / f"answers/{n}_58296_answer.xlsx"

def monthly(wb):
    ws = wb.worksheets[0]
    def scalar(value):
        return to_excel(value, wb.epoch) if isinstance(value, datetime) else value
    out = {}
    for r in range(4, 12):
        start = ws[f"E{r}"].value
        if not isinstance(start, datetime):
            return None
        import calendar
        end = start.replace(day=calendar.monthrange(start.year, start.month)[1])
        out[f"G{r}"] = math.fsum(ws[f"B{i}"].value for i in range(2, 90)
                               if isinstance(ws[f"A{i}"].value, (datetime, int, float))
                               and scalar(start) <= scalar(ws[f"A{i}"].value) <= scalar(end)
                               and isinstance(ws[f"B{i}"].value, (int, float)))
    return out

def inspect():
    try:
        hashes = sources()
        refs = {}
        for n in range(1, 4):
            frozen, answer = paths(n)
            wb = workbook(frozen)
            refs[n] = {"input": snapshot(wb), "independent_sums": monthly(wb),
                       "answer_formulas": targets(workbook(answer)), "answer_cache": targets(workbook(answer, True))}
        records = {}
        for n, name, path in cases():
            try:
                wb = workbook(path)
                records[name] = {"formulas_or_values": targets(wb), "cache": targets(workbook(path, True)),
                                 "outside_target": changes(refs[n]["input"], snapshot(wb)),
                                 "own_monthly_sums": monthly(wb)}
            except (zipfile.BadZipFile, ValueError, TypeError, KeyError) as exc:
                records[name] = {"error": str(exc)}
        save("01-source-inspection.json", {"time": now(), "hashes": hashes, "references": refs, "cases": records})
        print(json.dumps({k: [v.get("formulas_or_values", {}).get("G4"), v.get("outside_target"), v.get("error")] for k, v in records.items()}, default=str))
    except Exception:
        raise

def convert(src, dst):
    meta = engine.recalc(src, dst)
    return {"engine_record": meta, "values": targets(workbook(dst, True))}

def run(shard=None, cache_control=False):
    saved = json.loads((HERE / "01-source-inspection.json").read_text(encoding="utf-8"))
    assert saved["hashes"] == sources()
    assert digest(BIN) == "98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a"
    assert digest(PROFILE) == "6d2a74871c6d7eeece48302d183d1c59e80e11837bd886512c5f548ca7bddc55"
    version = engine.engine_version()
    assert version == engine.EXPECTED_ENGINE, repr(version)
    save("02-environment.json", {"time": now(), "version": version, "python": sys.version,
                                 "openpyxl": openpyxl.__version__, "settings": engine.recalc_settings_summary()})
    root = HERE / "02-recalculated"
    root.mkdir(exist_ok=True)
    for n in range(1, 4) if shard is None and not cache_control else ():
        _, answer = paths(n)
        stripped = root / f"selftest-{n}-stripped.xlsx"
        before = targets(workbook(answer, True))
        removed = engine.strip_cached_values(answer, stripped, set(CELLS))
        blank = targets(workbook(stripped, True))
        result = convert(stripped, root / f"selftest-{n}-recalculated.xlsx")
        assert removed == 8 and all(v is None for v in blank.values())
        assert all(math.isclose(before[c], result["values"][c], rel_tol=0, abs_tol=1e-9) for c in CELLS)
        save(f"02-results/selftest-{n}.json", {"time": now(), "removed": removed, "before": before, "stripped": blank, **result})

    def score(n, name, path, frozen=None, answer=None):
        default_input, default_answer = paths(n)
        args = SimpleNamespace(case=name, input=frozen or default_input, answer=answer or default_answer, output=path, emit_score=False)
        start = now()
        try:
            result = scorer.score(args)
        except Exception as exc:
            result = scorer.failure_record(args, verdict="evaluation_error", phase="scorer_unhandled", path=path, exc=exc)
        save(f"02-results/{name}.json", {"started": start, "ended": now(), **result})
        print(name, result["verdict"], result.get("summary", {}).get("cells_matched"), flush=True)
        return result

    if cache_control:
        fixture_dir = HERE / "02-fixtures"
        fixture_dir.mkdir(exist_ok=True)
        _, answer = paths(1)
        reference = targets(workbook(answer, True))
        wrong = M / "calibration/instance-1/04-wrong-formula-right-cache.xlsx"
        dest = fixture_dir / "wrong-formula-proven-right-cache.xlsx"
        ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
        with zipfile.ZipFile(wrong) as src, zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as dst:
            for entry in src.infolist():
                data = src.read(entry)
                if entry.filename == "xl/worksheets/sheet1.xml":
                    root = ET.fromstring(data)
                    for cell in root.iter(ns + "c"):
                        address = cell.get("r")
                        if address in reference:
                            node = cell.find(ns + "v")
                            if node is None:
                                node = ET.SubElement(cell, ns + "v")
                            node.text = str(reference[address])
                            cell.set("t", "n")
                    data = ET.tostring(root)
                dst.writestr(entry, data)
        assert targets(workbook(dest, True)) == reference
        score(1, dest.stem, dest)
        return
    for n, name, path in cases():
        if shard is not None and ((4 if path.parent.name == "artifacts" else n) != shard):
            continue
        if (HERE / f"02-results/{name}.json").is_file() and (
            (HERE / f"02-audit/{name}.json").is_file() or name.endswith("-09-corrupt")
        ):
            continue
        result = score(n, name, path)
        if "recalc" not in result:
            continue
        # Scorer keeps its conversion outputs in unique work dirs.
        out = Path(result["recalc"]["engine_record"]["recalculated"])
        frozen, _ = paths(n)
        counterfactual = out.parent / "frozen-recalc.xlsx"
        save(f"02-audit/{name}.json", {
            "recalculated_sha256": digest(out),
            "counterfactual_sha256": digest(counterfactual) if counterfactual.is_file() else None,
            "recalculated_outside_target": changes(snapshot(workbook(path)), snapshot(workbook(out))),
            "counterfactual_values": targets(workbook(counterfactual, True)) if counterfactual.is_file() else None,
        })

    if shard in (1, 2, 3):
        return
    frozen, answer = paths(1)
    corrupt = M / "calibration/instance-1/09-corrupt.xlsx"
    score(1, "exception-missing_artifact", HERE / "absent.xlsx")
    score(1, "exception-corrupt_artifact", corrupt)
    score(1, "exception-corrupt_input", answer, frozen=corrupt)
    score(1, "exception-corrupt_answer", answer, answer=corrupt)
    engine.SOFFICE_BIN = HERE / "absent-soffice.bin"
    score(1, "exception-engine_unavailable", answer)
    engine.SOFFICE_BIN = BIN
    engine.FROZEN_PROFILE = HERE / "absent-profile.xcu"
    score(1, "exception-profile_unavailable", answer)
    engine.FROZEN_PROFILE = PROFILE

    fixtures = HERE / "02-fixtures"
    fixtures.mkdir(exist_ok=True)
    for name, edits in {
        "side-effect-outside-dependencies": {"H4": "unexpected"},
        "input-formula-replaced-by-equal-date": {"F4": workbook(answer, True).worksheets[0]["F4"].value},
        "equivalent-anchored-criteria": {f"G{r}": f'=SUMIFS($B$2:$B$89,$A$2:$A$89,">="&$E{r},$A$2:$A$89,"<="&$F{r})' for r in range(4, 12)},
    }.items():
        wb = workbook(answer)
        for address, value in edits.items():
            wb.worksheets[0][address] = value
        dest = fixtures / f"{name}.xlsx"
        wb.save(dest)
        score(1, name, dest)

    malformed = fixtures / "malformed-workbook.xlsx"
    namespace = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    with zipfile.ZipFile(answer) as src, zipfile.ZipFile(malformed, "w", zipfile.ZIP_DEFLATED) as dst:
        for entry in src.infolist():
            data = src.read(entry)
            if entry.filename == "xl/workbook.xml":
                root = ET.fromstring(data)
                root.remove(root.find(namespace + "sheets"))
                data = ET.tostring(root)
            dst.writestr(entry, data)
    score(1, "malformed-workbook", malformed)
    assert saved["hashes"] == sources()
    save("02-source-hashes-after.json", {"time": now(), "hashes": sources()})

parser = argparse.ArgumentParser()
parser.add_argument("stage", choices=["inspect", "run", "shard", "cache-control"])
parser.add_argument("--shard", type=int, choices=range(1, 5))
options = parser.parse_args()
if options.stage == "inspect":
    inspect()
else:
    if options.stage == "cache-control":
        engine.PROFILE_DIR = HERE / "runtime/profile-1"
        run(cache_control=True)
    elif options.stage == "shard":
        assert options.shard is not None
        profile = HERE / f"runtime/profile-{options.shard}"
        if not profile.exists():
            shutil.copytree(engine.PROFILE_DIR, profile, ignore=shutil.ignore_patterns(".lock", "registrymodifications.xcu", "*.tmp"))
        engine.PROFILE_DIR = profile
        run(options.shard)
    else:
        run()

