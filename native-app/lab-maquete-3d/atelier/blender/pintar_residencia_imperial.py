"""Draw an original architectural atlas with repeatable surface and ornament panels."""
import argparse
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw

SIZE = 256
COLORS = [(180,166,143),(169,155,133),(63,80,105),(171,148,110),
          (97,59,36),(78,70,60),(149,98,38),(105,121,71),
          (98,109,126),(174,163,147),(192,171,126),(146,57,48)]
rng = Random(710)
atlas = Image.new("RGB", (SIZE * 4, SIZE * 3))


def tone(color, delta):
    return tuple(max(0,min(255,int(value + delta))) for value in color)


def masonry(draw, color, horizontal):
    wall = 30 if horizontal else 64
    step = 65 if horizontal else 120
    for row,y in enumerate(range(0,256,wall)):
        for i,x in enumerate(range(-step,256,step)):
            x += step//2 if row%2 else 0
            fill = tone(color, rng.randint(-12,17))
            draw.rectangle((x+1,y+1,x+step-1,y+wall-2),fill=fill)
            draw.line((x+2,y+2,x+step-2,y+2),fill=tone(fill,15),width=2)
            draw.line((x+2,y+wall-2,x+step-1,y+wall-2),fill=tone(fill,-25))
            for _ in range(20):
                left = x + rng.randrange(3,step-3)
                top = y + rng.randrange(4,wall-3)
                draw.line((left,top,min(x+step-2,left+rng.randint(3,18)),top),
                          fill=tone(fill,rng.choice([-8,-5,7,10])))


def slate(draw,color):
    for row,y in enumerate(range(-24,256,29)):
        for x in range(-60,256,42):
            x += 21 if row%2 else 0
            base=tone(color,rng.randint(-13,14))
            draw.rounded_rectangle((x+1,y+1,x+41,y+28), radius=4, fill=base)
            draw.line((x+3,y+26,x+38,y+26),fill=tone(base,-22),width=3)
            draw.line((x+3,y+22,x+36,y+22),fill=tone(base,20),width=2)
            for _ in range(9):
                dx,dy=rng.randint(3,32),rng.randint(3,18)
                draw.line((x+dx,y+dy,x+dx+rng.randint(2,6),y+dy+1),fill=tone(base,rng.choice([-8,14])))


def trim(draw, color):
    for y in range(256):
        bands = [(-22,17),(16,14),(-8,19),(22,23),(-33,12),(4,86),(-24,12),(22,20),(-15,18),(14,70)]
        ends=0
        for brightness,length in bands:
            ends+=length
            if y<ends: break
        draw.line((0,y,255,y),fill=tone(color,brightness))
    for x in range(-16,256,32):
        draw.polygon([(x,100),(x+12,116),(x,138),(x-12,116)],fill=tone(color,-28))
        draw.line([(x-10,115),(x,103),(x+10,115)],fill=tone(color,35),width=2)
        draw.ellipse((x-4,114,x+4,123),fill=tone(color,26))
        draw.line((x+15,154,x+15,175),fill=tone(color,22),width=2)


def boards(draw,color):
    for x in range(0,256,43):
        fill=tone(color,rng.randint(-11,14))
        draw.rectangle((x+1,0,x+41,255),fill=fill)
        draw.line((x+2,0,x+2,255),fill=tone(fill,23))
        for _ in range(58):
            x1=x+rng.randrange(3,38)
            y=rng.randrange(256)
            draw.line((x1,y,x1+rng.randrange(-2,3),y+rng.randrange(8,56)),fill=tone(fill,rng.choice([-12,8,18])))


def glass(draw,color):
    draw.rectangle((0,0,255,255),fill=tone(color,-21))
    for row in range(4):
        for col in range(3):
            x,y=col*85,row*64
            fill=rng.choice([(89,104,104),(133,108,66),(64,78,74),(170,132,72)])
            draw.rectangle((x+4,y+4,x+81,y+59),fill=fill)
            draw.polygon([(x+8,y+6),(x+43,y+6),(x+10,y+48)],fill=tone(fill,15))
            draw.line((x+4,y+59,x+80,y+59),fill=tone(fill,-28),width=4)


def strokes(draw,color):
    for _ in range(370):
        x,y=rng.randrange(256),rng.randrange(256)
        draw.line((x,y,x+rng.randint(1,11),y+rng.randint(-2,2)),fill=tone(color,rng.randint(-22,22)))


painters=[lambda d,c:masonry(d,c,False),lambda d,c:masonry(d,c,True),slate,trim,
          boards,glass,trim,strokes,slate,strokes,trim,strokes]
for i,(color,paint) in enumerate(zip(COLORS,painters)):
    panel=Image.new("RGB",(256,256),tone(color,-25))
    paint(ImageDraw.Draw(panel),color)
    atlas.paste(panel,((i%4)*SIZE,(i//4)*SIZE))

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("output",type=Path)
args=parser.parse_args()
args.output.parent.mkdir(parents=True,exist_ok=True)
atlas.save(args.output)
