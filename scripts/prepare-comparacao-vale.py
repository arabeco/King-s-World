from pathlib import Path
import json
from PIL import Image

root=Path(__file__).resolve().parents[1]
lab=root/"native-app/lab-vila"
assets=root/"native-app/prototype/art"
sources={
    "casa":"house-prosperous-0.webp",
    "casaAzul":"house-luxury-noble-1.webp",
    "oficina":"stall.webp",
    "fonte":"fountain.webp",
    "ponte":"stone-bridge.webp",
}
regions=json.loads((lab/"cena.json").read_text(encoding="utf-8"))["regions"]
atlas=Image.open(lab/"pecas.webp").convert("RGBA")
for kind,file in sources.items():
    x,y,_,_,width=regions[kind]
    sprite=Image.open(assets/file).convert("RGBA")
    sprite=sprite.crop(sprite.getchannel("A").getbbox())
    sprite.thumbnail((228,230),Image.Resampling.LANCZOS)
    atlas.paste((0,0,0,0),(x,y,x+228,y+230))
    atlas.paste(sprite,(x,y))
    regions[kind]=[x,y,sprite.width,sprite.height,width]
atlas.save(lab/"pecas-vale.webp",lossless=True)
(lab/"regioes-vale.json").write_text(json.dumps(regions,indent=2)+"\n",encoding="utf-8")
