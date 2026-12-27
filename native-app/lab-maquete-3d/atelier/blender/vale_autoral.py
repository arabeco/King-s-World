"""Authored Blender kit for the Remanso valley. Rebuild with --glb and optional --blend."""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parent))
import casa_azul as parts
from casa_azul import beam, box, mesh, solid, mass_roof, seated_window

parts.enable_city_atlas()
parts.PALETTE.update({"cobre": (154,72,48), "ardosia fria": (44,77,112), "musgo": (80,101,56)})


def timber_building(kind, level, luxury=False):
    shapes = {"Villa": (3.4, 2.54, 2.35, 1.82), "Feira": (4.45, 2.7, 2.3, 1.53),
              "Oficina": (4.3, 2.8, 2.18, 1.45), "Celeiro": (4.72, 3.5, 2.58, 1.53),
              "Audiencia": (7.3, 4.4, 3.8, 2.10)}
    w,d,h,rise = shapes[kind]
    prominent = kind == "Audiencia"
    public = kind in ("Audiencia", "Feira")
    eave = h - .12
    finishes = {"Villa": parts.SLATE, "Feira": ("cobre","aresta","cobre","nogueira"),
                "Oficina": ("musgo","folha","pedra fria","musgo"),
                "Celeiro": ("cobre","carvalho","aresta","nogueira"), "Audiencia": parts.SLATE}[kind]
    box("Corpo", (0,0,h*.52),(w,d,h*.96),"reboco" if kind != "Celeiro" else "aresta",.03)
    box("Fundação",(0,0,.20),(w+.12,d+.14,.40),"calcario" if luxury else "pedra",.04)
    if level == 0 or (level == 1 and prominent):
        parts.stone_wall("Cantaria",-w/2,w/2,-d/2,d/2,.02,.38,2)
        parts.roof("Telhado",(0,0),0,w+.42,d/2+.24,eave,rise,(12 if prominent else 9,7 if prominent else 6),finishes=finishes)
    else:
        mass_roof("Telhado",0,0,w+.42,d/2+.24,eave,rise)
        if finishes != parts.SLATE:
            # Reassign the color of roof faces via the same atlas coordinates.
            vertices, faces, uvs, kinds = parts.groups["Telhado"]
            for index, polygon in enumerate(uvs):
                col = int(polygon[0][0]*4)
                row = int(polygon[0][1]*4)
                slot = row*4+col
                if slot in [parts.SLOTS[parts.SLATE[0]], parts.SLOTS[parts.SLATE[1]]]:
                    target = parts.SLOTS[finishes[0 if slot == parts.SLOTS[parts.SLATE[0]] else 1]]
                    uvs[index] = [(u+(target%4-col)/4,v+(target//4-row)/4) for u,v in polygon]
    if kind in ("Villa","Audiencia"):
        mass_roof("Frontão",0,-d*.31,d*.68,w*(.19 if prominent else .26),h+.03,rise*.86,True)
    if kind == "Oficina":
        box("Forja",(w*.34,.34,h*.98),(.60,.63,h*1.25),"pedra fria",.04)
        box("Coroa da chaminé",(w*.34,.34,h*1.61),(.77,.76,.18),"calcario")
    if kind == "Audiencia":
        box("Torre",(w*.33,.64,h*.86),(w*.22,1.82,h*1.72),"calcario",.08)
        mass_roof("Cobertura da torre",.64,w*.33,w*.26,1.14,h*1.71,1.28)
        for x in [-w*.32,0,w*.32]:
            box("Degraus",(x,-d*.5-.45,.12),(w*.25,.85,.24),"calcario",.025)
            seated_window("Janelões",x,-d*.515,h*.63,.68,1.08,True)
        for z in [1.96,3.20,4.83,5.77]:
            box("Friso da torre",(w*.33,.64,z),(w*.24,1.96,.095),"pedra fria")
        seated_window("Sineira",w*.33,-.30,h*1.34,.65,.92,True)
        for y in [-d/2+.28,d/2-.35]:
            box("Contraforte",(w*.49,y,1.32),(.39,.46,2.60),"pedra",.03)
    for face in [-1,1]:
        y=face*(d/2+.015)
        for z in [.42,h*.58,h-.13]:
            beam("Frechais",(-w/2,y,z),(w/2,y,z),.105,.12,"nogueira")
        for index in range(5):
            x=(index-2)*w*.235
            beam("Montantes",(x,y,.42),(x,y,h-.10),.115,.13,"carvalho")
            if level < 2 and index != 2:
                beam("Travessas",(x,y,h*.62),(x+w*.14*(1 if x<0 else -1),y,h*.88),.075,.09,"aresta")
        if face == -1:
            for x in [-w*.30,w*.30]:
                seated_window("Janelas",x,y-.07,h*.63,w*.12,h*.22,prominent)
            box("Porta",(0,y-.08,h*.30),(w*.23,.09,h*.46),"nogueira",.04)
    for side in [-1, 1]:
        x = side * (w*.5 + .028)
        for z in [.43, h*.58, h-.15]:
            beam("Frechais laterais",(x,-d*.50,z),(x,d*.50,z),.10,.12,"nogueira")
        for y in [-d*.46,-d*.12,d*.22,d*.46]:
            beam("Esteios laterais",(x,y,.42),(x,y,h-.14),.11,.13,"carvalho")
        for i in range(2):
            y = [-d*.29, d*.08][i]
            z = h*.65 if kind != "Audiencia" else h*.82
            box("Peitoril",(x+side*.065,y,z-.21),(.17,.53,.09),"calcario" if prominent else "aresta")
            box("Caixilho",(x+side*.064,y,z),(.11,.43,.40),"nogueira")
            box("Vidraça",(x+side*.128,y,z),(.019,.30,.29),"vidro")
    if level < 2 and kind == "Oficina":
        for x in [-w*.27,w*.20]:
            box("Bancada",(x,-d*.69,.42),(.58,.36,.76),"carvalho",.021)
            box("Tampo",(x,-d*.69,.80),(.67,.42,.085),"nogueira",.018)
    if public or kind == "Oficina":
        y=-d/2
        width=w*.82
        depth=1.16 if public else .83
        for x in [-width/2,0,width/2]:
            beam("Galeria",(x,y-depth,.22),(x,y-depth,h*.64),.15,.16,"carvalho")
        for stripe in range(8):
            a=-width/2+stripe*width/8
            b=a+width/8
            solid("Alpendre",[(a,y,h*.86),(b,y,h*.86),(b,y-depth,h*.64),(a,y-depth,h*.64)],
                  (0,0,-.035),"reboco" if public and stripe%2 else finishes[0])
    if luxury:
        for x in [-w*.42,w*.42]:
            beam("Cantoneiras",(x,-d*.52,.40),(x,-d*.52,h*.96),.15,.16,"calcario")
        box("Varanda",(0,-d*.67,h*.53),(w*.72,d*.38,.14),"carvalho",.016)
        beam("Guarda",(-w*.35,-d*.86,h*.70),(w*.35,-d*.86,h*.70),.075,.085,"nogueira")
        for x in [-w*.33,0,w*.33]:
            beam("Balaústres",(x,-d*.86,h*.53),(x,-d*.86,h*.70),.07,.08,"carvalho")
        for x in [-w*.31,w*.31]:
            parts.planter(x,-d*.525,h*.6)


def stone_ring(name, radius, base, height, material, sections=12, inner=0):
    for index in range(sections):
        a=(index+.012)*2*pi/sections
        b=(index+.988)*2*pi/sections
        edges=[(radius*cos(a),radius*sin(a),base),(radius*cos(b),radius*sin(b),base),
               (inner*cos(b),inner*sin(b),base),(inner*cos(a),inner*sin(a),base)]
        if inner == 0:
            edges=edges[:3]
        solid(name,edges,(0,0,height),material)


def fountain(level):
    stone_ring("Laje",1.37,.01,.12,"pedra",12)
    stone_ring("Bacia",1.19,.12,.37,"calcario",14,.96)
    stone_ring("Água",.97,.14,.13,"ardosia fria",14)
    stone_ring("Pé",.32,.27,.51,"pedra",8)
    stone_ring("Taça",.44,.76,.17,"calcario",10)
    stone_ring("Água alta",.31,.92,.025,"ardosia fria",8)
    stone_ring("Pináculo",.105,.94,.33,"calcario",7)


def bridge(level):
    # Keep arch openings clear between the stone piers.
    width = 1.42
    for side in [-1,1]:
        for segment in range(12):
            x=-4.8+segment*.8
            y=side*.63
            lift=.20+.34*cos(x*pi/9.6)
            box("Parapeito",(x+.4,y,lift+.29),(.79,.16,.31),"pedra" if segment%3 else "calcario",.025)
            box("Capa",(x+.4,y,lift+.46),(.78,.21,.08),"calcario",.018)
            for arch_center in [-3.2,0,3.2]:
                if abs(x+.4-arch_center) < 1.53:
                    bottom=-.86+.92*cos((x+.4-arch_center)*pi/3.2)
                    box("Arcos",(x+.4,y,(bottom+lift)*.5),(.805,.24,lift-bottom),"pedra",.015)
                    break
    for step in range(12):
        x=-4.8+(step+.5)*.8
        box("Tabuleiro",(x,0,.13+.34*cos(x*pi/9.6)),(.805,width,.21),"pedra fria",.035)
    for x in [-4.72,-1.6,1.6,4.72]:
        box("Pilares",(x,0,-.30),(.37,1.63,1.30),"pedra",.035)


def foliage(seed, level, shrub=False):
    parts.rng.seed(seed)
    hawthorn = seed == 502
    radius = .64 if shrub else .89 if hawthorn else 1.13
    height = .60 if shrub else 1.53 if hawthorn else 1.93
    if not shrub:
        beam("Tronco",(0,0,0),(.11,.04,height),.15,.16,"carvalho")
    count = (25,13,7)[level] if not shrub else (10,7,4)[level]
    for i in range(count):
        azimuth=i*2.399
        outer=radius*(.32+.66*(i/max(count-1,1))**.65)
        x,y=cos(azimuth)*outer,sin(azimuth)*outer
        z=height+radius*(.79-i/count*.75)+parts.rng.uniform(-.17,.12)
        size=radius*parts.rng.uniform(.32,.57)*(1.25 if level==2 else 1)
        if not shrub and i%3==0 and level<2:
            beam("Galhos",(0,0,height*.61),(x,y,z-.08),.07,.08,"carvalho")
        silhouette = 8 if level==0 else 6
        ring=[(x+size*cos(azimuth+j*2*pi/silhouette)*parts.rng.uniform(.78,1.16),
               y+size*sin(azimuth+j*2*pi/silhouette)*parts.rng.uniform(.81,1.13),
               z+parts.rng.uniform(-.10,.07)) for j in range(silhouette)]
        points=ring+[(x+size*.15,y-size*.19,z+size*.68),(x,y,z-size*.54)]
        for j in range(silhouette):
            material=parts.rng.choice(["folha","folha","musgo"]) if j%4 else "musgo"
            mesh("Copa",points,[(j,(j+1)%silhouette,silhouette),((j+1)%silhouette,j,silhouette+1)],material)


def landscape(name, level):
    if name in ("Carvalho","Espinheiro","Arbusto"):
        foliage({"Carvalho":151,"Espinheiro":502,"Arbusto":698}[name],level,name=="Arbusto")
    elif name == "Fonte":
        fountain(level)
    elif name == "Ponte":
        bridge(level)
    elif name == "Rocha":
        for x,y,z,size in [(0,0,.22,.61),(.37,.23,.11,.36),(-.40,.13,.07,.26)]:
            ring=[(x+cos(i*pi/3)*size,y+sin(i*pi/3)*size*.73,z) for i in range(6)]
            points=ring+[(x-.11,y+.09,z+size*.65),(x,y,z-size*.5)]
            for i in range(6):
                mesh("Afloramento",points,[(i,(i+1)%6,6),((i+1)%6,i,7)],"pedra" if i%3 else "musgo")
    else:
        for index in range(12 if level==0 else 6):
            azimuth=index*2.399
            x,y=cos(azimuth)*.24,sin(azimuth)*.24
            tip=(x*1.6,y*1.6,.17+.12*(index%3))
            mesh("Folhas",[(x-.04,y,0),(x+.04,y,0),tip],[(0,1,2)],"folha")
            if index%3==0:
                box("Flores",tip,(.085,.079,.032),"flor")


def build(name, atlas):
    vertices, faces, uvs = [], [], []
    for positions, polygons, coords, _ in parts.groups.values():
        faces.extend([[len(vertices)+index for index in face] for face in polygons])
        vertices.extend(positions)
        uvs.extend(coords)
    geometry=bpy.data.meshes.new(name)
    geometry.from_pydata(vertices,[],faces)
    geometry.update()
    item=bpy.data.objects.new(name,geometry)
    collection_name = "Paisagismo" if name.split("_")[0] in {
        "Carvalho","Espinheiro","Arbusto","Rocha","Flores","Fonte","Ponte"} else "Arquitetura"
    collection = bpy.data.collections.get(collection_name)
    if collection is None:
        collection = bpy.data.collections.new(collection_name)
        bpy.context.scene.collection.children.link(collection)
    collection.objects.link(item)
    geometry.materials.append(atlas)
    layer=geometry.uv_layers.new(name="Atlas")
    for face, mapping in zip(geometry.polygons,uvs):
        for loop, uv in zip(face.loop_indices,mapping):
            layer.data[loop].uv=uv
    bpy.context.view_layer.objects.active=item
    modifier=item.modifiers.new("Triangulação e tangentes","TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    print(name, sum(len(face)-2 for face in faces))
    return item


def main(args):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    keep=[]
    with TemporaryDirectory() as scratch:
        atlas=parts.finish_material(Path(scratch))
        families=("Villa","Feira","Oficina","Celeiro","Audiencia")
        props=("Carvalho","Espinheiro","Arbusto","Rocha","Flores","Fonte","Ponte")
        for name in (*families,"VillaNobre",*props):
            levels=range(3) if name in families or name=="VillaNobre" else range(2) if name in props[:5] else range(1)
            for level in levels:
                parts.groups.clear()
                parts.rng.seed(7141)
                parts.detail=parts.Detail("medio" if level<2 else "distante",.72 if level==0 else .38,3,3,0,5)
                if name in props:
                    landscape(name,level)
                else:
                    timber_building("Villa" if name=="VillaNobre" else name,level,name=="VillaNobre")
                keep.append(build(f"{name}_{level}",atlas))
        bpy.ops.export_scene.gltf(filepath=str(args.glb.resolve()),export_format="GLB",export_tangents=True)
        if args.blend:
            # Spread out the editable sources in the Blender workspace after game export.
            for index,item in enumerate(keep):
                item.location.x = 12 * (index % 6)
                item.location.y = 9 * (index // 6)
            bpy.context.preferences.filepaths.save_version = 0
            bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))


if __name__ == "__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--blend", type=Path)
    cli.add_argument("--glb", type=Path, required=True)
    main(cli.parse_args(sys.argv[sys.argv.index("--")+1:]))
