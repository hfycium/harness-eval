#!/usr/bin/env python3
"""Small endpoint-side verifier for the v1 transfer manifest contract."""
import hashlib
import json
import os
import pathlib
import sys

MANIFEST = "TRANSFER-MANIFEST.json"


def entries(root):
    result = {}
    for current, dirs, files in os.walk(root, followlinks=False):
        dirs.sort()
        files.sort()
        for name in dirs:
            path = pathlib.Path(current) / name
            if path.is_symlink():
                raise ValueError(f"symlink rejected: {path.relative_to(root)}")
        for name in files:
            path = pathlib.Path(current) / name
            relative = path.relative_to(root).as_posix()
            if relative == MANIFEST:
                continue
            if path.is_symlink() or not path.is_file():
                raise ValueError(f"non-regular file rejected: {relative}")
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            result[relative] = {"size_bytes": path.stat().st_size, "sha256": digest}
    return result


def verify(root):
    root = pathlib.Path(root).resolve(strict=True)
    manifest = json.loads((root / MANIFEST).read_text(encoding="utf-8"))
    listed = {item["path"]: item for item in manifest["files"]}
    if len(listed) != len(manifest["files"]):
        raise ValueError("duplicate paths in manifest")
    observed = entries(root)
    missing = sorted(set(listed) - set(observed))
    unexpected = sorted(set(observed) - set(listed))
    mismatched = sorted(
        name for name in listed.keys() & observed.keys()
        if listed[name]["size_bytes"] != observed[name]["size_bytes"]
        or listed[name]["sha256"] != observed[name]["sha256"]
    )
    result = {
        "status": "verified" if not (missing or unexpected or mismatched) else "failed",
        "batch_id": manifest.get("batch_id"),
        "transfer_id": manifest.get("transfer_id"),
        "declared_file_count": len(listed),
        "observed_file_count": len(observed),
        "missing": missing,
        "unexpected": unexpected,
        "mismatched": mismatched,
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if result["status"] != "verified":
        raise SystemExit(1)


def create_manifest(root, batch_id, transfer_id):
    root = pathlib.Path(root).resolve(strict=True)
    files = entries(root)
    data = {
        "schema_version": "1.0.0", "batch_id": batch_id,
        "transfer_id": transfer_id, "direction": "endpoint-to-local",
        "created_at": "synthetic-test", "file_count": len(files),
        "files": [{"path": name, **info} for name, info in sorted(files.items())],
    }
    target = root / MANIFEST
    with target.open("x", encoding="utf-8", newline="\n") as handle:
        json.dump(data, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


if __name__ == "__main__":
    action, *args = sys.argv[1:]
    if action == "verify":
        verify(args[0])
    elif action == "manifest":
        create_manifest(*args)
    else:
        raise SystemExit("usage: endpoint-manifest-helper.py verify ROOT | manifest ROOT BATCH TRANSFER")
