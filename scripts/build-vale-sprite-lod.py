"""Rebuild sprite metadata and distant sprite variants for the Vale renderer."""
import argparse
import base64
import json
from pathlib import Path
import re

from PIL import Image

ART = Path(__file__).resolve().parents[1] / "native-app" / "prototype" / "art"
REDUCED = ART / "lod"
DISTANCE_PIXELS = 192
TERRAIN = {"grass", "water", "stone", "dirt", "meadow"}
ARCHIVED = ("era-", "cozy-house-", "cozy-townhouse-", "cozy-mill-", "cozy-forge-")


def measure(image):
    alpha = image.convert("RGBA").getchannel("A")
    alpha.thumbnail((96, 96), Image.Resampling.LANCZOS)
    packed = bytearray((alpha.width * alpha.height + 7) // 8)
    for index, opacity in enumerate(alpha.tobytes()):
        if opacity >= 38:
            packed[index // 8] |= 1 << (index % 8)
    return [image.width, image.height, alpha.width, alpha.height, base64.b64encode(packed).decode()]


def write_ground_bounds():
    bounds = {}
    for source in [*sorted(ART.glob("*.webp")), *sorted((ART / "environment").glob("*.webp"))]:
        with Image.open(source) as image:
            alpha = image.convert("RGBA").getchannel("A")
            frame = alpha.point(lambda value: 255 if value > 32 else 0).getbbox()
            if frame:
                left, top, right, bottom = frame
                bounds[source.stem] = [left, top, right-left, bottom-top]
    (ART / "ground-bounds.json").write_text(json.dumps(bounds, separators=(",", ":"))+"\n", encoding="utf-8")


def main():
    REDUCED.mkdir(exist_ok=True)
    sizes = {}
    for source in sorted(ART.glob("*.webp")):
        with Image.open(source) as image:
            sizes[source.stem] = measure(image)
            if (max(image.size) <= DISTANCE_PIXELS
                or source.stem.removeprefix("cozy-") in TERRAIN
                or source.stem.startswith(ARCHIVED)
                or source.stem in {"cozy-hall", "cozy-crop"}):
                continue
            target = REDUCED / source.name
            if target.exists() and target.stat().st_mtime_ns >= source.stat().st_mtime_ns:
                continue
            sprite = image.convert("RGBA")
            sprite.thumbnail((DISTANCE_PIXELS, DISTANCE_PIXELS), Image.Resampling.LANCZOS)
            sprite.save(target, lossless=True, method=6)
    (ART / "dimensions.json").write_text(json.dumps(sizes, separators=(",", ":")) + "\n", encoding="utf-8")


def register_sprites(stems):
    manifest = ART / "dimensions.json"
    sizes = json.loads(manifest.read_text(encoding="utf-8"))
    for stem in stems:
        if not re.fullmatch(r"[a-z0-9-]+", stem):
            raise ValueError(f"Nome de sprite inválido: {stem}")
        with Image.open(ART / f"{stem}.webp") as image:
            sizes[stem] = measure(image)
    manifest.write_text(json.dumps(sizes, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--ground-bounds-only", action="store_true")
    mode.add_argument("--register-sprites", nargs="+", metavar="NOME",
                      help="Register approved sprites without generating smaller variants.")
    args = parser.parse_args()
    if args.register_sprites:
        register_sprites(args.register_sprites)
    elif not args.ground_bounds_only:
        main()
    write_ground_bounds()
