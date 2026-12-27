"""Five architectural levels for one medieval town, plus a castle with a stable ground plan."""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
import casa_azul as parts
import vale_autoral as kit
from palacio_imperial import build_imperial, build_master
from casa_azul import box, beam, mass_roof, roof, seated_window, solid

NAMES = ("Villa","Feira","Oficina","Celeiro","Audiencia","Castelo")
WIDTHS = {"Villa":3.4, "Feira":4.45, "Oficina":4.3, "Celeiro":4.72, "Audiencia":7.3}
ROOFS = [
    ("palha","palha","aresta","palha"),
    ("cobre","aresta","cobre","nogueira"),
    ("musgo","folha","pedra fria","musgo"),
    ("ardosia","ardosia fria","ardosia","ardosia"),
    ("ardosia fria","ardosia","ardosia","ardosia fria"),
]


FAMILY_DEPTH = {"Villa":2.54, "Feira":2.70, "Oficina":2.80, "Celeiro":3.50, "Audiencia":4.40}
FAMILY_ROOF = {
    "Villa": ("ardosia", "ardosia fria", "ardosia", "ardosia"),
    "Feira": ("cobre", "aresta", "cobre", "cobre"),
    "Oficina": ("musgo", "folha", "musgo", "pedra fria"),
    "Celeiro": ("cobre", "carvalho", "aresta", "cobre"),
    "Audiencia": ("ardosia fria", "ardosia", "ardosia fria", "ardosia"),
}


def arch(name, x, y, spring, radius, stone, lod):
    segments = (9, 7, 5)[lod]
    thickness = .13 if radius > .48 else .09
    for index in range(segments):
        a = pi * index / segments
        b = pi * (index + 1) / segments
        radii = [(radius,a), (radius,b), (radius+thickness,b), (radius+thickness,a)]
        solid(name, [(x+r*cos(t),y,spring+r*sin(t)) for r,t in radii], (0,.14,0), stone)
    for side in [-1,1]:
        box(name,(x+side*(radius+thickness*.5),y+.07,(spring+.37)*.5),
            (thickness,.16,spring-.37),stone)


def building(name, tier, lod):
    # Width, main gable and the street-facing axis identify the family.
    kit.timber_building(name, lod, False)
    if lod == 2:
        for group in ("Peitoril", "Caixilho", "Vidraça", "Esteios laterais",
                      "Frechais laterais", "Frechais"):
            parts.groups.pop(group, None)
    w,d = WIDTHS[name],FAMILY_DEPTH[name]
    street = -d / 2
    civic = name == "Audiencia"
    residence = name == "Villa"
    shop = name in ("Feira","Oficina")
    roof_colors = ROOFS[0] if tier == 0 else FAMILY_ROOF[name]
    for group, data in parts.groups.items():
        if group.startswith(("Telhado","Frontão","Cobertura da torre")):
            set_roof_slots(data[2], roof_colors)
        if tier >= 3 and group.startswith(("Corpo","Fundação","Cantaria","Contraforte")):
            stone = "imperial" if tier == 4 else "calcario"
            replace_slot(data[2], "reboco", stone)
            replace_slot(data[2], "pedra", stone)

    if tier == 0:
        if shop:
            for label in ["Alpendre","Galeria"]:
                parts.groups.pop(label,None)
        box("Entrada | soleira",(0,street-.13,.12),(w*.31,.37,.24),"pedra")
        return

    # Upgrade the approach first. Larger commercial galleries retain an open work frontage.
    stone = "imperial" if tier == 4 else "calcario" if tier >= 2 else "pedra"
    porch_w = w * (.47 if residence else .62 if civic else .53)
    porch_depth = .34 if tier == 1 else .56
    box("Entrada | patamar",(0,street-porch_depth*.52,.20),(porch_w,porch_depth,.40),stone,.025)
    box("Entrada | degrau",(0,street-porch_depth-.11,.08),(porch_w*.84,.29,.16),stone,.022)
    if residence or name == "Celeiro":
        mass_roof("Alpendre de entrada",0,street-.16,.57,porch_w*.57,1.52,.46,True,roof_colors)
        for x in [-porch_w*.47,porch_w*.47]:
            beam("Alpendre | apoios",(x,street-.46,.37),(x,street-.46,1.57),.105,.115,"carvalho")
    if tier == 1:
        return

    balcony_width = w * (.69 if residence else .75)
    if residence or name in ("Feira","Audiencia"):
        balcony_z = 1.57 if residence else 2.41 if civic else 1.72
        balcony_y = street-(.37 if residence else .33)
        box("Balconete | laje",(0,balcony_y,balcony_z),(balcony_width,.64,.14),stone,.025)
        beam("Balconete | corrimão",(-balcony_width*.5,balcony_y-.30,balcony_z+.37),
             (balcony_width*.5,balcony_y-.30,balcony_z+.37),.075,.086,"nogueira")
        spacing = (7,5,3)[lod]
        for i in range(spacing):
            x = balcony_width*(i/(spacing-1)-.5)
            beam("Balconete | balaústres",(x,balcony_y-.3,balcony_z+.05),
                 (x,balcony_y-.3,balcony_z+.36),.041,.051,"carvalho" if tier<4 else "vidro")
        if lod < 2:
            for x in [-balcony_width*.32,balcony_width*.32]:
                parts.planter(x,balcony_y-.24,balcony_z+.36)
    else:
        for x in [-w*.31,w*.31]:
            box("Acesso | muretas",(x,street-.32,.35),(.24,.69,.70),stone,.028)
    if tier == 2:
        return

    # Arcades strengthen public frontages; the house keeps a single domestic portal.
    centers = [-w*.25,0,w*.25] if shop or civic else [0]
    for x in centers:
        arch("Arcada | aduelas",x,street-(.78 if shop else .66 if civic else .09),
             1.47 if civic else 1.20,.47 if shop or civic else .36,stone,lod)
    if tier == 4:
        box("Portal | remate",(0,street-.67 if civic else street-.19,1.86),
            (w*(.60 if civic else .22),.13,.10),"vidro",.015)
        for x in [-porch_w*.52,porch_w*.52]:
            box("Pedestais",(x,street-.43,.20),(.21,.26,.40),"imperial",.023)


def slot_at(polygon):
    u,v=polygon[0]
    return int(u*4)+4*int(v*4)


def shift(polygon, target):
    source=slot_at(polygon)
    return [(u+(target%4-source%4)/4,v+(target//4-source//4)/4) for u,v in polygon]


def replace_slot(uvs, source, target):
    src,dst=parts.SLOTS[source],parts.SLOTS[target]
    for index, uv in enumerate(uvs):
        if slot_at(uv)==src:
            uvs[index]=shift(uv,dst)


def set_roof_slots(uvs, shades):
    tile_slots=[parts.SLOTS[key] for key in (*parts.SLATE,"cobre","folha","musgo") if key in parts.SLOTS]
    for i,uv in enumerate(uvs):
        slot=slot_at(uv)
        if slot in tile_slots:
            uvs[i]=shift(uv,parts.SLOTS[shades[tile_slots.index(slot)%4]])


def castle(tier, lod):
    palace = tier >= 3
    imperial = tier == 4
    stone = ("pedra","pedra fria","calcario","calcario","imperial")[tier]
    accents = "vidro" if imperial else "aresta"
    wall = (1.44,1.72,1.92,2.28,2.46)[tier]
    keep = (3.2,3.7,4.3,5.0,5.5)[tier]
    box("Plinto",(0,0,.22),(8.56,6.1,.44),stone,.075)
    box("Corpo principal",(0,.88,keep*.52),(4.78,3.26,keep*.94),stone,.07)
    box("Portaria",(0,-2.42,wall*.52),(2.28,.86,wall),stone,.055)
    parts.door(0,-2.91,.40,1.02,1.44 if tier<3 else 1.70)
    parts.roof("Cobertura do paço",(0,0),.85,5.30,1.93,keep,1.60 if not palace else 2.32,
               (12 if lod==0 else 7,7 if lod==0 else 4),finishes=ROOFS[tier])
    for side in [-1,1]:
        x=side*3.62
        front = -0.80
        box("Frechal do paço",(side*1.19,front,2.18),(2.39,.15,.145),"nogueira")
        for y in [.25,1.61]:
            facade=side*(2.46 if tier<3 else 2.54)
            box("Moldura lateral",(facade,y,keep*.62),(.17,.52,.91),accents,.025)
            box("Vão lateral",(facade+side*.095,y,keep*.63),(.028,.37,.68),"vidro" if tier else "nogueira")
            box("Peitoril do paço",(facade+side*.083,y,keep*.62-.46),(.24,.60,.10),stone)
        if tier < 2:
            for y in [-.75,.64,2.30]:
                beam("Esteios do paço",(side*2.40,y,.53),(side*2.40,y,keep*.98),.15,.15,"nogueira")
        box("Cortina lateral",(x,.26,wall*.53),(.51,4.63,wall),stone,.038)
        box("Cortina frontal",(side*2.29,-2.45,wall*.51),(2.55,.46,wall),stone,.038)
        for z in [-2.34,2.35]:
            height=wall + (0.25 if tier==0 else 0.64 if tier==1 else 1.16 if tier==2 else 1.78)
            box("Torres",(x,z,height*.52),(1.16,1.19,height),stone,.068)
            box("Coroamento",(x,z,height),(1.37,1.41,.24),stone,.063)
            if palace:
                for i in range(8):
                    a,b=i*pi/4,(i+1)*pi/4
                    points=[(x,z,height+1.64),(x+.86*cos(a),z+.86*sin(a),height+.17),
                            (x+.86*cos(b),z+.86*sin(b),height+.17)]
                    parts.mesh("Agulhas",points,[(0,1,2)],ROOFS[tier][i%3])
                beam("Flecha",(x,z,height+1.52),(x,z,height+2.05),.10,.10,accents)
            else:
                for corner in [-.43,.43]:
                    box("Ameias",(x+corner,z-.51,height+.22),(.26,.29,.28),stone)
                    box("Ameias",(x+corner,z+.51,height+.22),(.26,.29,.28),stone)
            seated_window("Vãos da torre",x,z-.61,height*.55,.36,.68,tier>=2)
        if tier > 0:
            for idx in range(3):
                x0=side*(1.34+idx*.77)
                box("Merlões",(x0,-2.47,wall+.19),(.38,.46,.34),stone)
        if tier >= 2:
            seated_window("Vãos do paço",side*1.43,-.81,keep*.52,.66,.95,True)
            box("Balcão",(side*1.30,-1.06,keep*.45),(.97,.66,.16),stone,.05)
            beam("Parapeito",(side*1.30-.48,-1.37,keep*.56),
                 (side*1.30+.48,-1.37,keep*.56),.085,.08,accents)
        if palace:
            box("Pilastras do pórtico",(side*.79,-3.01,1.20),(.21,.23,1.82),stone,.026)
            box("Friso do pórtico",(side*.72,-3.05,2.12),(1.10,.17,.16),accents)
        if lod == 0 and tier > 0:
            parts.stone_wall("Cantaria",x-.55,x+.55,-2.83,-1.75,.43,.86,3)
    if palace:
        # Open colonnades run from the gate toward the keep inside the original court.
        box("Galeria axial",(0,-1.82,2.02),(3.45,.73,.19),stone,.033)
        for x in [-1.47,-.51,.51,1.47]:
            box("Base das colunas",(x,-2.00,.43),(.29,.32,.24),stone,.034)
            beam("Colunata",(x,-2.00,.51),(x,-2.00,1.96),.17,.18,stone)
        for x in [-.99,0,.99]:
            arch("Pórtico do pátio",x,-2.14,1.46,.37,stone,lod)
        for side in [-1,1]:
            x = side*2.67
            box("Ala cerimonial",(x,.70,1.68),(1.22,2.50,2.62),stone,.055)
            mass_roof("Ala | cobertura",.70,x,1.46,1.44,3.01,1.15,False,ROOFS[tier])
    if imperial:
        box("Coroamento axial",(0,-.82,4.73),(2.15,.29,.21),"vidro",.035)
        for x in [-2.0,2.0]:
            parts.planter(x,-2.88,.44)
        box("Portal de mármore",(0,-2.90,2.43),(1.92,.24,.24),"imperial",.06)
        box("Brasão",(0,-3.08,2.50),(.43,.13,.46),"vidro",.045)
    for i in range(3):
        box("Degraus",(0,-3.34-i*.19,.14-i*.040),(2.18,.27,.26-i*.069),stone,.045)


def main(args):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for source, target, color in [
        ("ardosia clara","imperial",(218,211,187)), ("ardosia funda","palha",(166,122,58)),
        ("flor","ouro",(204,153,57))
    ]:
        parts.SLOTS[target] = parts.SLOTS.pop(source)
        del parts.PALETTE[source]
        parts.PALETTE[target] = color
    parts.TIMBER += ("palha",)
    parts.PALETTE["vidro"] = (191,136,57)

    parts.SLATE = ("ardosia", "ardosia fria", "ardosia", "ardosia fria")
    with TemporaryDirectory() as cache:
        atlas = parts.finish_material(Path(cache))
        parts.SLOTS["flor"] = parts.SLOTS["cobre"]
        if args.mestre_familia:
            name = args.mestre_familia
            parts.groups.clear()
            parts.rng.seed(8472)
            parts.detail = parts.DETAILS["mestre"]
            building(name, 4, 0)
            kit.build(f"{name}_4_0", atlas)
            bpy.ops.export_scene.gltf(filepath=str(args.glb.resolve()), export_format="GLB", export_tangents=True)
            return
        if args.mestre_imperial:
            parts.groups.clear()
            parts.rng.seed(8472)
            parts.detail = parts.Detail("mestre", 1, 12, 12, 6, 22)
            build_master()
            kit.build("Castelo_4_0",atlas)
            bpy.ops.export_scene.gltf(filepath=str(args.glb.resolve()),export_format="GLB",export_tangents=True)
            if args.blend:
                # Preserve the editable assemblies before writing the project.
                batches = dict(parts.groups)
                aggregate = bpy.data.objects["Castelo_4_0"]
                bpy.data.objects.remove(aggregate,do_unlink=True)
                for name, batch in batches.items():
                    parts.groups.clear()
                    parts.groups[name] = batch
                    kit.build(name,atlas)
                if args.reference:
                    ref=bpy.data.images.load(str(args.reference.resolve()))
                    ref.pack()
                    concept=bpy.data.objects.new("Referência · Castelo Imperial 2D",None)
                    concept.empty_display_type="IMAGE"
                    concept.data=ref
                    concept.empty_display_size=9.0
                    concept.rotation_euler=(pi*.5,0,0)
                    concept.location=(10.5,1,5.6)
                    bpy.context.scene.collection.objects.link(concept)
                bpy.context.preferences.filepaths.save_version=0
                bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))
            return
        items=[]
        for tier in range(5):
            for name in NAMES:
                for lod in range(3):
                    parts.groups.clear()
                    parts.rng.seed(8472)
                    parts.detail=parts.Detail("distante" if lod==2 else "medio",
                                              (1,.62,.38)[lod],(4,3,2)[lod],(4,3,2)[lod],0,(9,4,1)[lod])
                    if name=="Castelo":
                        if tier == 4:
                            build_imperial(lod)
                        else:
                            castle(tier,lod)
                    else:
                        building(name,tier,lod)
                    items.append((tier,lod,kit.build(f"{name}_{tier}_{lod}",atlas)))
        bpy.ops.export_scene.gltf(filepath=str(args.glb.resolve()),export_format="GLB",export_tangents=True)
        if args.blend:
            for index,(tier,lod,obj) in enumerate(items):
                obj.location=(index//3%6*12,tier*27+lod*8,0)
            bpy.context.preferences.filepaths.save_version=0
            bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--blend",type=Path)
    cli.add_argument("--reference",type=Path)
    master=cli.add_mutually_exclusive_group()
    master.add_argument("--mestre-imperial",action="store_true")
    master.add_argument("--mestre-familia", choices=NAMES[:-1])
    cli.add_argument("--glb",type=Path,required=True)
    main(cli.parse_args(sys.argv[sys.argv.index("--")+1:]))
