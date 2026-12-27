"""Clean authored geometry based on the King's World Imperial citadel sprite."""
from math import cos, pi, sin

import casa_azul as parts
from casa_azul import beam, box, mesh, solid


def ring(name, x, y, z, radius, top, height, finish, sides):
    points = [(x + radius*cos(i*2*pi/sides), y + radius*sin(i*2*pi/sides), z)
              for i in range(sides)]
    points += [(x + top*cos(i*2*pi/sides), y + top*sin(i*2*pi/sides), z+height)
               for i in range(sides)]
    faces = [(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
    if top > .02:
        faces.append(tuple(range(sides,sides*2)))
    mesh(name,points,faces,finish)


def lancet(name, x, y, base, width, height, gold=True, depth=.08, infill="ardosia fria"):
    w=width/2
    crown=[(-w,0),(w,0),(w,.64),(w*.83,.77),(w*.49,.88),(0,1),
           (-w*.49,.88),(-w*.83,.77),(-w,.64)]
    def at(u,v,offset=0):
        return (x+u,y-offset,base+v*height)
    solid(name,[at(u,v) for u,v in crown],(0,-depth,0),infill)
    edge = [at(u,v,depth+.014) for u,v in crown]
    edge += [at(u*1.16,.38+(v-.38)*1.09,depth+.018) for u,v in crown]
    count = len(crown)
    mesh(name+" | moldura",edge,[(i,i+count,(i+1)%count+count,(i+1)%count)
        for i in range(count)],"ouro" if gold else "calcario")
    beam(name+" | montante",at(0,.02,depth+.006),at(0,.77,depth+.006),.027,.037,"ouro")


def turret(x,y,radius,height,spire,lod,main=False):
    sides=(14,10,7)[lod]
    stone="imperial"
    ring("Torre | plinto",x,y,0,radius*1.12,radius*1.12,.23,"calcario",sides)
    ring("Torre | fuste",x,y,.23,radius,radius*.98,height-.23,stone,sides)
    bands=(.25,height*.57,height-.23,height-.06) if lod==0 else (height-.19,height-.06) if lod==1 else (height-.06,)
    for z in bands:
        ring("Torre | friso",x,y,z,radius*1.035,radius*1.035,.055,"ouro",sides)
    ring("Torre | balcão",x,y,height-.07,radius*1.16,radius*1.15,.19,"calcario",sides)
    ring("Torre | filete",x,y,height+.083,radius*1.15,radius*1.15,.046,"ouro",sides)
    stones=(11,8,0)[lod]
    for j in range(stones):
        a=(j+.5)*2*pi/stones
        at=(x+radius*1.025*cos(a), y+radius*1.025*sin(a),height+.18)
        box("Coroa | merlões",at,(radius*.28,radius*.28,.19),stone,.018)
    if lod<2:
        for j in range((3 if main else 2) if lod==0 else 1):
            lancet("Torre | seteiras",x,y-radius-.015,height*(.23+.23*j),radius*.50,
                   min(.70,height*.20),depth=.025)
    else:
        box("Torre | vão", (x,y-radius-.02,height*.48),(radius*.39,.07,.59),"vidro")
    shoulder=height+.16
    neck=max(.21,radius*.66)
    neck_height=spire*.27
    ring("Lanternim | pedra",x,y,shoulder,neck,neck,neck_height,stone,sides)
    if lod==0 or main and lod==1:
        lancet("Lanternim | vão",x,y-neck-.005,shoulder+.07,neck*.64,neck_height*.64,depth=.022)
    z0=shoulder+neck_height
    levels=[(1.13,0),(.83,.12),(.52,.32),(.28,.57),(.071,.87),(.015,1)]
    if lod==2:
        levels=[levels[0],levels[2],levels[4],levels[-1]]
    for (r,z),(r2,z2) in zip(levels,levels[1:]):
        # Alternating flutes read as hammered roofing even under the Web material.
        vertices=[(x+r*neck*cos(i*2*pi/sides),y+r*neck*sin(i*2*pi/sides),z0+z*spire)
                  for i in range(sides)]
        vertices += [(x+r2*neck*cos(i*2*pi/sides),y+r2*neck*sin(i*2*pi/sides),z0+z2*spire)
                     for i in range(sides)]
        for i in range(sides):
            nxt=(i+1)%sides
            mesh("Telhado | gomos",vertices,[(i,nxt,nxt+sides,i+sides)],
                 ("ouro","aresta","ouro","ouro")[i%4])
    ring("Agulha | base",x,y,z0+spire-.04,neck*.17,neck*.10,.15,"ouro",sides)
    beam("Agulha | remate",(x,y,z0+spire),(x,y,z0+spire+.23),.043,.043,"ouro")


def gable(name, x, front, width, bottom, eave, peak, depth, roof_color):
    w=width/2
    profile=[(x-w,front,bottom),(x+w,front,bottom),(x+w,front,eave),
             (x,front,peak),(x-w,front,eave)]
    solid(name,profile,(0,depth,0),"imperial")
    for side in [-1,1]:
        u=x+side*w
        beam(name+" | encontro",(u,front-.06,eave),(x,front-.06,peak),.13,.13,"ouro")
        solid(name+" | água do telhado",[(u,front-.10,eave),(x,front-.10,peak),
              (x,front+depth+.11,peak),(u,front+depth+.11,eave)],(0,0,.075),roof_color)


def imperial(lod):
    stone="imperial"
    box("Embasamento",(0,0,.19),(8.50,6.45,.38),"calcario",.08)
    box("Cantaria | soclo",(0,-.07,.39),(8.23,6.06,.18),stone,.035)
    box("Pátio",(0,-.17,.50),(6.6,4.9,.16),"calcario")
    box("Paço inferior",(0,.26,1.80),(6.24,4.74,2.75),stone,.05)
    box("Paço superior",(0,.66,3.30),(4.56,3.76,2.39),stone,.05)
    box("Coroa da nave",(0,.68,4.47),(3.79,3.23,.23),"calcario",.04)
    gable("Portal",0,-3.0,2.54,.42,3.14,4.24,1.00,"ouro")
    gable("Átrio axial",0,-1.36,3.38,2.09,4.22,5.24,1.55,"ouro")
    lancet("Portão",0,-3.05,.52,1.22,1.75,depth=.09,infill="carvalho")
    lancet("Janela sobre o portal",0,-3.045,2.49,.66,.92,depth=.035)
    for i in range(4):
        box("Escadaria",(0,-3.14-i*.175,.29-i*.036),(1.86+i*.12,.24,.46-i*.09),"calcario",.013)
    for side in [-1,1]:
        for y in [.39,1.44,2.12]:
            x_upper=side*2.29
            box("Paço alto | moldura",(x_upper,y,3.69),(.12,.50,1.10),"ouro")
            box("Paço alto | recesso",(x_upper+side*.078,y,3.70),(.042,.37,.94),"ardosia fria")
            box("Paço alto | peitoril",(x_upper+side*.09,y,3.13),(.32,.57,.085),"calcario")
        for z in [3.08,4.42]:
            box("Paço alto | cornija",(side*2.29,.68,z),(.21,3.65,.14),"calcario")
            box("Paço alto | filete",(side*2.407,.68,z+.075),(.043,3.65,.039),"ouro")
        if lod<2:
            for x0 in [1.37,1.96]:
                lancet("Paço alto | janelas",x0*side,-1.228,3.15,.40,.86,depth=.023)
            for y in [-.92,.20,1.29,2.39]:
                x_outer=side*3.122
                box("Contrafortes | base",(x_outer,y,.74),(.32,.26,.43),"calcario",.018)
                beam("Contrafortes | fuste",(x_outer,y,.91),(x_outer,y,2.70),.19,.23,"imperial")
        x=side*3.42
        turret(x,-2.09,.69,2.50,1.19,lod)
        turret(x,2.30,.68,3.16,1.28,lod)
        turret(side*2.19,-1.78,.49,3.08,1.13,lod)
        turret(side*1.43,1.24,.58,4.68,1.33,lod)
        for z in [.67,2.67,3.18]:
            box("Frisos da ala",(side*2.25,-2.13,z),(2.03,.19,.078),"ouro",.014)
        if lod<2:
            for window in [1.52,2.21,2.85]:
                lancet("Ala | janelas",side*window,-2.155,1.00,.35,1.14,depth=.036)
            for z in [-.64,.56,1.72]:
                box("Ala lateral | moldura",(side*3.15,z,1.73),(.11,.44,.94),"ouro")
                box("Ala lateral | nicho",(side*3.216,z,1.74),(.035,.35,.81),"ardosia fria")
        for post in [1.30,1.68]:
            beam("Portal | feixe",(post*side,-3.11,.50),(post*side,-3.11,3.22),.138,.157,stone)
            box("Portal | capitel",(post*side,-3.12,2.43),(.22,.28,.11),"ouro")
    # A raised, octagonal center gives the keep the original's vertical silhouette.
    ring("Torre-mestra | pedestal",0,.67,4.48,1.15,1.09,.26,"calcario",8)
    ring("Torre-mestra | tambor",0,.67,4.73,1.02,.94,1.12,"imperial",8)
    ring("Torre-mestra | cornija",0,.67,5.81,1.00,1.00,.16,"ouro",8)
    for side in [-1,1]:
        if lod < 2:
            lancet("Torre-mestra | galeria",side*.52,-.18,4.91,.28,.67,depth=.041)
            box("Torre-mestra | montante",(side*.70,-.23,5.23),(.10,.13,.88),"ouro")
    turret(0,.65,.80,6.51,1.75,lod,main=True)
    if lod < 2:
        for index in range(14 if lod==0 else 8):
            x=(index-(6.5 if lod==0 else 3.5))*(.39 if lod==0 else .70)
            box("Ameias da ala",(x,-2.11,3.27),(.18,.18,.18),stone)
        for index in range(7):
            z=-1.41+index*.54
            for side in [-1,1]:
                box("Ameias laterais",(side*3.12,z,3.26),(.18,.19,.18),stone)
        for side in [-1,1]:
            parts.planter(side*.98,-3.03,.47)
