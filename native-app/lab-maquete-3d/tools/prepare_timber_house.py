"""Bake object-space AO and pack the two Remanso GLB detail levels.

Inputs are the CC0 Mint model and two simplified meshes sharing its UVs.
Run with Python, NumPy, Pillow, SciPy, trimesh and embreex.
"""
import argparse
import io
import json
from pathlib import Path
import struct

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector


def read_glb(path):
    raw = path.read_bytes()
    json_size, = struct.unpack_from("<I", raw, 12)
    return json.loads(raw[20:20 + json_size]), raw[28 + json_size:]


def write_glb(path, doc, binary):
    chunks = []
    for payload, kind, pad in (
        (json.dumps(doc, separators=(",", ":")).encode(), b"JSON", b" "),
        (bytes(binary), b"BIN\0", b"\0"),
    ):
        payload += pad * (-len(payload) % 4)
        chunks.append(struct.pack("<I4s", len(payload), kind) + payload)
    body = b"".join(chunks)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, len(body) + 12) + body)


def buffer_view(doc, binary, index):
    view = doc["bufferViews"][index]
    start = view.get("byteOffset", 0)
    return binary[start:start + view["byteLength"]]


def read_array(doc, binary, index, width):
    entry = doc["accessors"][index]
    dtype = {5123: "<u2", 5125: "<u4", 5126: "<f4"}[entry["componentType"]]
    return np.frombuffer(
        buffer_view(doc, binary, entry["bufferView"]), dtype=dtype,
        count=width * entry["count"], offset=entry.get("byteOffset", 0),
    ).reshape(-1, width)


def vertex_ao(vertices, normals, faces):
    normal = normals / np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-8)
    tangent = np.cross(normal, np.where(abs(normal[:, :1]) < 0.85, [1, 0, 0], [0, 1, 0]))
    tangent /= np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 1e-8)
    bitangent = np.cross(normal, tangent)
    origin = vertices + normal * 0.004
    ray = RayMeshIntersector(trimesh.Trimesh(vertices=vertices, faces=faces, process=False))
    occluded = np.zeros(len(vertices))
    for step in range(24):
        height = np.sqrt((step + 0.5) / 24)
        radius = np.sqrt(1 - height * height)
        angle = step * np.pi * (3 - np.sqrt(5))
        direction = normal * height + radius * (tangent * np.cos(angle) + bitangent * np.sin(angle))
        position, index, _ = ray.intersects_location(origin, direction, multiple_hits=False)
        distance = np.linalg.norm(position - origin[index], axis=1)
        occluded[index] += np.clip(1 - distance / 0.35, 0, 1)
    return 1 - 0.65 * occluded / 24


def bake_ao(source, size=512):
    doc, binary = read_glb(source)
    primitive = doc["meshes"][0]["primitives"][0]
    attributes = primitive["attributes"]
    vertices = read_array(doc, binary, attributes["POSITION"], 3)
    normals = read_array(doc, binary, attributes["NORMAL"], 3)
    uv = read_array(doc, binary, attributes["TEXCOORD_0"], 2) * size
    faces = read_array(doc, binary, primitive["indices"], 1).reshape(-1, 3)
    values = vertex_ao(vertices, normals, faces)
    atlas = np.full((size, size), -1.0)
    for face in faces:
        a, b, c = uv[face]
        lo = np.maximum(0, np.floor(np.min([a, b, c], axis=0)).astype(int))
        hi = np.minimum(size, np.ceil(np.max([a, b, c], axis=0)).astype(int))
        if np.any(hi <= lo):
            continue
        u, v = b - a, c - a
        determinant = u[0] * v[1] - u[1] * v[0]
        if abs(determinant) < 1e-7:
            continue
        ys, xs = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]
        dx, dy = xs + 0.5 - a[0], ys + 0.5 - a[1]
        w_b = (dx * v[1] - dy * v[0]) / determinant
        w_c = (u[0] * dy - u[1] * dx) / determinant
        w_a = 1 - w_b - w_c
        inside = (w_a >= 0) & (w_b >= 0) & (w_c >= 0)
        ao = w_a * values[face[0]] + w_b * values[face[1]] + w_c * values[face[2]]
        atlas[ys[inside], xs[inside]] = ao[inside]
    if not np.any(atlas >= 0):
        raise RuntimeError("AO raster is empty")
    nearest = distance_transform_edt(atlas < 0, return_distances=False, return_indices=True)
    pixels = np.uint8(np.clip(atlas[tuple(nearest)] * 255, 0, 255))
    return Image.fromarray(pixels).filter(ImageFilter.GaussianBlur(0.45))


def pack_lod(source, destination, ao, limit):
    doc, original = read_glb(source)
    binary = bytearray(original)
    material = doc["materials"][0]
    pbr = material["pbrMetallicRoughness"]
    texture_indices = [pbr["baseColorTexture"]["index"], pbr["metallicRoughnessTexture"]["index"], material["normalTexture"]["index"]]
    for index in texture_indices:
        image = doc["images"][doc["textures"][index]["source"]]
        raster = Image.open(io.BytesIO(buffer_view(doc, original, image["bufferView"]))).convert("RGB")
        raster.thumbnail((limit, limit), Image.Resampling.LANCZOS)
        if index == texture_indices[1]:
            red, roughness, metallic = raster.split()
            red = ao.resize(raster.size, Image.Resampling.LANCZOS)
            raster = Image.merge("RGB", (red, roughness, metallic))
        out = io.BytesIO()
        raster.save(out, "JPEG" if index == texture_indices[0] else "PNG", quality=90, optimize=True)
        payload = out.getvalue()
        binary.extend(b"\0" * (-len(binary) % 4))
        doc["bufferViews"][image["bufferView"]] = {"buffer": 0, "byteOffset": len(binary), "byteLength": len(payload)}
        image["mimeType"] = "image/jpeg" if index == texture_indices[0] else "image/png"
        binary.extend(payload)
    material["occlusionTexture"] = {"index": texture_indices[1], "strength": 0.85}
    material["normalTexture"]["scale"] = 0.8
    # Compact the payload after replacing the embedded image buffer views.
    compact = bytearray()
    for view in doc["bufferViews"]:
        compact.extend(b"\0" * (-len(compact) % 4))
        start = view.get("byteOffset", 0)
        view["byteOffset"] = len(compact)
        compact.extend(binary[start:start + view["byteLength"]])
    doc["buffers"][0]["byteLength"] = len(compact)
    write_glb(destination, doc, compact)
    index = doc["meshes"][0]["primitives"][0]["indices"]
    print(destination.name, doc["accessors"][index]["count"] // 3, "triangles,", destination.stat().st_size, "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("original", "near", "far", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    occlusion = bake_ao(args.original)
    pack_lod(args.near, args.output / "casa-enxaimel.glb", occlusion, 768)
    pack_lod(args.far, args.output / "casa-enxaimel-distante.glb", occlusion, 320)

