"""Render four orthographic guides for the 2.5D campaign's painted castle."""

import argparse
import json
from math import asin, cos, sin, sqrt
from pathlib import Path
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


def decorate_rear(meshes, collection):
    sections = {"Piso das galerias":.40,"Nave":.67,"Tambor":.89,"Torre central":1.02}
    reflected = Matrix.Diagonal((1,-1,1,1))
    copies = []
    for obj in meshes:
        section = obj.name.split(" | ",1)[0]
        if section not in sections or " | alçado | " not in obj.name:
            continue
        other = obj.copy()
        other.name = "Verso | " + obj.name
        other.parent = None
        collection.objects.link(other)
        other.matrix_world = Matrix.Translation((0,2*sections[section],0)) @ reflected @ obj.matrix_world
        copies.append(other)
    return meshes + copies


def apply_atlas(objects, atlas):
    image = bpy.data.images.load(str(atlas), check_existing=True)
    for material in {material for obj in objects for material in obj.data.materials}:
        tree = material.node_tree
        shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
        texture = tree.nodes.new("ShaderNodeTexImage")
        texture.image = image
        tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])


def render_guides(source, output, family, materials, rear, mesh, atlas):
    tiers = ("rustic", "prosperous", "noble", "royal", "imperial")
    master = source.suffix.lower() == ".blend"
    if master:
        if family:
            raise ValueError("Use o GLB com cinco patamares para gerar a família.")
        bpy.ops.wm.open_mainfile(filepath=str(source))
        meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
        if rear:
            meshes = decorate_rear(meshes, bpy.context.scene.collection)
        selection = {"imperial": meshes}
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(source))
        selection = {"imperial":[bpy.data.objects[mesh]]} if mesh else {
            tier:[bpy.data.objects[f"Castelo_{index}_0"]] for index,tier in enumerate(tiers)
            if family or tier == "imperial"
        }
    dimensions = []
    landmarks = {}
    selected = [obj for group in selection.values() for obj in group]
    if atlas:
        apply_atlas(selected, atlas)
    for tier, group in selection.items():
        transforms = [(obj, obj.matrix_world.copy()) for obj in group]
        bounds = [matrix @ Vector(corner) for obj,matrix in transforms for corner in obj.bound_box]
        low = Vector(tuple(min(point[axis] for point in bounds) for axis in range(3)))
        high = Vector(tuple(max(point[axis] for point in bounds) for axis in range(3)))
        ground = Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
        foundation = bpy.data.objects.get("Base | soclo") if master else None
        if foundation:
            ground = foundation.matrix_world.translation.copy()
            ground.z = min((foundation.matrix_world @ Vector(corner)).z for corner in foundation.bound_box)
        landmarks[tier] = {
            "Ponto mais alto":max(
                (matrix @ vertex.co for obj,matrix in transforms for vertex in obj.data.vertices),
                key=lambda point:point.z,
            ) - ground,
        }
        for obj,matrix in transforms:
            obj.parent = None
            obj.matrix_world = Matrix.Translation(-ground) @ matrix
            obj.hide_render = True
        dimensions.append(high - low)
    for obj in list(bpy.context.scene.objects):
        if obj not in selected:
            bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.view_layer.update()
    highest = max(span.z for span in dimensions)
    broadest = max((span.x + span.y) / sqrt(2) for span in dimensions)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES" if materials else "BLENDER_WORKBENCH"
    scene.render.resolution_x = scene.render.resolution_y = 560
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "SINGLE"
    scene.display.shading.single_color = (.7, .64, .5)
    scene.display.shading.show_shadows = True
    scene.display.shading.show_cavity = True
    scene.display.shading.cavity_type = "BOTH"
    if materials:
        scene.cycles.samples = 12
        scene.cycles.use_denoising = True
        scene.render.threads_mode = "FIXED"
        scene.render.threads = 8
        scene.world = bpy.data.worlds.new("Luz ambiente da prancha")
        scene.world.use_nodes = True
        world = scene.world.node_tree.nodes.get("Background")
        world.inputs["Color"].default_value = (.42,.49,.64,1)
        world.inputs["Strength"].default_value = .45
        scene.view_settings.view_transform = "AgX"
        for name, position, energy, color in [
            ("Luz principal",(-9,-10,16),2800,(1,.89,.74)),
            ("Preenchimento",(8,1,10),950,(.77,.86,1)),
            ("Contorno",(-1,10,17),1750,(1,.93,.82)),
        ]:
            light = bpy.data.lights.new(name, "AREA")
            light.energy = energy
            light.color = color
            light.shape = "DISK"
            light.size = 8
            lamp = bpy.data.objects.new(name, light)
            scene.collection.objects.link(lamp)
            lamp.location = position
            lamp.rotation_euler = (Vector((0,0,highest*.28))-lamp.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = max(highest, broadest) * 1.38
    scene.camera = camera
    focus = Vector((0, 0, highest * .43))
    # The campaign projects an x or y unit by 36 horizontal and 18 vertical pixels.
    pitch = asin(.5)
    distance = camera.data.ortho_scale * 3
    lateral = distance * cos(pitch) / sqrt(2)
    altitude = distance * sin(pitch)
    angles = ((1, -1), (-1, -1), (-1, 1), (1, 1))
    if family or master or mesh:
        angles = angles[1:] + angles[:1]
    for tier, group in selection.items():
        destination = output / tier if family else output
        destination.mkdir(parents=True, exist_ok=True)
        for obj in group:
            obj.hide_render = False
        views = {name: [] for name in landmarks[tier]}
        for index, (x, y) in enumerate(angles):
            camera.location = focus + Vector((x * lateral, y * lateral, altitude))
            camera.rotation_euler = (focus - camera.location).to_track_quat("-Z", "Y").to_euler()
            bpy.context.view_layer.update()
            for name, point in landmarks[tier].items():
                projected = world_to_camera_view(scene,camera,point)
                views[name].append([round(projected.x*560,3), round((1-projected.y)*560,3)])
            scene.render.filepath = str(destination / f"guia-{index}.png")
            bpy.ops.render.render(write_still=True)
        projected = world_to_camera_view(scene,camera,Vector((0,0,0)))
        marks = {
            "reference": source.name,
            "pivot": [round(projected.x*560,3),round((1-projected.y)*560,3)],
            "landmarks": [{"name":name,"views":positions} for name,positions in views.items()],
        }
        (destination / "marcos.json").write_text(json.dumps(marks,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        for obj in group:
            obj.hide_render = True


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--family", action="store_true", help="Render all five luxury levels at one scale.")
    parser.add_argument("--materiais", action="store_true", help="Render the source materials with a fixed lighting rig.")
    parser.add_argument("--ornamentar-verso", action="store_true", help="Add rear masonry on the named Imperial master.")
    parser.add_argument("--mesh", help="Render a named mesh from a shared GLB.")
    parser.add_argument("--atlas", type=Path, help="Apply an external color atlas using the original UVs.")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    render_guides(args.source.resolve(), args.output.resolve(), args.family, args.materiais, args.ornamentar_verso,
                  args.mesh, args.atlas.resolve() if args.atlas else None)
