#!/usr/bin/env python3
"""Extract OLM v2.0.0 assets and reverse-engineer strings from libapp.so."""

import io
import os
import re
import zipfile
from pathlib import Path

XAPK_PATH = Path("/Users/idk/Downloads/OLM_2.0.0_APKPure.xapk")
ROOT_DIR = Path("/Users/idk/.gemini/antigravity/scratch/olm-twin")
PUBLIC_DIR = ROOT_DIR / "public"
RE_DIR = ROOT_DIR / "re" / "extracted"


def main() -> None:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    RE_DIR.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(XAPK_PATH) as xapk:
        # 1. Extract root icon.png and manifest.json
        if "icon.png" in xapk.namelist():
            (PUBLIC_DIR / "icon.png").write_bytes(xapk.read("icon.png"))
        if "manifest.json" in xapk.namelist():
            (RE_DIR / "xapk_manifest.json").write_bytes(xapk.read("manifest.json"))

        # 2. Extract all flutter assets under assets/flutter_assets/assets/ into public/assets/
        base_data = io.BytesIO(xapk.read("vn.olm.olmapp.apk"))
        extracted_assets = []
        with zipfile.ZipFile(base_data) as base_apk:
            for name in base_apk.namelist():
                prefix = "assets/flutter_assets/assets/"
                if name.startswith(prefix) and not name.endswith("/"):
                    rel = name[len("assets/flutter_assets/") :]
                    out_path = PUBLIC_DIR / rel
                    out_path.parent.mkdir(parents=True, exist_ok=True)
                    out_path.write_bytes(base_apk.read(name))
                    extracted_assets.append(rel)
            if "assets/flutter_assets/FontManifest.json" in base_apk.namelist():
                (RE_DIR / "FontManifest.json").write_bytes(
                    base_apk.read("assets/flutter_assets/FontManifest.json")
                )

        # 3. Analyze libapp.so from config.arm64_v8a.apk
        arm_data = io.BytesIO(xapk.read("config.arm64_v8a.apk"))
        with zipfile.ZipFile(arm_data) as arm_apk:
            libapp = arm_apk.read("lib/arm64-v8a/libapp.so")

    # Extract printable ASCII & UTF-8 strings (length >= 4)
    raw_strings = [m.decode("utf-8", "ignore") for m in re.findall(rb"[\x20-\x7e\r\n\t]{4,}", libapp)]
    # Also grab Vietnamese / UTF-8 strings around ASCII or standalone
    all_lines = []
    for s in raw_strings:
        for line in s.splitlines():
            line = line.strip()
            if len(line) >= 3:
                all_lines.append(line)

    # Modules
    modules = sorted(
        set(
            m.decode("utf-8", "ignore")
            for m in re.findall(rb"package:olm/[a-zA-Z0-9_./-]+", libapp)
        )
    )
    (RE_DIR / "modules.txt").write_text("\n".join(modules) + "\n", encoding="utf-8")

    # URLs & API paths
    urls = sorted(
        set(
            m.decode("utf-8", "ignore")
            for m in re.findall(rb"https?://[a-zA-Z0-9._:/?=&%+#~-]+", libapp)
        )
    )
    api_paths = sorted(
        set(
            m.decode("utf-8", "ignore")
            for m in re.findall(
                rb"(?:^|[\x00\"'`\s])(/(?:api|graphql|oauth|auth|login|logout|register|user|users|course|courses|lesson|class|question|assignment|webview|upload|v1|v2)[a-zA-Z0-9._/?=&%+#-]*)",
                libapp,
            )
        )
    )
    endpoints_out = [
        "=== OLM URLs ===",
        *[u for u in urls if "olm" in u.lower()],
        "",
        "=== Other URLs ===",
        *[u for u in urls if "olm" not in u.lower()],
        "",
        "=== Candidate API Paths ===",
        *api_paths,
    ]
    (RE_DIR / "endpoints.txt").write_text("\n".join(endpoints_out) + "\n", encoding="utf-8")

    # GraphQL queries / mutations / fragments
    gql_blocks = []
    for m in re.finditer(rb"(?:query|mutation|subscription|fragment)\s+[A-Za-z0-9_]+[\s\S]{10,4000}?\}", libapp):
        chunk = m.group(0)
        # Heuristic: keep chunks that are mostly printable ASCII and contain '{'
        if b"{" in chunk and sum(32 <= b <= 126 or b in (9, 10, 13) for b in chunk) / len(chunk) > 0.92:
            gql_blocks.append(chunk.decode("utf-8", "ignore").strip())
    # Deduplicate while preserving order
    seen_gql = set()
    unique_gql = []
    for blk in gql_blocks:
        if blk not in seen_gql:
            seen_gql.add(blk)
            unique_gql.append(blk)

    # Also find single-line or compact graphql fields/operations
    gql_ops = sorted(
        set(
            m.decode("utf-8", "ignore")
            for m in re.findall(rb"(?:query|mutation|subscription)\s+[A-Za-z0-9_]+[^\x00]{0,160}", libapp)
            if sum(32 <= b <= 126 or b in (9, 10, 13) for b in m) == len(m)
        )
    )
    gql_out = [
        f"=== Extracted GraphQL Blocks ({len(unique_gql)}) ===",
        "\n---\n".join(unique_gql),
        "",
        f"=== GraphQL Operation Signatures ({len(gql_ops)}) ===",
        *gql_ops,
    ]
    (RE_DIR / "graphql.txt").write_text("\n".join(gql_out) + "\n", encoding="utf-8")

    # Routes, storage keys, headers, colors
    routes = sorted(
        set(
            m.decode("utf-8", "ignore")
            for m in re.findall(rb"/[a-z][a-z0-9_-]{1,40}(?:/[a-z0-9_:-]{1,40}){0,3}", libapp)
            if not any(bad in m.decode("utf-8", "ignore") for bad in ["/system/", "/data/", "/usr/", "/etc/", "/proc/", "/dev/"])
        )
    )
    storage_keys = sorted(
        set(
            m.decode("utf-8", "ignore")
            for m in re.findall(rb"(?:access_token|refresh_token|token|user_id|cookie|session|auth|theme|dark_mode|fcm)[a-zA-Z0-9_.-]{0,40}", libapp, re.IGNORECASE)
        )
    )
    hex_colors = sorted(
        set(
            m.decode("utf-8", "ignore")
            for m in re.findall(rb"(?:0xFF[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{6,8})", libapp)
        )
    )
    rk_out = [
        f"=== Candidate App Routes ({len(routes)}) ===",
        *routes[:300],
        "",
        f"=== Auth/Storage Keys ({len(storage_keys)}) ===",
        *storage_keys[:200],
        "",
        f"=== Hex Colors ({len(hex_colors)}) ===",
        *hex_colors[:150],
    ]
    (RE_DIR / "routes_and_keys.txt").write_text("\n".join(rk_out) + "\n", encoding="utf-8")

    print(f"Extracted {len(extracted_assets)} assets into {PUBLIC_DIR / 'assets'}")
    print(f"Extracted {len(modules)} OLM Dart modules")
    print(f"Extracted {len([u for u in urls if 'olm' in u.lower()])} OLM URLs, {len(api_paths)} API paths")
    print(f"Extracted {len(unique_gql)} GraphQL blocks, {len(gql_ops)} operation signatures")


if __name__ == "__main__":
    main()
