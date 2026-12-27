"""Tint only the warm roof texels on upper, upward-facing GLB surfaces."""
import argparse
import io
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from prepare_timber_house import buffer_view, read_glb, write_glb


def accessor(doc, data, index, width):
    acc = doc["accessors"][index]
    view = doc["bufferViews"][acc["bufferView"]]
    kind = np.dtype({5123: "<u2", 5125: "<u4", 5126: "<f4"}[acc["componentType"]])
    start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = view.get("byteStride", kind.itemsize * width)
    return np.ndarray((acc["count"], width), kind, data, start, (stride, kind.itemsize))


def tint_roof(source, target, hue, threshold):
    doc, data = read_glb(source)
    primitive = doc["meshes"][0]["primitives"][0]
    attrs = primitive["attributes"]
    faces = accessor(doc, data, primitive["indices"], 1).reshape(-1, 3)
    pos = accessor(doc, data, attrs["POSITION"], 3)
    normal = accessor(doc, data, attrs["NORMAL"], 3)
    uv = accessor(doc, data, attrs["TEXCOORD_0"], 2)
    base_height = np.min(pos[:, 1])
    height_span = np.ptp(pos[:, 1])
    height_fraction = (pos[faces, 1].mean(axis=1) - base_height) / height_span
    eligible = (height_fraction > threshold) & (height_fraction < .95) & (normal[faces, 1].mean(axis=1) > 0.23)
    material = doc["materials"][primitive["material"]]
    slot = material["pbrMetallicRoughness"]["baseColorTexture"]["index"]
    image = doc["images"][doc["textures"][slot]["source"]]
    view_id = image["bufferView"]
    original = Image.open(io.BytesIO(buffer_view(doc, data, view_id))).convert("RGB")
    mask = Image.new("L", original.size)
    draw = ImageDraw.Draw(mask)
    for face in faces[eligible]:
        draw.polygon([tuple(point * original.size) for point in uv[face]], fill=255)
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.85))
    hsv = np.array(original.convert("HSV"), dtype=np.float32)
    if .30 < hue < .47:
        blend = np.array(mask) / 255 * np.clip((158 - hsv[:, :, 2]) / 60, 0, 1)
    else:
        warm = ((hsv[:, :, 0] <= 46) | (hsv[:, :, 0] >= 242))
        blend = np.array(mask) / 255 * warm * np.clip((hsv[:, :, 1] - 28) / 45, 0, 1)
    recolored = hsv.copy()
    recolored[:, :, 0] = int(hue * 255)
    recolored[:, :, 1] = (hsv[:, :, 1] * 0.34 + 79).clip(0,255)
    recolored[:, :, 2] = (hsv[:, :, 2] * .90 + 8).clip(0,255)
    tinted = Image.fromarray(recolored.astype("uint8"), "HSV").convert("RGB")
    result = Image.composite(tinted, original, Image.fromarray((blend * 255).astype("uint8")))
    out=io.BytesIO()
    result.save(out,"JPEG",quality=91,optimize=True)
    compact = bytearray()
    for index, view in enumerate(doc["bufferViews"]):
        payload = out.getvalue() if index == view_id else buffer_view(doc,data,index)
        compact.extend(b"\0" * (-len(compact) % 4))
        view["byteOffset"] = len(compact)
        view["byteLength"] = len(payload)
        compact.extend(payload)
    image["mimeType"] = "image/jpeg"
    doc["buffers"][0]["byteLength"] = len(compact)
    write_glb(target, doc, compact)
    print(target.name, "roof faces", int(eligible.sum()), "tinted texels", int((blend > 0.5).sum()))


if __name__ == "__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source",type=Path)
    cli.add_argument("target",type=Path)
    cli.add_argument("hue",type=float)
    cli.add_argument("--roof-height",type=float,default=.58)
    options=cli.parse_args()
    tint_roof(options.source,options.target,options.hue,options.roof_height)
