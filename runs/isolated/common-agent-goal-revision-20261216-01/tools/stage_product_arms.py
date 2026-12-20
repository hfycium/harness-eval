"""Make isolated, single-arm transfer folders from the frozen public package."""
import hashlib
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "product-package"
source_csv = PACKAGE / "orders.csv"
for arm in ("control", "target-revision"):
    arm_root = PACKAGE / arm
    shutil.copyfile(source_csv, arm_root / "orders.csv")
    sums = []
    for file in sorted(p for p in arm_root.rglob("*") if p.is_file() and p.name not in {"SHA256SUMS.txt", "TRANSFER-MANIFEST.json"}):
        sums.append(f"{hashlib.sha256(file.read_bytes()).hexdigest()}  {file.relative_to(arm_root).as_posix()}")
    (arm_root / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", encoding="ascii", newline="\n")
    (arm_root / "PACKAGE-README.md").write_text(
        "# Single-arm product package\n\n"
        f"Arm: `{arm}`. Attach only `orders.csv` and submit the three prompt files separately, in order, in one fresh session after S4 and run authorization. "
        "This folder excludes the other arm, answer, scorer, and calibration materials. Verify `SHA256SUMS.txt` and `TRANSFER-MANIFEST.json` before use.\n",
        encoding="utf-8", newline="\n")
    # Include the package README in the digest list as well.
    files = sorted(p for p in arm_root.rglob("*") if p.is_file() and p.name not in {"SHA256SUMS.txt", "TRANSFER-MANIFEST.json"})
    (arm_root / "SHA256SUMS.txt").write_text("\n".join(
        f"{hashlib.sha256(file.read_bytes()).hexdigest()}  {file.relative_to(arm_root).as_posix()}" for file in files) + "\n", encoding="ascii", newline="\n")
    print(arm, len(files), "payload files hashed")
