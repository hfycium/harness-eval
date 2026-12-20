#!/usr/bin/env python3
"""Read-only validator for the Harness benchmark candidate library.

Checks:
  1. candidate_id uniqueness
  2. required fields present and non-empty
  3. enum values legal (against candidate.schema.json where jsonschema is available,
     otherwise against built-in enums)
  4. source traceability (source_url + revision rules)
  5. no duplicate candidate records (benchmark + original_task_id + version)
  6. declared counts match actual records
  7. JSON/CSV key fields consistent
  8. TraceTrial inventory covers the official manifest exactly
  9. capability-coverage rows all reference existing candidate IDs

This script never writes to source files. Exit code 0 = pass, 1 = fail.
"""
import csv
import json
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(BASE, ".."))
DATA = os.path.join(ROOT, "data")
PIN = "6bd9524c7e89d4e6cc612d6f720abd24ccb44229"

DIMS = {
    "指令与上下文构建", "记忆与状态管理", "任务编排与执行循环", "工具集成与调用",
    "执行环境与产物管理", "异常处理与恢复", "验证与终止控制", "安全与权限管理",
    "人机交互与协作", "可观测性与可追溯性",
}
TRIAD = {"high", "medium", "low", "unknown"}
FEAS = {"native_candidate", "adapted_only", "interface_blocked", "unknown"}
PRIORITY = {"P0", "P1", "P2", "Baseline", "Excluded"}
ADMISSION = {
    "ready_p0", "preparation_p1", "blocked_p0_candidate", "reserve_p2",
    "ready_baseline", "ready_evidence_closure", "design_ready_not_admitted",
    "blocked_interface", "blocked_scorer_pending_blind_review", "blocked_boundary_unverified",
    "excluded_current_version", "excluded_not_harness", "unknown",
}
OBSERVED = {
    "none_not_run", "observed_none", "observed_low", "observed_medium", "observed_high",
    "observed_adapted_only", "observed_medium_adapted", "observed_medium_local_candidate",
    "observed_high_scope_dispute", "observed_incomplete", "observed_ambiguous",
    "invalid_due_to_ambiguity", "invalid_due_to_undefined_schema", "unknown",
}
SCORER = {"official_available", "official_partial", "local_adapted", "to_build", "unknown"}
MEASURE = {"deterministic_rule", "deterministic_rule_with_judge", "trace_rule", "hybrid",
           "judge", "blackbox_observation", "unknown"}
COST = {"low", "medium", "high", "very_high", "unknown"}

REQUIRED = [
    "candidate_id", "benchmark", "benchmark_version", "source_url", "task_name",
    "original_category", "primary_mechanism", "secondary_mechanisms", "measurement_objective",
    "measurement_method", "expected_behavior", "scoring_method", "scorer_availability",
    "calibration_requirements", "model_dependency", "harness_specificity",
    "attribution_feasibility", "expected_discrimination", "observed_discrimination",
    "reproducibility", "codex_feasibility", "dsh_feasibility", "workbuddy_feasibility",
    "doubao_feasibility", "yuanbao_feasibility", "adaptation_requirements",
    "estimated_cost", "existing_evidence", "admission_status", "priority",
    "selection_reason", "blockers", "next_action",
]
CSV_KEY_FIELDS = ["candidate_id", "benchmark", "benchmark_version", "task_name",
                 "primary_mechanism", "priority", "admission_status",
                 "expected_discrimination", "observed_discrimination", "source_url"]
LIST_FIELDS = {"secondary_mechanisms", "required_inputs", "required_tools",
               "required_permissions", "required_observability", "control_variables",
               "confounding_factors", "blockers"}

errors = []
warnings = []


def err(msg):
    errors.append(msg)


def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def main():
    jpath = os.path.join(DATA, "candidates.json")
    cpath = os.path.join(DATA, "candidates.csv")
    tpath = os.path.join(DATA, "tracetrial-inventory.csv")
    mpath = os.path.join(DATA, "capability-coverage.csv")
    spath = os.path.join(DATA, "candidate.schema.json")

    for p in (jpath, cpath, tpath, mpath, spath):
        if not os.path.isfile(p):
            err("missing file: " + p)
    if errors:
        return report()

    lib = load_json(jpath)
    schema = load_json(spath)
    cs = lib.get("candidates", [])

    # 1. uniqueness
    ids = [c.get("candidate_id", "") for c in cs]
    dupes = sorted({x for x in ids if ids.count(x) > 1})
    if dupes:
        err("duplicate candidate_id: " + ", ".join(dupes))
    for cid in ids:
        if not re.match(r"^(TT|EX|OB|CE)-[A-Za-z0-9][A-Za-z0-9._+-]*$", cid or ""):
            err("bad candidate_id pattern: " + str(cid))

    # 2. required fields
    for c in cs:
        cid = c.get("candidate_id", "<no-id>")
        for f in REQUIRED:
            if f not in c:
                err(f"{cid}: missing field {f}")
            elif f not in LIST_FIELDS and (c[f] is None or (isinstance(c[f], str) and not c[f].strip())):
                err(f"{cid}: empty required field {f}")

    # 3. enums
    enum_map = {
        "primary_mechanism": DIMS, "model_dependency": TRIAD,
        "harness_specificity": TRIAD, "attribution_feasibility": TRIAD,
        "expected_discrimination": TRIAD, "reproducibility": TRIAD,
        "observed_discrimination": OBSERVED, "scorer_availability": SCORER,
        "measurement_method": MEASURE, "estimated_cost": COST,
        "priority": PRIORITY, "admission_status": ADMISSION,
        "codex_feasibility": FEAS, "dsh_feasibility": FEAS, "workbuddy_feasibility": FEAS,
        "doubao_feasibility": FEAS, "yuanbao_feasibility": FEAS,
    }
    for c in cs:
        cid = c.get("candidate_id", "<no-id>")
        for f, legal in enum_map.items():
            if f in c and c[f] not in legal:
                err(f"{cid}: illegal {f}={c[f]}")
        for d in c.get("secondary_mechanisms", []):
            if d not in DIMS:
                err(f"{cid}: illegal secondary mechanism {d}")
        if c.get("expected_discrimination") == "none_not_run":
            err(f"{cid}: expected_discrimination must not be none_not_run")

    # 3b. jsonschema when available
    try:
        import jsonschema  # type: ignore
        jsonschema.Draft202012Validator(schema).validate(lib)
    except ImportError:
        warnings.append("jsonschema not installed; built-in enum checks used")
    except Exception as ex:
        err("jsonschema validation failed: " + str(ex).splitlines()[0])

    # 4. source traceability
    for c in cs:
        cid = c["candidate_id"]
        if not c.get("source_url") or c["source_url"] == "unknown":
            err(f"{cid}: source_url not traceable")
        if cid.startswith("TT-") and c.get("source_revision") != PIN:
            err(f"{cid}: TraceTrial revision mismatch")
        if cid.startswith("TT-") and PIN not in str(c.get("source_url", "")):
            err(f"{cid}: TraceTrial URL not pinned")
        if cid.startswith("CE-") and c.get("benchmark") != "Custom":
            err(f"{cid}: custom experiment benchmark mismatch")
        if c.get("admission_status", "").startswith("ready") and c.get("blockers"):
            warnings.append(f"{cid}: ready status with listed blockers - verify manually")

    # 5. no duplicate records
    seen = {}
    for c in cs:
        key = (c.get("benchmark"), c.get("original_task_id"), c.get("benchmark_version"), c.get("task_name"))
        if key in seen:
            err(f"duplicate record {c['candidate_id']} vs {seen[key]}: {key}")
        seen[key] = c["candidate_id"]

    # 6. counts
    if lib.get("candidate_count") != len(cs):
        err(f"candidate_count {lib.get('candidate_count')} != actual {len(cs)}")
    tt_ids = sorted(c["candidate_id"] for c in cs if c["candidate_id"].startswith("TT-"))
    if len(tt_ids) != 95:
        err(f"TraceTrial candidates {len(tt_ids)} != 95")

    # 7. JSON/CSV consistency
    with open(cpath, "r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if len(rows) != len(cs):
        err(f"CSV rows {len(rows)} != JSON records {len(cs)}")
    jmap = {c["candidate_id"]: c for c in cs}
    cmap = {r["candidate_id"]: r for r in rows}
    if set(jmap) != set(cmap):
        err("CSV/JSON candidate_id sets differ")
    for cid in set(jmap) & set(cmap):
        for f in CSV_KEY_FIELDS:
            jv = jmap[cid].get(f)
            jv = "|".join(jv) if isinstance(jv, list) else ("" if jv is None else str(jv))
            cv = cmap[cid].get(f, "")
            if jv != cv:
                err(f"CSV/JSON mismatch {cid}.{f}: {jv!r} vs {cv!r}")

    # 8. TraceTrial inventory vs official manifest
    with open(tpath, "r", encoding="utf-8-sig", newline="") as f:
        tt_rows = list(csv.DictReader(f))
    if len(tt_rows) != 95:
        err(f"tracetrial-inventory rows {len(tt_rows)} != 95")
    manifest_path = os.path.join(ROOT, "_working", "tracetrial-pinned", "Task", "final.manifest")
    if os.path.isfile(manifest_path):
        with open(manifest_path, "r", encoding="utf-8") as f:
            official = [l.strip() for l in f if l.strip() and not l.startswith("#")]
        inv = [r["official_task_id"] for r in tt_rows]
        if sorted(official) != sorted(inv):
            err("tracetrial-inventory IDs differ from official manifest")
    else:
        warnings.append("official manifest snapshot not present; ID cross-check skipped")

    # 9. coverage matrix references
    with open(mpath, "r", encoding="utf-8-sig", newline="") as f:
        crows = list(csv.DictReader(f))
    for r in crows:
        if r.get("candidate_id") not in jmap:
            err(f"capability-coverage references unknown candidate {r.get('candidate_id')}")
        if r.get("capability_dimension") not in DIMS:
            err(f"capability-coverage bad dimension {r.get('capability_dimension')}")
        if r.get("role") not in ("primary", "secondary"):
            err(f"capability-coverage bad role {r.get('role')}")

    return report()


def report():
    print("=== candidate library validation ===")
    if warnings:
        for w in warnings:
            print("WARN:", w)
    if errors:
        for e in errors[:80]:
            print("ERROR:", e)
        print(f"FAILED: {len(errors)} error(s)")
        return 1
    print("PASSED: IDs unique, fields complete, enums legal, sources traceable,")
    print("        counts consistent, JSON/CSV aligned, 95 TraceTrial tasks covered,")
    print("        capability matrix references valid.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
