"""Cut a 4 × 2 sprite atlas into individual WebPs for the Vale."""
import argparse
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ART = Path(__file__).resolve().parents[1] / "native-app" / "prototype" / "art"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("atlas", type=Path)
    parser.add_argument("names", nargs=8, help="Image keys in row order. Use '-' to skip a cell.")
    parser.add_argument("--alpha-floor", type=int, default=92)
    parser.add_argument("--row-split", type=int, help="Pixel coordinate of the transparent gutter between rows.")
    parser.add_argument("--ambient", action="store_true", help="Export small animation frames to art/ambient.")

    args = parser.parse_args()
    if not 1 <= args.alpha_floor <= 240:
        parser.error("Alpha floor must be between 1 and 240.")
    output = ART / "ambient" if args.ambient else ART
    output.mkdir(exist_ok=True)
    max_size = 72 if args.ambient else 480
    sheet = Image.open(args.atlas)
    if sheet.mode != "RGBA":
        parser.error("The atlas must include a transparent alpha channel.")
    split = args.row_split if args.row_split is not None else sheet.height // 2
    if not 0 < split < sheet.height:
        parser.error("Row split must be inside the image.")
    rows = (0, split, sheet.height)
    for index, name in enumerate(args.names):
        if name == "-":
            continue
        if not all(char.islower() or char == "-" for char in name):
            parser.error(f"Invalid art key: {name}")
        col, row = index % 4, index // 4
        image = sheet.crop((col * sheet.width // 4, rows[row],
                            (col + 1) * sheet.width // 4, rows[row+1]))
        original = image.getchannel("A")
        foreground = original.point(lambda opacity: 255 if opacity >= args.alpha_floor else 0)
        opaque = foreground.tobytes()
        center_x, center_y = image.width // 2, image.height // 2
        candidates = (i for i, value in enumerate(opaque) if value)
        seed = min(candidates, key=lambda i: (i % image.width - center_x) ** 2 +
                   (i // image.width - center_y) ** 2, default=None)
        if seed is None:
            parser.error(f"Empty cell: {name}")
        ImageDraw.floodfill(foreground, (seed % image.width, seed // image.width), 128)
        component = foreground.point(lambda value: 255 if value == 128 else 0).filter(ImageFilter.MaxFilter(3))
        alpha = ImageChops.multiply(original, component)
        bounds = alpha.getbbox()
        if not bounds:
            parser.error(f"Empty cell: {name}")
        image.putalpha(alpha)
        image = image.crop(bounds)
        image.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
        image.save(output / (name + ".webp"), quality=87, method=6)
        print(f"{name}: {image.width} × {image.height}")


if __name__ == "__main__":
    main()

