"""Imperial palace authored from the original King's World sprite."""
from math import cos, pi, sin

import casa_azul as parts
from casa_azul import beam, box, mesh, solid
from castelo_imperial import gable, ring


def arch_points(center, plane, base, half, height):
    spring = base + height - 1.15*half
    return [(center-half,plane,base),(center+half,plane,base),
            (center+half,plane,spring),(center+.88*half,plane,spring+.45*half),
            (center+.59*half,plane,spring+.80*half),(center,plane,base+height),
            (center-.59*half,plane,spring+.80*half),(center-.88*half,plane,spring+.45*half),
            (center-half,plane,spring)]


def lancet(name, x, y, z, width, height, detail, door=False):
    half=width*.5
    profile=arch_points(x,y+.12,z,half,height)
    stone = "carvalho" if door else "nogueira"
    if detail == 2:
        solid(name+" | fundo do vão",profile,(0,.045,0),stone)
    else:
        mesh(name+" | fundo do vão",profile,[tuple(range(len(profile)))],stone)
    if detail < 2:
        edge=arch_points(x,y-.025,z-.025,half+.10,height+.09)
        inner=arch_points(x,y+.06,z,half,height)
        count=len(edge)
        mesh(name+" | aduelas",edge+inner,[(i,(i+1)%count,(i+1)%count+count,i+count)
             for i in range(1,8)],"ouro")
        if detail == 1:
            beam(name+" | montante",(x,y+.075,z+.06),(x,y+.075,z+height*.66),.028,.032,"aresta")
        return
    for offset,thickness,material in [(.025,.17,"calcario"),(-.035,.105,"ouro")]:
        line=arch_points(x,y+offset,z,half,height)
        edge=arch_points(x,y+offset-.027,z-.045,half+thickness,height+thickness)
        for i in range(1,8):
            if detail or i in (1,2,4,6,7):
                solid(name+" | aduelas",[line[i],line[i+1],edge[i+1],edge[i]],(0,.075,0),material)
    if detail:
        for dx in [-width*.20,0,width*.20]:
            beam(name+" | caixilhos",(x+dx,y+.046,z+.07),(x+dx,y+.046,z+height*.68),
                 .024,.031,"ouro" if door else "aresta")
        box(name+" | peitoril",(x,y+.035,z-.045),(width+.25,.32,.085),"calcario",.02)


def crown(x,y,z,radius,sides,detail):
    if detail == 0:
        ring("Balcão | cornija",x,y,z,radius*.93,radius*1.14,.14,"calcario",sides)
        ring("Balcão | filete dourado",x,y,z+.14,radius*1.145,radius*1.145,.033,"ouro",sides)
        return
    ring("Balcão | quebra de luz",x,y,z,radius*.93,radius*1.07,.065,"calcario",sides)
    ring("Balcão | cornija",x,y,z+.065,radius*1.07,radius*1.15,.060,"imperial",sides)
    ring("Balcão | filete dourado",x,y,z+.154,radius*1.155,radius*1.155,.028,"ouro",sides)
    ring("Balcão | parapeito",x,y,z+.182,radius*1.14,radius*1.14,.075,"imperial",sides)
    if detail>=1:
        for i in range(sides):
            a=(i+.5)*2*pi/sides
            xx,yy=x+radius*1.08*cos(a),y+radius*1.08*sin(a)
            if detail==2 or i%2==0:
                box("Balcão | mísulas",(xx,yy,z+.1),(.072,.072,.105),"calcario",.011)
            if i%2==0:
                box("Balcão | merlões",(xx,yy,z+.30),(.099,.101,.112),"imperial",.018)


def tracery(x,y,z,diameter,sides,detail):
    radius=diameter*.50
    outline=[]
    for i in range(sides):
        a=i*2*pi/sides
        r=radius*(1+.10*cos(4*a))
        outline.append((x+r*cos(a),y,z+r*sin(a)))
    solid("Portal | óculo",outline,(0,.038,0),"nogueira")
    for a,b in zip(outline,outline[1:]+outline[:1]):
        beam("Portal | moldura do óculo",a,b,.032,.041,"ouro")
    if detail>=1:
        for i in range(4):
            a=(i+.5)*pi/2
            beam("Portal | pétalas",(x,y-.025,z),
                 (x+radius*.76*cos(a),y-.025,z+radius*.76*sin(a)),.021,.026,"ouro")


def portal_pedestal(x, front, detail):
    box("Portal | pedestal lavrado",(x,front,.40),(.29,.32,.36),"calcario",.024)
    box("Portal | soco branco",(x,front,.26),(.35,.38,.11),"imperial",.025)
    box("Portal | plinto dourado",(x,front,.58),(.25,.28,.051),"ouro")
    if detail >= 1:
        box("Portal | painel rebaixado",(x,front-.168,.41),(.145,.027,.20),"pedra fria",.013)
        beam("Portal | folha de acanto",(x,front-.184,.34),(x,front-.184,.48),.027,.033,"ouro")


def portal_of_honour(detail):
    front=-2.94
    doorway_width=.63
    doorway_height=1.79
    y=front-.025
    # Full-depth voussoirs connect the door to a three-band recessed archivolt.
    lancet("Portal de honra",0,y,.49,doorway_width*2,doorway_height,detail,door=True)
    bands=[(.0,.09,"imperial"),(-.085,.058,"ouro"),(-.155,.076,"calcario")]
    if detail == 0:
        bands=bands[1:2]
    for offset,weight,finish in bands:
        inner=arch_points(0,y+offset,.47,doorway_width+abs(offset)*1.20,doorway_height+abs(offset)*1.38)
        outer=arch_points(0,y+offset-.028,.43,doorway_width+abs(offset)*1.20+weight,
                          doorway_height+abs(offset)*1.38+weight)
        for i in range(1,8):
            solid("Portal | arquivoltas",[inner[i],inner[i+1],outer[i+1],outer[i]],
                  (0,.23,0),finish)
    for side in [-1,1]:
        portal_pedestal(side*.86,front-.13,detail)
        for i in range(3 if detail>=1 else 2):
            x=side*(.725+i*.105)
            plane=front-.058-i*.062
            box("Portal | bases",(x,plane,.52),(.13,.21,.15),"calcario",.017)
            beam("Portal | colunelos",(x,plane,.57),(x,plane,1.58+i*.065),
                 .065,.080,"imperial" if i!=1 else "ouro")
            box("Portal | capitéis",(x,plane,1.60+i*.065),(.11,.16,.09),"ouro",.018)
        xx=side*1.0
        beam("Portal | pináculo lateral",(xx,front+.12,2.45),(xx,front+.12,2.92),.049,.063,"ouro")
    tracery(0,front+.043,2.79,.55,20 if detail==2 else 12 if detail==1 else 8,detail)
    if detail>=1:
        for x in [-.28,.28]:
            beam("Portal | trabalho da porta",(x,y+.076,.65),(x,y+.076,1.62),.025,.027,"ouro")
        for z in [.87,1.31]:
            beam("Portal | travessas da porta",(-.48,y+.073,z),(.48,y+.073,z),.029,.035,"ouro")
    if detail==2:
        for i in range(8):
            for side in [-1,1]:
                x=side*(.986+.045*(i%2))
                box("Portal | folhagem entalhada",(x,front-.146,.78+i*.128),
                    (.074,.043,.075),"calcario",.018)

def fillet(name,x,y,z,width,depth):
    for direction in [-1,1]:
        box(name,(x,y+direction*depth/2,z),(width,.044,.046),"ouro")
        box(name,(x+direction*width/2,y,z),(.044,depth,.046),"ouro")


def spire(x,y,z,radius,height,sides,detail,form):
    profile={
        "coroa":[(1.19,0),(1.07,.07),(.73,.23),(.48,.43),(.28,.63),(.087,.88),(.018,1.0)],
        "campanula":[(1.12,0),(.92,.11),(.59,.31),(.36,.52),(.15,.74),(.054,.90),(.015,1.0)],
        "agulha":[(1.04,0),(.91,.12),(.71,.29),(.49,.49),(.26,.72),(.081,.91),(.015,1.0)],
    }[form]
    if detail<1:
        profile=[profile[i] for i in [0,2,4,6]]
    for (r,a),(rr,b) in zip(profile,profile[1:]):
        ring("Cobertura | gomos",x,y,z+a*height,r*radius,rr*radius,(b-a)*height,"ouro",sides)
    if detail==2 or detail==1 and sides>=12:
        for index in range(sides if detail==2 else sides//2):
            direction=index*2*pi/(sides if detail==2 else sides//2)
            points=[(x+cos(direction)*r*radius,y+sin(direction)*r*radius,z+a*height) for r,a in profile]
            for p,q in zip(points,points[1:]):
                beam("Cobertura | nervuras",p,q,.026,.022,"aresta" if index%4==0 else "ouro")
    finial = .061 if form == "coroa" else .039
    ring("Pináculo | nó",x,y,z+height-.018,finial,finial*.48,.091,"ouro",8)
    beam("Pináculo | agulha",(x,y,z+height+.035),(x,y,z+height+.21),
         finial*.36,finial*.36,"ouro")
    if form=="agulha" and detail>=1:
        ring("Pináculo | colar",x,y,z+height*.88,radius*.15,radius*.13,.053,"ouro",8)
    if form=="coroa" and detail>=1:
        for side in [-1,1]:
            beam("Pináculo | florão",(x+side*.115,y,z+height+.095),
                 (x,y,z+height+.143),.027,.026,"ouro")


def tower(name,x,y,base,radius,shaft,roof,sides,detail,storeys=1,form="campanula"):
    ring(name+" | plinto",x,y,base,radius*1.08,radius*1.05,.18,"calcario",sides)
    ring(name+" | fuste",x,y,base+.18,radius,radius*.91,shaft-.18,"imperial",sides)
    for floor in range(storeys):
        z=base+shaft*(floor+.30)/storeys
        if detail >= 1:
            ring(name+" | faixa",x,y,z-.085,radius*1.004,radius*1.007,.045,"ouro",sides)
        if detail>=1 or floor==storeys-1:
            lancet(name+" | janela",x,y-radius-.137,z,.37*radius/.64,min(.81,shaft/storeys*.49),detail)
        if detail==2:
            for side in [-1,1]:
                xx=x+side*radius*.51
                beam(name+" | nervuras",(xx,y-radius*.87,z),(xx,y-radius*.87,z+.69),.044,.052,"calcario")
    if detail>=1:
        for fraction in [.15,.19]:
            ring(name+" | anel de cantaria",x,y,base+shaft*fraction,
                 radius*1.011,radius*1.011,.038,"calcario",sides)
    top=base+shaft
    crown(x,y,top-.12,radius,sides,detail)
    lantern=max(.15,radius*(.64 if form=="coroa" else .55))
    ring(name+" | lanternim",x,y,top+.13,lantern,lantern,roof*.29,"imperial",sides)
    if detail>=1:
        lancet(name+" | vão do lanternim",x,y-lantern-.135,top+.16,
               lantern*.72,roof*.24,detail)
    spire(x,y,top+.13+roof*.29,lantern,roof,sides,detail,form)


def arcade(name, center,z,front,width,bays,height,detail):
    if detail==0:
        bays=1
    step=width/bays
    # Segment the enclosing wall so the arches project in front of a continuous recess.
    box(name+" | fundo",(center,front+.38,z+height*.47),(width,.20,height*.94),"pedra fria")
    for i in range(bays+1):
        x=center-width*.5+i*step
        box(name+" | pedestal",(x,front,z+.11),(.22,.37,.22),"calcario",.025)
        beam(name+" | feixe",(x,front,z+.16),(x,front,z+height*.67),.135,.18,"imperial")
        if detail:
            for dx in [-.081,.081]:
                beam(name+" | colunelo",(x+dx,front-.069,z+.19),(x+dx,front-.069,z+height*.63),.054,.061,"ouro")
        box(name+" | capitel",(x,front,z+height*.64),(.24,.28,.11),"ouro",.014)
    for i in range(bays):
        x=center-width*.5+(i+.5)*step
        lancet(name+" | arcos",x,front+.07,z+.15,step*.70,height*.80,detail)
    box(name+" | arquitrave",(center,front,z+height),(width+.24,.37,.17),"calcario",.023)
    box(name+" | friso",(center,front-.20,z+height+.018),(width+.21,.063,.05),"ouro")


def palace(detail,sides):
    box("Base | soclo",(0,0,.19),(8.50,6.45,.38),"calcario",.08)
    fillet("Base | filete",0,-.02,.32,8.39,6.34)
    # The keep is built from shoulders, a narrow central nave and an upper lantern.
    # These volumes step back separately on each storey.
    sections=[
        ("Piso das galerias",0,.40,5.92,4.32,.39,2.38),
        ("Nave",0,.67,3.39,3.11,2.28,4.31),
        ("Tambor",0,.89,2.30,2.15,4.23,6.10),
        ("Torre central",0,1.02,1.39,1.52,6.02,7.52),
    ]
    for name,x,y,w,d,base,top in sections:
        box(name+" | corpo",(x,y,(base+top)*.5),(w,d,top-base),"imperial",.048)
        box(name+" | peanha",(x,y,base+.08),(w+.23,d+.23,.16),"calcario",.027)
        box(name+" | cornija",(x,y,top),(w+.22,d+.24,.19),"calcario",.027)
        fillet(name+" | filete",x,y,top+.035,w+.23,d+.25)
        front=y-d*.5-.131
        bays=5 if name=="Piso das galerias" else 1 if name=="Torre central" else 3
        for index in range(bays):
            xx=(index-(bays-1)*.5)*w*.72/bays
            lancet(name+" | alçado",xx,front,base+.26,w/bays*.50,(top-base)*.63,detail)
    tower("Torre-mestra",0,1.02,7.48,.64,1.61,1.66,sides,detail,2,"coroa")
    if detail>=1:
        for side in [-1,1]:
            for y in [.10,1.48]:
                for level in range(4):
                    z=4.54+level*.25
                    box("Tambor | cantaria de canto",(side*1.154,y,z),
                        (.145,.24 if level%2 else .35,.20),"calcario",.017)
    for side in [-1,1]:
        # Outer towers frame a peristyle. Higher turrets gather around the keep.
        tower("Torre de canto",side*3.47,-2.28,.38,.62,2.75,1.14,sides,detail,2)
        tower("Torre da muralha",side*3.42,1.99,.39,.56,3.43,.94,sides,detail,2,"agulha")
        tower("Torre da galeria",side*2.43,-1.65,.52,.51,3.67,1.18,sides,detail,2)
        tower("Torre alta",side*1.54,1.15,2.24,.53,4.07,1.36,sides,detail,2,"agulha")
        tower("Agulha da escadaria",side*.99,-.44,3.20,.26,1.89,1.04,max(7,sides-4),detail,form="agulha")
        tower("Torreão do portal",side*1.61,-2.42,.42,.30,2.46,.82,max(7,sides-4),detail,form="agulha")
        arcade("Arcada inferior",side*2.34,.46,-2.07,1.62,2,1.56,detail)
        arcade("Loggia elevada",side*1.90,2.42,-1.45,1.57,2,1.15,detail)
        for x in [2.94,1.79]:
            for y in [.31,1.08]:
                box("Terraço | plintos",(side*x,y,2.46),(.32,.36,.24),"calcario",.023)
                beam("Terraço | pináculos",(side*x,y,2.56),(side*x,y,2.89),.091,.082,"ouro")
        # Side recesses retain deep shadows in an oblique game camera.
        for index in range(4):
            yy=-.79+index*.94
            x=side*2.997
            box("Ala lateral | nicho",(x,yy,1.44),(.11,.45,1.15),"nogueira")
            box("Ala lateral | peitoril",(x+side*.091,yy,.84),(.29,.55,.13),"calcario",.017)
            if detail >= 1:
                box("Ala lateral | sobreverga",(x+side*.08,yy,2.05),(.19,.58,.088),"calcario",.012)
                box("Ala lateral | friso da janela",(x+side*.129,yy,2.105),(.12,.51,.028),"ouro")
            if detail:
                for j in [-1,1]:
                    beam("Ala lateral | pilareta",(x+side*.067,yy+j*.24,.85),
                         (x+side*.067,yy+j*.24,2.16),.069,.089,"ouro")
    gable("Portal | frontão",0,-2.81,2.18,.44,2.63,3.92,.77,"ouro")
    portal_of_honour(detail)
    for index in range(5):
        y=-2.96-index*.113
        box("Escadaria",(0,y,.24-index*.034),(1.77+index*.10,.18,.47-index*.075),"calcario",.018)
    for side in [-1,1]:
        beam("Escadaria | mureta",(side*1.13,-3.40,.24),(side*.93,-2.91,.51),
             .141,.173,"imperial")
        if detail >= 1:
            beam("Escadaria | remate",(side*1.13,-3.39,.35),(side*.93,-2.91,.63),
                 .052,.067,"ouro")
    if detail>=1:
        outline=[(-.19,-2.875,3.40),(.19,-2.875,3.40),(.165,-2.875,3.20),
                 (0,-2.875,3.08),(-.165,-2.875,3.20)]
        solid("Portal | brasão",outline,(0,-.036,0),"ouro")
        beam("Portal | campo do brasão",(-.11,-2.922,3.31),(.11,-2.922,3.31),
             .041,.047,"imperial")
    if detail==2:
        for x in [-.94,.94]:
            parts.planter(x,-2.92,.40)


def build_imperial(lod):
    palace((1,.5,0)[lod],(13,9,6)[lod])


def build_master():
    palace(2,26)
