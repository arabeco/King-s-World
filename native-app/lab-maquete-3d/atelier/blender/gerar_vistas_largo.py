"""Render quatro orientações com câmera, luz, enquadramento e pivô fixos."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

root, output = (Path(value).resolve() for value in sys.argv[sys.argv.index("--") + 1:])
output.mkdir(parents=True, exist_ok=True)

for name, asset in [("azul", "casa-azul-cidade.glb"), ("estalagem", "estalagem-cidade.glb")]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(root / asset))
    model = bpy.data.objects["Proximo"]
    for obj in list(bpy.data.objects):
        if obj != model:
            bpy.data.objects.remove(obj, do_unlink=True)
    corners = [Vector(corner) for corner in model.bound_box]
    center = Vector([(min(v[i] for v in corners) + max(v[i] for v in corners)) / 2 for i in range(3)])
    center.z = min(v.z for v in corners)
    model.data.transform(Matrix.Translation(-center))
    model.location = (0, 0, 0)
    model.rotation_mode = "XYZ"
    scale = .9 / max(max(v.x for v in corners) - min(v.x for v in corners),
                     max(v.y for v in corners) - min(v.y for v in corners))
    model.scale = (scale, scale, scale)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Céu")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.46, .57, .75, 1)
    background.inputs[1].default_value = .46
    scene.view_settings.view_transform = "AgX"
    scene.render.resolution_x = scene.render.resolution_y = 384
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 92

    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 2.15
    camera.data.shift_y = .12
    camera.location = (6, -6, 6 * math.sqrt(2 / 3))
    camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    bpy.ops.object.light_add(type="AREA", location=(-3.1, -4.4, 5.1))
    light = bpy.context.object
    light.data.energy = 660
    light.data.size = 3.0
    light.data.color = (1.0, .78, .54)
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.light_add(type="AREA", location=(1.8, 2.8, 3.0))
    fill = bpy.context.object
    fill.data.energy = 105
    fill.data.size = 4
    fill.data.color = (.79, .87, 1.0)
    fill.rotation_euler = (-fill.location).to_track_quat("-Z", "Y").to_euler()

    for turn in range(4):
        model.rotation_euler.z = -turn * math.pi / 2
        bpy.context.view_layer.update()
        scene.render.filepath = str(output / f"{name}-{turn}.webp")
        bpy.ops.render.render(write_still=True)
