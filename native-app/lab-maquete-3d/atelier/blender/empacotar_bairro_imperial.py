"""Pack the four generated district materials for the Godot art proof."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2]
source = Image.open(root / "atelier/blender/bairro-imperial-materiais.png").convert("RGB")
atlas = Image.open(root / "architecture/cidade/residencia-imperial-atlas-gerado.webp").convert("RGB")
for index, name in enumerate(("pavimento", "margem", "folhas", "ceramica")):
    w,h=source.width//2,source.height//2
    x,y=w*(index%2),h*(index//2)
    tile=source.crop((x+4,y+4,x+w-4,y+h-4))
    if index==3:
        tile=tile.resize((256,256),Image.Resampling.LANCZOS)
        for col,row in [(2,0),(0,2)]:
            atlas.paste(tile,(256*col,256*row))
        atlas.save(root/"architecture/cidade/bairro-imperial-atlas.webp",quality=89,method=6)
    else:
        tile.resize((512,384),Image.Resampling.LANCZOS).save(
            root/f"materials/bairro-{name}.webp",quality=89,method=6)
