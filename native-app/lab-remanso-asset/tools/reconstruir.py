"""Reconstruct a transparent asset in TripoSR and bake its color into one GLB atlas."""
import argparse
from pathlib import Path
import sys
import time
import types

import fast_simplification
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from skimage.measure import marching_cubes
import torch
import trimesh
import xatlas


def load_triposr(source, checkpoint):
    # Replace compiler-dependent triangulation with scikit-image on Windows CPU.
    def surface(values, level):
        vertices, faces, _, _ = marching_cubes(values.cpu().numpy(), level)
        return torch.from_numpy(vertices[:, ::-1].copy()), torch.from_numpy(faces[:, ::-1].copy())

    sys.path.insert(0, str(source))
    sys.modules["torchmcubes"] = types.SimpleNamespace(marching_cubes=surface)
    # The input already has alpha, so the upstream background remover is unused.
    sys.modules["rembg"] = types.ModuleType("rembg")
    from tsr.models.tokenizers import image as tokenizer
    from tsr.system import TSR
    local_config = checkpoint / "dino-config.json"
    if local_config.is_file():
        tokenizer.hf_hub_download = lambda **_kwargs: str(local_config)
    model = TSR.from_pretrained(str(checkpoint), config_name="config.yaml", weight_name="model.ckpt")
    model.renderer.set_chunk_size(8192)
    return model.eval()


def prepare_image(path):
    image = Image.open(path).convert("RGBA")
    bounds = image.getchannel("A").point(lambda value: 255 if value > 100 else 0).getbbox()
    if bounds is None:
        raise ValueError("The transparent input contains no visible object")
    crop = image.crop(bounds)
    crop.thumbnail((437, 437), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (512, 512), (128, 128, 128, 255))
    canvas.alpha_composite(crop, ((512 - crop.width) // 2, (512 - crop.height) // 2))
    return canvas.convert("RGB")


def bake_atlas(mesh, model, latent, resolution):
    atlas = xatlas.Atlas()
    atlas.add_mesh(mesh.vertices, mesh.faces)
    options = xatlas.PackOptions()
    options.resolution = resolution
    options.padding = 6
    options.bilinear = True
    atlas.generate(pack_options=options)
    mapping, faces, uv = atlas[0]
    vertices = np.asarray(mesh.vertices[mapping], dtype=np.float32)
    positions = np.zeros((resolution, resolution, 3), dtype=np.float32)
    filled = np.zeros((resolution, resolution), dtype=bool)
    coords = (uv * resolution).astype(np.float32)
    for face in faces:
        points = coords[face]
        low = np.maximum(0, np.floor(points.min(axis=0)).astype(int))
        high = np.minimum(resolution, np.ceil(points.max(axis=0)).astype(int))
        if np.any(high <= low):
            continue
        a, b, c = points
        u, v = b - a, c - a
        determinant = u[0] * v[1] - u[1] * v[0]
        if abs(determinant) < 1e-8:
            continue
        y, x = np.mgrid[low[1]:high[1], low[0]:high[0]]
        dx, dy = x + 0.5 - a[0], y + 0.5 - a[1]
        wb = (dx * v[1] - dy * v[0]) / determinant
        wc = (u[0] * dy - u[1] * dx) / determinant
        wa = 1 - wb - wc
        inside = (wa >= 0) & (wb >= 0) & (wc >= 0)
        iy, ix = y[inside], x[inside]
        positions[iy, ix] = np.stack([wa[inside], wb[inside], wc[inside]], axis=1) @ vertices[face]
        filled[iy, ix] = True
    if not filled.any():
        raise RuntimeError("The UV atlas contains no valid triangles")
    with torch.no_grad():
        colors = model.renderer.query_triplane(
            model.decoder, torch.tensor(positions[filled]), latent,
        )["color"].cpu().numpy()
    raster = np.zeros((resolution, resolution, 3), dtype=np.uint8)
    raster[filled] = np.clip(colors * 255, 0, 255).astype(np.uint8)
    nearest = distance_transform_edt(~filled, return_distances=False, return_indices=True)
    texture = Image.fromarray(raster[tuple(nearest)][::-1].copy())
    surface = trimesh.visual.material.PBRMaterial(
        name="Casa azul · atlas de cor", baseColorTexture=texture,
        metallicFactor=0, roughnessFactor=0.89,
    )
    return trimesh.Trimesh(
        vertices=vertices, faces=faces, vertex_normals=mesh.vertex_normals[mapping],
        visual=trimesh.visual.texture.TextureVisuals(uv=uv, material=surface), process=False,
    )


def orient(mesh):
    # TripoSR's reconstruction is z-up. Convert to Godot's y-up coordinates.
    mesh.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
    center = mesh.bounds.mean(axis=0)
    center[1] = mesh.bounds[0][1]
    mesh.apply_translation(-center)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("source", "checkpoint", "input", "output"):
        parser.add_argument(name, type=Path)
    parser.add_argument("--resolution", type=int, default=160)
    parser.add_argument("--faces", type=int, default=10000)
    parser.add_argument("--atlas", type=int, default=768)
    arg = parser.parse_args()
    torch.set_num_threads(8)
    arg.output.mkdir(parents=True, exist_ok=True)
    started = time.perf_counter()
    model = load_triposr(arg.source, arg.checkpoint)
    image = prepare_image(arg.input)
    print("Model loaded in", round(time.perf_counter() - started, 2), "s", flush=True)
    with torch.no_grad():
        latent = model([image], device="cpu")
        raw = model.extract_mesh(latent, True, resolution=arg.resolution)[0]
    islands = raw.split(only_watertight=False)
    raw = max(islands, key=lambda island: island.area)
    raw.fix_normals()
    preview = raw.copy()
    orient(preview)
    preview.export(arg.output / "reconstrucao-bruta.glb")
    print(len(raw.faces), "raw triangles after removing islands in", round(time.perf_counter() - started, 2), "s", flush=True)
    vertices, faces = fast_simplification.simplify(raw.vertices, raw.faces, target_count=arg.faces)
    reduced = trimesh.Trimesh(vertices=vertices, faces=faces, process=False)
    baked = bake_atlas(reduced, model, latent[0], arg.atlas)
    orient(baked)
    baked.export(arg.output / "casa-azul.glb")
    print(len(baked.faces), "Triangles and one", arg.atlas, "px atlas in", round(time.perf_counter() - started, 2), "s", flush=True)


if __name__ == "__main__":
    main()
