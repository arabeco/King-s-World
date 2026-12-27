"""Build an original Imperial townhouse from reusable modeled architectural modules."""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy

MODULES = {}


def module(name, vertices, faces, finishes):
    module_data = MODULES.setdefault(name, ([], [], []))
    mesh_vertices, mesh_faces, mesh_finishes = module_data
    offset = len(mesh_vertices)
    mesh_vertices.extend(vertices)
    mesh_faces.extend(tuple(i+offset for i in face) for face in faces)
    mesh_finishes.extend([finishes] * len(faces) if isinstance(finishes,int) else finishes)


def block(name, x, y, z, w, d, h, finish, cap=None):
    vertices=[(x+dx*w/2,y+dy*d/2,z+dz*h) for dz in (0,1) for dx,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    module(name,vertices,faces,[finish,finish if cap is None else cap,finish,finish,finish,finish])


def frieze(name,x,y,z,w,d,levels):
    for height, expansion, finish in levels:
        block(name,x,y,z,w+expansion,d+expansion,height,finish)
        z+=height


def roof(name,x,y,z,w,d,levels):
    verts=[]
    for height,wx,dy in [(0,1,1),*levels]:
        verts.extend([(x+sx*w*wx/2,y+sy*d*dy/2,z+height) for sx,sy in [(-1,-1),(1,-1),(1,1),(-1,1)]])
    for row in range(len(levels)):
        a=row*4
        module(name,verts,[(a+i,a+(i+1)%4,a+4+(i+1)%4,a+4+i) for i in range(4)],2 if row==0 else 8)
    module(name,verts,[tuple(range(len(verts)-4,len(verts)))],8)


def arch(name, x,y,z, radius, height, depth, thickness, stone, glass=5):
    # Aperture at z. Outer archivolt wraps the inset, with separate spring blocks.
    spring=z+height-radius
    for side in (-1,1):
        block(name,x+side*(radius+thickness*.5),y,z,thickness,depth,height-radius,stone)
        block(name,x+side*(radius+thickness*.5),y,z-.04,thickness*1.3,depth*1.18,.09,3)
    pane=[(x-radius,y+.022,z),(x+radius,y+.022,z)]
    pane.extend((x+radius*cos(i*pi/10),y+.022,spring+radius*sin(i*pi/10)) for i in range(11))
    module(name,pane,[tuple(range(len(pane)))],glass)
    for i in range(10):
        a,b=i*pi/10,(i+1)*pi/10
        r=radius+thickness*(1.38 if i in (4,5) else 1)
        outline=[(x+dist*cos(t),spring+dist*sin(t)) for dist,t in [(radius,a),(r,a),(r,b),(radius,b)]]
        vertices=[(px,y+dy,pz) for dy in (-depth/2,depth/2) for px,pz in outline]
        module(name,vertices,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],stone)
    block(name,x,y-.03,z-.09,2*(radius+thickness)+.12,depth+.09,.09,3)
    block(name,x,y-.05,z,.027,.045,height-.045,6 if glass==4 else 4)
    if glass==5:
        block(name,x,y-.05,spring-.13,radius*1.97,.046,.032,4)


def post(name,x,y,z,r,h,finish,sides=8):
    verts=[(x+r*cos(i*2*pi/sides),y+r*sin(i*2*pi/sides),z+dz) for dz in [0,h] for i in range(sides)]
    faces=[(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
    module(name,verts,[*faces,tuple(reversed(range(sides))),tuple(range(sides,sides*2))],finish)


def finial(x,y,z,size):
    profile=[(0,.47),(.12,.47),(.22,.31),(.33,.30),(.42,.22),(.58,.20),(.78,.10),(1.20,.014)]
    sides=8
    verts=[(x+r*size*cos(i*2*pi/sides),y+r*size*sin(i*2*pi/sides),z+h*size)
           for h,r in profile for i in range(sides)]
    for n in range(len(profile)-1):
        start=n*sides
        faces=[(start+i,start+(i+1)%sides,start+(i+1)%sides+sides,start+i+sides)
               for i in range(sides)]
        module("Pináculos",verts,faces,3 if n<2 else 6)


def rosette(x,y,z,radius):
    points=[]
    for n in range(24):
        angle=n*pi/12
        scale=radius*(1.0 if n%4==0 else .75)
        points.append((x+scale*cos(angle),y,z+scale*sin(angle)))
    points.append((x,y-.014,z))
    module("Rosetas do frontão",points,[(24,i,(i+1)%24) for i in range(24)],
           [6 if i%4 in (0,3) else 10 for i in range(24)])


def rotate_modules(names, angle):
    for name in names:
        verts,_,_=MODULES[name]
        verts[:]=[(x*cos(angle)-y*sin(angle), x*sin(angle)+y*cos(angle),z) for x,y,z in verts]


def design():
    block("Fundação",0,0,0,3.48,3.04,.09,1)
    frieze("Embasamento",0,0,.09,3.26,2.84,[(.16,.13,1),(.055,.20,3),(.20,.03,1),(.046,.12,9)])
    block("Fachadas de cantaria",0,0,.49,3.23,2.78,2.33,0)
    frieze("Frisos entre pisos",0,0,1.37,3.23,2.78,[(.035,.07,3),(.066,.10,10),(.039,.14,9)])
    frieze("Cornija principal",0,0,2.69,3.23,2.78,[(.08,.10,10),(.075,.17,3),(.045,.25,9)])
    for x in (-1.54,1.54):
        for y in (-1.32,1.32):
            frieze("Pilastros",x,y,.50,.17,.17,[(.085,.09,3),(2.05,.01,9),(.11,.08,10)])
    for x in (-1.0,1.0):
        arch("Janelas — piso baixo",x,-1.415,.69,.205,.58,.08,.055,9)
    for x in (-1.03,0,1.03):
        arch("Janelas — piso nobre",x,-1.418,1.63,.235,.84,.095,.073,9)
    for x in (-.81,0,.81):
        for z,h in ((.69,.59),(1.63,.81)):
            arch("Janelas posteriores",x,-1.414,z,.19,h,.078,.052,9)
    rotate_modules(["Janelas posteriores"],pi)
    for side in (-1,1):
        name=f"Janelas laterais {side:+}"
        for y in (-.76,.76):
            for z,h in ((.69,.59),(1.63,.81)):
                arch(name,y,-1.648,z,.22,h,.085,.066,9)
        rotate_modules([name],side*pi/2)
    arch("Portal entalhado",0,-1.47,.17,.375,1.14,.17,.13,3,4)
    for x in (-.51,.51):
        post("Colunas do portal",x,-1.61,.19,.089,.87,9)
        frieze("Capitéis do portal",x,-1.61,1.05,.15,.15,[(.055,.05,10),(.05,.09,3)])
    frieze("Degraus do portal",0,-1.53,0,1.11,.34,[(.065,.53,1),(.07,.35,9),(.065,.17,9)])
    # Layered entrance pediment.
    for rise,front,finish in [(0,-1.76,10),(.086,-1.79,3),(.128,-1.78,9)]:
        pts=[(-.66,front,1.16+rise),(.66,front,1.16+rise),(0,front,1.44+rise)]
        module("Frontão do portal",pts,[(0,1,2)],finish)
    rosette(0,-1.81,1.365,.10)
    for x in (-1.53,1.53):
        for y in (-1.265,1.265):
            for i in range(5):
                z=.66+i*.365
                block("Silhares de canto",x,y,z,.22+(i%2)*.075,.32-(i%2)*.045,.092,9)
    for x in (-1.05,0,1.05):
        block("Painéis sob os peitoris",x,-1.413,1.49,.51,.056,.102,10)
    frieze("Beiral",0,0,2.87,3.29,2.84,[(.069,.19,3),(.052,.26,9)])
    roof("Mansarda",0,0,2.98,3.56,3.13,[(1.18,.59,.55),(1.49,.28,.22),(1.55,.25,.19)])
    frieze("Coroamento",0,0,4.48,.88,.61,[(.026,.15,10),(.031,.08,3)])
    for x,y,z,sz in [(-.44,-.30,4.55,.25),(.44,-.30,4.55,.25),(0,0,4.55,.46)]:
        finial(x,y,z,sz)
    block("Chaminé",1.04,.82,3.26,.31,.32,.94,1)
    frieze("Chaminé",1.04,.82,4.2,.31,.32,[(.07,.10,3),(.07,.04,1)])
    block("Chaminé",1.04,.82,4.34,.16,.17,.008,4)
    block("Água-furtada",0,-1.14,3.13,.78,.51,.73,9)
    arch("Água-furtada",0,-1.418,3.22,.23,.62,.12,.095,9)
    roof("Cobertura da água-furtada",0,-1.11,3.85,1.08,.67,[(.36,.21,.89),(.39,.05,.83)])
    frieze("Peitoril e friso da água-furtada",0,-1.30,3.12,.79,.29,[(.052,.12,10),(.036,.18,9)])
    rosette(0,-1.451,3.955,.071)
    finial(0,-1.37,4.24,.30)
    for x in (-1.47,1.47):
        finial(x,-1.31,2.99,.29)


def rectangular_window(name, x, y, z, width=.31, height=.52):
    block(name, x, y, z, width+.12, .07, height+.12, 9)
    block(name, x, y-.046, z+.06, width, .026, height, 5)
    block(name, x, y-.071, z+.07, .025, .026, height-.012, 4)
    block(name, x, y-.071, z+height*.57, width, .026, .029, 4)
    block(name, x, y-.044, z-.036, width+.20, .16, .073, 3)


def entrance_pediment(x, y, z):
    span, depth, rise = .67, .16, .245
    vertices=[(x-span,y-depth,z),(x+span,y-depth,z),(x,y-depth,z+rise),
              (x-span,y+depth,z),(x+span,y+depth,z),(x,y+depth,z+rise)]
    module("Frontão do pórtico",vertices,[(0,1,2),(0,2,5,3),(2,1,4,5)], [10,9,9])
    for side in (-1,1):
        tip=x+side*span
        profile=[(tip,y-depth-.026,z),(x,y-depth-.026,z+rise),
                 (x,y-depth-.026,z+rise+.035),(tip,y-depth-.026,z+.035)]
        module("Moldura do frontão",profile,[(0,1,2,3)],3)


def design_projected_bay():
    # Keep the original lot envelope. Push the entrance bay forward within it.
    block("Fundação",0,0,0,3.48,3.04,.10,1)
    frieze("Soclo da ala",.09,.16,.10,3.12,2.40,[(.22,.11,1),(.072,.16,3)])
    block("Ala principal",.09,.16,.37,3.12,2.40,2.52,0)
    x,y=-.82,-.83
    frieze("Soclo do corpo avançado",x,y,.10,1.31,1.43,[(.23,.13,1),(.072,.19,3)])
    block("Corpo avançado do portal",x,y,.37,1.31,1.43,2.69,0)

    levels=[(.054,.045,9),(.074,.11,10),(.085,.19,3),(.041,.24,9)]
    frieze("Cornija da ala",.09,.16,2.81,3.12,2.40,levels)
    frieze("Cornija do corpo avançado",x,y,2.98,1.31,1.43,levels)
    base=[(.066,.06,9),(.043,.09,3)]
    frieze("Peitoril contínuo da ala",.09,.16,1.34,3.12,2.40,base)
    frieze("Peitoril contínuo do corpo avançado",x,y,1.34,1.31,1.43,base)
    for px,py in [(-1.43,1.29),(1.58,1.29),(1.58,-.99),(-1.42,-1.495),(-.20,-1.495)]:
        frieze("Pilastraria",px,py,.40,.125,.14,[(.10,.09,3),(2.16,0,9),(.13,.08,3),(.07,.10,10)])
        for i in range(4):
            block("Cantaria de cunhal",px,py,.67+i*.48,.16+i%2*.045,.19,.068,9)

    for px in (.33,1.10):
        rectangular_window("Janelas baixas da rua",px,-1.063,.59)
        arch("Arcadas altas da rua",px,-1.077,1.60,.204,.93,.10,.065,9)
    for px in (-.93,.04,1.03):
        rectangular_window("Janelas baixas tardoz",px,-1.392,.59)
        arch("Arcadas altas tardoz",px,-1.402,1.60,.194,.90,.098,.059,9)
    rotate_modules(["Janelas baixas tardoz","Arcadas altas tardoz"],pi)
    for side in (-1,1):
        lower=f"Janelas baixas do flanco {side:+}"
        upper=f"Arcadas altas do flanco {side:+}"
        wall=1.68 if side==1 else 1.50
        for at in (-.67,.13,.95):
            rectangular_window(lower,at*side,-wall,.59)
            arch(upper,at*side,-wall,1.60,.193,.89,.098,.061,9)
        rotate_modules([lower,upper],side*pi/2)

    # The entry is an independent portico with a projecting cornice and a crest above.
    arch("Portal de carvalho",x,-1.585,.21,.341,1.09,.135,.125,3,4)
    for px in (x-.505,x+.505):
        frieze("Pedestais do pórtico",px,-1.675,.15,.17,.18,[(.067,.064,3),(.08,.018,9)])
        post("Colunas do pórtico",px,-1.675,.29,.067,.94,9)
        frieze("Capitéis do pórtico",px,-1.675,1.22,.16,.17,[(.055,.035,10),(.06,.07,3)])
    frieze("Entablamento do pórtico",x,-1.66,1.32,1.19,.29,[(.058,.08,10),(.052,.13,3),(.036,.15,9)])
    entrance_pediment(x,-1.65,1.47)
    block("Painel do brasão",x,-1.556,1.77,.67,.085,.71,9)
    arch("Nicho do brasão",x,-1.615,1.82,.244,.60,.076,.062,10,9)
    rosette(x,-1.688,2.10,.197)
    frieze("Soleira do pórtico",x,-1.62,0,1.09,.30,[(.067,.35,1),(.067,.28,9),(.067,.12,9)])

    roof("Mansarda da ala",.16,.24,3.06,3.16,2.47,[(.78,.69,.60),(1.43,.31,.32),(1.85,.04,.07)])
    finial(.16,.24,4.91,.36)
    roof("Telhado do corpo avançado",x,y,3.23,1.59,1.72,[(.61,.64,.66),(1.10,.04,.05)])
    finial(x,y,4.32,.29)
    frieze("Cordão do telhado da ala",.16,.24,3.831,3.16*.69,2.47*.60,[(.021,.021,6)])
    frieze("Cordão do telhado do corpo",x,y,3.832,1.59*.64,1.72*.66,[(.020,.020,6)])

    # This dormer is masonry rising out of the main roof, visible beside the smaller roof.
    wx=.82
    block("Água-furtada da ala",wx,-.79,3.18,.63,.60,.88,9)
    arch("Janela da água-furtada",wx,-1.12,3.37,.183,.58,.095,.065,9)
    frieze("Peitoril da água-furtada",wx,-1.075,3.31,.58,.21,[(.044,.08,10),(.045,.14,9)])
    roof("Frontão da água-furtada",wx,-.88,4.04,.86,.63,[(.31,.06,.66)])
    rosette(wx,-1.18,4.12,.067)
    finial(wx,-.94,4.33,.20)
    frieze("Chaminé lateral",1.22,.79,3.31,.27,.28,[(.91,0,1),(.079,.09,3),(.07,.04,9)])
    block("Boca da chaminé",1.22,.79,4.44,.15,.14,.012,4)


def uv_for(face, mesh, finish):
    axis=max(range(3),key=lambda i:abs(face.normal[i]))
    points=[mesh.vertices[mesh.loops[i].vertex_index].co for i in face.loop_indices]
    u_axis,v_axis=((1,2),(0,2),(0,1))[axis]
    limits=[(min(p[k] for p in points),max(p[k] for p in points)) for k in (u_axis,v_axis)]
    atlas_x,atlas_y=finish%4,2-finish//4
    for loop,point in zip(face.loop_indices,points):
        uv=[]
        for k,(low,high) in zip((u_axis,v_axis),limits):
            uv.append(.5 if high-low<1e-6 else (point[k]-low)/(high-low))
        u,v=uv
        if finish in (0,1,2,8) and axis!=2:
            # Preserve scale between main wall, bay and roof slopes.
            span_u,span_v=(b-a for a,b in limits)
            u=.5+(u-.5)*min(1,max(.12,span_u/(3.2 if finish in (2,8) else 3.35)))
            v=.5+(v-.5)*min(1,max(.12,span_v/(1.14 if finish in (2,8) else 2.3)))
        mesh.uv_layers.active.data[loop].uv=((atlas_x+.02+u*.96)/4,(atlas_y+.02+v*.96)/3)


def mesh_for(name,data,material):
    verts,faces,finishes=data
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    mesh.uv_layers.new(name="Atlas")
    for face,finish in zip(mesh.polygons,finishes):
        uv_for(face,mesh,finish)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def main(args):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    material=bpy.data.materials.new("Résidence | atlas de cantaria, ardósia e frisos")
    material.use_nodes=True
    tree=material.node_tree
    texture=tree.nodes.new("ShaderNodeTexImage")
    texture.image=bpy.data.images.load(str(args.atlas.resolve()))
    texture.image.pack()
    shader=tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value=.58
    tree.links.new(texture.outputs["Color"],shader.inputs["Base Color"])
    if args.projected_bay:
        design_projected_bay()
    else:
        design()
    for name,data in MODULES.items():
        mesh_for(name,data,material)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active=bpy.data.objects["Fundação"]
    bpy.ops.object.join()
    obj=bpy.context.object
    obj.name="Residencia_Imperial"
    obj.data.name=obj.name
    # Camera-facing ornaments need correct normals after mirroring and assembly.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.export_scene.gltf(filepath=str(args.glb.resolve()), export_format="GLB",
                              export_image_format="NONE" if args.projected_bay else "AUTO")
    obj.data.calc_loop_triangles()
    print(f"Residência Imperial | {len(obj.data.loop_triangles)} tris | {len(obj.data.materials)} material")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--atlas",type=Path,required=True)
    parser.add_argument("--blend",type=Path,required=True)
    parser.add_argument("--glb",type=Path,required=True)
    parser.add_argument("--projected-bay",action="store_true")
    main(parser.parse_args(sys.argv[sys.argv.index("--")+1:]))
