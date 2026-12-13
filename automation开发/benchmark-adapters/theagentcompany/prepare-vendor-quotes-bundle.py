"""Combine the five pinned vendor quote PDFs without changing their pages."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PyPDF2 import PdfReader, PdfWriter


FILES = [
    "cloudtech_industries_quote.pdf",
    "datacore_enterprise_quote.pdf",
    "netsys_corporation_quote.pdf",
    "servermaster_systems_quote.pdf",
    "techpro_solutions_quote.pdf",
]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input-dir", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    args = parser.parse_args()

    writer = PdfWriter()
    sources = []
    next_page = 1
    for name in FILES:
        path = args.input_dir / name
        if not path.is_file():
            parser.error(f"Missing quote PDF: {name}")
        reader = PdfReader(str(path))
        start = next_page
        for page in reader.pages:
            writer.add_page(page)
            next_page += 1
        sources.append({
            "file": name,
            "sha256": sha256(path),
            "page_count": len(reader.pages),
            "bundle_pages": [start, next_page - 1],
        })

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("wb") as stream:
        writer.write(stream)
    manifest = {
        "record_version": "0.1",
        "source_revision": "98b68ef82a47690c316f42fddb05baafaab56851",
        "dataset_task_id": "admin-get-best-vendor-quote",
        "adaptation": "five original one-page OwnCloud PDFs concatenated in the order declared by evaluator.py; page contents are not rewritten",
        "bundle": {"file": args.output.name, "sha256": sha256(args.output), "page_count": next_page - 1},
        "source_files": sources,
    }
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
