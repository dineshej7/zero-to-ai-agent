"""Regenerate site/sw.js's file list + version and the PNG app icons.

Run after adding or changing lessons:   python tools/build_assets.py
Why: the service worker must know every file to cache for offline use, and the
version must change so phones and laptops download the new lessons.
"""
import hashlib
import struct
import zlib
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
SKIP = {"sw.js"}


def asset_list() -> list[str]:
    files = []
    for p in sorted(SITE.rglob("*")):
        if p.is_file() and p.name not in SKIP and not p.name.startswith("."):
            files.append(p.relative_to(SITE).as_posix())
    return files


def write_sw(files: list[str]) -> str:
    digest = hashlib.sha256()
    for f in files:
        digest.update(f.encode())
        digest.update((SITE / f).read_bytes())
    version = digest.hexdigest()[:10]
    template = (SITE.parent / "tools" / "sw.template.js").read_text(encoding="utf-8")
    assets = ",\n  ".join(f'"./{f}"' for f in ["", *files])  # "./" = the site root
    sw = template.replace("__VERSION__", version).replace("__ASSETS__", assets)
    (SITE / "sw.js").write_text(sw, encoding="utf-8")
    return version


def png(size: int, path: Path) -> None:
    """Draw the app icon (indigo square + white diamond) without any image library."""
    rows = []
    c = size / 2
    for y in range(size):
        row = bytearray([0])  # filter byte
        for x in range(size):
            t = (x + y) / (2 * size)
            r, g, b = int(79 + (109 - 79) * t), int(70 + (40 - 70) * t), int(229 + (217 - 229) * t)
            if abs(x - c) + abs(y - c) < size * 0.27:
                r, g, b = 255, 255, 255
            row += bytes((r, g, b))
        rows.append(bytes(row))
    raw = zlib.compress(b"".join(rows), 9)

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", raw) + chunk(b"IEND", b""))


if __name__ == "__main__":
    icons = SITE / "icons"
    icons.mkdir(exist_ok=True)
    for s in (192, 512):
        png(s, icons / f"icon-{s}.png")
    files = asset_list()
    v = write_sw(files)
    print(f"sw.js version {v}: {len(files)} files cached for offline use")
