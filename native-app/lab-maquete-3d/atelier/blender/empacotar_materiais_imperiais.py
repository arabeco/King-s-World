"""Pack the generated material sheet in the existing residence's 4 × 3 UV layout."""
from argparse import ArgumentParser
from pathlib import Path

from PIL import Image

parser = ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("atlas", type=Path)
args = parser.parse_args()

source = Image.open(args.source).convert("RGB")
size = 256
atlas = Image.new("RGB", (size * 4, size * 3))
width, height = source.width / 4, source.height / 3

# Keep the ornamental bands on the trim faces and smooth stone on beveled reveals.
crops = {
    3: (.02, .55, .98, .83),
    6: (.02, .36, .98, .72),
    9: (.39, .03, .60, .96),
    10: (.02, .27, .98, .73),
}
for slot in range(12):
    col, row = slot % 4, slot // 4
    left, top, right, bottom = crops.get(slot, (.012, .012, .988, .988))
    panel = source.crop((round((col + left) * width), round((row + top) * height),
                         round((col + right) * width), round((row + bottom) * height)))
    atlas.paste(panel.resize((size, size), Image.Resampling.LANCZOS), (col * size, row * size))
atlas.save(args.atlas, format="WEBP", quality=91, method=6)
