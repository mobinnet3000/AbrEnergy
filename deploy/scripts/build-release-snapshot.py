#!/usr/bin/env python3
"""
Reproducible Full Release Snapshot Builder for AbarEnergy (Phase 31 R4).

Builds a complete, buildable, Linux-ready LF-normalized tarball from:
  1. `git archive <base_commit> -- . ':!AbrEnergy/media'` (explicitly excluding
     all 16,195 tracked media files!)
  2. Overlay of every entry from the specified JSON transfer manifest (R3/R4),
     verified strictly against raw + LF SHA-256 before packaging.

Also emits:
  - <output_tarball>.sha256             (SHA-256 of the final .tar.gz archive)
  - --full-manifest <path.json>         (complete manifest of every file in archive)
  - --full-sha256 <path.sha256>         (sha256sum file of every file in archive)

Strictly read-only with respect to repository source files and Git state.
Never reads or packages real `.env` files, private keys, or `AbrEnergy/media/`.
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import io
import json
import pathlib
import re
import subprocess
import sys
import tarfile
from typing import Any

BINARY_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".bmp", ".tiff", ".tif", ".avif",
    ".pdf", ".zip", ".gz", ".tar", ".tgz", ".bz2", ".xz", ".7z",
    ".woff", ".woff2", ".ttf", ".otf", ".eot",
    ".mp3", ".mp4", ".webm", ".ogg", ".wav", ".mov",
    ".pyc", ".pyo", ".so", ".dll", ".dylib", ".exe", ".bin", ".db", ".sqlite", ".sqlite3",
}

FORBIDDEN_EXACT_PATHS = {
    "abr-energy-frontend/src/components/shared/LocalizedLink.tsx",
    "abr-energy-frontend/src/middleware.ts.bak",
}

EXCLUDED_DIR_PREFIXES = (
    "AbrEnergy/media/",
    "AbrEnergy/staticfiles/",
    "AbrEnergy/.venv/",
    "AbrEnergy/venv/",
    "abr-energy-frontend/node_modules/",
    "abr-energy-frontend/.next/",
    "abr-energy-frontend/test-results/",
    "docs/",
    "test-results/",
    ".git/",
)

EXCLUDED_ANY_SEGMENTS = {
    "__pycache__",
    ".pytest_cache",
    ".git",
    "node_modules",
    ".venv",
    "venv",
}

FORBIDDEN_SECRET_SUFFIXES = (".pem", ".key", ".p12", ".pfx")
FORBIDDEN_SECRET_PREFIXES = ("id_rsa", "id_ed25519")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def is_excluded(rel_posix: str) -> bool:
    if rel_posix in FORBIDDEN_EXACT_PATHS:
        return True
    if any(rel_posix.startswith(p) for p in EXCLUDED_DIR_PREFIXES):
        return True
    if rel_posix.startswith("abr-energy-frontend/.next-"):
        return True
    parts = rel_posix.split("/")
    if any(seg in EXCLUDED_ANY_SEGMENTS for seg in parts):
        return True
    name = parts[-1]
    lower = name.lower()
    if name == ".env":
        return True
    if name.startswith(".env.") and not name.endswith(".example"):
        return True
    if any(lower.endswith(sfx) for sfx in FORBIDDEN_SECRET_SUFFIXES):
        return True
    if any(lower.startswith(pfx) for pfx in FORBIDDEN_SECRET_PREFIXES):
        return True
    return False


def is_binary_content(rel_posix: str, data: bytes) -> bool:
    ext = pathlib.PurePosixPath(rel_posix).suffix.lower()
    if ext in BINARY_EXTENSIONS:
        return True
    return b"\x00" in data


def normalize_if_text(rel_posix: str, data: bytes, force_binary: bool = False) -> tuple[bytes, bool]:
    if force_binary or is_binary_content(rel_posix, data):
        return data, True
    return data.replace(b"\r\n", b"\n"), False


def normalize_tar_mode(rel_posix: str, orig_mode: int, data: bytes) -> int:
    is_exec = bool(orig_mode & 0o111)
    if rel_posix.endswith(".sh") and data.startswith(b"#!"):
        is_exec = True
    if rel_posix.endswith(".py") and data.startswith(b"#!") and rel_posix.startswith("deploy/scripts/"):
        is_exec = True
    if rel_posix == "AbrEnergy/manage.py":
        is_exec = True
    return 0o755 if is_exec else 0o644


def verify_git_commit(repo_root: pathlib.Path, commit: str) -> None:
    if not re.match(r"^[0-9a-f]{40}$", commit):
        raise ValueError(f"base_commit must be 40-char lowercase hex, got: {commit!r}")
    res = subprocess.run(
        ["git", "cat-file", "-t", commit],
        cwd=repo_root,
        capture_output=True,
        text=True,
        check=False,
    )
    if res.returncode != 0 or res.stdout.strip() != "commit":
        raise RuntimeError(f"base_commit {commit} not found in git repository")


def load_base_archive_entries(repo_root: pathlib.Path, base_commit: str, include_docs: bool = False) -> dict[str, tuple[bytes, int]]:
    """Extracts base commit into memory via git archive, explicitly excluding AbrEnergy/media (and docs by default)."""
    cmd = ["git", "archive", "--format=tar", base_commit, "--", ".", ":!AbrEnergy/media"]
    if not include_docs:
        cmd.append(":!docs")
    proc = subprocess.run(cmd, cwd=repo_root, capture_output=True, check=True)
    files: dict[str, tuple[bytes, int]] = {}
    with tarfile.open(fileobj=io.BytesIO(proc.stdout), mode="r:") as tf:
        for member in tf.getmembers():
            if not member.isfile():
                continue
            rel = member.name.removeprefix("./")
            if rel.startswith("AbrEnergy/media/"):
                raise RuntimeError(f"CRITICAL: AbrEnergy/media leaked from git archive: {rel}")
            if not include_docs and rel.startswith("docs/"):
                raise RuntimeError(f"CRITICAL: docs/ leaked from git archive: {rel}")
            if is_excluded(rel) and not (include_docs and rel.startswith("docs/") and not rel.startswith("docs/reports/phase-31/")):
                continue
            fobj = tf.extractfile(member)
            if fobj is None:
                continue
            files[rel] = (fobj.read(), member.mode)
    return files


def build_snapshot(args: argparse.Namespace) -> int:
    repo_root = pathlib.Path(args.repo_root).resolve()
    manifest_path = pathlib.Path(args.manifest).resolve()
    output_tar = pathlib.Path(args.output).resolve()

    if not manifest_path.is_file():
        print(f"ERROR: Manifest not found: {manifest_path}", file=sys.stderr)
        return 1

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    base_commit = manifest["base_commit"]
    manifest_version = manifest.get("manifest_version", "unknown")
    overlay_entries = manifest["unified_snapshot_entries"]

    verify_git_commit(repo_root, base_commit)

    print(f"[1/4] Exporting base commit {base_commit} (explicitly excluding AbrEnergy/media/" + ("" if args.include_docs else " and docs/") + ")...")
    base_files = load_base_archive_entries(repo_root, base_commit, include_docs=args.include_docs)
    print(f"      Base files kept (after exclusions): {len(base_files)}")

    print(f"[2/4] Verifying and overlaying {len(overlay_entries)} entries from {manifest_path.name}...")
    final_records: dict[str, dict[str, Any]] = {}
    for rel, (raw_data, orig_mode) in base_files.items():
        norm_data, is_bin = normalize_if_text(rel, raw_data, force_binary=False)
        final_records[rel] = {
            "data": norm_data,
            "mode": normalize_tar_mode(rel, orig_mode, norm_data),
            "binary": is_bin,
            "source": "base_commit",
        }

    overlay_count = 0
    for entry in overlay_entries:
        rel = entry["path"]
        if is_excluded(rel):
            raise RuntimeError(f"Manifest entry violates exclusion policy: {rel}")
        src = repo_root / rel
        if not src.is_file() or src.is_symlink():
            raise RuntimeError(f"Overlay file missing or symlink: {src}")
        raw_bytes = src.read_bytes()
        if len(raw_bytes) != entry["size_bytes_raw"] or sha256_bytes(raw_bytes) != entry["sha256_raw"]:
            raise RuntimeError(
                f"Overlay RAW mismatch for {rel}: workspace file does not match manifest {manifest_version}"
            )
        is_bin = entry["line_ending"] == "binary"
        norm_bytes, _ = normalize_if_text(rel, raw_bytes, force_binary=is_bin)
        if len(norm_bytes) != entry["size_bytes_lf"] or sha256_bytes(norm_bytes) != entry["sha256_lf"]:
            raise RuntimeError(
                f"Overlay LF mismatch for {rel}: normalized bytes do not match manifest {manifest_version}"
            )
        orig_mode = final_records[rel]["mode"] if rel in final_records else 0o644
        final_records[rel] = {
            "data": norm_bytes,
            "mode": normalize_tar_mode(rel, orig_mode, norm_bytes),
            "binary": is_bin,
            "source": "overlay",
        }
        overlay_count += 1

    # Hard final safety assertions before writing archive
    sorted_paths = sorted(final_records.keys())
    media_hits = [p for p in sorted_paths if p.startswith("AbrEnergy/media/")]
    secret_hits = [
        p for p in sorted_paths
        if (
            pathlib.PurePosixPath(p).name == ".env"
            or (pathlib.PurePosixPath(p).name.startswith(".env.") and not p.endswith(".example"))
            or pathlib.PurePosixPath(p).name.lower().endswith(FORBIDDEN_SECRET_SUFFIXES)
            or pathlib.PurePosixPath(p).name.lower().startswith(FORBIDDEN_SECRET_PREFIXES)
        )
    ]
    forbidden_hits = [p for p in sorted_paths if p in FORBIDDEN_EXACT_PATHS]
    localized_link_refs_old = []
    for p in sorted_paths:
        if p.startswith("abr-energy-frontend/src/") and p.endswith((".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs")):
            if b"components/shared/LocalizedLink" in final_records[p]["data"]:
                localized_link_refs_old.append(p)

    if media_hits or secret_hits or forbidden_hits or localized_link_refs_old:
        raise RuntimeError(
            f"Safety gate failed: media_hits={len(media_hits)} secret_hits={len(secret_hits)} "
            f"forbidden_hits={len(forbidden_hits)} old_localized_link_refs={len(localized_link_refs_old)}"
        )

    # Check required build roots exist
    required_markers = [
        "AbrEnergy/manage.py",
        "AbrEnergy/requirements/production.txt",
        "AbrEnergy/apps/core/migrations/0005_sitesettings_typography_settings.py",
        "abr-energy-frontend/package.json",
        "abr-energy-frontend/package-lock.json",
        "abr-energy-frontend/next.config.ts",
        "abr-energy-frontend/tsconfig.json",
        "abr-energy-frontend/src/i18n/localized-link.tsx",
        "deploy/scripts/deploy.sh",
        "deploy/scripts/backup.sh",
        "deploy/scripts/smoke-test.sh",
        "deploy/scripts/verify-manifest.py",
        "deploy/nginx/abarenergy.conf",
        "deploy/nginx/snippets/abarenergy-security-headers.conf",
        "deploy/systemd/abarenergy-backend.service",
        "deploy/systemd/abarenergy-frontend.service",
    ]
    missing_markers = [m for m in required_markers if m not in final_records]
    if missing_markers:
        raise RuntimeError(f"Snapshot missing required build/deploy files: {missing_markers}")

    print(f"[3/4] Writing deterministic LF-normalized tarball: {output_tar}")
    output_tar.parent.mkdir(parents=True, exist_ok=True)
    with output_tar.open("wb") as raw_fh:
        with gzip.GzipFile(filename="", mode="wb", fileobj=raw_fh, mtime=0) as gz_fh:
            with tarfile.open(fileobj=gz_fh, mode="w", format=tarfile.GNU_FORMAT) as tf:
                for rel in sorted_paths:
                    rec = final_records[rel]
                    data = rec["data"]
                    info = tarfile.TarInfo(name=rel)
                    info.size = len(data)
                    info.mode = rec["mode"]
                    info.uid = 0
                    info.gid = 0
                    info.uname = "root"
                    info.gname = "root"
                    info.mtime = 0
                    tf.addfile(info, io.BytesIO(data))

    tar_bytes = output_tar.read_bytes()
    tar_sha256 = sha256_bytes(tar_bytes)
    tar_size = len(tar_bytes)
    tar_sha_file = pathlib.Path(str(output_tar) + ".sha256")
    tar_sha_file.write_text(f"{tar_sha256}  {output_tar.name}\n", encoding="utf-8", newline="\n")

    print(f"[4/4] Writing full snapshot manifest & checksums...")
    fe_count = sum(1 for p in sorted_paths if p.startswith("abr-energy-frontend/"))
    be_count = sum(1 for p in sorted_paths if p.startswith("AbrEnergy/"))
    deploy_count = sum(1 for p in sorted_paths if p.startswith("deploy/"))
    bin_count = sum(1 for p in sorted_paths if final_records[p]["binary"])

    files_list = []
    sha_lines = []
    for rel in sorted_paths:
        rec = final_records[rel]
        digest = sha256_bytes(rec["data"])
        size = len(rec["data"])
        files_list.append({
            "path": rel,
            "size_bytes": size,
            "sha256": digest,
            "mode": oct(rec["mode"]),
            "binary": rec["binary"],
            "source": rec["source"],
        })
        sha_lines.append(f"{digest}  {rel}")

    full_manifest_obj = {
        "manifest_version": f"full-snapshot-{manifest_version}",
        "source_overlay_manifest": manifest_path.as_posix().split(repo_root.as_posix() + "/")[-1],
        "base_commit": base_commit,
        "archive": {
            "filename": output_tar.name,
            "size_bytes": tar_size,
            "sha256": tar_sha256,
            "line_endings_normalized_to_lf": True,
            "explicit_git_archive_exclusion": ":!AbrEnergy/media" if args.include_docs else ":!AbrEnergy/media :!docs",
        },
        "counts": {
            "total_files": len(sorted_paths),
            "base_commit_only_files": len(sorted_paths) - overlay_count,
            "overlay_entries_applied": overlay_count,
            "frontend_files": fe_count,
            "backend_files": be_count,
            "deploy_files": deploy_count,
            "binary_files_preserved": bin_count,
            "text_files_lf_normalized": len(sorted_paths) - bin_count,
        },
        "safety_checks": {
            "media_files_included": len(media_hits),
            "secret_or_env_files_included": len(secret_hits),
            "forbidden_vps_only_files_included": len(forbidden_hits),
            "old_localized_link_imports": len(localized_link_refs_old),
            "required_build_markers_present": True,
        },
        "files": files_list,
    }

    if args.full_manifest:
        fm_path = pathlib.Path(args.full_manifest).resolve()
        fm_path.parent.mkdir(parents=True, exist_ok=True)
        fm_path.write_text(json.dumps(full_manifest_obj, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"      Full manifest: {fm_path}")

    if args.full_sha256:
        fs_path = pathlib.Path(args.full_sha256).resolve()
        fs_path.parent.mkdir(parents=True, exist_ok=True)
        fs_path.write_text("\n".join(sha_lines) + "\n", encoding="utf-8", newline="\n")
        print(f"      Full sha256  : {fs_path}")

    print(
        f"SNAPSHOT BUILT OK: {output_tar.name} bytes={tar_size} sha256={tar_sha256} "
        f"total_files={len(sorted_paths)} (FE={fe_count}, BE={be_count}, deploy={deploy_count}, media=0, secrets=0)"
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build reproducible LF-normalized AbarEnergy release snapshot tarball.")
    parser.add_argument("--repo-root", default=".", help="Path to git repository root.")
    parser.add_argument("--manifest", required=True, help="Path to overlay JSON manifest (R3/R4).")
    parser.add_argument("--output", required=True, help="Output .tar.gz path.")
    parser.add_argument("--full-manifest", default="", help="Optional output path for full snapshot JSON manifest.")
    parser.add_argument("--full-sha256", default="", help="Optional output path for full snapshot .sha256 file.")
    parser.add_argument("--include-docs", action="store_true", default=False, help="Include tracked docs/ directory (excluded by default to keep deploy snapshot small).")
    args = parser.parse_args()
    return build_snapshot(args)


if __name__ == "__main__":
    raise SystemExit(main())
