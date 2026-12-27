import os
import random
from pathlib import Path
from math import cos, sin, tau, sqrt
from PIL import Image, ImageEnhance, ImageDraw, ImageChops

temp = Path(os.environ["TEMP"])
albedo = Image.open(temp / "remanso-leaves_diff.png").convert("RGBA")
alpha = Image.open(temp / "remanso-leaves_alpha.png").convert("L")
# Lift the leaf colors before compositing so the shaded canopy keeps its midtones.
red, green, blue = albedo.convert("RGB").split()
lift = lambda channel, peak: channel.point(lambda value: min(255, round((value / 255) ** 0.66 * peak + 9)))
albedo = Image.merge("RGBA", (lift(red, 239), lift(green, 245), lift(blue, 205), alpha))
leaves=[]
for bounds in [(248, 287, 358, 369), (74, 328, 207, 414), (573, 156, 680, 246), (731, 362, 865, 448)]:
    leaf=albedo.crop(bounds)
    feather=Image.new("L", leaf.size)
    ImageDraw.Draw(feather).ellipse((0,0,leaf.width-1,leaf.height-1),fill=255)
    leaf.putalpha(ImageChops.multiply(leaf.getchannel("A"),feather))
    leaves.append(leaf)
out=Image.new("RGBA",(256,256),(54,78,41,0))
rng=random.Random(66)
for _ in range(106):
    angle=rng.random()*tau
    distance=sqrt(rng.random())*101
    x=128+cos(angle)*distance
    y=130+sin(angle)*distance*.87
    leaf=rng.choice(leaves)
    width=rng.randint(22,49)
    leaf=leaf.resize((width, round(width*leaf.height/leaf.width)), Image.Resampling.LANCZOS)
    mask=leaf.getchannel("A")
    shade=ImageEnhance.Brightness(leaf).enhance(rng.uniform(.82,1.18))
    shade.putalpha(mask)
    shade=shade.rotate(rng.uniform(0,360),expand=True,resample=Image.Resampling.BICUBIC)
    out.alpha_composite(shade,(round(x-shade.width/2),round(y-shade.height/2)))
out.save("materials/remanso-folhagem.png",optimize=True)
