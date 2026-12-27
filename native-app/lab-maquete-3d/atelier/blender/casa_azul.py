"""Casa Azul authorship test. Geometry and materials are authored here, without a source mesh."""
import argparse
from dataclasses import dataclass
from collections import defaultdict
from math import cos, pi, sin, sqrt
from pathlib import Path
import random
import struct
import sys
from tempfile import TemporaryDirectory
import zlib

import bpy
from mathutils import Vector
import numpy as np

rng = random.Random(20486)
groups = defaultdict(lambda: [[], [], [], []])
# Names separate editable assemblies while all opaque stone, timber and slate share an atlas.
@dataclass(frozen=True)
class Detail:
    name: str
    tile_density: float
    backing_segments: int
    trim_segments: int
    tile_sides: int
    flowers: int


DETAILS = {
    "mestre": Detail("mestre", 1.0, 8, 8, 6, 19),
    "proximo": Detail("proximo", .82, 5, 7, 2, 14),
    "medio": Detail("medio", .63, 4, 5, 1, 7),
    "distante": Detail("distante", .43, 4, 4, 0, 2),
}
RESIDENTIAL_DETAILS = {
    "proximo": Detail("medio", .59, 3, 4, 0, 7),
    "medio": Detail("distante", .49, 3, 3, 0, 3),
    "distante": Detail("distante", .25, 2, 2, 0, 1),
}
CITY_DETAILS = {
    "proximo": Detail("medio", .46, 2, 3, 0, 4),
    "medio": Detail("distante", .35, 2, 2, 0, 1),
    "distante": Detail("distante", .25, 2, 2, 0, 0),
}
detail = DETAILS["mestre"]
single_surface = False

TIMBER = ("carvalho", "nogueira", "aresta")
SLATE = ("ardosia", "ardosia fria", "ardosia clara", "ardosia funda")
STONE = ("pedra", "pedra fria", "calcario", "musgo")
PALETTE = {
    "carvalho": (99, 69, 46), "nogueira": (69, 47, 33), "aresta": (122, 89, 62),
    "ardosia": (43, 66, 111), "ardosia fria": (53, 75, 113),
    "ardosia clara": (64, 88, 127), "ardosia funda": (38, 53, 92),
    "pedra": (128, 119, 104), "pedra fria": (109, 109, 100),
    "calcario": (150, 136, 111), "musgo": (96, 104, 72),
    "reboco": (188, 173, 141), "cobre": (114, 64, 45),
    "folha": (82, 112, 50), "flor": (181, 103, 101), "ferro": (54, 52, 47),
}
SLOTS = {name: i for i, name in enumerate(PALETTE)}


def png(path, pixels):
    def chunk(tag, payload):
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload))

    h, w, _ = pixels.shape
    data = b"".join(b"\x00" + row.tobytes() for row in pixels)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(data, 6)) + chunk(b"IEND", b""))


def finish_material(folder):
    edge = 192
    generator = np.random.default_rng(198)
    s = np.arange(edge) / edge
    x, y = np.meshgrid(s, s)
    color_map = np.zeros((4 * edge, 4 * edge, 3), dtype=np.uint8)
    normal_map = np.zeros_like(color_map)
    def noise(width, height):
        field = generator.normal(size=(height, width))
        dx, dy = x * width, y * height
        i, j = dx.astype(int), dy.astype(int)
        u, v = dx - i, dy - j
        return (field[j, i] * (1-u)*(1-v) + field[j, (i+1)%width]*u*(1-v)
                + field[(j+1)%height, i]*(1-u)*v + field[(j+1)%height,(i+1)%width]*u*v)
    for name, index in SLOTS.items():
        broad = noise(6, 7)
        fine = noise(30, 32)
        grain = noise(71, 76)
        if name in TIMBER:
            wave = np.sin(166*y + 1.7 * noise(2, 8) + np.sin(x*18)*0.85)
            relief = noise(4, 33)*0.52 + wave*0.32 + fine*0.12 + grain*0.09
            tint = relief*19 + broad*3
            if detail.name != "mestre":
                rings = np.sqrt(((x-.64)*2.4)**2 + ((y-.30)*11)**2)
                knot = np.exp(-rings*2.7) * np.cos(rings*41 + broad*0.68)
                wear = noise(3,8)
                relief += knot*.43
                tint += (wear*.37 + knot*.44) * 15
        elif name in SLATE:
            strata = np.sin(94*y + 1.6*noise(6, 8))
            t = noise(14, 10)
            relief = broad*0.43 + t*0.31 + strata*0.12 + grain*0.15
            tint = relief*14 - np.maximum(0, t-0.72)*9
        elif name == "imperial":
            # Baked warm limestone grain; large cut blocks are carried by the mesh bands.
            relief = fine*.29 + grain*.10 + broad*.45
            tint = relief*9 - np.maximum(0, noise(13, 20)-.76)*3
        elif name == "ouro":
            relief = fine*.13 + broad*.29
            tint = relief*24 + 7*np.sin(28*x + broad*.45)
        elif name in STONE or name == "reboco":
            pores = np.maximum(0, grain-0.49)
            relief = broad*0.46 + fine*0.34 - pores*0.35
            tint = relief*(13 if name in STONE else 8)
            if detail.name != "mestre":
                tint += (noise(11,13)*.38 + noise(3,4)*.42) * (17 if name in STONE else 7)
        else:
            relief = broad*0.22 + fine*0.26 + grain*0.12
            tint = relief*12
        dy, dx = np.gradient(relief)
        normal = np.stack((-dx * 0.65, dy * 0.65, np.ones_like(dx)), -1)
        normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
        row = 3-index//4
        col = index%4
        box = np.s_[row*edge:(row+1)*edge, col*edge:(col+1)*edge]
        color_map[box] = np.clip(np.array(PALETTE[name]) + tint[:, :, None] * [1.06,0.97,0.84], 0, 255)
        normal_map[box] = (normal*0.5+0.5)*255
    diffuse, relief = folder/"Casa Azul · cor.png", folder/"Casa Azul · normal.png"
    png(diffuse, color_map)
    png(relief, normal_map)
    material = bpy.data.materials.new("Casa Azul | atlas de materiais")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.76
    links = material.node_tree.links
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(diffuse))
    tex.image.pack()
    links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeTexImage")
    bump.image = bpy.data.images.load(str(relief))
    bump.image.colorspace_settings.name = "Non-Color"
    bump.image.pack()
    normal = nodes.new("ShaderNodeNormalMap")
    normal.inputs["Strength"].default_value = 0.43
    links.new(bump.outputs["Color"], normal.inputs["Color"])
    links.new(normal.outputs["Normal"], shader.inputs["Normal"])
    return material


def local_uv(coords):
    vertices = [Vector(v) for v in coords]
    axis = max((b-a for a, b in zip(vertices, vertices[1:] + vertices[:1])), key=lambda v:v.length_squared)
    if axis.length < 1e-6:
        return [(0.3,0.3)]*len(coords)
    axis.normalize()
    normal = (vertices[1]-vertices[0]).cross(vertices[-1]-vertices[0])
    if normal.length < 1e-6:
        return [(0.3,0.3)]*len(coords)
    side = normal.normalized().cross(axis)
    projected = [(v.dot(axis),v.dot(side)) for v in vertices]
    lo = [min(v[i] for v in projected) for i in range(2)]
    hi = [max(v[i] for v in projected) for i in range(2)]
    offsets = [rng.uniform(0.03,0.18),rng.uniform(0.03,0.18)]
    return [tuple(offsets[i]+0.77*(v[i]-lo[i])/max(0.0001, hi[i]-lo[i]) for i in range(2)) for v in projected]


def mesh(group, points, faces, finish):
    # Preserve the visible profile in the far mesh; details below a pixel belong to the atlas.
    if detail.name == "distante" and group in {
        "Varanda | capitéis", "Varanda | arcos", "Entrada | ferragens",
        "Entrada | escoras", "Empenas laterais | escoramento",
    }:
        return
    verts, polys, uvs, kinds = groups[group]
    start = len(verts)
    verts.extend(points)
    for poly in faces:
        polys.append([start+i for i in poly])
        flat = local_uv([points[i] for i in poly])
        slot = SLOTS.get(finish, SLOTS["nogueira"] if single_surface else 0)
        uvs.append([((slot%4+u)/4,(slot//4+v)/4) for u,v in flat])
        kinds.append(1 if finish == "vidro" and not single_surface else 0)


def solid(group, outline, shift, finish):
    outline = [Vector(p) for p in outline]
    normal = sum((a.cross(b) for a, b in zip(outline, outline[1:] + outline[:1])), Vector())
    if normal.dot(Vector(shift)) < 0:
        outline.reverse()
    n = len(outline)
    pts = list(outline)+[Vector(p)+Vector(shift) for p in outline]
    faces = [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh(group,pts,faces,finish)


def box(group, at, size, finish, bevel=0.0):
    x,y,z = at
    a,b,c = [v*.5 for v in size]
    if detail.name in ("medio", "distante") or (detail.name == "proximo" and group.endswith("cantaria")):
        bevel = 0.0
    d = min(bevel, a*.44, b*.44)
    if d <= 0:
        plan = [(-a,-b),(a,-b),(a,b),(-a,b)]
    else:
        plan = [(-a+d,-b),(a-d,-b),(a,-b+d),(a,b-d),(a-d,b),(-a+d,b),(-a,b-d),(-a,-b+d)]
    solid(group,[(x+u,y+v,z-c) for u,v in plan],(0,0,2*c),finish)


def beam(group, point, endpoint, width, depth, finish):
    start, end = Vector(point), Vector(endpoint)
    direction = (end-start).normalized()
    axis = direction.cross(Vector((0,1,0)))
    if axis.length < 0.01:
        axis = direction.cross(Vector((1,0,0)))
    axis.normalize()
    along = direction.cross(axis).normalized()
    rim = [start + axis*x*width*.5 + along*y*depth*.5 for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    if detail.name == "proximo" and finish in TIMBER and (end-start).length > .44:
        taper = .94 + .075 * cos(sum(start) * 11.9)
        tip = [end+(point-start)*taper for point in rim]
        mesh(group,rim+tip,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],finish)
    else:
        solid(group,rim,end-start,finish)


def molding(group, points, width, depth, finish):
    for a,b in zip(points,points[1:]):
        beam(group,a,b,width,depth,finish)


def stone_wall(group, xmin, xmax, ymin, ymax, base, height, courses):
    if detail.name == "distante":
        # A single slab retains the grounding mass, including the separate porch foundation.
        box(group,((xmin+xmax)*.5,(ymin+ymax)*.5,base+height*.5),
            (xmax-xmin+.13,ymax-ymin+.13,height),"pedra")
        return
    sides = [(xmin,xmax,ymin,True),(xmin,xmax,ymax,True),(ymin,ymax,xmin,False),(ymin,ymax,xmax,False)]
    for side, (start,end,fixed,across) in enumerate(sides):
        for row in range(courses):
            run = abs(end-start)
            spacing = {"mestre": .33, "proximo": .37, "medio": .55, "distante": 1.04}[detail.name]
            number = max(1 if detail.name != "mestre" else 2, round(run/spacing))
            segments = [start]
            segments += [start+run*(i+(0.38 if row%2 else 0))/number+rng.uniform(-.052,.052) for i in range(1,number)]
            segments.append(end)
            for left,right in zip(segments,segments[1:]):
                centre = (left+right)/2
                z = base+(row+.5)*height/courses
                width = right-left-.016
                depth = .20+rng.uniform(-.018,.036 if detail.name != "mestre" else .024)
                at = (centre,fixed,z) if across else (fixed,centre,z)
                dims = (width,depth,height/courses-.012) if across else (depth,width,height/courses-.012)
                finish = rng.choices(STONE, [4,3,3,1 if row == 0 else .2])[0]
                box(group,at,dims,finish,.018)


def roof(group, centre, cross, span, half, eave, rise, tiles, turns=False, hide=None, finishes=SLATE):
    # Cross section flares at the eaves and rounds into a shallow bowed ridge.
    def profile(t):
        return rise*(0.30*t+0.70*t**1.68)
    def point(u, t, side, z_offset=0):
        x = centre[0]+u
        y = cross+side*half*(1-t)
        z = eave+profile(t)-0.073*(1-(u/(span/2))**2)*t+z_offset
        return (y,x,z) if turns else (x,y,z)
    for side in [-1,1]:
        grid = detail.backing_segments
        for row in range(grid):
            a,b = row/grid,(row+1)/grid
            for segment in range(grid):
                u = (segment/grid-.5) * span
                v = ((segment+1)/grid-.5) * span
                points = [point(u,a,side,-.065),point(v,a,side,-.065),
                          point(v,b,side,-.065),point(u,b,side,-.065)]
                if (side == 1) != turns:
                    points.reverse()
                mesh(group+" | forro",points,[(0,1,2,3)],finishes[-1])
        columns, rows = (max(2, round(value * detail.tile_density)) for value in tiles)
        for row in range(rows):
            trail = row/rows
            crown = min(1.015,(row+1.19)/rows)
            for column in range(columns+1):
                s = (column-(0.43 if row%2 else 0))/columns
                start = max(-span/2, -span/2+span*s)
                end = min(span/2, -span/2+span*(s+0.962/columns))
                if end-start < span/columns*.21:
                    continue
                middle = point((start+end)*.5,(trail+crown)*.5,side)
                if hide and hide(middle):
                    continue
                inset = min(.038,(end-start)*.24)
                points = [point(start,trail+.032,side,.052), point(start+inset,trail+.002,side,.058),
                          point(end-inset,trail+.002,side,.058), point(end,trail+.032,side,.052),
                          point(end,crown,side,.042),point(start,crown,side,.042)]
                cover_tile(group+" | telhas",points,rng.choices(finishes,[6,4,1.5,2])[0])
        for u in [-span*.5,span*.5]:
            edge = [point(u,i/detail.trim_segments,side,.008) for i in range(detail.trim_segments+1)]
            molding(group+" | beirais",edge,.112,.092,"carvalho")
        beam(group+" | frechal",point(-span/2,0,side,-.06),point(span/2,0,side,-.06),.11,.12,"nogueira")
    beam(group+" | cumeeira",point(-span*.5,1,1,.09),point(span*.5,1,1,.09),.095,.095,"aresta")


def cover_tile(group, outline, finish):
    cap = [Vector(vertex) for vertex in outline]
    normal = sum((a.cross(b) for a,b in zip(cap,cap[1:]+cap[:1])),Vector())
    if normal.z < 0:
        cap.reverse()
    n=len(cap)
    lower=[v-Vector((0,0,.046)) for v in cap]
    faces=[tuple(range(n))]
    sides = list(range(n))
    if detail.tile_sides < n:
        # The lower edges remain dimensional in the closer model. Upper seams sit under the next course.
        sides.sort(key=lambda i: (cap[i].z + cap[(i+1)%n].z)*.5)
        sides = sides[:detail.tile_sides]
    faces += [((i+1)%n,i,i+n,(i+1)%n+n) for i in sides]
    mesh(group,cap+lower,faces,finish)


def arch_point(x,y,z,radius,t):
    return (x+radius*cos(t),y,z+radius*sin(t))


def seated_window(group,x,y,bottom,width,height,arched=False):
    if detail.name == "distante":
        outer = width * .5
        frame = [(x-outer,y,bottom),(x+outer,y,bottom),
                 (x+outer,y,bottom+height),(x-outer,y,bottom+height)]
        inset = [(x-outer+.05,y-.018,bottom+.05),(x+outer-.05,y-.018,bottom+.05),
                 (x+outer-.05,y-.018,bottom+height-.05),(x-outer+.05,y-.018,bottom+height-.05)]
        mesh(group,frame,[(0,1,2,3)],"nogueira")
        mesh(group,inset,[(0,1,2,3)],"vidro")
        beam(group,(x,y-.031,bottom+.05),(x,y-.031,bottom+height-.05),.034,.028,"aresta")
        return
    outer = width/2
    if arched:
        z = bottom+height-outer
        frame = [(x-outer,y,bottom),(x+outer,y,bottom)]+[arch_point(x,y,z,outer,i*pi/10) for i in range(11)]
    else:
        frame = [(x-outer,y,bottom),(x+outer,y,bottom),(x+outer,y,bottom+height),(x-outer,y,bottom+height)]
    solid(group,frame,(0,.045,0),"nogueira")
    inside = outer-.07
    if arched:
        glass = [(x-inside,y-.025,bottom+.08),(x+inside,y-.025,bottom+.08)]
        glass += [arch_point(x,y-.025,bottom+height-outer,inside,i*pi/10) for i in range(11)]
    else:
        glass = [(x-inside,y-.025,bottom+.075),(x+inside,y-.025,bottom+.075),
                 (x+inside,y-.025,bottom+height-.07),(x-inside,y-.025,bottom+height-.07)]
    solid(group,glass,(0,.016,0),"vidro")
    beam(group,(x,y-.049,bottom+.045),(x,y-.049,bottom+height-.042),.041,.041,"aresta")
    for multiplier in (.35,.63):
        z = bottom+height*multiplier
        beam(group,(x-inside,y-.045,z),(x+inside,y-.045,z),.037,.037,"nogueira")
    box(group,(x,y-.042,bottom-.028),(width+.16,.13,.066),"aresta",.012)


def door(x,y,bottom,width,height):
    radius = width*.5
    spring = bottom + height - radius
    points = [(x-radius,y,bottom),(x+radius,y,bottom)]+[arch_point(x,y,spring,radius,i*pi/12) for i in range(13)]
    solid("Entrada | porta",points,(0,.065,0),"nogueira")
    planks = 2 if single_surface else 9 if detail.name in ('proximo','mestre') else 5 if detail.name == 'medio' else 3
    for i in range(planks):
        at = x+ (i-(planks-1)*.5)*width/planks
        top = spring+sqrt(max(0,radius**2-(abs(at-x)+.02)**2))
        box("Entrada | tábuas",(at,y-.038,(bottom+top)*.5),(width/planks-.009,.038,top-bottom),TIMBER[i%3],.007)
    voussoirs = 9 if detail.name in ("mestre", "proximo") else 7 if detail.name == "medio" else 5
    for step in range(voussoirs):
        a,b = (step+.045)*pi/voussoirs,(step+.955)*pi/voussoirs
        corner = [arch_point(x,y-.072,spring,r,t) for r,t in [(radius+.02,a),(radius+.135,a),(radius+.135,b),(radius+.02,b)]]
        solid("Entrada | aduelas",corner,(0,.10,0),STONE[step%3])
    jamb_courses = 2 if detail.name == "distante" else 4
    for side in [-1,1]:
        for i in range(jamb_courses):
            box("Entrada | aduelas",(x+side*(radius+.079),y-.036,bottom+(i+.5)*(spring-bottom)/jamb_courses),(.13,.19,(spring-bottom)/jamb_courses-.009),STONE[i%3],.018)
    for z in [bottom+.30,bottom+.79]:
        box("Entrada | ferragens",(x-.25,y-.080,z),(.29,.04,.045),"ferro",.008)
    box("Entrada | ferragens",(x+.21,y-.085,bottom+.59),(.051,.055,.071),"ferro",.01)


def half_timber(group, left, right, y, z, top):
    for x in [left,right,(left+right)/2]:
        beam(group,(x,y,z),(x,y,top),.105,.126,"carvalho")
    for level in [z,(z+top)*.49,top]:
        beam(group,(left,y,level),(right,y,level),.108,.126,"nogueira")


def planter(x,y,z):
    box("Varanda | floreiras",(x,y,z),(.53,.24,.20),"carvalho",.035)
    for i in range(detail.flowers):
        cx=x+rng.uniform(-.24,.24)
        cy=y+rng.uniform(-.16,.11)
        cz=z+rng.uniform(.08,.32)
        tip=(cx+rng.uniform(-.095,.095),cy+.07,cz+rng.uniform(.08,.16))
        a,b,c=tip
        pts=[(cx,cy,cz),(a+.045,b-.014,c-.04),tip,(a-.045,b-.014,c-.04)]
        solid("Varanda | folhas",pts,(0,.013,0),"folha")
        if i%2==0:
            box("Varanda | flores",(a,b-.028,c),(.064,.051,.044),"flor",.016)


def architecture():
    box("Corpo | reboco",(-.15,.22,1.32),(3.64,2.37,1.94),"reboco",.025)
    stone_wall("Fundação | cantaria",-1.98,1.68,-.98,1.43,0,.43,3)
    half_timber("Fachada | enxaimel",-1.95,1.67,-.99,.42,2.26)
    half_timber("Traseira | enxaimel",-1.95,1.67,1.43,.42,2.26)
    for x in [-1.99,1.70]:
        for z in [.44,1.68,2.24]:
            beam("Laterais | frechais",(x,-1,z),(x,1.44,z),.10,.115,"carvalho")
        for y in [-.98,-.15,.61,1.42]:
            beam("Laterais | esteios",(x,y,.48),(x,y,2.25),.10,.12,"nogueira")
    seated_window("Fachada | janela esquerda",-1.45,-1.056,.86,.57,.91,True)
    seated_window("Varanda | janela",.91,-1.057,.88,.93,.87)
    for side in [-1,1]:
        x = -2.01 if side<0 else 1.72
        for yy in [0.02,.87]:
            # Side frames use the same profile, rotated from the street axis.
            key = f"Lateral {side} | janela {yy}"
            seated_window(key,yy,0,.83,.51,.84)
            points = groups[key][0]
            groups[key][0] = [(x-side*v,side*u,zz) for u,v,zz in points]
    door(-.59,-1.035,.45,.64,1.52)
    for i in range(4):
        box("Entrada | escada",(-.59,-1.05-i*.18,.197-i*.038),(.94,.32,.47-i*.105),STONE[i%3],.035)
    for x in [-1.12,-.06]:
        beam("Entrada | guarda em pedra",(x,-1.70,.15),(x,-1.08,.47),.17,.19,"calcario")
    roof("Telhado principal",(0,0),.20,4.30,1.47,2.19,1.94,(14,9),hide=lambda p:p[1]<.25 and -.22<p[0]<1.99 and p[2]<2.30+1.65*(1-abs(p[0]-.90)/1.17)**1.55)
    for side in [-1,1]:
        x = -1.98 if side < 0 else 1.69
        planks = [(x,-1.12,2.16),(x,1.53,2.16)]
        for sample in range(17):
            offset = 1-abs(sample/8-1)
            planks.append((x,1.53-2.65*sample/16,2.19+1.87*(.30*offset+.70*offset**1.68)))
        solid("Empenas laterais | reboco",planks,(-side*.14,0,0),"reboco")
        x += .041*side
        beam("Empenas laterais | montante",(x,.20,2.20),(x,.20,3.88),.10,.112,"carvalho")
        for y in [-.68,1.08]:
            beam("Empenas laterais | escoramento",(x,y,2.24),(x,.20,3.41),.095,.10,"nogueira")
    # Street gable with its own curved profile. The wall follows the roof from each eave.
    def gable(x,y,width,base,rise,name):
        curve = [(x-width*.5+i*width/14,y,base+rise*(.30*(1-abs(2*i/14-1))+.70*(1-abs(2*i/14-1))**1.68)) for i in range(15)]
        solid(name+" | reboco",[(x-width/2,y,base-.12),(x+width/2,y,base-.12)]+list(reversed(curve)),(0,.14,0),"reboco")
        molding(name+" | moldura",[(u,v-.08,z) for u,v,z in curve],.10,.095,"carvalho")
        beam(name+" | linha",(x-width*.5,y-.08,base),(x+width*.5,y-.08,base),.11,.12,"nogueira")
        for dx in [-width*.36,width*.36]:
            beam(name+" | travessas",(x+dx,y-.072,base+.045),(x,y-.072,base+rise*.68),.077,.080,"carvalho")
    gable(.87,-1.15,2.23,2.29,1.68,"Frontão da varanda")
    roof("Telhado transversal",(-.54,0),.87,1.58,1.17,2.28,1.72,(6,7),True)
    seated_window("Frontão | janela alta",.87,-1.247,2.57,.61,.93,True)
    box("Águas-furtadas | volume",(-1.02,-.79,2.97),(.73,.60,.68),"reboco",.025)
    gable(-1.02,-1.11,.86,3.13,.56,"Águas-furtadas")
    roof("Águas-furtadas | cobertura",(-.84,0),-1.02,.75,.49,3.12,.57,(4,4),True)
    seated_window("Águas-furtadas | caixilho",-1.02,-1.208,2.76,.49,.47)
    # Porch roof is a lean-to; gable above the separate stone arch entry.
    roof("Entrada | alpendre",(-1.305,0),-.59,.93,.59,1.93,.49,(5,4),True)
    for x in [-1.12,-.04]:
        beam("Entrada | montantes",(x,-1.62,.43),(x,-1.62,1.96),.13,.135,"carvalho")
        beam("Entrada | escoras",(x,-1.62,1.46),(x,-1.07,1.96),.085,.083,"nogueira")
    if single_surface:
        solid("Varanda | cobertura",[(.14,-1.98,1.95),(2.08,-1.98,1.95),
                                     (2.08,-.89,2.33),(.14,-.89,2.33)],(0,0,.065),"ardosia")
    else:
        for row in range(5):
            v0=-1.98+row*.207
            v1=v0+.258
            for i in range(9):
                a=.19+i*.205
                b=a+.195
                def point(x,y):
                    return (x,y,1.95+(y+1.98)*.35)
                solid("Varanda | telhas",[point(a,v0),point(b,v0),point(b,v1),point(a,v1)],(0,0,.039),rng.choice(SLATE))
    box("Varanda | piso",(1.05,-1.43,.44),(1.85,.89,.18),"carvalho",.019)
    stone_wall("Varanda | apoio",.16,1.93,-1.83,-1.09,.00,.34,2)
    for x in [.22,1.08,1.93]:
        beam("Varanda | pilares",(x,-1.85,.42),(x,-1.85,1.99),.14,.14,"carvalho")
        box("Varanda | capitéis",(x,-1.85,1.77),(.20,.20,.096),"aresta",.013)
        beam("Varanda | escoras",(x,-1.85,1.49),(x,-1.20,2.12),.075,.076,"nogueira")
    for z in [.57,1.04,1.955]:
        beam("Varanda | corrimão",(.18,-1.86,z),(1.97,-1.86,z),.098,.120,"nogueira")
    rail_count = 5 if detail.name == "distante" else 7 if detail.name == "medio" else 9
    for i in range(rail_count):
        x=.26+i*1.52/(rail_count-1)
        beam("Varanda | balaústres",(x,-1.90,.56),(x,-1.90,1.00),.045,.063,"carvalho")
        for side in (-1,1):
            beam("Varanda | arcos",(x+side*.078,-1.91,.75),(x,-1.91,.925),.032,.044,"aresta")
    planter(.58,-1.96,1.02)
    planter(1.70,-1.96,1.02)
    if detail.name == "distante":
        stone_wall("Chaminé | cantaria",1.10,1.48,.74,1.13,3.37,1.068,1)
    else:
        for row in range(9):
            stone_wall("Chaminé | cantaria",1.10,1.48,.74,1.13,3.37+row*.119,.115,1)
    box("Chaminé | coroamento",(1.29,.93,4.48),(.58,.58,.13),"calcario",.024)
    box("Chaminé | cobre",(1.29,.93,4.60),(.27,.26,.17),"cobre",.019)
    box("Chaminé | lábio",(1.29,.93,4.70),(.32,.31,.035),"cobre",.013)
    box("Entrada | lanterna",(-.59,-1.67,1.86),(.109,.10,.155),"vidro",.013)
    for z in [1.77,1.95]:
        box("Entrada | lanterna",(-.59,-1.67,z),(.139,.12,.042),"ferro",.01)


def mass_roof(group, cross, center, span, half, eave, rise, turn=False, finishes=None):
    slate = SLATE if finishes is None else finishes
    def point(longitudinal, lateral, z):
        return (lateral, longitudinal, z) if turn else (longitudinal, lateral, z)

    for side in (-1, 1):
        for a, b in [(0, .43), (.43, 1)]:
            def on_roof(u, t, offset=0):
                return point(center + u, cross + side * half * (1-t), eave + rise*(.30*t+.70*t**1.68) + offset)
            solid(group, [on_roof(-span/2,a), on_roof(span/2,a), on_roof(span/2,b),
                          on_roof(-span/2,b)], (0,0,-.085), slate[0 if side == -1 else 1])
        beam(group, point(center-span*.5,cross+side*half,eave),
             point(center+span*.5,cross+side*half,eave), .105,.095,"nogueira")
    slope = rise * (.30 * .43 + .70 * .43**1.68)
    section = [(cross-half,eave-.12),(cross+half,eave-.12),
               (cross+half*.57,eave+slope-.04),(cross,eave+rise-.04),
               (cross-half*.57,eave+slope-.04)]
    solid(group, [point(center-span*.5+.15,v,z) for v,z in section],
          (0,span-.30,0) if turn else (span-.30,0,0), "reboco")


def district_mass():
    box("Fundação",(-.15,.22,.22),(3.68,2.41,.44),"pedra")
    box("Volume",(-.15,.22,1.32),(3.64,2.37,1.94),"reboco")
    mass_roof("Cobertura",.20,0,4.30,1.47,2.19,1.94)
    mass_roof("Frontão",.87,-.54,1.58,1.17,2.28,1.72,True)
    mass_roof("Águas-furtadas",-1.02,-.83,.75,.49,3.12,.57,True)
    box("Chaminé",(1.29,.93,4.03),(.40,.42,1.34),"pedra")
    box("Chaminé",(1.29,.93,4.68),(.51,.54,.12),"calcario")
    box("Varanda",(1.05,-1.48,.27),(1.85,.90,.53),"pedra")
    for x in [.22,1.08,1.93]:
        beam("Varanda",(x,-1.85,.43),(x,-1.85,2.02),.13,.13,"nogueira")
    solid("Varanda",[(.10,-1.97,2.02),(2.0,-1.97,2.02),(2.0,-.98,2.32),
                     (.10,-.98,2.32)],(0,0,-.08),"ardosia funda")
    for x in [-1.85,-.67,.24,1.62]:
        beam("Estrutura",(x,-.99,.44),(x,-.99,2.20),.105,.10,"nogueira")
    for x,y,z in [(-1.45,-1.03,1.06),(.90,-1.04,1.09),(.87,-1.20,2.83)]:
        box("Janelas",(x,y,z),(.43,.028,.48),"nogueira")
        box("Janelas",(x,y-.021,z),(.28,.014,.34),"vidro")
    box("Entrada",(-.59,-1.04,1.05),(.60,.034,1.22),"nogueira")


def enable_city_atlas():
    global single_surface
    single_surface = True
    SLOTS["vidro"] = SLOTS.pop("ferro")
    del PALETTE["ferro"]
    PALETTE["vidro"] = (182, 117, 52)


def export(args, build=architecture, building_name="Casa Azul"):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    with TemporaryDirectory() as cache:
        atlas = finish_material(Path(cache))
        glass = bpy.data.materials.new("Casa Azul | âmbar")
        glass.diffuse_color=(.65,.31,.072,1)
        glass.use_nodes=True
        bsdf = glass.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (0.60,0.25,0.05,1)
        bsdf.inputs["Emission Color"].default_value = (0.57,0.21,0.04,1)
        bsdf.inputs["Emission Strength"].default_value = .2
        bsdf.inputs["Roughness"].default_value = .55
        build()
        collections = {}
        count = 0
        for name, (verts, faces, coords, finishes) in groups.items():
            section = name.split(" | ")[0]
            if section not in collections:
                collection = bpy.data.collections.new(section)
                bpy.context.scene.collection.children.link(collection)
                collections[section] = collection
            mesh_data=bpy.data.meshes.new(name)
            mesh_data.from_pydata(verts,[],faces)
            mesh_data.update()
            piece=bpy.data.objects.new(name,mesh_data)
            collections[section].objects.link(piece)
            mesh_data.materials.append(atlas)
            mesh_data.materials.append(glass)
            uvmap=mesh_data.uv_layers.new(name="Atlas")
            for polygon, mapping, slot in zip(mesh_data.polygons,coords,finishes):
                polygon.material_index=slot
                for loop, uv in zip(polygon.loop_indices,mapping):
                    uvmap.data[loop].uv=uv
            count+=sum(len(poly)-2 for poly in faces)
        if args.reference and args.reference.is_file():
            reference = bpy.data.images.load(str(args.reference))
            reference.pack()
            collection = bpy.data.collections.new("Referência artística · imagem")
            bpy.context.scene.collection.children.link(collection)
            picture = bpy.data.objects.new("Casa Azul · conceito", None)
            picture.empty_display_type="IMAGE"
            picture.data=reference
            picture.empty_display_size=5
            picture.location=(6.4,2,2.25)
            picture.rotation_euler=(pi/2,0,0)
            collection.objects.link(picture)
            picture.hide_render=True
        if args.blend:
            bpy.context.preferences.filepaths.save_version = 0
            bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))
        bpy.ops.object.select_all(action="DESELECT")
        models = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
        for obj in models:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = models[0]
        bpy.ops.object.join()
        runtime = bpy.context.view_layer.objects.active
        runtime.name = f"{building_name} | malha de jogo"
        triangles = runtime.modifiers.new("Triângulos e tangentes", "TRIANGULATE")
        triangles.keep_custom_normals = True
        bpy.ops.object.modifier_apply(modifier=triangles.name)
        bpy.ops.export_scene.gltf(filepath=str(args.glb.resolve()),export_format="GLB",use_selection=True,
                                 export_materials="EXPORT", export_normals=True, export_tangents=True)
        print(f"{building_name}: {len(groups)} grupos, {count} triangulos")


if __name__ == "__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--blend",type=Path)
    cli.add_argument("--perfil", choices=DETAILS, default="mestre")
    cli.add_argument("--glb",type=Path,required=True)
    cli.add_argument("--reference",type=Path)
    cli.add_argument("--residencial", action="store_true")
    cli.add_argument("--cidade", action="store_true")
    arguments = cli.parse_args(sys.argv[sys.argv.index("--")+1:])
    detail = RESIDENTIAL_DETAILS.get(arguments.perfil, DETAILS[arguments.perfil]) if arguments.residencial else DETAILS[arguments.perfil]
    if arguments.cidade:
        enable_city_atlas()
        detail = CITY_DETAILS.get(arguments.perfil, detail)
    export(arguments, district_mass if arguments.cidade and arguments.perfil == "distante" else architecture)
