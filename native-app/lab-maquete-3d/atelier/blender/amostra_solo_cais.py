"""Render the packed terrain texture in Blender at game-scale UV density."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

image_path, output = [Path(arg).resolve() for arg in sys.argv[sys.argv.index("--")+1:]]
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=24, y_subdivisions=24, size=6)
plane=bpy.context.object
for vertex in plane.data.vertices:
    x,y=vertex.co.xy
    vertex.co.z=.13*(x/3.)**2+.08*y
uv=plane.data.uv_layers.active
for loop in plane.data.loops:
    x,y=plane.data.vertices[loop.vertex_index].co.xy
    uv.data[loop.index].uv=(x*.42, y*.76)
mat=bpy.data.materials.new("Solo do Cais · referência de densidade")
mat.use_nodes=True
plane.data.materials.append(mat)
tree=mat.node_tree
image=tree.nodes.new("ShaderNodeTexImage")
image.image=bpy.data.images.load(str(image_path))
shader=tree.nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value=.92
tree.links.new(image.outputs["Color"],shader.inputs["Base Color"])
# Shared albedo only makes the light and sampling comparison easier to read.
scene=bpy.context.scene
bpy.ops.object.camera_add(location=(3.2,-6.8,7.1))
camera=bpy.context.object
camera.rotation_euler=(-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.type="ORTHO"
camera.data.ortho_scale=7.1
scene.camera=camera
bpy.ops.object.light_add(type="SUN",location=(-3,-1,4))
sun=bpy.context.object
sun.rotation_euler=(-sun.location).to_track_quat("-Z","Y").to_euler()
sun.data.energy=1.95
sun.data.color=(1.,.91,.79)
scene.world.use_nodes=True
background=scene.world.node_tree.nodes.get("Background")
background.inputs[0].default_value=(.26,.31,.34,1.)
background.inputs[1].default_value=.7
scene.render.engine="CYCLES"
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.view_settings.view_transform="Standard"
scene.render.resolution_x=720
scene.render.resolution_y=600
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.filepath=str(output)
bpy.ops.render.render(write_still=True)
