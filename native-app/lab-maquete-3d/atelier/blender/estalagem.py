"""Estalagem do Remanso. The street gallery and long roof define its silhouette."""
import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import casa_azul as parts
from casa_azul import beam, box, mesh, roof, seated_window, solid, stone_wall

DETAILS = {
    "mestre": parts.Detail("mestre", 1, 5, 7, 3, 12),
    "proximo": parts.Detail("proximo", .64, 3, 4, 1, 8),
    "medio": parts.Detail("medio", .52, 3, 3, 0, 5),
    "distante": parts.Detail("distante", .28, 2, 2, 0, 2),
}
TERRACOTTA = ((148, 71, 47), (161, 83, 51), (175, 101, 62), (115, 55, 40))


def facade_arch(center, radius, y, spring, base, depth, material, name):
    rim = [(center - radius, y, base), (center + radius, y, base)]
    rim.extend((center + radius * cos(a * pi / 8), y, spring + radius * sin(a * pi / 8))
               for a in range(9))
    solid(name, rim, (0, depth, 0), material)


def entrance_gallery():
    box("Galeria | embasamento", (-.56, -1.96, .15), (4.98, 1.03, .30), "pedra", .035)
    for index in range(3):
        box("Galeria | degraus", (-.55, -2.54 - .19 * index, .089 - .027 * index),
            (2.95, .24, .178 - .054 * index), "calcario")
    for x in [-2.81, -1.31, .20, 1.69]:
        beam("Galeria | esteios", (x, -2.38, .30), (x, -2.38, 1.79), .14, .16, "carvalho")
        box("Galeria | sapatas", (x, -2.38, .37), (.24, .26, .15), "pedra", .018)
    beam("Galeria | verga", (-3, -2.38, 1.80), (1.88, -2.38, 1.80), .15, .17, "nogueira")
    for x in [-2.06, -.55, .95]:
        facade_arch(x, .51, -1.54, 1.13, .30, .06, "nogueira", "Fachada | vãos")
        if x == -.55:
            parts.door(x, -1.64, .30, .74, 1.36)
        else:
            seated_window("Fachada | janelas do salão", x, -1.61, .62, .77, .90, True)
    for panel in range(14):
        x = -3.03 + panel * .353
        shade = "reboco" if panel % 2 else "cobre"
        mesh("Galeria | lona listrada",
             [(x, -1.47, 2.19), (x + .353, -1.47, 2.19),
              (x + .353, -2.54, 1.82), (x, -2.54, 1.82)],
             [(3, 2, 1, 0)], shade)
        box("Galeria | barra da lona", (x + .1765, -2.55, 1.76), (.350, .053, .12), shade)
    beam("Letreiro | suporte", (-2.77, -2.05, 2.12), (-2.77, -2.85, 2.12), .075, .073, "nogueira")
    box("Letreiro | madeira", (-2.77, -2.77, 1.91), (.43, .078, .36), "nogueira", .029)
    box("Letreiro | placa", (-2.77, -2.817, 1.91), (.33, .025, .24), "cobre", .018)


def end_gable(x, eave, rise, across, depth):
    curve = []
    for i in range(9):
        t = 1 - abs(i / 4 - 1)
        curve.append((x, across - depth + 2 * depth * i / 8, eave + rise * (.30 * t + .70 * t**1.68)))
    solid("Empenas | reboco", curve, (-.10 if x > 0 else .10, 0, 0), "reboco")
    beam("Empenas | montante", (x, across, eave), (x, across, eave + rise - .08), .13, .12, "carvalho")


def district_mass():
    box("Salão",(-.35,.22,1.72),(5.29,3.39,2.72),"reboco")
    box("Fundação",(-.35,.22,.24),(5.37,3.45,.48),"pedra")
    parts.mass_roof("Cobertura",.22,-.35,5.93,1.91,3.00,1.63)
    box("Cozinha",(2.45,.88,1.04),(1.82,2.13,2.08),"pedra")
    parts.mass_roof("Cozinha",.89,2.47,2.13,1.23,1.96,1.13)
    box("Chaminé",(2.57,.92,3.08),(.48,.52,1.32),"pedra")
    box("Galeria",(-.56,-1.96,.15),(4.98,1.03,.30),"pedra")
    for x in [-2.81,-1.31,.20,1.69]:
        beam("Pilares",(x,-2.38,.3),(x,-2.38,1.79),.14,.16,"nogueira")
    for x in [-1.53,-.10,1.21]:
        box("Janelas",(x,-1.50,2.52),(.58,.07,.54),"nogueira")
        box("Janelas",(x,-1.55,2.52),(.42,.025,.40),"vidro")
    for panel in range(10):
        x = -3.03 + panel * .493
        solid("Lona",[(x,-1.47,2.19),(x+.493,-1.47,2.19),(x+.493,-2.54,1.82),
                      (x,-2.54,1.82)],(0,0,-.055),"reboco" if panel%2 else "cobre")


def architecture():
    box("Salão | reboco", (-.35, .22, 1.72), (5.29, 3.39, 2.72), "reboco", .018)
    stone_wall("Salão | cantaria", -3.0, 2.31, -1.49, 1.94, 0, .48, 2)
    for side in [-1, 1]:
        wall = .22 + side * 1.72
        for z in [.50, 1.97, 3.05]:
            beam("Salão | frechais", (-3.02, wall, z), (2.34, wall, z), .12, .13, "carvalho")
        for x in [-2.99, -2.19, -.82, .58, 1.85, 2.33]:
            beam("Salão | montantes", (x, wall, 1.98), (x, wall, 3.08), .11, .14, "nogueira")
        for x in [-1.53, -.10, 1.21]:
            beam("Salão | escoras", (x - .48, wall, 2.02), (x - .18, wall, 2.31), .065, .086, "carvalho")
            name = f"Salão | janela alta {x} / {side}"
            seated_window(name, x, -1.57, 2.23, .65, .62)
            if side == 1:
                parts.groups[name][0] = [(u, .44 - v, z) for u, v, z in parts.groups[name][0]]
                parts.groups[name][1] = [list(reversed(face)) for face in parts.groups[name][1]]
                parts.groups[name][2] = [list(reversed(uv)) for uv in parts.groups[name][2]]
    roof("Salão | telhado", (-.35, 0), .22, 5.93, 1.91, 3.00, 1.63, (17, 10))
    for x in [-3.02, 2.30]:
        end_gable(x, 3.00, 1.58, .22, 1.72)
    # A lower stone service wing breaks up the long roof and leaves room for the gallery.
    box("Cozinha | corpo", (2.45, .88, 1.04), (1.82, 2.13, 2.08), "pedra", .022)
    stone_wall("Cozinha | cantaria", 1.63, 3.37, -.20, 1.93, 0, .40, 2)
    roof("Cozinha | telhado", (2.47, 0), .89, 2.13, 1.23, 1.96, 1.13, (8, 6))
    box("Cozinha | empena", (3.28, .89, 2.05), (.13, 1.85, .27), "reboco")
    seated_window("Cozinha | janela", 2.80, -.21, .59, .48, .70, True)
    box("Chaminé | garganta", (2.57, .92, 3.06), (.44, .49, 1.22), "pedra", .031)
    box("Chaminé | coroamento", (2.57, .92, 3.73), (.57, .62, .15), "calcario", .022)
    entrance_gallery()
    parts.planter(-2.06, -1.79, .59)
    parts.planter(.95, -1.79, .59)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--glb", type=Path, required=True)
    cli.add_argument("--blend", type=Path)
    cli.add_argument("--perfil", choices=DETAILS, default="mestre")
    cli.add_argument("--cidade", action="store_true")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1:])
    args.reference = None
    parts.detail = DETAILS[args.perfil]
    parts.PALETTE.update(zip(parts.SLATE, TERRACOTTA))
    if args.cidade:
        parts.enable_city_atlas()
        if args.perfil == "medio":
            parts.detail = parts.Detail("medio", .41, 2, 2, 0, 2)
    parts.export(args, district_mass if args.cidade and args.perfil == "distante" else architecture,
                 "Estalagem do Remanso")
