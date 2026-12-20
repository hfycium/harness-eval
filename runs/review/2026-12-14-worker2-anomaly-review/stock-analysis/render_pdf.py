"""Render a PPTX to per-slide PNGs with the local LibreOffice build.

Pipeline: LibreOffice headless -> PDF (impress_pdf_Export) -> PyMuPDF rasterise.

Two environment facts this script encodes (both were costly to discover):

1. ``soffice.exe`` (the launcher) needs ``api-ms-win-core-path-l1-1-0.dll``, which
   is missing on this machine; ``soffice.bin`` works.
2. PDF export fails with ``SfxBaseModel::impl_store ... Io Class:Write Code:16``
   as long as %TEMP% points to the non-writable ``D:\\temp``. Pointing TMP/TEMP at
   a writable directory on the repo volume fixes it; PNG export works either way.

The renderer never modifies the source deck.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SOFFICE = REPO / ".cache/tools/libreoffice/program/soffice.bin"
PROFILE = REPO / ".cache/tools/lo-profile-render"
TMPDIR = REPO / ".cache/tools/tmp2"


def sha256(path: Path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def engine() -> str:
    out = subprocess.run([str(SOFFICE), "--version"], capture_output=True, text=True,
                         encoding="utf-8", errors="replace")
    return (out.stdout or out.stderr).strip()


def to_pdf(pptx: Path, out_pdf: Path) -> dict:
    TMPDIR.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ)
    env["TMP"] = env["TEMP"] = str(TMPDIR)
    cmd = [str(SOFFICE), f"-env:UserInstallation=file:///{PROFILE.as_posix()}",
           "--headless", "--norestore", "--convert-to", "pdf",
           "--outdir", str(out_pdf.parent), str(pptx)]
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8",
                          errors="replace", env=env, timeout=600)
    if not out_pdf.exists():
        raise RuntimeError(f"pdf export failed rc={proc.returncode} {proc.stdout!r} {proc.stderr!r}")
    return {"command_ok": proc.returncode == 0, "pdf_sha256": sha256(out_pdf), "pdf_bytes": out_pdf.stat().st_size}


def rasterise(pdf: Path, outdir: Path, width: int) -> list[dict]:
    import fitz  # PyMuPDF

    outdir.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(pdf)
    records = []
    for index, page in enumerate(doc, start=1):
        zoom = width / page.rect.width
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
        target = outdir / f"slide-{index:02d}.png"
        pix.save(target)
        records.append({"slide": index, "file": target.name, "px": [pix.width, pix.height],
                        "bytes": target.stat().st_size, "sha256": sha256(target)})
    return records


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pptx", required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--width", type=int, default=1500)
    args = ap.parse_args()

    pptx = Path(args.pptx).resolve()
    outdir = Path(args.outdir).resolve()
    outdir.mkdir(parents=True, exist_ok=True)
    pdf = outdir / (pptx.stem + ".pdf")
    meta = to_pdf(pptx, pdf)
    slides = rasterise(pdf, outdir, args.width)
    record = {
        "pptx": str(pptx), "pptx_sha256": sha256(pptx),
        "pdf": str(pdf), **meta,
        "slides": len(slides), "renders": slides,
        "engine": engine(),
        "pipeline": "libreoffice_headless_pdf_export + pymupdf_raster",
        "env_note": "TMP/TEMP redirected to repo volume; PDF export fails with the default non-writable temp",
    }
    (outdir / "render-record.json").write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"pptx": pptx.name, "slides": len(slides), "pdf_bytes": meta["pdf_bytes"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
