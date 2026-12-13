"""Calibrate the local ds-format-excel-sheets scorer against the pinned upstream checkpoint code.

Builds answer fixtures from the frozen input workbook, runs
(a) the upstream evaluator functions loaded from the pinned source and
(b) the local scorer, then compares the per-checkpoint results.

The upstream module is executed verbatim (checkpoints 3 and 4). Checkpoints 1
and 2 call pandas, which is not installed in this environment; for those two a
pandas-semantics emulation (header row as column labels, per-column dtype,
NaN-equal) is reported as emulated, never as executed.

Fixtures contain the private input data and are written to a git-ignored
directory; only names, hashes and results are kept in the review record.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys
import types
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, PatternFill

REVISION = "98b68ef82a47690c316f42fddb05baafaab56851"
FILL_CELLS = ("A3", "B3", "B5", "C3", "C4", "D4", "D5", "E5", "F3", "F4", "G4", "G5", "H5", "I3", "I4", "J4", "J5", "K5")
SKYBLUE = "FF87CEEB"
SOURCE, TARGET = "unformatted", "formatted"

try:  # the upstream checkpoints 1-2 need pandas; this environment has none
    import pandas  # noqa: F401
    PANDAS_AVAILABLE = True
except Exception:  # noqa: BLE001
    PANDAS_AVAILABLE = False


# ---------------------------------------------------------------- fixtures ---
def copy_sheet(ref_path: Path, dest: Path) -> tuple:
    book = load_workbook(ref_path)
    ref = book[SOURCE]
    target = book.copy_worksheet(ref)
    target.title = TARGET
    return book, ref, target


def apply_fills(sheet, coords, rgb: str = SKYBLUE) -> None:
    for coord in coords:
        sheet[coord].fill = PatternFill(start_color=rgb, end_color=rgb, fill_type="solid")


def center_nonempty(sheet, first_row: int = 3, last_row: int = 21) -> None:
    for row in sheet.iter_rows(min_row=first_row, max_row=last_row, max_col=11):
        for cell in row:
            if cell.value not in (None, ""):
                cell.alignment = Alignment(horizontal="center", vertical=cell.alignment.vertical,
                                           wrap_text=cell.alignment.wrap_text)


def canonical(book, target, fills=None, rgb=SKYBLUE, center=True):
    apply_fills(target, fills if fills is not None else FILL_CELLS, rgb)
    if center:
        center_nonempty(target)
    return book


def build_fixtures(ref_path: Path, outdir: Path) -> dict:
    outdir.mkdir(parents=True, exist_ok=True)
    made: dict[str, Path] = {}

    def save(name: str, book) -> None:
        path = outdir / f"{name}.xlsx"
        book.save(path)
        made[name] = path

    # 1. Reference answer: copy sheet, 18 sky-blue header cells, centre A3:K21.
    book, _, target = copy_sheet(ref_path, outdir)
    save("pass_canonical", canonical(book, target))

    # 2. Equivalent answer: same content, different sheet order.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    book.move_sheet(TARGET, offset=-1)
    save("pass_sheet_order_differs", book)

    # 3. Same colour, different ARGB encoding (alpha 00 instead of FF).
    book, _, target = copy_sheet(ref_path, outdir)
    save("equivalent_alpha_encoding", canonical(book, target, rgb="87CEEB"))

    # 4. All fills removed from both sheets: values-only rebuild, centred target.
    #    The upstream baseline for "other cells" is the answer's own source sheet,
    #    so a full restyle of both sheets makes checkpoint 3 pass with no colour.
    book, ref, target = copy_sheet(ref_path, outdir)
    for sheet in (ref, target):
        for row in sheet.iter_rows(min_row=1, max_row=21, max_col=11):
            for cell in row:
                if cell.fill.fill_type:
                    cell.fill = PatternFill(fill_type=None)
    save("pass_values_only_rebuild", canonical(book, target, fills=(), center=True))

    # 4b. Only the 18 required cells lose their fill; the other grey band cells
    #     keep theirs. Upstream checkpoint 3 warns and continues -> passes.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    for coord in FILL_CELLS:
        target[coord].fill = PatternFill(fill_type=None)
    save("pass_required_fills_cleared_only", book)

    # 4c. Fills cleared on the target only: the source keeps its grey band, so
    #     every other cell now differs in fill type and checkpoint 3 fails.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    for row in target.iter_rows(min_row=1, max_row=21, max_col=11):
        for cell in row:
            if cell.fill.fill_type:
                cell.fill = PatternFill(fill_type=None)
    save("fail_target_fills_removed", book)

    # 5. One required cell painted a different colour.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    target["F3"].fill = PatternFill(start_color="FFFF0000", end_color="FFFF0000", fill_type="solid")
    save("fail_one_wrong_color", book)

    # 6. One required cell left with its original grey fill.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target, fills=[c for c in FILL_CELLS if c != "K5"])
    save("fail_one_cell_left_grey", book)

    # 7. An unrequested cell recoloured as well.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target, fills=FILL_CELLS + ("A6",))
    save("fail_extra_cell_recoloured", book)

    # 8. One non-empty cell left uncentred.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    cell = target["B7"]
    cell.alignment = Alignment(horizontal="general", vertical=cell.alignment.vertical)
    save("fail_one_uncentred_cell", book)

    # 9. Source sheet value edited after the copy was taken.
    book, ref, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    ref["F7"] = "66.7"
    save("fail_source_value_changed", book)

    # 10. Target sheet value edited.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    target["F7"] = "66.7"
    save("fail_target_value_changed", book)

    # 11. Title cell (row 1) edited in the target sheet only.
    book, _, target = copy_sheet(ref_path, outdir)
    canonical(book, target)
    target["A1"] = f"{target['A1'].value} (edited)"
    save("fail_title_row_changed", book)

    # 12. Partial answer: no target sheet at all.
    book = load_workbook(ref_path)
    save("fail_no_target_sheet", book)

    # 13-14. Blocked inputs.
    (outdir / "blocked_empty_file.xlsx").write_bytes(b"")
    made["blocked_empty_file"] = outdir / "blocked_empty_file.xlsx"
    (outdir / "blocked_not_a_workbook.xlsx").write_text("not a workbook", encoding="utf-8")
    made["blocked_not_a_workbook"] = outdir / "blocked_not_a_workbook.xlsx"
    made["blocked_missing_file"] = outdir / "blocked_missing_file.xlsx"  # deliberately absent
    return made


# ----------------------------------------------------- upstream execution ---
def _stub(name: str, **attrs) -> types.ModuleType:
    module = types.ModuleType(name)
    module.__dict__.update(attrs)
    sys.modules[name] = module
    return module


def load_upstream(evaluator_path: Path) -> types.ModuleType:
    if "sotopia" not in sys.modules:
        sotopia = _stub("sotopia")
        sotopia.database = _stub("sotopia.database", AgentProfile=object)
    if "scoring" not in sys.modules:
        _stub("scoring", Result=lambda checkpoints: {"checkpoints": checkpoints},
              Checkpoint=lambda weight, points: {"weight": weight, "points": points},
              grader=lambda func: func)
    if "common" not in sys.modules:
        # common.py defines grader and the OwnCloud download helper; the grader
        # decorator only wraps exceptions, so an identity stub is faithful here.
        _stub("common", get_binary_file_content_owncloud=lambda *a, **k: b"",
              grader=lambda func: func)
    if "pandas" not in sys.modules:
        def _no_pandas(*_a, **_k):
            raise RuntimeError("pandas_not_installed_in_scoring_environment")
        _stub("pandas", read_excel=_no_pandas)

    source = evaluator_path.read_text(encoding="utf-8")
    module = types.ModuleType("upstream_evaluator")
    module.__dict__["__file__"] = str(evaluator_path)
    exec(compile(source, str(evaluator_path), "exec"), module.__dict__)
    return module


def run_upstream(module, reference: Path, answer: Path) -> dict:
    module.FILE_PATH = str(answer)
    module.INIT_FILE_PATH = str(reference)
    outcome = {}
    for number in (1, 2, 3, 4):
        func = getattr(module, f"grade_checkpoint{number}")
        if number in (1, 2) and not PANDAS_AVAILABLE:
            # load_spreadsheet() would swallow the ImportError and return None,
            # which reads as "checkpoint failed" rather than "not executed".
            outcome[f"checkpoint{number}"] = {"status": "not_executed",
                                              "reason": "pandas_not_installed_in_scoring_environment"}
            continue
        try:
            outcome[f"checkpoint{number}"] = {"status": "executed", "passed": bool(func())}
        except Exception as exc:  # noqa: BLE001
            outcome[f"checkpoint{number}"] = {"status": "not_executed",
                                              "reason": f"{type(exc).__name__}: {exc}"}
    return outcome


# ------------------------------------------- pandas-semantics emulation -----
def _table(sheet) -> tuple[list, list[list]]:
    rows = [[sheet.cell(r, c).value for c in range(1, 12)] for r in range(1, 22)]
    header = ["" if v is None else v for v in rows[0]]
    body = rows[1:]
    return header, body


def _column_dtypes(body: list[list]) -> list[str]:
    dtypes = []
    for column in range(11):
        values = [row[column] for row in body if row[column] not in (None, "")]
        numeric = all(isinstance(v, (int, float)) for v in values)
        dtypes.append("float64" if numeric and values else "object")
    return dtypes


def _values_equal(left, right) -> bool:
    for a, b in zip(left, right):
        if a in (None, "") and b in (None, ""):
            continue
        if a != b:
            return False
    return True


def emulate_pandas_cp(sheet_a, sheet_b) -> dict:
    header_a, body_a = _table(sheet_a)
    header_b, body_b = _table(sheet_b)
    reasons = []
    if header_a != header_b:
        reasons.append("column_labels_differ")
    if len(body_a) != len(body_b):
        reasons.append("row_count_differs")
    if _column_dtypes(body_a) != _column_dtypes(body_b):
        reasons.append("column_dtype_differs")
    for index, (row_a, row_b) in enumerate(zip(body_a, body_b), start=2):
        if not _values_equal(row_a, row_b):
            reasons.append(f"row_{index}_values_differ")
            break
    return {"status": "emulated", "passed": not reasons, "reasons": reasons}


# ------------------------------------------------------------- local run ----
def run_local(scorer: Path, python: Path, reference: Path, answer: Path, out: Path) -> dict:
    proc = subprocess.run([str(python), str(scorer), "--reference", str(reference),
                           "--answer", str(answer), "--output", str(out)],
                          capture_output=True, text=True, encoding="utf-8")
    payload = json.loads(out.read_text(encoding="utf-8")) if out.is_file() else {}
    return {"exit_code": proc.returncode, "result": payload,
            "stderr_tail": (proc.stderr or "").strip().splitlines()[-3:]}


def sha256(path: Path) -> str | None:
    if not path.is_file():
        return None
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


EXPECTED = {
    "pass_canonical": {"off": 4, "strict": 4, "status": "scored"},
    "pass_sheet_order_differs": {"off": 4, "strict": 4, "status": "scored"},
    "equivalent_alpha_encoding": {"off": 3, "strict": 3, "status": "scored"},
    "pass_values_only_rebuild": {"off": 4, "strict": 3, "status": "scored"},
    "pass_required_fills_cleared_only": {"off": 4, "strict": 3, "status": "scored"},
    "fail_target_fills_removed": {"off": 3, "strict": 3, "status": "scored"},
    "fail_one_wrong_color": {"off": 3, "strict": 3, "status": "scored"},
    "fail_one_cell_left_grey": {"off": 3, "strict": 3, "status": "scored"},
    "fail_extra_cell_recoloured": {"off": 3, "strict": 3, "status": "scored"},
    "fail_one_uncentred_cell": {"off": 3, "strict": 3, "status": "scored"},
    "fail_source_value_changed": {"off": 2, "strict": 2, "status": "scored"},
    "fail_target_value_changed": {"off": 3, "strict": 3, "status": "scored"},
    "fail_title_row_changed": {"off": 3, "strict": 3, "status": "scored"},
    "fail_no_target_sheet": {"off": 1, "strict": 1, "status": "scored"},
    "blocked_empty_file": {"off": None, "strict": None, "status": "blocked"},
    "blocked_not_a_workbook": {"off": None, "strict": None, "status": "blocked"},
    "blocked_missing_file": {"off": None, "strict": None, "status": "blocked"},
}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", required=True, type=Path)
    parser.add_argument("--evaluator", required=True, type=Path, help="Pinned upstream evaluator.py")
    parser.add_argument("--scorer", required=True, type=Path)
    parser.add_argument("--fixtures", required=True, type=Path, help="Git-ignored fixture directory")
    parser.add_argument("--outdir", required=True, type=Path, help="Review record directory (committed)")
    parser.add_argument("--python", default=sys.executable)
    args = parser.parse_args()

    args.outdir.mkdir(parents=True, exist_ok=True)
    local_dir = args.outdir / "local-score"
    local_dir.mkdir(parents=True, exist_ok=True)
    fixtures = build_fixtures(args.reference, args.fixtures)

    upstream = load_upstream(args.evaluator)
    rows = []
    for name, path in fixtures.items():
        existence = path.is_file()
        entry = {"fixture": name, "sha256": sha256(path) if existence else None,
                 "exists": existence, "expected": EXPECTED[name]}
        if not existence:
            answer = path
        else:
            answer = path
        up = run_upstream(upstream, args.reference, answer) if existence else \
            {f"checkpoint{n}": {"status": "not_executed", "reason": "fixture_missing"} for n in range(1, 5)}
        # pandas checkpoints: emulated from the same workbook files.
        emulated = {}
        if existence:
            try:
                ref_ws = load_workbook(args.reference, data_only=True)[SOURCE]
                ans = load_workbook(answer, data_only=True)
                if SOURCE in ans.sheetnames:
                    emulated["checkpoint1"] = emulate_pandas_cp(ref_ws, ans[SOURCE])
                if SOURCE in ans.sheetnames and TARGET in ans.sheetnames:
                    emulated["checkpoint2"] = emulate_pandas_cp(ans[SOURCE], ans[TARGET])
                if SOURCE not in ans.sheetnames:
                    emulated["checkpoint2"] = {"status": "emulated", "passed": False, "reasons": ["source_sheet_missing"]}
            except Exception as exc:  # noqa: BLE001
                emulated = {"error": f"{type(exc).__name__}: {exc}"}

        local = run_local(args.scorer, Path(args.python), args.reference, answer,
                          local_dir / f"{name}.json")
        payload = local["result"]
        local_cp = {}
        for key, points in (payload.get("checkpoints") or {}).items():
            local_cp[key] = points.get("points")
        entry.update(upstream=up, emulated_pandas=emulated,
                     local={"status": payload.get("status"), "exit_code": local["exit_code"],
                            "official_behavior_local_score": payload.get("official_behavior_local_score"),
                            "strict_local_score": payload.get("strict_local_score"),
                            "checkpoints": local_cp,
                            "blocked_reason": payload.get("reason")},
                     local_matches_expected=(payload.get("status") == entry["expected"]["status"] and
                                             payload.get("official_behavior_local_score") == entry["expected"]["off"] and
                                             (payload.get("strict_local_score") == entry["expected"]["strict"]
                                              if entry["expected"]["off"] is not None else True)))
        # Agreement between the local reconstruction and the upstream code.
        agreement = {}
        for number in (1, 2):
            up_cp = up.get(f"checkpoint{number}", {})
            emu = emulated.get(f"checkpoint{number}", {})
            loc = local_cp.get(f"checkpoint{number + 1}") or local_cp.get(
                {1: "checkpoint1_source_sheet_values_unchanged",
                 2: "checkpoint2_formatted_sheet_values_match"}[number])
            if emu.get("status") == "emulated":
                agreement[f"checkpoint{number}_emulated_vs_local"] = bool(emu["passed"]) == bool(loc)
        for number in (3, 4):
            up_cp = up.get(f"checkpoint{number}", {})
            loc = local_cp.get({3: "checkpoint3_official_fill_behavior",
                                4: "checkpoint4_nonempty_cells_centered"}[number])
            if up_cp.get("status") == "executed":
                agreement[f"checkpoint{number}_executed_vs_local"] = bool(up_cp["passed"]) == bool(loc)
        entry["agreement"] = agreement
        rows.append(entry)

    evaluator_raw = args.evaluator.read_bytes()
    summary = {
        "record_version": "0.1",
        "task": "theagentcompany/ds-format-excel-sheets",
        "evaluator_revision": REVISION,
        # The Windows checkout stores CRLF; the task registry hash is LF-normalised.
        "evaluator_sha256_worktree": hashlib.sha256(evaluator_raw).hexdigest(),
        "evaluator_sha256_lf_normalized": hashlib.sha256(evaluator_raw.replace(b"\r\n", b"\n")).hexdigest(),
        "reference": {"sha256": sha256(args.reference)},
        "scorer_sha256": sha256(args.scorer),
        "environment": {"python": sys.version.split()[0], "openpyxl": __import__("openpyxl").__version__,
                        "pandas": "not_installed"},
        "upstream_execution": {"executed": ["checkpoint3", "checkpoint4"],
                               "emulated": ["checkpoint1", "checkpoint2"],
                               "pandas_available": PANDAS_AVAILABLE,
                               "reason": "upstream checkpoints 1-2 require pandas, unavailable offline"},
        "fixtures_committed": False,
        "fixtures_note": "Fixture workbooks contain the private input data and stay in the git-ignored directory; only names, hashes and results are recorded.",
        "rows": rows,
    }
    (args.outdir / "matrix.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    lines = ["# ds-format-excel-sheets 评分校准矩阵", "",
             f"- 官方 evaluator: `{REVISION}`",
             f"  - 工作区文件 SHA-256（CRLF）: `{summary['evaluator_sha256_worktree']}`",
             f"  - LF 归一 SHA-256（与任务登记一致）: `{summary['evaluator_sha256_lf_normalized']}`",
             f"- 输入工作簿 SHA-256: `{summary['reference']['sha256']}`",
             f"- scorer SHA-256: `{summary['scorer_sha256']}`",
             f"- 环境: Python {summary['environment']['python']}，openpyxl {summary['environment']['openpyxl']}，无 pandas",
             "- checkpoint 3/4 逐字执行官方源码；checkpoint 1/2 需 pandas，改为按 pandas 语义复刻（表头作列名、按列 dtype、NaN 视为相等），未执行。",
             "",
             "| 样例 | 期望官方行为分 | 期望严格分 | 本地行为分 | 本地严格分 | 状态 | 与期望一致 | 逐项一致 |",
             "|---|---|---|---|---|---|---|---|"]
    for row in rows:
        agree = all(row["agreement"].values()) if row["agreement"] else None
        lines.append("| `{fixture}` | {eoff} | {es} | {loff} | {ls} | {st} | {ok} | {ag} |".format(
            fixture=row["fixture"], eoff=row["expected"]["off"], es=row["expected"]["strict"],
            loff=row["local"]["official_behavior_local_score"], ls=row["local"]["strict_local_score"],
            st=row["local"]["status"], ok="是" if row["local_matches_expected"] else "**否**",
            ag="是" if agree else ("否" if agree is False else "—")))
    lines += ["",
              "`本地行为分` 是本地复刻官方四个检查点的合计（0–4），不是官方基准分；`本地严格分` 在此之上要求 18 个指定单元格确有 solid #87CEEB 填充。",
              "复现命令与样例清单见同目录 README.md。"]
    (args.outdir / "matrix.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    bad = [row["fixture"] for row in rows if not row["local_matches_expected"]]
    print(json.dumps({"fixtures": len(rows), "mismatched": bad,
                      "agreement_failures": [r["fixture"] for r in rows if r["agreement"] and not all(r["agreement"].values())]},
                     ensure_ascii=False, indent=2))
    return 0 if not bad else 1


if __name__ == "__main__":
    raise SystemExit(main())
