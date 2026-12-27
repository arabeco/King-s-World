"""Bake a master and shared-atlas game mesh into a dedicated PBR material."""
import argparse
from pathlib import Path
import sys

import bpy
import numpy as np


def load(path, name):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path),merge_vertices=True)
    return next(obj for obj in set(bpy.data.objects)-before if obj.name == name)


def select(target, source=None):
    bpy.ops.object.select_all(action="DESELECT")
    target.select_set(True)
    if source:
        source.select_set(True)
    bpy.context.view_layer.objects.active=target


def color(rgb):
    # RGB values are in sRGB, while shader colors and baking math are linear.
    return (*[(v/255/12.92 if v/255 <= .04045 else ((v/255+.055)/1.055)**2.4) for v in rgb],1)


def wire(tree, dst, value):
    if isinstance(value,bpy.types.NodeSocket):
        tree.links.new(value,dst)
    else:
        dst.default_value=value


def math_node(tree, op, a, b):
    node=tree.nodes.new("ShaderNodeMath")
    node.operation=op
    wire(tree,node.inputs[0],a)
    wire(tree,node.inputs[1],b)
    return node.outputs[0]


def mix(tree, amount, a, b, op="MIX"):
    node=tree.nodes.new("ShaderNodeMixRGB")
    node.blend_type=op
    for i,value in enumerate([amount,a,b]):
        wire(tree,node.inputs[i],value)
    return node.outputs[0]


def ramp(tree, source, stops):
    node=tree.nodes.new("ShaderNodeValToRGB")
    elements=node.color_ramp.elements
    for i,(where,tint) in enumerate(stops):
        element=elements[i] if i<2 else elements.new(where)
        element.position=where
        element.color=tint
    wire(tree,node.inputs[0],source)
    return node.outputs[0]


def atlas_mask(tree, uv, slots):
    # Atlas byte data is never sent to the runtime. Use texel-centred slots during bake.
    image=bpy.data.images.new("Seleção do atlas",width=4,height=4,alpha=False)
    image.colorspace_settings.name="Non-Color"
    pixels=np.zeros((16,4),dtype=np.float32)
    pixels[:,3]=1
    for slot in slots:
        pixels[slot,:3]=1
    image.pixels.foreach_set(pixels.ravel())
    image.update()
    node=tree.nodes.new("ShaderNodeTexImage")
    node.image=image
    node.interpolation="Closest"
    wire(tree,node.inputs["Vector"],uv)
    return node.outputs[0]


def texture_sources(material, name, stone_slots, gold_slots, gold_bounds):
    tree=material.node_tree
    bsdf=next(n for n in tree.nodes if n.type=="BSDF_PRINCIPLED")
    original=bsdf.inputs["Base Color"].links[0].from_socket
    atlas=tree.nodes.new("ShaderNodeUVMap")
    atlas.uv_map=name
    for node in tree.nodes:
        if node.type=="TEX_IMAGE":
            wire(tree,node.inputs["Vector"],atlas.outputs[0])
    stone=atlas_mask(tree,atlas.outputs[0],stone_slots)
    gold=atlas_mask(tree,atlas.outputs[0],gold_slots)
    # Match the material slots defined by the castle producer, including white stone.
    position=tree.nodes.new("ShaderNodeTexCoord").outputs["Object"]
    axes=tree.nodes.new("ShaderNodeSeparateXYZ")
    wire(tree,axes.inputs[0],position)
    if gold_bounds is not None:
        # Glass may share an atlas slot with a gilt lintel. Isolate the trim in object space.
        for axis, lower, upper in zip(("X", "Y", "Z"), gold_bounds[::2], gold_bounds[1::2]):
            inside=math_node(tree,"MULTIPLY",
                math_node(tree,"GREATER_THAN",axes.outputs[axis],lower),
                math_node(tree,"LESS_THAN",axes.outputs[axis],upper))
            gold=math_node(tree,"MULTIPLY",gold,inside)
    normals=tree.nodes.new("ShaderNodeSeparateXYZ")
    geometry=tree.nodes.new("ShaderNodeNewGeometry")
    wire(tree,normals.inputs[0],geometry.outputs["True Normal"])
    along_y=math_node(tree,"GREATER_THAN",math_node(tree,"ABSOLUTE",normals.outputs["X"],0),
                      math_node(tree,"ABSOLUTE",normals.outputs["Y"],0))
    horizontal=math_node(tree,"ADD",
        math_node(tree,"MULTIPLY",axes.outputs["Y"],along_y),
        math_node(tree,"MULTIPLY",axes.outputs["X"],math_node(tree,"SUBTRACT",1,along_y)))
    mapping=tree.nodes.new("ShaderNodeCombineXYZ")
    wire(tree,mapping.inputs["X"],math_node(tree,"MULTIPLY",horizontal,2.0))
    wire(tree,mapping.inputs["Y"],math_node(tree,"MULTIPLY",axes.outputs["Z"],4.8))
    brick=tree.nodes.new("ShaderNodeTexBrick")
    wire(tree,brick.inputs["Vector"],mapping.outputs[0])
    for key,value in {
        "Color1":color((246,237,213)), "Color2":color((213,199,167)),
        "Mortar":color((158,135,103)), "Mortar Size":.019, "Mortar Smooth":.014,
        "Scale":1.0,"Brick Width":.85,"Row Height":.52,
    }.items():
        brick.inputs[key].default_value=value
    noise=tree.nodes.new("ShaderNodeTexNoise")
    wire(tree,noise.inputs["Vector"],position)
    noise.inputs["Scale"].default_value=8.9
    noise.inputs["Detail"].default_value=3
    subtle=ramp(tree,noise.outputs["Fac"],[
        (.15,color((210,201,181))),(.50,color((238,230,212))),(.83,color((255,250,238)))])
    variation=tree.nodes.new("ShaderNodeTexNoise")
    wire(tree,variation.inputs["Vector"],position)
    variation.inputs["Scale"].default_value=2.3
    patina=ramp(tree,variation.outputs["Fac"],[(.27,color((196,191,180))),(.73,(1,1,1,1))])
    subtle=mix(tree,.28,subtle,patina,"MULTIPLY")
    joints=ramp(tree,brick.outputs["Fac"],[(0,(1,1,1,1)),(1,(.69,.59,.44,1))])
    stone_tint=mix(tree,1,subtle,joints,"MULTIPLY")
    # The repeating lozenge border follows the courses and fades between bands.
    band=math_node(tree,"FRACT",math_node(tree,"MULTIPLY",axes.outputs["Z"],1.5),0)
    band=math_node(tree,"ABSOLUTE",math_node(tree,"SUBTRACT",band,.5),0)
    weave=math_node(tree,"FRACT",math_node(tree,"MULTIPLY",horizontal,5.4),0)
    weave=math_node(tree,"ABSOLUTE",math_node(tree,"SUBTRACT",weave,.5),0)
    diamond=math_node(tree,"ADD",weave,math_node(tree,"MULTIPLY",band,5.2))
    engraved=ramp(tree,diamond,[(.27,(0,0,0,1)),(.35,(.31,.31,.31,1)),(.44,(0,0,0,1))])
    stone_tint=mix(tree,engraved,stone_tint,color((172,148,110)))
    relief=math_node(tree,"MAXIMUM",brick.outputs["Fac"],engraved)
    base=mix(tree,stone,original,stone_tint)
    ridge=math_node(tree,"SINE",math_node(tree,"MULTIPLY",axes.outputs["Z"],35.0),0)
    ridge=math_node(tree,"ABSOLUTE",ridge,0)
    gold_color=ramp(tree,ridge,[(.20,color((152,91,25))),(.75,color((210,147,42))),(.98,color((251,211,103)))])
    return bsdf, mix(tree,gold,base,gold_color), gold, relief, stone


def make_image(name,size,linear):
    image=bpy.data.images.new(name,width=size,height=size,alpha=False)
    image.colorspace_settings.name="Non-Color" if linear else "sRGB"
    return image


def run_bake(scene,obj,material,image,bake_type,source=None,distance=.10):
    select(obj,source)
    tree=material.node_tree
    node=tree.nodes.new("ShaderNodeTexImage")
    node.image=image
    tree.nodes.active=node
    settings=scene.render.bake
    settings.use_selected_to_active=source is not None
    settings.cage_extrusion=distance*.53
    settings.max_ray_distance=distance
    settings.margin=3 if image.size[0] <= 512 else 6
    settings.margin_type="EXTEND"
    bpy.ops.object.bake(type=bake_type,uv_layer="Baked")
    tree.nodes.remove(node)


def get_pixels(image):
    data=np.empty(len(image.pixels),dtype=np.float32)
    image.pixels.foreach_get(data)
    return data.reshape(-1,4)


def dilate_islands(size, covered, images, radius=14):
    # Fill only unoccupied texels. This prevents black outlines in filtered mip levels.
    known=covered.reshape(size,size).copy()
    maps=[image.reshape(size,size,4) for image in images]
    for _ in range(radius):
        remaining=~known
        for target,source in [
            ((slice(1,None),slice(None)),(slice(None,-1),slice(None))),
            ((slice(None,-1),slice(None)),(slice(1,None),slice(None))),
            ((slice(None),slice(1,None)),(slice(None),slice(None,-1))),
            ((slice(None),slice(None,-1)),(slice(None),slice(1,None))),
        ]:
            take=remaining[target]&known[source]
            for pixels in maps:
                pixels[target][take]=pixels[source][take]
            remaining[target][take]=False
        known=~remaining


def save_image(image,folder,filename):
    image.filepath_raw=str(folder/filename)
    image.file_format="PNG"
    image.save()
    image.pack()


def texture_node(material,image,active_uv=False):
    tree=material.node_tree
    node=tree.nodes.new("ShaderNodeTexImage")
    node.image=image
    if active_uv:
        uv=tree.nodes.new("ShaderNodeUVMap")
        uv.uv_map="Baked"
        wire(tree,node.inputs["Vector"],uv.outputs[0])
    return node


def final_material(color_image,normal,packed):
    material=bpy.data.materials.new("Imperial | cantaria e douramento")
    material.use_nodes=True
    tree=material.node_tree
    bsdf=tree.nodes.get("Principled BSDF")
    wire(tree,bsdf.inputs["Base Color"],texture_node(material,color_image).outputs["Color"])
    norm=tree.nodes.new("ShaderNodeNormalMap")
    norm.inputs["Strength"].default_value=.75
    wire(tree,norm.inputs["Color"],texture_node(material,normal).outputs["Color"])
    wire(tree,bsdf.inputs["Normal"],norm.outputs[0])
    channels=tree.nodes.new("ShaderNodeSeparateColor")
    wire(tree,channels.inputs[0],texture_node(material,packed).outputs["Color"])
    wire(tree,bsdf.inputs["Metallic"],channels.outputs["Blue"])
    wire(tree,bsdf.inputs["Roughness"],channels.outputs["Green"])
    return material


def unwrap_receiver(obj, original, baked, size, stone_slots, roof_slots):
    margin=.006 if size <= 512 else .004
    if not roof_slots:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.10,island_margin=.003,area_weight=.45)
        bpy.ops.object.mode_set(mode="OBJECT")
        return

    mesh=obj.data
    def slot_of(face):
        uv=mesh.uv_layers[original].data[face.loop_start].uv
        return int(uv.x*4)+4*int(uv.y*4)

    roles=[slot_of(face) for face in mesh.polygons]
    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    for start, width, accepted in [
        (0, .46, stone_slots),
        (.46, .34, roof_slots),
        (.80, .20, set(roles)-set(stone_slots)-set(roof_slots)),
    ]:
        for face, slot in zip(mesh.polygons,roles):
            face.select=slot in accepted
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.uv.smart_project(angle_limit=1.10, margin_method="FRACTION",
                                 island_margin=margin, area_weight=.45)
        bpy.ops.object.mode_set(mode="OBJECT")
        for face in mesh.polygons:
            if face.select:
                for index in face.loop_indices:
                    uv=mesh.uv_layers[baked].data[index].uv
                    uv.x=start+.012+uv.x*(width-.024)


def main(args):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    low=load(args.source,args.object)
    for other in list(bpy.context.scene.objects):
        if other != low:
            bpy.data.objects.remove(other,do_unlink=True)
    game_objects={low}
    high=load(args.master,args.master_object)
    for obj in list(set(bpy.context.scene.objects)-game_objects-{high}):
        bpy.data.objects.remove(obj,do_unlink=True)
    scene=bpy.context.scene
    scene.render.engine="CYCLES"
    scene.cycles.samples=6
    scene.cycles.device="CPU"
    scene.world.light_settings.distance=0.62
    before=len(low.data.polygons)
    select(low)
    layer=low.data.uv_layers
    source_uv=layer.active.name
    layer.new(name="Baked",do_init=False)
    layer.active=layer["Baked"]
    layer["Baked"].active_render=True
    unwrap_receiver(low,source_uv,"Baked",args.size,args.stone_slots,args.roof_slots)
    material=low.data.materials[0].copy()
    low.data.materials[0]=material
    bsdf,art_color,gold, mortar,stone=texture_sources(material,source_uv,args.stone_slots,args.gold_slots,args.gold_bounds)
    tree=material.node_tree
    output=next(n for n in tree.nodes if n.type=="OUTPUT_MATERIAL")
    emission=tree.nodes.new("ShaderNodeEmission")
    wire(tree,output.inputs["Surface"],emission.outputs[0])
    args.textures.mkdir(parents=True,exist_ok=True)
    base=make_image("Castelo | Base artística",args.size,False)
    wear=make_image("Castelo | Máscaras",args.size,True)
    normal=make_image("Castelo | Normal do mestre",args.size,True)
    ao=make_image("Castelo | Oclusão",args.size,True)
    master_ao=make_image("Castelo | Oclusão projetada",args.size,True)
    wire(tree,emission.inputs["Color"],art_color)
    run_bake(scene,low,material,base,"EMIT")
    combine=tree.nodes.new("ShaderNodeCombineColor")
    wire(tree,combine.inputs["Red"],mortar)
    wire(tree,combine.inputs["Green"],stone)
    wire(tree,combine.inputs["Blue"],gold)
    wire(tree,emission.inputs["Color"],combine.outputs[0])
    run_bake(scene,low,material,wear,"EMIT")
    wire(tree,output.inputs["Surface"],bsdf.outputs[0])
    old_normal=bsdf.inputs["Normal"]
    if old_normal.is_linked:
        tree.links.remove(old_normal.links[0])
    run_bake(scene,low,material,normal,"NORMAL",high,.12)
    run_bake(scene,low,material,master_ao,"AO",high,.12)
    # Standalone receiver AO stays valid where the projection rays miss.
    high.hide_render=True
    run_bake(scene,low,material,ao,"AO")
    fields=get_pixels(wear)
    relief=get_pixels(normal)
    local=get_pixels(ao)[:,0]
    projected=get_pixels(master_ao)[:,0]
    occlusion=np.where(projected>.06,.65*local+.35*projected,local)
    # Reject steep transfers at ray misses and across unrelated ornament edges.
    confidence=np.clip((relief[:,2]-.76)/.22,0,1)
    relief[:,:2]=.5+(relief[:,:2]-.5)*confidence[:,None]*.7
    # Add the baked edge of masonry joints to the transferred tangent normals.
    height=(fields[:,0]*fields[:,1]).reshape(args.size,args.size)
    dy,dx=np.gradient(height)
    relief[:,0]=np.clip(relief[:,0]+dx.ravel()*.15,.31,.69)
    relief[:,1]=np.clip(relief[:,1]+dy.ravel()*.15,.31,.69)
    tangent=relief[:,:2]*2-1
    relief[:,2]=.5+.5*np.sqrt(1-np.sum(tangent*tangent,axis=1))
    painted=get_pixels(base)
    covered=painted[:,:3].max(axis=1)>.001
    raw=make_image("Castelo | Base sem oclusão",args.size,False)
    raw.pixels.foreach_set(painted.ravel())
    painted[:,:3] *= (.84+.16*occlusion[:,None])
    orm=make_image("Castelo | Oclusão rugosidade metal",args.size,True)
    packed=np.ones_like(fields)
    packed[:,0]=occlusion
    packed[:,1]=.54-fields[:,2]*.27+fields[:,0]*fields[:,1]*.08
    packed[:,2]=fields[:,2]*.46
    dilate_islands(args.size,covered,[painted,relief,packed])
    base.pixels.foreach_set(painted.ravel())
    normal.pixels.foreach_set(relief.ravel())
    orm.pixels.foreach_set(packed.ravel())
    for image,filename in [(base,"base-color.png"),(raw,"base-sem-ao.png"),(normal,"normal.png"),(ao,"oclusao.png"),(master_ao,"oclusao-mestre.png"),(orm,"orm.png")]:
        save_image(image,args.textures,filename)
    low.data.materials[0]=final_material(base,normal,orm)
    layer.remove(layer[source_uv])
    assert len(low.data.polygons)==before
    bpy.data.objects.remove(high,do_unlink=True)
    bpy.ops.export_scene.gltf(filepath=str(args.output),export_format="GLB",export_tangents=True)
    print(f"BAKE PASS {before} faces | {args.size}px | gold texels {int((fields[:,2]>.5).sum())}",flush=True)


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source",type=Path)
    cli.add_argument("master",type=Path)
    cli.add_argument("output",type=Path)
    cli.add_argument("textures",type=Path)
    cli.add_argument("--size",type=int,default=1024)
    cli.add_argument("--object",default="Castelo_4_0")
    cli.add_argument("--master-object",default="Castelo_4_0.001")
    cli.add_argument("--stone-slots", type=int, nargs="+", default=[5,7,8,9])
    cli.add_argument("--gold-slots", type=int, nargs="+", default=[14])
    cli.add_argument("--roof-slots", type=int, nargs="+", default=[])
    cli.add_argument("--gold-bounds", type=float, nargs=6, metavar=("XMIN", "XMAX", "YMIN", "YMAX", "ZMIN", "ZMAX"))
    main(cli.parse_args(sys.argv[sys.argv.index("--")+1:]))
