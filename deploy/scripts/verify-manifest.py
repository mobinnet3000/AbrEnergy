#!/usr/bin/env python3
"""
Strict JSON Manifest + Raw/LF SHA-256 Verifier for AbarEnergy Phase 31+ releases.

Supports:
  1. Overlay transfer manifests (schema: transfer-manifest-phase31-r3 / r4)
     with `base_commit` and `unified_snapshot_entries` (sha256_raw, sha256_lf,
     size_bytes_raw, size_bytes_lf, line_ending).
  2. Full snapshot manifests (schema: full-snapshot-phase31-r4)
     with `base_commit` and `files` (exact complete file list inside tarball).

Exits 0 ONLY if every check passes with zero mismatches and zero forbidden files.
Never prints secret contents.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import re
import sys
from typing import Any

HEX40_RE = re.compile(r"^[0-9a-f]{40}$")
HEX64_RE = re.compile(r"^[0-9a-f]{64}$")

FORBIDDEN_EXACT_PATHS = (
    "abr-energy-frontend/src/components/shared/LocalizedLink.tsx",
    "abr-energy-frontend/src/middleware.ts.bak",
)

FORBIDDEN_NAME_SUFFIXES = (".pem", ".key", ".p12", ".pfx")
FORBIDDEN_NAME_PREFIXES = ("id_rsa", "id_ed25519")

ALLOWED_ENV_EXAMPLES = (".example",)

# Directories skipped when scanning a released backend/frontend tree for extra/forbidden files
RUNTIME_SKIP_DIRS = {
    ".next",
    "node_modules",
    ".venv",
    "venv",
    "__pycache__",
    ".pytest_cache",
    "test-results",
    ".git",
}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def normalize_lf(data: bytes) -> bytes:
    return data.replace(b"\r\n", b"\n")


def validate_rel_path(rel_path: str) -> None:
    if not rel_path or not isinstance(rel_path, str):
        raise ValueError(f"Invalid empty/non-string path: {rel_path!r}")
    if "\\" in rel_path or "\x00" in rel_path:
        raise ValueError(f"Forbidden backslash or NUL in manifest path: {rel_path!r}")
    if rel_path.startswith("/") or re.match(r"^[A-Za-z]:", rel_path):
        raise ValueError(f"Absolute path forbidden in manifest: {rel_path!r}")
    parts = rel_path.split("/")
    if any(p in ("", ".", "..") for p in parts):
        raise ValueError(f"Unsafe path segment in manifest: {rel_path!r}")


def is_forbidden_env_path(rel_posix: str) -> bool:
    name = pathlib.PurePosixPath(rel_posix).name
    if name == ".env":
        return True
    if name.startswith(".env."):
        if any(name.endswith(sfx) for sfx in ALLOWED_ENV_EXAMPLES):
            return False
        return True
    return False


def is_forbidden_secret_filename(name: str) -> bool:
    lower = name.lower()
    if any(lower.endswith(sfx) for sfx in FORBIDDEN_NAME_SUFFIXES):
        return True
    if any(lower.startswith(pfx) for pfx in FORBIDDEN_NAME_PREFIXES):
        return True
    return False


def parse_sha256_file(path: pathlib.Path) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for line_no, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line:
            continue
        m = re.match(r"^([0-9a-f]{64})\s+\*?(.+)$", line)
        if not m:
            raise ValueError(f"Malformed sha256 line {line_no} in {path}: {line!r}")
        digest, rel = m.group(1), m.group(2).replace("\\", "/")
        validate_rel_path(rel)
        if rel in mapping:
            raise ValueError(f"Duplicate path in {path}: {rel}")
        mapping[rel] = digest
    return mapping


def load_manifest(manifest_path: pathlib.Path) -> tuple[str, list[dict[str, Any]], bool]:
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError("Manifest root must be a JSON object.")

    version = str(data.get("manifest_version", ""))
    base_commit = data.get("base_commit", "")
    if not version:
        raise ValueError("Manifest missing 'manifest_version'.")
    if not isinstance(base_commit, str) or not HEX40_RE.match(base_commit):
        raise ValueError(f"Manifest 'base_commit' must be 40-char lowercase hex (got: {base_commit!r}).")

    if "unified_snapshot_entries" in data:
        raw_entries = data["unified_snapshot_entries"]
        is_full = False
    elif "files" in data:
        raw_entries = data["files"]
        is_full = True
    else:
        raise ValueError("Manifest must contain 'unified_snapshot_entries' or 'files'.")

    if not isinstance(raw_entries, list) or not raw_entries:
        raise ValueError("Manifest entries list must be a non-empty JSON array.")

    seen: set[str] = set()
    entries: list[dict[str, Any]] = []
    for idx, entry in enumerate(raw_entries):
        if not isinstance(entry, dict):
            raise ValueError(f"Entry {idx} is not an object.")
        rel = entry.get("path")
        validate_rel_path(rel)
        if rel in seen:
            raise ValueError(f"Duplicate path in manifest: {rel}")
        seen.add(rel)

        if is_full:
            for key in ("sha256", "size_bytes"):
                if key not in entry:
                    raise ValueError(f"Full snapshot entry {rel} missing {key}.")
            if not isinstance(entry["sha256"], str) or not HEX64_RE.match(entry["sha256"]):
                raise ValueError(f"Invalid sha256 for {rel}.")
            if not isinstance(entry["size_bytes"], int) or entry["size_bytes"] < 0:
                raise ValueError(f"Invalid size_bytes for {rel}.")
        else:
            for key in ("sha256_raw", "sha256_lf", "size_bytes_raw", "size_bytes_lf", "line_ending"):
                if key not in entry:
                    raise ValueError(f"Entry {rel} missing required key '{key}'.")
            for hkey in ("sha256_raw", "sha256_lf"):
                if not isinstance(entry[hkey], str) or not HEX64_RE.match(entry[hkey]):
                    raise ValueError(f"Invalid {hkey} for {rel}.")
            for skey in ("size_bytes_raw", "size_bytes_lf"):
                if not isinstance(entry[skey], int) or entry[skey] < 0:
                    raise ValueError(f"Invalid {skey} for {rel}.")
            if entry["line_ending"] not in ("lf", "crlf", "mixed", "binary"):
                raise ValueError(f"Invalid line_ending '{entry['line_ending']}' for {rel}.")

        entries.append(entry)

    return base_commit, entries, is_full


def map_entry_path(rel: str, scope: str) -> str | None:
    if scope == "all":
        return rel
    if scope == "backend":
        return rel[len("AbrEnergy/"):] if rel.startswith("AbrEnergy/") else None
    if scope == "frontend":
        return rel[len("abr-energy-frontend/"):] if rel.startswith("abr-energy-frontend/") else None
    if scope == "deploy":
        return rel if rel.startswith("deploy/") else None
    raise ValueError(f"Unsupported scope: {scope}")


def scan_forbidden_and_extra(
    root: pathlib.Path,
    scope: str,
    expected_full_paths: set[str] | None,
    allow_runtime_dirs: bool,
) -> list[str]:
    errors: list[str] = []

    if scope == "all":
        for frel in FORBIDDEN_EXACT_PATHS:
            fp = root / frel
            if fp.exists() or fp.is_symlink():
                errors.append(f"FORBIDDEN_FILE_PRESENT: {frel}")
        media_dir = root / "AbrEnergy" / "media"
        if media_dir.exists() and not media_dir.is_symlink():
            for child in media_dir.rglob("*"):
                if child.is_file():
                    errors.append(
                        f"FORBIDDEN_MEDIA_FILE_IN_SNAPSHOT: {child.relative_to(root).as_posix()}"
                    )
                    break

    elif scope == "frontend":
        for frel in FORBIDDEN_EXACT_PATHS:
            if frel.startswith("abr-energy-frontend/"):
                sub = frel[len("abr-energy-frontend/"):]
                fp = root / sub
                if fp.exists() or fp.is_symlink():
                    errors.append(f"FORBIDDEN_FILE_PRESENT: {sub}")

    # Walk for forbidden secret files (and optional extra file check when verifying a full snapshot)
    for p in root.rglob("*"):
        if p.is_symlink():
            # Live release dirs legitimately contain symlinks like .env, media, staticfiles, .venv
            continue
        try:
            rel_local = p.relative_to(root).as_posix()
        except ValueError:
            continue
        parts = rel_local.split("/")
        if allow_runtime_dirs and any(part in RUNTIME_SKIP_DIRS for part in parts):
            continue
        if not p.is_file():
            continue

        if scope == "backend":
            if parts[0] in ("media", "staticfiles"):
                continue
            rel_global = f"AbrEnergy/{rel_local}"
        elif scope == "frontend":
            rel_global = f"abr-energy-frontend/{rel_local}"
        else:
            rel_global = rel_local

        name = p.name
        if is_forbidden_env_path(rel_global):
            errors.append(f"FORBIDDEN_ENV_FILE: {rel_global}")
        elif is_forbidden_secret_filename(name):
            errors.append(f"FORBIDDEN_SECRET_FILE: {rel_global}")

        if expected_full_paths is not None and scope == "all":
            if rel_global not in expected_full_paths:
                errors.append(f"EXTRA_UNMANIFESTED_FILE: {rel_global}")

    return errors


def verify(args: argparse.Namespace) -> int:
    manifest_path = pathlib.Path(args.manifest)
    root = pathlib.Path(args.root)

    if not manifest_path.is_file():
        print(f"ERROR: Manifest file missing: {manifest_path}", file=sys.stderr)
        return 1
    if not root.is_dir():
        print(f"ERROR: Target root directory missing: {root}", file=sys.stderr)
        return 1

    try:
        base_commit, entries, is_full = load_manifest(manifest_path)
    except Exception as exc:
        print(f"ERROR: Invalid manifest schema ({manifest_path}): {exc}", file=sys.stderr)
        return 1

    if args.expected_base_commit and base_commit != args.expected_base_commit:
        print(
            f"ERROR: base_commit mismatch: manifest={base_commit} expected={args.expected_base_commit}",
            file=sys.stderr,
        )
        return 1

    # Cross-check companion .sha256 files against manifest JSON when provided
    if not is_full:
        if args.sha256_raw:
            raw_map = parse_sha256_file(pathlib.Path(args.sha256_raw))
            manifest_raw = {e["path"]: e["sha256_raw"] for e in entries}
            if raw_map != manifest_raw:
                extra = sorted(set(raw_map) - set(manifest_raw))
                missing = sorted(set(manifest_raw) - set(raw_map))
                diff = sorted(k for k in set(raw_map) & set(manifest_raw) if raw_map[k] != manifest_raw[k])
                print(
                    f"ERROR: sha256_raw file mismatch vs manifest JSON "
                    f"(extra={len(extra)}, missing={len(missing)}, diff={len(diff)})",
                    file=sys.stderr,
                )
                return 1
        if args.sha256_lf:
            lf_map = parse_sha256_file(pathlib.Path(args.sha256_lf))
            manifest_lf = {e["path"]: e["sha256_lf"] for e in entries}
            if lf_map != manifest_lf:
                extra = sorted(set(lf_map) - set(manifest_lf))
                missing = sorted(set(manifest_lf) - set(lf_map))
                diff = sorted(k for k in set(lf_map) & set(manifest_lf) if lf_map[k] != manifest_lf[k])
                print(
                    f"ERROR: sha256_lf file mismatch vs manifest JSON "
                    f"(extra={len(extra)}, missing={len(missing)}, diff={len(diff)})",
                    file=sys.stderr,
                )
                return 1

    expected_full_paths: set[str] | None = None
    if args.full_manifest:
        full_bc, full_entries, full_flag = load_manifest(pathlib.Path(args.full_manifest))
        if not full_flag:
            print(f"ERROR: --full-manifest must use 'files' schema: {args.full_manifest}", file=sys.stderr)
            return 1
        if full_bc != base_commit:
            print(
                f"ERROR: full manifest base_commit ({full_bc}) != manifest base_commit ({base_commit})",
                file=sys.stderr,
            )
            return 1
        expected_full_paths = {e["path"] for e in full_entries}
    elif is_full and args.check_extra:
        expected_full_paths = {e["path"] for e in entries}

    errors: list[str] = []
    checked = 0
    matched_raw = 0
    matched_lf = 0
    matched_both = 0

    for entry in entries:
        rel_global = entry["path"]
        rel_local = map_entry_path(rel_global, args.scope)
        if rel_local is None:
            continue
        target = root / rel_local
        if not target.is_file() or target.is_symlink():
            errors.append(f"MISSING_OR_SYMLINK: {rel_global} (expected regular file at {target})")
            continue

        raw_bytes = target.read_bytes()
        actual_size = len(raw_bytes)
        actual_sha = sha256_bytes(raw_bytes)
        checked += 1

        if is_full:
            if actual_size != entry["size_bytes"] or actual_sha != entry["sha256"]:
                errors.append(
                    f"FULL_MISMATCH: {rel_global} "
                    f"(size {actual_size}!={entry['size_bytes']} or sha {actual_sha}!={entry['sha256']})"
                )
            else:
                matched_lf += 1
            continue

        is_binary = entry["line_ending"] == "binary"
        raw_ok = (actual_size == entry["size_bytes_raw"] and actual_sha == entry["sha256_raw"])
        lf_ok = (actual_size == entry["size_bytes_lf"] and actual_sha == entry["sha256_lf"])

        if args.mode == "raw":
            if not raw_ok:
                errors.append(
                    f"RAW_MISMATCH: {rel_global} "
                    f"(size {actual_size}!={entry['size_bytes_raw']} or sha {actual_sha}!={entry['sha256_raw']})"
                )
                continue
            if not is_binary:
                norm_bytes = normalize_lf(raw_bytes)
                norm_sha = sha256_bytes(norm_bytes)
                if len(norm_bytes) != entry["size_bytes_lf"] or norm_sha != entry["sha256_lf"]:
                    errors.append(f"NORMALIZED_LF_MISMATCH: {rel_global}")
                    continue
            matched_raw += 1
        elif args.mode == "lf":
            if not lf_ok:
                errors.append(
                    f"LF_MISMATCH: {rel_global} "
                    f"(size {actual_size}!={entry['size_bytes_lf']} or sha {actual_sha}!={entry['sha256_lf']})"
                )
                continue
            matched_lf += 1
        else:  # auto
            if not raw_ok and not lf_ok:
                errors.append(
                    f"AUTO_MISMATCH: {rel_global} "
                    f"(size={actual_size} sha={actual_sha}; expected raw={entry['sha256_raw']} or lf={entry['sha256_lf']})"
                )
                continue
            if not is_binary:
                norm_bytes = normalize_lf(raw_bytes)
                norm_sha = sha256_bytes(norm_bytes)
                if len(norm_bytes) != entry["size_bytes_lf"] or norm_sha != entry["sha256_lf"]:
                    errors.append(f"NORMALIZED_LF_MISMATCH: {rel_global}")
                    continue
            if raw_ok and lf_ok:
                matched_both += 1
            elif lf_ok:
                matched_lf += 1
            else:
                matched_raw += 1

    if checked == 0:
        errors.append(f"ZERO_ENTRIES_CHECKED for scope={args.scope}")

    if args.check_forbidden or (expected_full_paths is not None and args.check_extra):
        scan_errors = scan_forbidden_and_extra(
            root=root,
            scope=args.scope,
            expected_full_paths=expected_full_paths if args.check_extra else None,
            allow_runtime_dirs=(args.scope != "all"),
        )
        errors.extend(scan_errors)

    if errors:
        print(f"MANIFEST VERIFICATION FAILED ({len(errors)} error(s), checked={checked}, scope={args.scope}, mode={args.mode}):", file=sys.stderr)
        for err in errors[:30]:
            print(f"  - {err}", file=sys.stderr)
        if len(errors) > 30:
            print(f"  ... and {len(errors) - 30} more error(s).", file=sys.stderr)
        return 1

    print(
        f"MANIFEST VERIFICATION PASSED: schema={'full' if is_full else 'overlay'} "
        f"base_commit={base_commit} scope={args.scope} mode={args.mode} "
        f"checked={checked} matched_both={matched_both} matched_lf={matched_lf} matched_raw={matched_raw}"
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify AbarEnergy JSON release manifest & Raw/LF checksums.")
    parser.add_argument("--manifest", required=True, help="Path to JSON manifest file.")
    parser.add_argument("--root", required=True, help="Root directory to verify against.")
    parser.add_argument("--scope", choices=("all", "backend", "frontend", "deploy"), default="all")
    parser.add_argument("--mode", choices=("auto", "raw", "lf"), default="auto")
    parser.add_argument("--expected-base-commit", default="", help="Optional 40-char SHA base_commit guard.")
    parser.add_argument("--sha256-raw", default="", help="Optional companion raw .sha256 file to cross-check.")
    parser.add_argument("--sha256-lf", default="", help="Optional companion LF .sha256 file to cross-check.")
    parser.add_argument("--full-manifest", default="", help="Optional full snapshot manifest to detect extra files.")
    parser.add_argument("--check-forbidden", action="store_true", default=True)
    parser.add_argument("--no-check-forbidden", dest="check_forbidden", action="store_false")
    parser.add_argument("--check-extra", action="store_true", default=False)
    args = parser.parse_args()
    return verify(args)


if __name__ == "__main__":
    raise SystemExit(main())
