"""Approximate 3D shape by intersecting four orthographic silhouettes."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter
from skimage.measure import marching_cubes
import trimesh


def views(sheet):
    w, h = sheet.size
    for left, top, right, bottom in (
        (0, 0, w // 2, h // 2), (w // 2, 0, w, h // 2),
        (0, h // 2, w // 2, h), (w // 2, h // 2, w, h),
    ):
        image = sheet.crop((left, top, right, bottom))
        mask = image.getchannel("A").point(lambda x: 255 if x > 135 else 0)
        yield np.array(image.crop(mask.getbbox()).resize((384, 448)), dtype=np.uint8)


def sample(image, lateral, height):
    x = np.clip(((lateral + 0.5) * (image.shape[1] - 1)).astype(int), 0, image.shape[1] - 1)
    y = np.clip(((1 - height) * (image.shape[0] - 1)).astype(int), 0, image.shape[0] - 1)
    return image[y, x]


def build(sheet):
    images = list(views(sheet))
    coords = np.linspace(-0.57, 0.57, 110)
    height = np.linspace(-0.05, 1.07, 120)
    x, y, z = np.meshgrid(coords, height, coords, indexing="ij")
    occupied = (np.abs(x) < 0.5) & (np.abs(z) < 0.5) & (y >= 0) & (y <= 1)
    for image, lateral in zip(images, (x, -x, -z, z)):
        alpha = binary_dilation(image[:, :, 3] > 125, iterations=5).astype(np.uint8) * 255
        mask = np.repeat(alpha[:, :, None], 4, axis=2)
        occupied &= sample(mask, lateral, y)[..., 3] > 0
    smoothed = gaussian_filter(occupied.astype(np.float32), sigma=(1.20, 1.15, 1.2))
    vertices, faces, _, _ = marching_cubes(smoothed, 0.45)
    vertices *= [coords[1]-coords[0], height[1]-height[0], coords[1]-coords[0]]
    vertices += [coords[0], height[0], coords[0]]
    mesh = trimesh.Trimesh(vertices=vertices, faces=faces)
    mesh = max(mesh.split(only_watertight=False), key=lambda part: part.area)
    mesh.fix_normals()
    vertices = mesh.vertices
    vx, vy, vz = vertices.T
    normals = mesh.vertex_normals
    colors = np.zeros((len(vertices), 3))
    weight = np.zeros(len(vertices))
    for image, lateral, facing in zip(images, (vx, -vx, -vz, vz),
                                       (normals[:,2], -normals[:,2], -normals[:,0], normals[:,0])):
        pixels = sample(image, lateral, vy)
        score = (0.07 + np.maximum(0, facing)**3) * (pixels[:, 3] / 255)
        colors += pixels[:, :3] * score[:, None]
        weight += score
    colors[weight > 0] /= weight[weight > 0, None]
    colors[weight == 0] = [86, 93, 111]
    mesh.visual.vertex_colors = np.uint8(colors)
    return mesh


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sheet", type=Path)
    parser.add_argument("glb", type=Path)
    args = parser.parse_args()
    mesh = build(Image.open(args.sheet).convert("RGBA"))
    mesh.export(args.glb)
    print(len(mesh.faces), "triangles from four silhouettes")
