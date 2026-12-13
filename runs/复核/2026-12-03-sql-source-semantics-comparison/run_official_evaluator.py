"""Execute the pinned TAC SQL evaluator against synthetic output fixtures.

Only external integrations imported by common.py are stubbed because this task
does not call them. The official common.grader, scoring classes and task
evaluator source are loaded from the pinned TAC checkout. The task's file
reader is redirected to each fixture, equivalent to supplying task1..task3.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import sys
import types
from pathlib import Path


def install_unused_integration_stubs() -> None:
    """Permit importing TAC common.py without installing unrelated services."""
    requests = types.ModuleType("requests")
    requests.__path__ = []  # type: ignore[attr-defined]
    auth = types.ModuleType("requests.auth")
    auth.HTTPBasicAuth = type("HTTPBasicAuth", (), {})
    requests.auth = auth  # type: ignore[attr-defined]
    sys.modules.setdefault("requests", requests)
    sys.modules.setdefault("requests.auth", auth)

    litellm = types.ModuleType("litellm")
    litellm.completion = lambda *args, **kwargs: None  # type: ignore[attr-defined]
    sys.modules.setdefault("litellm", litellm)

    rocketchat_package = types.ModuleType("rocketchat_API")
    rocketchat_package.__path__ = []  # type: ignore[attr-defined]
    rocketchat_module = types.ModuleType("rocketchat_API.rocketchat")
    rocketchat_module.RocketChat = type("RocketChat", (), {})  # type: ignore[attr-defined]
    sys.modules.setdefault("rocketchat_API", rocketchat_package)
    sys.modules.setdefault("rocketchat_API.rocketchat", rocketchat_module)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-root", required=True, type=Path)
    parser.add_argument("--fixtures", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()

    task_dir = args.source_root / "workspaces/tasks/ds-sql-exercise"
    base_dir = args.source_root / "workspaces/base_image"
    evaluator_path = task_dir / "evaluator.py"
    sys.path[:0] = [str(base_dir), str(task_dir)]
    install_unused_integration_stubs()

    spec = importlib.util.spec_from_file_location("tac_sql_evaluator", evaluator_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load official evaluator: {evaluator_path}")
    evaluator = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(evaluator)

    fixtures = json.loads(args.fixtures.read_text(encoding="utf-8"))
    rows = []
    for fixture in fixtures["results"]:
        contents = fixture["contents"]
        if len(contents) != 3:
            raise ValueError(f"Fixture {fixture['id']} does not contain three files")
        evaluator.read_file_content = lambda task_number, c=contents: c[task_number - 1]
        result = evaluator.grade_checkpoints(trajectory="")
        serialized = result.to_dict()
        rows.append({
            "id": fixture["id"],
            "official_runtime_score": serialized["final_score"]["result"],
            "maximum": serialized["final_score"]["total"],
            "checkpoints": serialized["checkpoints"],
            "local_actual_score": fixture["actual_score"],
            "matches_local": serialized["final_score"]["result"] == fixture["actual_score"],
        })

    output = {
        "evaluator": "TheAgentCompany pinned ds-sql-exercise evaluator.py",
        "source_revision": "98b68ef82a47690c316f42fddb05baafaab56851",
        "source_sha256": sha256(evaluator_path),
        "scoring_sha256": sha256(base_dir / "scoring.py"),
        "common_sha256": sha256(base_dir / "common.py"),
        "fixture_sha256": sha256(args.fixtures),
        "execution": {
            "python": sys.version,
            "actual_task_evaluator_loaded": str(evaluator_path),
            "official_scoring_classes_and_grader_loaded": True,
            "unused_external_integrations_stubbed": ["requests", "litellm", "rocketchat_API"],
            "task_file_reader": "redirected to fixture strings; scoring/parser functions are unmodified",
        },
        "results": rows,
        "all_match_local": all(row["matches_local"] for row in rows),
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"all_match_local": output["all_match_local"], "results": rows}, indent=2))


if __name__ == "__main__":
    main()
