"""Bake high-frequency facade detail from the original image onto visible texels."""
import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
import trimesh


def load_mesh(path):
    return trimesh.load(path, force="mesh", process=False)


def sample_view(camera_coordinates, fitted):
    center, factor = fitted
    px = camera_coordinates[:, :2] * factor + center
    return px


def project(vertices, yaw, elevation):
    camera = np.array([np.sin(yaw) * np.cos(elevation), np.sin(elevation), np.cos(yaw) * np.cos(elevation)])
    right = np.array([np.cos(yaw), 0, -np.sin(yaw)])
    up = np.cross(camera, right)
    return np.stack((vertices @ right, -vertices @ up, vertices @ camera), axis=-1), camera


def align(mesh, source, hint=90):
    alpha = np.array(source.getchannel("A"))
    y, x = np.where(alpha > 128)
    bounds = np.array([[x.min(), y.min()], [x.max(), y.max()]], dtype=float)
    small_size = (160, round(160 * source.height / source.width))
    target = cv2.resize(alpha, small_size, interpolation=cv2.INTER_AREA) > 100
    small_ratio = np.array(small_size) / source.size
    faces = mesh.faces

    def candidate(yaw, elev):
        coords, camera = project(mesh.vertices, np.deg2rad(yaw), np.deg2rad(elev))
        lo, hi = coords[:, :2].min(axis=0), coords[:, :2].max(axis=0)
        # Fit image scale isotropically and center its bounds.
        factor = np.mean((bounds[1] - bounds[0]) / (hi - lo))
        center = bounds.mean(axis=0) - factor * (hi + lo) / 2
        px = np.round((coords[:, :2] * factor + center) * small_ratio).astype("int32")
        mask = np.zeros(target.shape, dtype="uint8")
        for triangle in px[faces]:
            cv2.fillConvexPoly(mask, triangle, 1)
        silhouette = mask > 0
        score = np.count_nonzero(silhouette & target) / np.count_nonzero(silhouette | target)
        return score, yaw, elev, center, factor, camera

    best = max((candidate(yaw, elev) for yaw in range(hint - 16, hint + 17, 8)
                for elev in range(8, 37, 7)), key=lambda entry: entry[0])
    _, yaw, elev, *_ = best
    best = max((candidate(yaw + x, elev + y) for x in [-4, -2, 0, 2, 4]
                for y in [-3, 0, 3]), key=lambda entry: entry[0])
    return best


def raster(mesh, size):
    w, h = size
    uv = mesh.visual.uv.copy()
    uv[:, 1] = 1.0 - uv[:, 1]
    corners = uv * [w, h]
    positions = np.zeros((h, w, 3), dtype=np.float32)
    normals = np.zeros_like(positions)
    filled = np.zeros((h, w), dtype=bool)
    for face in mesh.faces:
        a, b, c = corners[face]
        lo = np.maximum(0, np.floor(np.min([a, b, c], axis=0)).astype(int))
        hi = np.minimum([w, h], np.ceil(np.max([a, b, c], axis=0)).astype(int))
        u, v = b - a, c - a
        det = u[0] * v[1] - u[1] * v[0]
        if abs(det) < 1e-9 or np.any(hi <= lo):
            continue
        gy, gx = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]
        dx, dy = gx + 0.5 - a[0], gy + 0.5 - a[1]
        wb = (dx * v[1] - dy * v[0]) / det
        wc = (u[0] * dy - u[1] * dx) / det
        wa = 1 - wb - wc
        mask = (wa >= 0) & (wb >= 0) & (wc >= 0)
        indices = (gy[mask], gx[mask])
        factors = np.stack([wa[mask], wb[mask], wc[mask]], axis=1)
        positions[indices] = factors @ mesh.vertices[face]
        normals[indices] = factors @ mesh.vertex_normals[face]
        filled[indices] = True
    return positions, normals, filled


def refine(mesh, source):
    raw = mesh.visual.material.baseColorTexture.convert("RGB")
    raw = raw.resize((1024, 1024), Image.Resampling.LANCZOS)
    fit = align(mesh, source)
    score, yaw, elevation, center, factor, camera = fit
    if score < 0.73:
        raise ValueError(f"Reference alignment too low: {score:.3f}")
    positions, normals, mask = raster(mesh, raw.size)
    points, normals = positions[mask], normals[mask]
    coordinates, _ = project(points, np.deg2rad(yaw), np.deg2rad(elevation))
    px = sample_view(coordinates, (center, factor))
    image = np.array(source)
    luminance = cv2.cvtColor(image[:, :, :3], cv2.COLOR_RGB2GRAY).astype(np.float32)
    high = luminance - cv2.GaussianBlur(luminance, (0, 0), 4.5)
    samples = px.astype(np.float32)
    # remap has a 32767-pixel dimension limit, so sample in short batches.
    def remap_map(field):
        return np.concatenate([cv2.remap(field, block[:,0,None], block[:,1,None], cv2.INTER_LINEAR).ravel()
                              for block in np.array_split(samples, (len(samples) // 20000) + 1)])
    detail = remap_map(high)
    alpha = remap_map(image[:, :, 3].astype(np.float32)) / 255.0
    outward = np.clip((normals @ camera - 0.25) / .62, 0, 1)
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    ray = RayMeshIntersector(mesh)
    visible = np.zeros(len(points), dtype=bool)
    ids = np.flatnonzero((outward > .02) & (alpha > .85))
    origin = points[ids] + camera * 3.0
    hits, held, _ = ray.intersects_location(origin, np.tile(-camera, (len(ids), 1)), multiple_hits=False)
    visible[ids[held]] = np.linalg.norm(hits - points[ids[held]], axis=1) < .016
    atlas = np.array(raw, dtype=np.float32)
    gain = detail * outward * visible * alpha * 1.18
    atlas[mask] += gain[:, None]
    nearest = distance_transform_edt(~mask, return_distances=False, return_indices=True)
    mesh.visual.material.baseColorTexture = Image.fromarray(np.clip(atlas[tuple(nearest)], 0, 255).astype("uint8"))
    print(f"Silhouette IoU {score:.3f}; yaw {yaw}, elevation {elevation}; refined texels {visible.sum()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("mesh", "image", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    loaded = load_mesh(args.mesh)
    refine(loaded, Image.open(args.image).convert("RGBA"))
    loaded.export(args.output)

