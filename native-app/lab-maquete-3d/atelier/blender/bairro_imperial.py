"""Author the frontage of the riverside market and workshop on a shared UV atlas."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
import residencia_imperial as kit


def build(market):
    kit.MODULES.clear()
    w = 4.13 if market else 3.46
    d = 2.68 if market else 2.45
    wall = -d/2
    kit.frieze("Fundação",0,0,0,w,d,[(.16,.14,1),(.075,.22,3)])
    kit.block("Alvenaria",0,.03,.20,w,d,1.84,0)
    kit.frieze("Cornija",0,.03,1.95,w,d,[(.075,.12,10),(.075,.25,3)])
    kit.roof("Telhado",0,.03,2.11,w+.37,d+.31,[(.81,.56,.46),(1.04,.20,.11)])
    kit.roof("Telhado da galeria",0,wall-.31,1.59,w+.18,.70,[(.31,.89,.41)])
    for x in (-1.22,0,1.22) if market else (-.73,.73):
        kit.arch("Galeria de comércio",x,wall-.60,.19,.36 if market else .32,1.34,.18,.13,9,4)
        kit.entrance_pediment(x,wall-.535,1.58)
    for x in (-1.43,0,1.43) if market else (-.79,.79):
        kit.rectangular_window("Janelas iluminadas",x,-.96,2.04,.26,.43)
        kit.block("Dormers",x,-.755,2.01,.43,.42,.52,9)
        kit.roof("Água-furtada",x,-.78,2.53,.60,.56,[(.25,.15,.85)])
    for s in (-1,1):
        key=f"Janelas laterais {s}"
        for z in (-.52,.49):
            kit.rectangular_window(key,z*s,-w*.50-.02,.71,.31,.72)
        kit.rotate_modules([key],s*1.57079632679)
    extra = "Mirante da feira" if market else "Chaminé da oficina"
    extra_x = 1.35 if market else -1.03
    kit.block(extra,extra_x,.52,2.22,.66,.66,1.27,0)
    if market:
        kit.arch(extra,extra_x,.16,2.73,.17,.54,.08,.052,9)
        kit.roof(extra,extra_x,.52,3.47,.84,.84,[(.58,.05,.05)])
        kit.finial(extra_x,.52,4.05,.25)
    else:
        kit.frieze(extra,extra_x,.52,3.45,.66,.66,[(.08,.12,3),(.11,.07,1)])
    for x in (-w*.48,w*.48):
        kit.block("Banco de cantaria",x,wall-.33,0,.46,.56,.27,1)
        kit.block("Topo do banco",x,wall-.35,.25,.55,.62,.075,9)


def build_bridge():
    kit.MODULES.clear()
    for i in range(36):
        x0=-4.8+i*(9.6/36)
        x1=x0+9.6/36
        def deck(x):
            return .27+.49*(1-(x/4.8)**2)
        def opening(x):
            center=min((-3.1,0,3.1),key=lambda point:abs(x-point))
            width=1.28 if center else 1.57
            return -.56+.99*max(0,1-((x-center)/width)**2)**.5
        for y in (-.67,.67):
            edge=[(x0,y,opening(x0)),(x1,y,opening(x1)),
                  (x1,y,deck(x1)+.26),(x0,y,deck(x0)+.26)]
            vertices=edge+[(x,y*.77,z) for x,y,z in edge]
            kit.module("Arcadas de cantaria",vertices,
                       [(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7)],[1,1,9,3])
            kit.block("Capeamento", (x0+x1)*.5,y,deck((x0+x1)*.5)+.246,
                      x1-x0+.012,.22,.083,9)
        vertices=[(x,y,deck(x)+lift) for lift in (-.11,.015)
                  for x,y in [(x0-.005,-.59),(x1+.005,-.59),(x1+.005,.59),(x0-.005,.59)]]
        kit.module("Pavimento do tabuleiro",vertices,
                   [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],1)
    for x in (-4.53,-1.62,1.62,4.53):
        for y in (-.71,.71):
            kit.frieze("Pilares da ponte",x,y,-.46,.29,.31,[(.89,0,1),(.085,.11,3)])
            if abs(x)>4:
                kit.post("Lanternas da ponte",x,y,.52,.08,.19,6)


def bake_contact(mesh):
    """Bake short-range architectural occlusion into corner colors, retaining shared UVs."""
    bvh = BVHTree.FromPolygons([vert.co for vert in mesh.vertices],
                               [face.vertices[:] for face in mesh.polygons])
    color = mesh.color_attributes.new(name="Oclusão",type="BYTE_COLOR",domain="CORNER")
    mesh.color_attributes.active_color = color
    for face in mesh.polygons:
        normal=face.normal
        tangent=normal.cross(Vector((0,0,1) if abs(normal.z)<.9 else (1,0,0))).normalized()
        side=normal.cross(tangent)
        directions=[normal,*[(normal+d*.91).normalized() for d in (tangent,-tangent,side,-side)]]
        for vertex_index, loop_index in zip(face.vertices,face.loop_indices):
            vertex=mesh.vertices[vertex_index].co
            probe=vertex.lerp(face.center,.07)+normal*.033
            blocked=0
            for direction in directions:
                _,_,_,distance=bvh.ray_cast(probe,direction,.34)
                if distance is not None:
                    blocked+=1-distance/.34
            shade=1-blocked*.061
            color.data[loop_index].color=(shade,shade,shade,1)


def main(output, master, atlas):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    material=bpy.data.materials.new("Cerâmica e cantaria do cais")
    material.use_nodes=True
    image=material.node_tree.nodes.new("ShaderNodeTexImage")
    image.image=bpy.data.images.load(str(atlas))
    image.image.pack()
    shader=material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value=.69
    material.node_tree.links.new(image.outputs["Color"],shader.inputs["Base Color"])
    assemblies={}
    for name, market in [("FeiraCais",True),("OficinaCais",False)]:
        build(market)
        assemblies[name]=[kit.mesh_for(f"{name} · {label}",data,material)
                          for label,data in kit.MODULES.items()]
    build_bridge()
    assemblies["PonteCais"]=[kit.mesh_for(f"PonteCais · {label}",data,material)
                            for label,data in kit.MODULES.items()]
    for index,name in enumerate(assemblies):
        for obj in assemblies[name]:
            obj.location.x=6*index
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(master))
    for name, objects in assemblies.items():
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects:
            obj.location.x=0
            obj.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        obj=bpy.context.object
        obj.name=name
        obj.data.name=name
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode="OBJECT")
        bake_contact(obj.data)
        obj.data.calc_loop_triangles()
        print(f"{name}: {len(obj.data.loop_triangles)} triangles")
    bpy.ops.export_scene.gltf(filepath=str(output),export_format="GLB",export_image_format="NONE",export_vertex_color="ACTIVE")


if __name__=="__main__":
    main(*(Path(arg).resolve() for arg in sys.argv[sys.argv.index("--")+1:]))
