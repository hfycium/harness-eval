"""Verify and record the 16 listed hashes from the returned Mac attempt02."""
import hashlib
from pathlib import Path, PurePosixPath

root = Path(__file__).resolve().parents[4]
incoming = root / "runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02"
manifest = incoming / "SHA256SUMS.txt"
remote_prefix = "/Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2-attempt02/"
rows = []
for line in manifest.read_text(encoding="utf-8-sig").splitlines():
    digest, remote_path = line.split("  ", 1)
    if not remote_path.startswith(remote_prefix):
        raise SystemExit(f"unexpected remote path: {remote_path}")
    local_path = incoming / PurePosixPath(remote_path[len(remote_prefix):])
    actual = hashlib.sha256(local_path.read_bytes()).hexdigest() if local_path.is_file() else "MISSING"
    rows.append((local_path.relative_to(incoming).as_posix(), digest, actual, digest == actual))
if len(rows) != 16 or not all(row[3] for row in rows):
    raise SystemExit(f"verification failed: {sum(row[3] for row in rows)}/{len(rows)}")
result = incoming.parent / "verification.txt"
lines = [
    "# Mac attempt02 local receipt verification", "",
    "Remote result directory: " + remote_prefix.rstrip("/"),
    "Local incoming directory: " + str(incoming),
    f"SHA256SUMS entries: {len(rows)}; verified: {sum(row[3] for row in rows)}/{len(rows)}",
    f"Physical files including SHA256SUMS.txt: {sum(path.is_file() for path in incoming.rglob('*'))}",
    "Manifest file SHA-256: " + hashlib.sha256(manifest.read_bytes()).hexdigest(), "",
    "Count reconciliation: the returned run-record prose says 15 SHA256SUMS entries, but the returned checksum file has 16 lines; this receipt verifies all 16 listed entries. The source record is preserved unchanged.", "",
    "| relative file | listed SHA-256 | local SHA-256 | status |", "|---|---|---|---|"
]
lines.extend(f"| `{path}` | `{listed}` | `{actual}` | PASS |" for path, listed, actual, _ in rows)
result.write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"verified {len(rows)}/16 entries; evidence: {result}")
