#!/usr/bin/env python3
"""Bundle src/ + assets/ into one self-contained invitation.html.

Everything (CSS, JS, fonts, images, gifs) is inlined as data: URIs so the
result is a single file that works offline, from a phone, out of a chat
attachment — no server, no folder, no broken links.
"""

import base64
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT
OUT = ROOT / "invitation.html"

MIME = {
    ".woff2": "font/woff2",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".png": "image/png",
    ".jpg": "image/jpeg",
}

ASSET_RE = re.compile(r"assets/(?:img|fonts)/[A-Za-z0-9_.\-]+")


def data_uri(rel: str, cache: dict) -> str:
    if rel in cache:
        return cache[rel]
    path = ROOT / rel
    if not path.exists():
        raise SystemExit(f"missing asset: {rel}")
    mime = MIME.get(path.suffix.lower()) or mimetypes.guess_type(str(path))[0] \
        or "application/octet-stream"
    uri = f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")
    cache[rel] = uri
    return uri


def main() -> None:
    html = (SRC / "index.html").read_text(encoding="utf-8")
    css = (SRC / "style.css").read_text(encoding="utf-8")
    js = (SRC / "app.js").read_text(encoding="utf-8")

    html = html.replace(
        '<link rel="stylesheet" href="style.css">',
        "<style>\n" + css + "\n</style>",
    )
    html = html.replace(
        '<script src="app.js"></script>',
        "<script>\n" + js + "\n</script>",
    )

    cache: dict = {}
    html = ASSET_RE.sub(lambda m: data_uri(m.group(0), cache), html)

    leftovers = ASSET_RE.findall(html)
    if leftovers:
        raise SystemExit(f"unresolved asset refs: {sorted(set(leftovers))}")

    OUT.write_text(html, encoding="utf-8")

    size = OUT.stat().st_size
    print(f"✓ {OUT.name}  —  {size / 1024 / 1024:.2f} MB  ({len(cache)} assets inlined)")
    for rel in sorted(cache):
        print(f"    {rel}")


if __name__ == "__main__":
    sys.exit(main())
