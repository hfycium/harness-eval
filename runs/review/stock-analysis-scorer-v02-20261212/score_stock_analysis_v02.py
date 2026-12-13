"""Local deterministic structure scorer v0.2 for the existing TAC stock run.

This scorer is not the upstream 1.0.0 GPT-4o evaluator and never assigns a
numeric task total. It fixes slide inspection to count distinct image-bearing
slides across presentation order, allowing a separate text-only cover slide.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import zipfile
from pathlib import Path, PurePosixPath
import xml.etree.ElementTree as ET

EXPECTED_INPUT_SHA256 = "1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf"
NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def read_csv_rows(path: Path) -> list[list[str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as stream:
        return list(csv.reader(stream))


def compare_csv(input_path: Path, output_path: Path) -> dict[str, object]:
    source_rows = read_csv_rows(input_path)
    output_rows = read_csv_rows(output_path)
    source_header = source_rows[0] if source_rows else []
    output_header = output_rows[0] if output_rows else []
    return {
        "source_header": source_header,
        "output_header": output_header,
        "header_matches": source_header == output_header,
        "rows_match_exactly": source_rows == output_rows,
        "source_data_rows": max(0, len(source_rows) - 1),
        "output_data_rows": max(0, len(output_rows) - 1),
    }


def _slide_target(target: str) -> str:
    target = target.replace("\\", "/")
    if target.startswith("/"):
        return target.lstrip("/")
    return str(PurePosixPath("ppt") / target)


def inspect_pptx(path: Path) -> dict[str, object]:
    with zipfile.ZipFile(path) as package:
        presentation = ET.fromstring(package.read("ppt/presentation.xml"))
        relationships = ET.fromstring(package.read("ppt/_rels/presentation.xml.rels"))
        targets = {rel.get("Id"): _slide_target(rel.get("Target", "")) for rel in relationships.findall("rel:Relationship", NS)}
        slide_ids = presentation.findall("p:sldIdLst/p:sldId", NS)
        ordered_paths = [targets[item.get("{%s}id" % NS["r"], "")] for item in slide_ids]
        slides = []
        for position, package_path in enumerate(ordered_paths, start=1):
            root = ET.fromstring(package.read(package_path))
            picture_nodes = root.findall(".//p:pic", NS)
            texts = [item.text or "" for item in root.findall(".//a:t", NS) if (item.text or "").strip()]
            slides.append({
                "presentation_position": position,
                "package_path": package_path,
                "picture_count": len(picture_nodes),
                "has_picture": bool(picture_nodes),
                "has_text": bool(texts),
                "text": " ".join(texts),
            })
        image_slides = [slide for slide in slides if slide["has_picture"]]
        return {
            "slide_count": len(slides),
            "image_slide_positions": [slide["presentation_position"] for slide in image_slides],
            "image_slide_count": len(image_slides),
            "image_slides_all_have_text": all(slide["has_text"] for slide in image_slides),
            "exactly_five_distinct_image_slides": len(image_slides) == 5,
            "slides": slides,
        }


def script_has_five_sections(path: Path) -> bool:
    content = path.read_text(encoding="utf-8-sig")
    return all(
        re.search(rf"(?:^|\n)\s{{0,3}}#{{1,6}}\s*(?:slide|第)\s*{n}(?:\b|\s|[：:])", content, re.I)
        for n in range(1, 6)
    )


def score_run(run_dir: Path, input_path: Path) -> dict[str, object]:
    outputs = run_dir / "artifacts" / "outputs"
    csv_path = outputs / "stock_cleaned.csv"
    pptx_path = outputs / "stock_analysis.pptx"
    script_path = outputs / "stock_analysis_script.md"
    result: dict[str, object] = {
        "record_version": "0.2",
        "scorer_id": "theagentcompany-stock-analysis-local-v0.2",
        "scope": "deterministic_structure_only; no chart or script semantic score",
        "run_id": run_dir.name,
        "official_benchmark_score": None,
        "numeric_total": None,
        "input": {"path": str(input_path), "sha256": sha256(input_path), "matches_frozen_case": sha256(input_path) == EXPECTED_INPUT_SHA256},
        "artifacts": {},
        "checks": {},
        "manual_review_required": [
            "chart-topic correspondence and numeric data accuracy",
            "visual quality at full-slide size and content boundaries",
            "business meaning and factual support in slide explanations and script",
        ],
    }
    result["artifacts"] = {
        "csv": {"path": str(csv_path), "sha256": sha256(csv_path)},
        "pptx": {"path": str(pptx_path), "sha256": sha256(pptx_path)},
        "script": {"path": str(script_path), "sha256": sha256(script_path)},
    }
    csv_result = compare_csv(input_path, csv_path)
    pptx_result = inspect_pptx(pptx_path)
    script_ok = script_has_five_sections(script_path)
    result["checks"] = {
        "csv_header_matches_frozen_input": csv_result["header_matches"],
        "csv_rows_match_frozen_input_exactly": csv_result["rows_match_exactly"],
        "csv_details": csv_result,
        "pptx_has_exactly_five_distinct_image_slides": pptx_result["exactly_five_distinct_image_slides"],
        "each_image_slide_has_text": pptx_result["image_slides_all_have_text"],
        "pptx_details": pptx_result,
        "script_has_five_slide_sections": script_ok,
    }
    result["deterministic_status"] = "passed" if (
        csv_result["header_matches"] and csv_result["rows_match_exactly"] and
        pptx_result["exactly_five_distinct_image_slides"] and
        pptx_result["image_slides_all_have_text"] and script_ok
    ) else "failed"
    result["interpretation"] = (
        "A failed CSV check remains independent of the PPTX slide-structure result. "
        "No numeric score is produced; semantic and visual checks remain separate."
    )
    return result


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--run-dir", required=True, type=Path)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--score-out", required=True, type=Path)
    args = parser.parse_args()
    result = score_run(args.run_dir.resolve(), args.input.resolve())
    args.score_out.parent.mkdir(parents=True, exist_ok=True)
    args.score_out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["deterministic_status"] == "passed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
