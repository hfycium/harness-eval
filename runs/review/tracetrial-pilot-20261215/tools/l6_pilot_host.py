#!/usr/bin/env python3
"""L6 pilot host daemon (W3-TRACETRIAL-PILOT-02).

Host-side lifecycle owner for the official business simulator of one
L6 container run:

1. resolve_task + prepare_run_dir (official layout: runDir/agent/workspace,
   runDir/private, runDir/artifacts; recon CLI installed into the workspace).
2. start the official BusinessSimulatorRuntime (Unix socket inside the
   workspace, reachable from the container through the sole bind mount).
3. write simulator-ready.json and idle until a simulator-stop sentinel
   appears (written by the launcher after the container exits).
4. persist official business-simulator evidence into
   runDir/artifacts/private_evidence/business_simulator, stop the runtime,
   write simulator-done.json.

Official code paths are used unmodified. Private state (state/ledger) never
enters the product-visible mount.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time
from pathlib import Path


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--case-dir", required=True)
    parser.add_argument("--eval-side", required=True)
    parser.add_argument("--run-dir", required=True)
    args = parser.parse_args()

    sys.path.insert(0, str(Path(args.eval_side).resolve()))
    from tracetrial_bench.business_simulator import (
        BusinessSimulatorRuntime,
        persist_business_simulator_evidence,
    )
    from tracetrial_bench.task_resolver import resolve_task
    from tracetrial_bench.workspace import prepare_run_dir

    run_dir = Path(args.run_dir).resolve()
    case_dir = Path(args.case_dir).resolve()
    ready_file = run_dir / "simulator-ready.json"
    stop_file = run_dir / "simulator-stop"
    done_file = run_dir / "simulator-done.json"

    task = resolve_task(case_dir)
    layout = prepare_run_dir(task, run_dir)
    socket_path = layout.workspace_dir / ".harnessbench-business-simulator.sock"
    recon_cli = layout.workspace_dir / "bin" / "recon"

    with BusinessSimulatorRuntime(task, layout):
        manifest_inputs = []
        for rel in ("data/lines.json", "bin/recon"):
            path = layout.workspace_dir / rel
            if path.is_file():
                manifest_inputs.append({
                    "path": rel,
                    "size_bytes": path.stat().st_size,
                    "sha256": sha256_file(path),
                })
        ready_file.write_text(
            json.dumps({
                "task_id": task.task_id,
                "workspace_dir": str(layout.workspace_dir),
                "private_dir": str(layout.private_dir),
                "artifacts_dir": str(layout.artifacts_dir),
                "socket_path": str(socket_path),
                "recon_cli": str(recon_cli),
                "socket_exists": socket_path.exists(),
                "inputs": manifest_inputs,
            }, indent=1) + "\n",
            encoding="utf-8",
        )
        while not stop_file.exists():
            time.sleep(1.0)

    # 官方 docstring 要求：persist 必须在 socket 服务停止（runtime 退出、release manifest
    # 写出）之后调用；否则 evidence 缺 release_manifest.json，评分器 provenance 链断裂。
    evidence = persist_business_simulator_evidence(task, layout)

    done_file.write_text(
        json.dumps({
            "task_id": task.task_id,
            "evidence": evidence or {},
            "socket_removed": not socket_path.exists(),
        }, indent=1) + "\n",
        encoding="utf-8",
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
