"""Read-only structural inventory for existing stock-analysis outputs."""
import csv
import hashlib
import json
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[3]
INPUT = ROOT / "cases/private/theagentcompany-ds-stock-analysis-slides-local/inputs/stock_data.csv"
RUNS = {
    "Codex": ROOT / "runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/outputs",
    "DSH": ROOT / "runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/outputs",
    "DoubaoWork": ROOT / "runs/review/mac-pending-batch-log-20261211/recovered/outputs/DoubaoWork/TheAgentCompany/stock-analysis",
}


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def slide_inventory(path: Path) -> list[dict[str, object]]:
    ns = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main", "a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        slides = sorted((n for n in names if n.startswith("ppt/slides/slide") and n.endswith(".xml") and n.split("slide")[-1][:-4].isdigit()), key=lambda n: int(n.split("slide")[-1][:-4]))
        out = []
        for name in slides:
            root = ET.fromstring(z.read(name))
            out.append({
                "slide": int(name.split("slide")[-1][:-4]),
                "has_picture": bool(root.findall(".//p:pic", ns)),
                "picture_count": len(root.findall(".//p:pic", ns)),
                "has_text": bool(" ".join((x.text or "") for x in root.findall(".//a:t", ns)).strip()),
                "text": " ".join((x.text or "") for x in root.findall(".//a:t", ns)).strip()[:240],
            })
        return out


def csv_header(path: Path) -> dict[str, object]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        header = next(reader, [])
        rows = sum(1 for _ in reader)
    return {"path": str(path.relative_to(ROOT)), "sha256": sha(path), "header": header, "data_rows": rows}


def main() -> None:
    result: dict[str, object] = {"input": csv_header(INPUT), "products": {}}
    for name, outdir in RUNS.items():
        csv_path = outdir / "stock_cleaned.csv"
        pptx_path = outdir / "stock_analysis.pptx"
        script_path = outdir / "stock_analysis_script.md"
        result["products"][name] = {
            "csv": csv_header(csv_path),
            "pptx": {"path": str(pptx_path.relative_to(ROOT)), "sha256": sha(pptx_path), "slides": slide_inventory(pptx_path)},
            "script": {"path": str(script_path.relative_to(ROOT)), "sha256": sha(script_path), "bytes": script_path.stat().st_size},
        }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
