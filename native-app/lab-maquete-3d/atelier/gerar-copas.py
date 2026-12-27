"""Build three textured-by-vertex opaque crowns from smooth unions of overlapping forms."""
import argparse
from pathlib import Path

import fast_simplification
import numpy as np
from skimage.measure import marching_cubes
import trimesh


def crown(variant):
    rng = np.random.default_rng(4731 + variant * 553)
    extent = np.array([1.7, 2.85, 1.7])
    origin = np.array([-1.7, 0.32, -1.7])
    resolution = 76
    step = (extent - origin) / (resolution - 1)
    x, y, z = [a.astype(np.float32) for a in np.meshgrid(
        *(np.linspace(lo, hi, resolution) for lo, hi in zip(origin, extent)), indexing="ij", sparse=True
    )]
    field = np.full((resolution,) * 3, -100.0, dtype=np.float32)
    for i in range(28):
        heading = i * 2.399963
        upper = i >= 21
        distance = rng.uniform(0.25, 1.03) * ([1.04, 0.79, 0.98][variant]) * (0.53 if upper else 1)
        height = rng.uniform(1.22, 1.89) + (0.29 if variant == 1 else 0.0) + (0.32 if upper else 0)
        center = np.array([np.cos(heading) * distance, height, np.sin(heading) * distance])
        scale = rng.uniform([0.20, 0.22, 0.21], [0.49, 0.44, 0.49])
        lobe = 1 - np.sqrt(((x-center[0])/scale[0])**2+((y-center[1])/scale[1])**2+((z-center[2])/scale[2])**2)
        field = np.logaddexp(field * 10, lobe * 10) / 10
    field += 0.085 * np.sin(14*x + 9*z) * np.cos(11*y + 6*z)
    field += 0.047 * np.cos(28*x - 10*y) * np.sin(23*z + 6*y)
    vertices, faces, _, _ = marching_cubes(field, level=0, spacing=step)
    vertices += origin
    vertices, faces = fast_simplification.simplify(vertices, faces, target_count=2350)
    mesh = trimesh.Trimesh(vertices=vertices, faces=faces, process=True)
    mesh.fix_normals(multibody=True)
    x, y, z = mesh.vertices.T
    light = np.clip(0.21 + (y - 1.04) * 0.34 + 0.14 * mesh.vertex_normals[:,1]
                    + 0.11 * np.cos(x * 6.2 + z * 4.1 + y * 7.0)
                    + 0.05 * np.sin(x * 17 + y * 13), 0.02, 0.93)
    dark = np.array([[55, 80, 57], [53, 83, 61], [56, 78, 53]][variant])
    bright = np.array([[120, 144, 84], [123, 149, 90], [139, 146, 83]][variant])
    mesh.visual.vertex_colors = np.column_stack((light[:,None]*(bright-dark) + dark,
                                                   np.full(len(light), 255))).astype(np.uint8)
    return mesh


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    dest = parser.parse_args().output
    for index in range(3):
        mesh = crown(index)
        mesh.export(dest / f"copa-{index + 1}.glb")
        print(f"Copa {index + 1} com {len(mesh.faces)} triângulos")
