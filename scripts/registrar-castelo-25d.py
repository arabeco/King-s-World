"""Register painted castle sprites against one foundation and ground pivot."""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 768
FOUNDATION = ((96, 588), (384, 732), (672, 588))
PIVOT = (384, 588)
APEX_Y = 34

# Lower edge of the stone slab, measured in each quadrant. The stairs are excluded.
STUDY_03 = (
    ((74, 472), (339, 598), (542, 493)),
    ((84, 494), (290, 598), (555, 470)),
    ((80, 431), (337, 558), (541, 453)),
    ((87, 458), (291, 560), (548, 428)),
)
TURN_QUADRANTS = (1, 2, 3, 0)


def normalize(sprite, reference, apex_y):
    source_x, source_y = np.array(reference).T
    target_x, target_y = np.array(FOUNDATION).T
    alpha = np.asarray(sprite.getchannel("A"))
    opaque_y, opaque_x = np.where(alpha >= 128)
    highest = int(opaque_y.min())
    apex_x = float(np.median(opaque_x[opaque_y < highest + 6]))
    apex_target_x = np.interp(apex_x, source_x, target_x)
    apex_base = np.interp(apex_x, source_x, source_y)
    target_base = np.interp(apex_target_x, target_x, target_y)
    vertical_scale = (target_base - apex_y) / (apex_base - highest)

    # Keep vertical architectural lines vertical and meet both foundation edges at 2:1.
    # Apply a separate horizontal scale to each visible side of the foundation.
    points = []
    for start, end, i in ((0, PIVOT[0], 0), (PIVOT[0], SIZE, 1)):
        def source_at(x, y):
            k = (x-target_x[i]) / (target_x[i+1]-target_x[i])
            source_column = source_x[i] + k*(source_x[i+1]-source_x[i])
            base = source_y[i] + k*(source_y[i+1]-source_y[i])
            projected_base = target_y[i] + k*(target_y[i+1]-target_y[i])
            return source_column, base+(y-projected_base)/vertical_scale

        quad = [source_at(x, y) for x, y in ((start, 0), (start, SIZE), (end, SIZE), (end, 0))]
        points.append(((start, 0, end, SIZE), tuple(value for pair in quad for value in pair)))
    output = sprite.transform((SIZE, SIZE), Image.Transform.MESH, points, Image.Resampling.BICUBIC)
    edges = np.asarray(output.getchannel("A"))
    assert not any(side.max() >= 128 for side in (edges[0], edges[-1], edges[:, 0], edges[:, -1]))
    return output, round(vertical_scale, 3)


def normalize_blender(source, output, settings):
    guide = json.loads((source/"marcos.json").read_text(encoding="utf-8"))
    images = [Image.open(source/f"guia-{turn}.png").convert("RGBA") for turn in range(4)]
    bounds = [image.getchannel("A").point(lambda value: 255 if value >= 128 else 0).getbbox()
              for image in images]
    target_width = settings.get("targetWidth",576)
    scale = target_width / max(right-left for left,_,right,_ in bounds)
    tier = settings.get("tier","imperial")
    kind = settings.get("kind","citadel")
    occupied_lots = settings.get("occupiedLots",[5,5])
    name = settings.get("landmark",guide["landmarks"][0]["name"])
    px,py = guide["pivot"]
    transform = (1/scale,0,px-PIVOT[0]/scale,0,1/scale,py-PIVOT[1]/scale)
    projected = [[round(PIVOT[0]+(x-px)*scale,3),round(PIVOT[1]+(y-py)*scale,3)]
                 for x,y in guide["landmarks"][0]["views"]]
    views = []
    observed = []
    for turn,image in enumerate(images):
        sprite = image.transform((SIZE,SIZE),Image.Transform.AFFINE,transform,Image.Resampling.BICUBIC)
        opaque = sprite.getchannel("A").point(lambda value:255 if value >= 128 else 0).getbbox()
        if opaque[0] == 0 or opaque[1] == 0 or opaque[2] == SIZE or opaque[3] == SIZE:
            raise ValueError(f"O giro {turn} ultrapassa o recorte comum.")
        path = output/f"{tier}-{turn}.webp"
        sprite.save(path,quality=92,method=4)
        alpha = np.asarray(sprite.getchannel("A"))
        apex = [float(np.median(np.where(alpha[opaque[1]:opaque[1]+4] >= 128)[1])), opaque[1]]
        observed.append(apex)
        views.append({"turn":turn,"opaqueBounds":opaque,"bytes":path.stat().st_size,
                      "apexRasterDifference":round(float(np.linalg.norm(np.array(apex)-projected[turn])),2)})
    return {
        "kind":kind,"tier":tier,"pivot":PIVOT,"occupiedLots":occupied_lots,"views":views,
        "widthInLots": settings.get("widthInLots",310/(.75*36*np.sqrt(2))),
        "reference":guide["reference"],
        "landmarks":[{"name":name,"views":observed if settings.get("verifyRasterApex",kind=="citadel") else projected}],
        "projectedApex":projected,
        "rasterApexMeasured":settings.get("verifyRasterApex",kind=="citadel"),
    }


def register_painted_atlas(atlas, output, settings):
    """Register measured ground corners without changing architectural proportions."""
    width, height = atlas.size
    if min(width, height) < 2:
        raise ValueError("A prancha precisa conter quatro quadrantes.")
    lot_width, lot_depth = settings["occupiedLots"]
    width_in_lots = settings["widthInLots"]
    if min(lot_width, lot_depth, width_in_lots) <= 0:
        raise ValueError("A implantação e a escala precisam ser positivas.")
    # Canvas sprites scale to widthInLots × 36√2. The map axes are 36 × 18.
    canvas_pixels_per_sprite_pixel = width_in_lots * 36 * np.sqrt(2) / SIZE
    raster_units = 36 / canvas_pixels_per_sprite_pixel
    quadrants = settings["quadrants"]
    if sorted(quadrants) != list(range(4)):
        raise ValueError("Associe cada quadrante a exatamente um giro.")
    observations = np.asarray(settings["foundations"], dtype=float)
    if observations.shape != (4, 3, 2) or not np.isfinite(observations).all():
        raise ValueError("Marque três cantos visíveis da fundação por quadrante.")
    tile_width, tile_height = width // 2, height // 2
    views = []
    for turn, quadrant in enumerate(quadrants):
        x, y = (quadrant % 2)*tile_width, (quadrant // 2)*tile_height
        right = width if x else tile_width
        bottom = height if y else tile_height
        image = atlas.crop((x, y, right, bottom))
        source = observations[quadrant]
        if (source < 0).any() or (source >= image.size).any():
            raise ValueError("Use coordenadas locais de cada quadrante.")
        original = image.getchannel("A").point(lambda value:255 if value >= 128 else 0).getbbox()
        at_source_edge = original is None or 0 in original[:2] or original[2] == image.width or original[3] == image.height
        if not source[0,0] < source[1,0] < source[2,0] or source[1,1] <= max(source[0,1],source[2,1]):
            raise ValueError("Marque os cantos esquerdo, dianteiro e direito, nessa ordem.")
        w, d = (lot_depth,lot_width) if turn%2 else (lot_width,lot_depth)
        a, b = w/2,d/2
        target = np.array(((-a-b,(-a+b)/2),(a-b,(a+b)/2),(a+b,(a-b)/2)))*raster_units + PIVOT
        source_centered = source-source.mean(axis=0)
        scale = float(np.sum(source_centered*(target-target.mean(axis=0)))/np.sum(source_centered**2))
        if scale <= 0:
            raise ValueError(f"Escala incoerente no giro {turn}.")
        offset = target.mean(axis=0) - source.mean(axis=0)*scale
        errors = np.linalg.norm(source*scale+offset-target,axis=1)*canvas_pixels_per_sprite_pixel
        transform = (1/scale,0,-offset[0]/scale,0,1/scale,-offset[1]/scale)
        sprite = image.transform((SIZE,SIZE), Image.Transform.AFFINE, transform, Image.Resampling.BICUBIC)
        opaque = sprite.getchannel("A").point(lambda value:255 if value >= 128 else 0).getbbox()
        clipped = opaque is None or 0 in opaque or SIZE in opaque
        path = output / f'{settings["tier"]}-{turn}.webp'
        sprite.save(path,quality=92,method=4)
        views.append({"turn":turn,"sourceQuadrant":quadrant,"sourceFoundation":source.tolist(),
                      "opaqueBounds":opaque,"bytes":path.stat().st_size,"clipped":clipped,"atSourceEdge":at_source_edge,
                      "maxFoundationErrorAt100Zoom":round(float(errors.max()),2)})
    return {"kind":settings["kind"],"tier":settings["tier"],"pivot":PIVOT,
            "occupiedLots":settings["occupiedLots"],"widthInLots":width_in_lots,
            "foundationWithinTwoPixels":all(not view["clipped"] and not view["atSourceEdge"] and view["maxFoundationErrorAt100Zoom"]<=2
                                            for view in views),
            "views":views}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("atlas", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--calibracao", type=Path)
    parser.add_argument("--exigir-fundacao", action="store_true",help="Recusa pranchas pintadas fora da tolerância.")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    calibration = json.loads(args.calibracao.read_text(encoding="utf-8")) if args.calibracao else {}
    if args.exigir_fundacao and (args.atlas.is_dir() or calibration.get("mode") != "painted"):
        parser.error("--exigir-fundacao precisa de uma prancha pintada.")
    if args.atlas.is_dir():
        summary = normalize_blender(args.atlas,args.output,calibration)
        (args.output/"registro.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print(json.dumps(summary,ensure_ascii=False))
        return
    tier = calibration.get("tier", "imperial")
    apex = calibration.get("apexY", APEX_Y)
    references = calibration.get("foundations", STUDY_03)
    quadrants = calibration.get("quadrants", TURN_QUADRANTS)
    atlas = Image.open(args.atlas).convert("RGBA")
    if calibration.get("mode") == "painted":
        summary = register_painted_atlas(atlas,args.output,calibration)
        (args.output/"registro.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print(json.dumps(summary,ensure_ascii=False))
        if args.exigir_fundacao and not summary["foundationWithinTwoPixels"]:
            raise SystemExit("Prancha recusada: confira recorte e projeção no registro.")
        return
    if atlas.size != (1254, 1254):
        raise ValueError("As coordenadas de calibração esperam uma prancha de 1254 × 1254.")
    views = []
    for turn, quadrant in enumerate(quadrants):
        reference = references[quadrant]
        x, y = (quadrant % 2)*627, (quadrant // 2)*627
        apex_y = apex[turn] if isinstance(apex, list) else apex
        view, vertical_scale = normalize(atlas.crop((x, y, x+627, y+627)), reference, apex_y)
        path = args.output / f"{tier}-{turn}.webp"
        view.save(path, quality=92, method=4)
        alpha = np.asarray(view.getchannel("A"))
        opaque = view.getchannel("A").point(lambda value: 255 if value >= 128 else 0).getbbox()
        views.append({
            "turn":turn, "sourceQuadrant":quadrant, "sourceFoundation":reference, "opaqueBounds":opaque,
            "apexY":opaque[1], "frontY":int(np.where(alpha[:, PIVOT[0]] >= 128)[0][-1]),
            "apexX":int(np.median(np.where(alpha[opaque[1]:opaque[1]+5] >= 128)[1])),
            "verticalScale":vertical_scale, "bytes":path.stat().st_size,
        })
    summary = {"tier":tier,"pivot":PIVOT,"projectedFoundation":FOUNDATION,"occupiedLots":[5,5],"views":views,
               "foundationWithinFourPixels":all(abs(view["frontY"]-FOUNDATION[1][1]) <= 4 for view in views)}
    (args.output / "registro.json").write_text(json.dumps(summary, indent=2)+"\n", encoding="utf-8")
    print(json.dumps(summary))
    if not calibration and not summary["foundationWithinFourPixels"]:
        raise ValueError("A fundação calibrada divergiu em mais de quatro pixels.")


if __name__ == "__main__":
    main()
