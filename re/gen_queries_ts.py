#!/usr/bin/env python3
"""Generate src/config/olmAllQueries.ts from re/extracted/graphql_full.txt."""

import json
import re
from pathlib import Path

ROOT = Path("/Users/idk/.gemini/antigravity/scratch/olm-twin")
SRC = ROOT / "re" / "extracted" / "graphql_full.txt"
OUT = ROOT / "src" / "config" / "olmAllQueries.ts"


def main() -> None:
    raw = SRC.read_text(encoding="utf-8")
    blocks = [b.strip() for b in raw.split("\n\n---\n\n") if b.strip()]
    queries: dict[str, str] = {}
    counts: dict[str, int] = {}

    for idx, block in enumerate(blocks, 1):
        m = re.match(r"(?:query|mutation|subscription)\s+([A-Za-z0-9_]+)", block)
        base_name = m.group(1) if m else f"Operation_{idx}"
        counts[base_name] = counts.get(base_name, 0) + 1
        key = base_name if counts[base_name] == 1 else f"{base_name}_v{counts[base_name]}"
        queries[key] = block

    lines = [
        "/**",
        " * Auto-generated from lib/arm64-v8a/libapp.so (OLM v2.0.0 build 95)",
        f" * Total extracted GraphQL operations: {len(queries)}",
        " */",
        "export const OLM_ALL_QUERIES: Record<string, string> = {",
    ]
    for key, val in queries.items():
        lines.append(f"  {json.dumps(key)}: {json.dumps(val)},")
    lines.append("};")
    lines.append("")

    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Generated {len(queries)} GraphQL operations in {OUT}")


if __name__ == "__main__":
    main()
