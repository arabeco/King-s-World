"""Pack the source ground and canopy sheets for the separate environment proof."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2]
materials = root / "materials"
source = Image.open(root / "atelier/blender/bairro-imperial-materiais.png").convert("RGB")
w,h=source.size
source.crop((w//2+3,3,w-4,h//2-4)).resize((768,384),Image.Resampling.LANCZOS).save(
    materials/"cais-solo.webp",quality=91,method=6)
leaves=Image.open(root/"atelier/blender/cais-copas-originais.png").convert("RGBA")
assert leaves.getchannel("A").getextrema()[0]==0
atlas=Image.new("RGBA",(1080,360))
for species in range(3):
    piece=leaves.crop((species*leaves.width//3,0,(species+1)*leaves.width//3,leaves.height))
    piece=piece.crop(piece.getchannel("A").getbbox())
    piece.thumbnail((338,326),Image.Resampling.LANCZOS)
    atlas.paste(piece,(species*360+(360-piece.width)//2,(360-piece.height)//2))
atlas.save(materials/"cais-copas.webp",quality=89,method=6)
