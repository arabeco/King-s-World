"""Correct the Casa Azul chimney and ridge locally across its three existing LODs."""
import argparse
import json
import struct
from pathlib import Path

import numpy as np


def fade(low, high, values):
    t = np.clip((values - low) / (high - low), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def accessor_view(document, blob, accessor_id, dtype, columns):
    accessor = document["accessors"][accessor_id]
    view = document["bufferViews"][accessor["bufferView"]]
    offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = view.get("byteStride", np.dtype(dtype).itemsize * columns)
    return np.ndarray((accessor["count"], columns), dtype, blob, offset,
                      (stride, np.dtype(dtype).itemsize)), accessor


def repair(positions):
    x, y, z = positions.copy().T
    ridge = fade(0.15, 0.20, z) * fade(0.08, 0.18, x) * fade(0.875, 0.944, y)
    positions[:, 1] = y - ridge * 0.046

    # Replace rounded slices by a battered square masonry profile, blending at the base.
    chimney = (1.0 - fade(-0.19, -0.10, z)) * (1.0 - fade(-0.10, -0.05, x)) * fade(0.838, 0.902, y)
    center = np.array([-0.120, -0.218])
    size = np.array([0.030, 0.035])
    radial = (np.column_stack((x, z)) - center) / size
    a = np.abs(radial)
    square_gain = np.minimum(1.28, np.linalg.norm(radial, axis=1) / np.maximum(a.max(axis=1), 0.01))
    positions[:, [0, 2]] = center + radial * size * (1.0 + chimney * 0.82 * (square_gain - 1.0))[:, None]
    cap = chimney * fade(0.922, 0.946, y)
    positions[:, 1] += (0.944 - positions[:, 1]) * cap * 0.68
    return np.maximum(ridge, chimney)


def rewrite(source, target):
    original = source.read_bytes()
    length = struct.unpack_from("<I", original, 12)[0]
    document = json.loads(original[20:20 + length])
    blob = bytearray(original[28 + length:])
    for mesh in document["meshes"]:
        for primitive in mesh["primitives"]:
            attributes = primitive["attributes"]
            positions, info = accessor_view(document, blob, attributes["POSITION"], "<f4", 3)
            normals, _ = accessor_view(document, blob, attributes["NORMAL"], "<f4", 3)
            component = document["accessors"][primitive["indices"]]["componentType"]
            faces, _ = accessor_view(document, blob, primitive["indices"], {5123: "<u2", 5125: "<u4"}[component], 1)
            faces = faces.reshape(-1, 3)
            weight = repair(positions)
            triangle = positions[faces]
            oriented = np.cross(triangle[:, 1] - triangle[:, 0], triangle[:, 2] - triangle[:, 0])
            combined = np.zeros_like(positions)
            np.add.at(combined, faces.ravel(), np.repeat(oriented, 3, axis=0))
            combined /= np.maximum(np.linalg.norm(combined, axis=1)[:, None], 1e-9)
            normals[:] += (combined - normals) * weight[:, None] * 0.54
            normals[:] /= np.maximum(np.linalg.norm(normals, axis=1)[:, None], 1e-9)
            info["min"] = positions.min(axis=0).tolist()
            info["max"] = positions.max(axis=0).tolist()

    encoded = json.dumps(document, separators=(",", ":")).encode("utf8")
    encoded += b" " * (-len(encoded) % 4)
    target.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(encoded) + len(blob))
                       + struct.pack("<I4s", len(encoded), b"JSON") + encoded
                       + struct.pack("<I4s", len(blob), b"BIN\0") + blob)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("target", type=Path)
    args = cli.parse_args()
    rewrite(args.source, args.target)
