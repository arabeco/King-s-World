"""Crop each approved source grid using its manifest. Never repaint portrait pixels."""
from pathlib import Path
import json
from PIL import Image
root=Path(__file__).resolve().parents[1]
folder=root/"public/images/pessoas"
manifest=json.loads((folder/"catalogo.json").read_text("utf8"))
atlases={}
for item in manifest:
    source=item.get("atlas","elenco-atlas-v1.png")
    if source not in atlases:
        atlases[source]=Image.open(folder/source).convert("RGB")
    atlas=atlases[source]
    columns,rows=item.get("columns",5),item.get("rows",4)
    i=item["cell"]-1
    x,y=i%columns,i//columns
    assert 0<=i<columns*rows
    box=(round(x*atlas.width/columns),round(y*atlas.height/rows),round((x+1)*atlas.width/columns),round((y+1)*atlas.height/rows))
    atlas.crop(box).save(folder/(item["id"]+".webp"),quality=92,method=6)
print(f"PASS {len(manifest)} portraits cropped from {len(atlases)} atlases")
