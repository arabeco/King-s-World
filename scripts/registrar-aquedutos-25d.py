"""Align the outer aqueduct piers to the 2.5D lot axis before exporting WebP."""

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter


def register_sprite(source, destination, near, far):
    image = Image.open(source).convert("RGBA")
    alpha = image.getchannel("A")
    component = alpha.point(lambda level: 255 if level >= 132 else 0)
    # The open arches may leave the crop center transparent.
    seed_x = component.width // 2
    seed_y = next(y for y in range(component.height) if component.getpixel((seed_x, y)))
    ImageDraw.floodfill(component, (seed_x, seed_y), 128)
    mask = component.point(lambda level: 255 if level == 128 else 0).filter(ImageFilter.MaxFilter(3))
    image.putalpha(ImageChops.multiply(alpha, mask))
    image = image.crop(image.getchannel("A").getbbox())

    width, height = image.size
    near_x, near_y = near[0] * width, near[1] * height
    far_x, far_y = far[0] * width, far[1] * height
    # The source faces along the Y axis, which climbs one pixel per two pixels right.
    shear = -.5 - (far_y - near_y) / (far_x - near_x)
    margin = round(max(0, -shear * width)) + 2
    adjusted = image.transform(
        (width, height + round(abs(shear) * width) + 4),
        Image.Transform.AFFINE, (1, 0, 0, -shear, 1, -margin),
        Image.Resampling.BICUBIC,
    )
    left, top, right, bottom = adjusted.getchannel("A").getbbox()
    adjusted = adjusted.crop((left, top, right, bottom))
    adjusted.thumbnail((880, 880), Image.Resampling.LANCZOS)
    adjusted.save(destination, quality=91, method=6)

    center_x, center_y = (near_x + far_x) / 2, (near_y + far_y) / 2
    return {
        "x": round((center_x - left) / (right - left), 4),
        "y": round((center_y + shear * center_x + margin - top) / (bottom - top), 4),
        "width": round(72 * (right - left) / (far_x - near_x), 2),
    }


if __name__ == "__main__":
    recipe = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    for row in recipe:
        metrics = register_sprite(Path(row["source"]), Path(row["destination"]), row["near"], row["far"])
        print(row["destination"], json.dumps(metrics))

