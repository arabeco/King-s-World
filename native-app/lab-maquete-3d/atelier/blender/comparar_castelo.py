"""Render a single authored Imperial mesh for equal-size comparison with its concept."""
import argparse
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z","Y").to_euler()


def frame(source, destination, finish="full", raw_base=None, light_style="studio", mesh_name="Castelo_4_0", atlas=None):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(source))
    castle = bpy.data.objects[mesh_name]
    for obj in list(bpy.context.scene.objects):
        if obj != castle:
            bpy.data.objects.remove(obj,do_unlink=True)
    if atlas:
        tree = castle.data.materials[0].node_tree
        shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
        base_color = shader.inputs["Base Color"]
        if base_color.is_linked:
            texture = base_color.links[0].from_node
        else:
            texture = tree.nodes.new("ShaderNodeTexImage")
            tree.links.new(texture.outputs["Color"], base_color)
        texture.image = bpy.data.images.load(str(atlas.resolve()))
    if finish != "full":
        material = castle.data.materials[0]
        if finish == "clay":
            material = bpy.data.materials.new("Cantaria neutra")
            material.use_nodes = True
            castle.data.materials[0] = material
        tree = material.node_tree
        shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
        for key, value in [("Normal", (0, 0, 0)), ("Metallic", 0), ("Roughness", .67)]:
            for link in list(shader.inputs[key].links):
                tree.links.remove(link)
            shader.inputs[key].default_value = value
        if finish == "color":
            image = tree.nodes.new("ShaderNodeTexImage")
            image.image = bpy.data.images.load(str(raw_base.resolve()))
            tree.links.new(image.outputs["Color"], shader.inputs["Base Color"])
        else:
            shader.inputs["Base Color"].default_value = (.54,.49,.41,1)
    points = [castle.matrix_world @ Vector(point) for point in castle.bound_box]
    center = sum(points, Vector()) / 8
    bpy.ops.object.camera_add(location=center + Vector((11,-15,11)))
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    aim(camera,center)
    bpy.context.view_layer.update()
    inverse = camera.matrix_world.inverted()
    projected=[inverse @ point for point in points]
    camera.data.ortho_scale=max(max(p.x for p in projected)-min(p.x for p in projected),
                               max(p.y for p in projected)-min(p.y for p in projected))*1.15
    scene=bpy.context.scene
    scene.camera=camera
    lights = [
        ((-5,-7,13),2200,7.0,(1,.88,.71)),
        ((6,-3,9),1050,6.0,(.74,.85,1)),
        ((-1,7,12),1350,6.5,(1,.92,.76))
    ]
    if light_style == "warm":
        lights = [
            ((-8,-2,10),2500,5.5,(1,.87,.68)),
            ((6,-4,10),650,7,(.78,.88,1)),
            ((-1,7,12),1450,6.5,(1,.94,.82)),
        ]
    for location, energy, size, color in lights:
        bpy.ops.object.light_add(type="AREA",location=location)
        light=bpy.context.object
        light.data.energy=energy
        light.data.size=size
        light.data.color=color
        aim(light,center)
    scene.world.color=(.23,.23,.23)
    scene.render.engine="CYCLES"
    scene.cycles.samples=9
    scene.cycles.use_denoising=True
    scene.render.resolution_x=540
    scene.render.resolution_y=540
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.color_mode="RGBA"
    scene.render.filepath=str(destination.resolve())
    bpy.ops.render.render(write_still=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("destination",type=Path)
    parser.add_argument("--finish", choices=["full","color","clay"], default="full")
    parser.add_argument("--raw-base", type=Path)
    parser.add_argument("--light", choices=["studio","warm"], default="studio")
    parser.add_argument("--object", default="Castelo_4_0")
    parser.add_argument("--atlas", type=Path)
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if args.finish == "color" and args.raw_base is None:
        parser.error("--finish color requires --raw-base")
    frame(args.source,args.destination,args.finish,args.raw_base,args.light,args.object,args.atlas)
