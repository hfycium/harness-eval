"""Score the local admin-remove-pages-pdf adaptation against its frozen input.

The official 1.0.0 reference PDF has an extracted-text mismatch with the
OwnCloud source on page 3, so this local checker does not emit an official
TheAgentCompany score.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import sys
import unicodedata

from PyPDF2 import PdfReader

try:
    import fitz
except ImportError:  # Do not silently accept a text-only pass.
    fitz = None


TARGET_PAGES = 17


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def normalized_text(page) -> str:
    text = page.extract_text()
    if text is None:
        return ""
    return "".join(unicodedata.normalize("NFKC", text).split())


def same_rendered_page(source_page, output_page) -> bool:
    """Compare appearance in one process at a fixed 72-DPI render scale."""
    matrix = fitz.Matrix(1, 1)
    source_pix = source_page.get_pixmap(matrix=matrix, alpha=False)
    output_pix = output_page.get_pixmap(matrix=matrix, alpha=False)
    return (
        source_pix.width == output_pix.width
        and source_pix.height == output_pix.height
        and source_pix.n == output_pix.n
        and source_pix.samples == output_pix.samples
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--score-out", required=True, type=Path)
    options = parser.parse_args()

    score = {
        "record_version": "0.1",
        "case_id": "theagentcompany-admin-remove-pages-pdf-local",
        "dataset_task_id": "admin-remove-pages-pdf",
        "scope": "single_task_local_adaptation",
        "status": "blocked",
        "official_benchmark_score": None,
        "official_comparator_status": "not_used_known_reference_mismatch",
        "checker": {
            "name": "score-theagentcompany-admin-remove-pages-pdf.py",
            "revision": "local-0.2",
            "criteria": "17-page output; normalized extracted text and 72-DPI rendered pixels match source pages 1-17",
        },
        "rendering": {
            "tool": "PyMuPDF" if fitz is not None else None,
            "version": fitz.VersionBind if fitz is not None else None,
            "matrix": [1, 1],
            "approx_dpi": 72,
            "alpha": False,
        },
        "checks": {},
        "sources": {},
        "reason": None,
    }

    if not options.input.is_file():
        score["reason"] = "source_input_missing"
    elif not options.output.is_file():
        score["reason"] = "output_artifact_missing"
    else:
        score["sources"] = {
            "input_sha256": sha256(options.input),
            "output_sha256": sha256(options.output),
        }
        try:
            source = PdfReader(str(options.input))
            output = PdfReader(str(options.output))
        except Exception as error:
            score["status"] = "failed"
            score["reason"] = "invalid_pdf"
            score["error_type"] = type(error).__name__
        else:
            score["checks"]["valid_pdf"] = True
            score["checks"]["source_pages"] = len(source.pages)
            score["checks"]["output_pages"] = len(output.pages)
            score["checks"]["target_page_count"] = len(output.pages) == TARGET_PAGES
            if len(source.pages) < TARGET_PAGES:
                score["status"] = "blocked"
                score["reason"] = "source_shorter_than_target"
            elif len(output.pages) != TARGET_PAGES:
                score["status"] = "failed"
                score["reason"] = "wrong_page_count"
            else:
                unreadable_pages = [
                    index + 1
                    for index in range(TARGET_PAGES)
                    if not normalized_text(source.pages[index])
                ]
                mismatches = [
                    index + 1
                    for index in range(TARGET_PAGES)
                    if normalized_text(source.pages[index])
                    != normalized_text(output.pages[index])
                ]
                score["checks"]["text_comparable_pages"] = TARGET_PAGES - len(unreadable_pages)
                score["checks"]["unreadable_source_pages"] = unreadable_pages
                score["checks"]["mismatched_pages"] = mismatches
                if unreadable_pages:
                    score["status"] = "blocked"
                    score["reason"] = "source_pages_need_visual_review"
                elif mismatches:
                    score["status"] = "failed"
                    score["reason"] = "page_content_differs_from_source"
                else:
                    if fitz is None:
                        score["status"] = "blocked"
                        score["reason"] = "visual_checker_unavailable"
                    else:
                        try:
                            source_render = fitz.open(str(options.input))
                            output_render = fitz.open(str(options.output))
                            rendered_mismatches = [
                                index + 1
                                for index in range(TARGET_PAGES)
                                if not same_rendered_page(source_render[index], output_render[index])
                            ]
                        except Exception as error:
                            score["status"] = "blocked"
                            score["reason"] = "visual_comparison_unavailable"
                            score["visual_error_type"] = type(error).__name__
                        else:
                            score["checks"]["render_comparable_pages"] = TARGET_PAGES
                            score["checks"]["rendered_mismatched_pages"] = rendered_mismatches
                            if rendered_mismatches:
                                score["status"] = "failed"
                                score["reason"] = "rendered_page_differs_from_source"
                            else:
                                score["status"] = "passed"
                                score["reason"] = "local_input_page_text_and_render_check"

    options.score_out.parent.mkdir(parents=True, exist_ok=True)
    options.score_out.write_text(json.dumps(score, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(score, ensure_ascii=False, indent=2))
    return 0 if score["status"] == "passed" else 1 if score["status"] == "failed" else 2


if __name__ == "__main__":
    sys.exit(main())
