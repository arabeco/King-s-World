import sys
from pathlib import Path
import numpy as np
import trimesh

source, destination = map(Path, sys.argv[1:])
mesh = trimesh.load(source, force="mesh", process=False)
image = np.array(mesh.visual.material.baseColorTexture.convert("RGB"), dtype=float)
uv = mesh.visual.uv[mesh.faces].mean(axis=1)
x = np.clip((uv[:,0]*image.shape[1]).astype(int),0,image.shape[1]-1)
y = np.clip(((1-uv[:,1])*image.shape[0]).astype(int),0,image.shape[0]-1)
color = image[y,x]
height = mesh.triangles_center[:,1] / mesh.extents[1]
keep = (height < .30) | ((height < .79) & (color[:,0] > color[:,1] * 1.02))
edited = mesh.submesh([np.flatnonzero(keep)], append=True)
edited.export(destination)
print(len(edited.faces),"triangles retained for trunk and branches")
