"""Prepare a common backdrop and sprite atlas for the rendering comparison."""
from pathlib import Path
import json
import math
import random

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "native-app/prototype/art"
OUT = ROOT / "native-app/lab-vila"
LIBRARY=OUT/"arte"
W, H = 1440, 900
rng = random.Random(1824)
river = [[1240, -110], [1190, 35], [1090, 161], [970, 235], [920, 342],
         [954, 456], [1050, 566], [1072, 662], [970, 768], [839, 829], [747, 935]]
for_bank = [tuple(p) for p in river]

def curve(points):
    points = [points[0], *points, points[-1]]
    output = []
    for a, b, c, d in zip(points, points[1:], points[2:], points[3:]):
        for j in range(18):
            t = j / 18
            output.append(tuple(.5 * (2*y + (-x+z)*t + (2*x-5*y+4*z-w)*t*t +
                                     (-x+3*y-3*z+w)*t*t*t) for x,y,z,w in zip(a,b,c,d)))
    return output + [points[-1]]

def tile(path, width, height, size):
    source = Image.open(ART / path).convert("RGB").resize((size, size))
    result = Image.new("RGB", (width, height))
    for j, y in enumerate(range(0,height,size)):
        for i, x in enumerate(range(0,width,size)):
            result.paste(source.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if (i+j)%2 else source,(x,y))
    return result

def mask(sz, points, width):
    image=Image.new("L",sz)
    draw=ImageDraw.Draw(image)
    draw.line(points,fill=255,width=width,joint="curve")
    for x,y in points[::5]:
        draw.ellipse((x-width/2,y-width/2,x+width/2,y+width/2),fill=255)
    return image

size=(W,H)
grass=tile("environment/env-grass.webp",W,H,360)
soil=tile("environment/env-soil.webp",W,H,290)
ground=ImageEnhance.Color(grass).enhance(.84)
spots=Image.new("RGBA",size)
d=ImageDraw.Draw(spots)
for box,color in [((-280,-150,976,624),(255,206,103,133)),((580,365,1580,1120),(10,67,71,133)),
                  ((317,135,851,770),(231,181,107,121)),((-150,540,503,1230),(16,60,35,136))]:
    d.ellipse(box,fill=color)
ground=Image.alpha_composite(ground.convert("RGBA"),spots.filter(ImageFilter.GaussianBlur(125))).convert("RGB")
greens=ImageEnhance.Color(grass).enhance(.94)
moss=Image.new("L",size)
md=ImageDraw.Draw(moss)
for box,opacity in [((80,260,395,652),174),((689,440,967,804),168),((1040,199,1450,861),182),
                    ((268,540,684,931),123),((218,29,920,331),113)]:
    md.ellipse(box,fill=opacity)
ground.paste(greens,mask=moss.filter(ImageFilter.GaussianBlur(50)))
patch=Image.new("L",size)
painter=ImageDraw.Draw(patch)
for b,a in [((401,237,797,726),75),((140,307,406,573),44),((745,483,874,655),52),((353,502,605,827),76)]:
    painter.ellipse(b,fill=a)
ground.paste(soil,mask=patch.filter(ImageFilter.GaussianBlur(48)))
if (LIBRARY/"terreno.jpg").exists():
    painted=Image.open(LIBRARY/"terreno.jpg").convert("RGB").resize(size,Image.Resampling.LANCZOS)
    ground=Image.blend(ground,painted,.79)
bank_curve=curve(for_bank)
terrain_rng=random.Random(204)
def ribbon(width, shift=0):
    result=Image.new("L",size)
    d=ImageDraw.Draw(result)
    offsets=[]
    for i,(x,y) in enumerate(bank_curve):
        prev=bank_curve[max(0,i-1)]
        nxt=bank_curve[min(len(bank_curve)-1,i+1)]
        norm=math.hypot(nxt[0]-prev[0],nxt[1]-prev[1]) or 1
        nx,ny=-(nxt[1]-prev[1])/norm,(nxt[0]-prev[0])/norm
        breadth=width/2+10*math.sin(i*.052)+3*math.sin(i*.36)+2*math.cos(i*.81)
        offsets.append(((x+nx*(breadth+shift),y+ny*(breadth+shift)),
                        (x-nx*(breadth-shift),y-ny*(breadth-shift))))
    d.polygon([p[0] for p in offsets]+[p[1] for p in reversed(offsets)],fill=255)
    return result
stone=tile("cozy-stone.webp",W,H,245)
stone=Image.blend(stone,Image.new("RGB",size,"#75654e"),.20)
# Paint a gentle hillside shelf behind the west bank. Its lower lip catches a shadow.
shelf=curve([(102,415),(267,348),(420,322),(545,292),(585,246)])
shadow_band=Image.new("RGBA",size)
shade=ImageDraw.Draw(shadow_band)
shade.line([(x+4,y+10) for x,y in shelf],fill=(29,38,24,92),width=24,joint="curve")
shade.line([(x,y-4) for x,y in shelf],fill=(218,181,103,59),width=8,joint="curve")
ground=Image.alpha_composite(ground.convert("RGBA"),shadow_band.filter(ImageFilter.GaussianBlur(10))).convert("RGB")
ground.paste(ImageEnhance.Brightness(soil).enhance(.72),mask=ribbon(167,-4).filter(ImageFilter.GaussianBlur(5)))
ground.paste(stone,mask=ribbon(151,-8).filter(ImageFilter.GaussianBlur(2)))
water=tile("environment/env-water.webp",W,H,345)
deep=Image.blend(water,Image.new("RGB",size,"#114f57"),.59)
shallows=Image.blend(water,Image.new("RGB",size,"#448b7f"),.50)
ground.paste(shallows,mask=ribbon(125).filter(ImageFilter.GaussianBlur(3)))
ground.paste(deep,mask=ribbon(92).filter(ImageFilter.GaussianBlur(12)))
details=Image.new("RGBA",size)
g=ImageDraw.Draw(details)
for i,(x,y) in enumerate(bank_curve[::2]):
    dx=terrain_rng.randint(-40,40)
    g.line((x+dx,y,x+dx+terrain_rng.randint(4,19),y-1),fill=(179,230,204,terrain_rng.randint(14,81)))
for _ in range(1500):
    x,y=terrain_rng.randrange(W),terrain_rng.randrange(H)
    if any(math.hypot(x-bx,y-by)<78 for bx,by in bank_curve[::6]): continue
    if terrain_rng.random()<.55:
        g.line((x,y,x-1,y-2),fill=(217,193,124,terrain_rng.randrange(28,111)))
    else:
        g.point((x,y),fill=(237,215,147,terrain_rng.randrange(36,121)))
ground=Image.alpha_composite(ground.convert("RGBA"),details).convert("RGB")
ground.save(OUT/"solo.webp",quality=87)

# The same sampled stone material is tiled by the interactive editor.
paving=Image.new("RGB",(256,192),"#71624a")
pd=ImageDraw.Draw(paving)
for row in range(-1,18):
    x=-(row%2)*13-15
    while x<256:
        w=terrain_rng.randint(13,25)
        y=row*12+terrain_rng.randint(-2,2)
        jitter=terrain_rng.randrange(-18,20)
        top=(174+jitter,151+jitter,116+jitter)
        pd.polygon([(x,y+3),(x+3,y),(x+w-4,y),(x+w-1,y+4),(x+w-2,y+10),(x+1,y+11)],fill=top)
        pd.line((x+3,y,x+w-4,y),fill=tuple(min(c+24,255) for c in top))
        pd.line((x+1,y+11,x+w-2,y+10),fill=tuple(c-37 for c in top))
        x+=w+1
paving=Image.blend(paving,ImageEnhance.Color(soil.resize(paving.size)).enhance(.65),.16)
if (LIBRARY/"pavimento.jpg").exists():
    paving=Image.open(LIBRARY/"pavimento.jpg").convert("RGB").resize((256,192),Image.Resampling.LANCZOS)
paving.save(OUT/"piso.webp",quality=87)
paving=paving.resize((128,96),Image.Resampling.LANCZOS)
gravel=Image.new("RGB",size)
for py in range(0,H,paving.height):
    for px in range(0,W,paving.width):gravel.paste(paving,(px,py))

sheets={
    "arquitetura":[("casa",132),("casaAzul",121),("casaVerde",131),("oficina",120)],
    "pedra":[("fonte",78),("ponte",190),("muro",105),("escada",79)],
    "jardim":[("oak",118),("willow",110),("shrub",66),("canteiro",91)],
    "margens":[("rock",57),("pine",40),("junco",39),("orla",61)],
}
atlas=Image.new("RGBA",(1024,1088))
regions={}
for row,(sheet,entries) in enumerate(sheets.items()):
    path=LIBRARY/(sheet+".png")
    original=Image.open(path).convert("RGBA")
    width,height=original.size
    for i,(key,size_on_map) in enumerate(entries):
        left,top=(i%2)*width//2,(i//2)*height//2
        sprite=original.crop((left,top,left+width//2,top+height//2))
        bounds=sprite.getchannel("A").point(lambda alpha:255 if alpha>10 else 0).getbbox()
        if not bounds:
            raise ValueError(f"{sheet}: {key} has no sprite")
        sprite=sprite.crop(bounds)
        sprite.thumbnail((228,230),Image.Resampling.LANCZOS)
        x,y=i*256+12,row*256+12
        atlas.paste(sprite,(x,y))
        regions[key]=[x,y,sprite.width,sprite.height,size_on_map]
shadow=Image.new("RGBA",(120,58))
shadow.putdata([(17,33,23,int(138*max(0,1-((x-59.5)/58)**2-((y-28.5)/27)**2)**1.9))
                for y in range(58) for x in range(120)])
atlas.paste(shadow,(12,1026))
regions["shadow"]=[12,1026,120,58,112]
atlas.save(OUT/"pecas.webp",lossless=True)
objects=[]
def item(kind,x,y,scale=1):
    objects.append({"kind":kind,"x":x,"y":y,"scale":scale})
for kind,x,y,scale in [("casaAzul",564,345,1.1),("casa",467,438,1),("casaVerde",735,445,1.08),
                       ("casaAzul",495,601,.90),("oficina",662,360,.91),("fonte",614,469,1)]:
    item(kind,x,y,scale)
for cx,cy,rx,ry,count in [(323,323,184,120,18),(586,198,190,55,12),(836,205,87,87,9),
                           (405,635,135,124,13),(761,697,105,70,10),(1137,410,118,159,15)]:
    for _ in range(count):
        theta=rng.random()*math.tau
        r=math.sqrt(rng.random())
        x,y=cx+math.cos(theta)*rx*r,cy+math.sin(theta)*ry*r
        if any(math.hypot(x-bx,y-by)<79 for bx,by in bank_curve): continue
        if any(abs(x-p["x"])<55 and abs(y-p["y"])<30 for p in objects[:6]): continue
        item(rng.choices(["oak","pine","shrub"],[.56,.28,.16])[0],round(x),round(y),round(rng.uniform(.61,1.22),2))
for kind,x,y in [("willow",823,375),("willow",857,525),("oak",751,515),("oak",516,552),
                 ("rock",862,415),("rock",877,566),("rock",965,735),("shrub",466,474),
                 ("shrub",533,381),("shrub",729,475),("shrub",702,542),("shrub",695,389),("rock",886,321),("rock",876,331),("shrub",878,350),("rock",895,465),("rock",887,479),("shrub",891,485),("rock",917,569)]:
    item(kind,x,y)
for index in range(18,len(bank_curve)-6,11):
    x,y=bank_curve[index]
    before,after=bank_curve[index-1],bank_curve[index+1]
    dx,dy=after[0]-before[0],after[1]-before[1]
    length=math.hypot(dx,dy)
    side=1 if index%3 else -1
    span=side*(72+6*math.sin(index*.2))
    item("junco" if index%4 else "orla",round(x-dy*span/length),round(y+dx*span/length),
         round(.65+rng.random()*.38,2))
roads=[[[475,642],[526,567],[565,510],[614,469],[674,443],[741,458],[821,490],[859,481]],
       [[418,470],[500,478],[551,493],[622,477],[635,438],[643,381],[679,337]]]
for road in roads:
    points=curve(list(map(tuple,road)))
    ground.paste(Image.new("RGB",size,"#594d38"),mask=mask(size,points,35).filter(ImageFilter.GaussianBlur(4)))
    ground.paste(gravel,mask=mask(size,points,28).filter(ImageFilter.GaussianBlur(2)))
plaza=Image.new("L",size)
ImageDraw.Draw(plaza).ellipse((563,442,670,504),fill=220)
ground.paste(gravel,mask=plaza.filter(ImageFilter.GaussianBlur(6)))
ground.save(OUT / "vale.webp",quality=86)
out=OUT/"cena.json"
out.write_text(json.dumps({"width":W,"height":H,"river":river,"regions":regions,"objects":objects,"roads":roads},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
