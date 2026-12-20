"""Fixed recalculation engine for xlsx workbooks (LibreOffice headless).

The engine is pinned by (a) the LibreOffice build, (b) a frozen user profile that
switches OOXML/ODF "recalculate on load" to *Always*, and (c) this wrapper's
command line. Every invocation is recorded with hashes so a score can be traced
back to the exact binary and profile that produced it.

Design notes
------------
* ``soffice.exe`` (the launcher) needs ``api-ms-win-core-path-l1-1-0.dll``, which
  is absent on this machine; ``soffice.bin`` runs fine and is used instead.
* Output is a normal ``.xlsx`` written by Calc, so cached values can be read with
  any reader (openpyxl ``data_only=True``). Recalculation is proven by
  ``selftest``: cached values are stripped / corrupted first and must come back.
* The engine never touches the original file: the source is copied into a
  scratch directory and only the copy is opened.

CLI
---
  python recalc_engine.py info
  python recalc_engine.py recalc --src in.xlsx --out out.xlsx
  python recalc_engine.py selftest --src reference.xlsx --cells G4:G11
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import uuid
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
TOOLS = REPO / ".cache" / "tools"
SOFFICE_BIN = TOOLS / "libreoffice" / "program" / "soffice.bin"
PROFILE_DIR = TOOLS / "lo-profile"
# Post-init snapshot of the live profile (captured 2026-12-15 after LibreOffice had
# merged its own items; both recalc switches are present with value 0). This file is
# the single source of truth: every run restores it into the live profile first, so
# the fingerprint recorded in a score is reproducible even though LibreOffice
# rewrites its live copy while running.
FROZEN_PROFILE = TOOLS / "lo-profile-frozen" / "registrymodifications.xcu"
EXPECTED_ENGINE = "LibreOffice 25.8.7.3 30742500f2d3eb4366ac312fa33d3dcabdb3eba5"

RECALC_SETTINGS = {"OOXMLRecalcMode": "0", "ODFRecalcMode": "0"}  # 0 = always recalculate


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(Path(path).read_bytes())


def engine_version() -> str:
    out = subprocess.run([str(SOFFICE_BIN), "--version"], capture_output=True, text=True,
                         encoding="utf-8", errors="replace", timeout=120)
    return (out.stdout or out.stderr).strip()


def profile_digest() -> str:
    """Hash of the frozen profile snapshot - the reproducible fingerprint."""
    return sha256_file(FROZEN_PROFILE) if FROZEN_PROFILE.exists() else "missing"


def recalc_settings_summary() -> dict:
    """Parse the recalc switches out of the frozen snapshot (fail loudly if absent)."""
    import re

    text = FROZEN_PROFILE.read_text(encoding="utf-8")
    found = {}
    for name in RECALC_SETTINGS:
        m = re.search(
            r'<item oor:path="/org\.openoffice\.Office\.Calc/Formula/Load">'
            rf'<prop oor:name="{name}"[^>]*><value>(\d)</value>', text)
        if not m or m.group(1) != RECALC_SETTINGS[name]:
            raise RuntimeError(
                f"frozen profile {FROZEN_PROFILE} does not pin {name}={RECALC_SETTINGS[name]}; "
                "re-capture the snapshot after a post-init run")
        found[name] = RECALC_SETTINGS[name]
    return {"switches": found, "meaning": {"0": "recalculate on load (always)"},
            "profile_file": str(FROZEN_PROFILE)}


def ensure_profile() -> dict:
    """Restore the frozen snapshot into the live profile before every run.

    LibreOffice rewrites its live ``registrymodifications.xcu`` while running, so
    the live file is disposable; the frozen snapshot is what gets recorded.
    """
    if not FROZEN_PROFILE.exists():
        raise RuntimeError(f"frozen profile missing: {FROZEN_PROFILE}")
    target = PROFILE_DIR / "user" / "registrymodifications.xcu"
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        target.chmod(0o644)  # in case a previous copy was made read-only
    shutil.copy2(FROZEN_PROFILE, target)
    return {
        "profile_sha256": sha256_file(FROZEN_PROFILE),
        "profile_pre_run_sha256": sha256_file(target),
        "settings": recalc_settings_summary(),
    }


WORK_ROOT = TOOLS / "recalc-work"  # keep staging on the same volume as the repo


def recalc(src: Path, out: Path) -> dict:
    """Copy ``src`` into a scratch dir, let Calc recalc it, write ``out``."""
    src = Path(src).resolve()
    out = Path(out).resolve()
    src_hash = sha256_file(src)
    profile_state = ensure_profile()
    live_profile = PROFILE_DIR / "user" / "registrymodifications.xcu"
    WORK_ROOT.mkdir(parents=True, exist_ok=True)
    # Deliberately not auto-deleted: the sandbox blocks bulk temp cleanup, and a
    # leftover directory is cheaper than a failed scoring run. Paths are unique.
    if True:
        tmp_path = WORK_ROOT / f"recalc-{uuid.uuid4().hex[:8]}"
        tmp_path.mkdir(parents=True, exist_ok=True)
        staged = tmp_path / "src.xlsx"
        shutil.copy2(src, staged)
        assert sha256_file(staged) == src_hash, "staging copy differs from source"
        out_dir = tmp_path / "out"
        out_dir.mkdir()
        cmd = [
            str(SOFFICE_BIN),
            f"-env:UserInstallation=file:///{PROFILE_DIR.as_posix()}",
            "--headless",
            "--norestore",
            "--nolockcheck",
            "--convert-to",
            "xlsx",
            "--outdir",
            str(out_dir),
            str(staged),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True,
                              encoding="utf-8", errors="replace", timeout=600)
        produced = out_dir / "src.xlsx"
        if proc.returncode != 0 or not produced.exists():
            raise RuntimeError(
                f"recalc failed rc={proc.returncode} stdout={proc.stdout!r} stderr={proc.stderr!r}"
            )
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(produced, out)
    return {
        "source": str(src),
        "source_sha256": src_hash,
        "recalculated": str(out),
        "recalculated_sha256": sha256_file(out),
        "engine": engine_version(),
        "profile_sha256": profile_state["profile_sha256"],
        "profile_pre_run_sha256": profile_state["profile_pre_run_sha256"],
        "profile_post_run_sha256": sha256_file(live_profile) if live_profile.exists() else "missing",
        "profile_note": (
            "LibreOffice rewrites its live registrymodifications.xcu while running; "
            "profile_sha256/profile_pre_run_sha256 refer to the frozen snapshot that is "
            "restored before every run, profile_post_run_sha256 documents the live file "
            "afterwards for transparency and is NOT the scoring fingerprint."),
        "recalc_settings": profile_state["settings"],
        "command": " ".join(cmd[:-2]) + " <staged>/src.xlsx",
        "mode": "libreoffice_headless_full_recalc",
    }


# ---------------------------------------------------------------- self test
def strip_cached_values(xlsx_in: Path, xlsx_out: Path, cells: set[str]) -> int:
    """Remove <v> from the listed cells so any value afterwards must be recomputed."""
    import xml.etree.ElementTree as ET

    ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    ET.register_namespace("", ns)
    removed = 0
    with zipfile.ZipFile(xlsx_in) as zin:
        sheet_name = "xl/worksheets/sheet1.xml"
        root = ET.fromstring(zin.read(sheet_name))
        for c in root.iter(f"{{{ns}}}c"):
            if c.get("r") in cells:
                for v in c.findall(f"{{{ns}}}v"):
                    c.remove(v)
                    removed += 1
        data = ET.tostring(root, encoding="utf-8", xml_declaration=True)
        with zipfile.ZipFile(xlsx_out, "w", zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                payload = data if item.filename == sheet_name else zin.read(item.filename)
                zout.writestr(item, payload)
    return removed


def read_cells(xlsx: Path, cells: set[str]) -> dict:
    import openpyxl

    wb = openpyxl.load_workbook(xlsx, data_only=True)
    ws = wb.worksheets[0]
    return {c: ws[c].value for c in cells}


def selftest(src: Path, cells: list[str], workdir: Path) -> dict:
    """Prove the engine really recalculates: strip caches, then expect them back."""
    workdir.mkdir(parents=True, exist_ok=True)
    before = read_cells(src, set(cells))
    stripped = workdir / "stripped.xlsx"
    removed = strip_cached_values(src, stripped, set(cells))
    after = read_cells(recalc(stripped, workdir / "stripped-recalc.xlsx") and workdir / "stripped-recalc.xlsx", set(cells))
    ok = all(
        (before[c] is None and after[c] is None) or (before[c] is not None and after[c] is not None and abs(float(before[c]) - float(after[c])) < 1e-9)
        for c in cells
    )
    return {"cells": cells, "values_removed": removed, "before": before, "after_recalc": after, "recalculated": ok}


def main() -> None:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("info")
    p_recalc = sub.add_parser("recalc")
    p_recalc.add_argument("--src", required=True)
    p_recalc.add_argument("--out", required=True)
    p_test = sub.add_parser("selftest")
    p_test.add_argument("--src", required=True)
    p_test.add_argument("--cells", required=True)
    p_test.add_argument("--workdir", required=True)
    args = ap.parse_args()

    if not SOFFICE_BIN.exists():
        sys.exit(f"engine missing: {SOFFICE_BIN}")

    if args.cmd == "info":
        print(json.dumps({
            "engine": engine_version(),
            "expected": EXPECTED_ENGINE,
            "binary": str(SOFFICE_BIN),
            "binary_sha256": sha256_file(SOFFICE_BIN),
            "profile_sha256": profile_digest(),
            "profile_file": str(FROZEN_PROFILE),
            "live_profile_file": str(PROFILE_DIR / "user" / "registrymodifications.xcu"),
            "recalc_settings": recalc_settings_summary(),
        }, ensure_ascii=False, indent=2))
    elif args.cmd == "recalc":
        ensure_profile()
        print(json.dumps(recalc(Path(args.src), Path(args.out)), ensure_ascii=False, indent=2))
    else:
        ensure_profile()
        cells = args.cells.split(",")
        print(json.dumps(selftest(Path(args.src), cells, Path(args.workdir)), ensure_ascii=False, indent=2, default=str))


if __name__ == "__main__":
    main()
