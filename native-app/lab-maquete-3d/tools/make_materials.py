"""Generate the shared, seamless grayscale material maps for Remanso."""
from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image

SIZE = 192
OUT = Path(__file__).resolve().parents[1] / "materials"
rng = Random(1527)


def noise_field(freq):
    grid = [[rng.random() * 2 - 1 for _ in range(freq)] for _ in range(freq)]

    def sample(u, v):
        x, y = u * freq, v * freq
        ix, iy = int(x), int(y)
        a, b = x - ix, y - iy
        a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
        west, east = ix % freq, (ix + 1) % freq
        north, south = iy % freq, (iy + 1) % freq
        top = grid[north][west] * (1 - a) + grid[north][east] * a
        bottom = grid[south][west] * (1 - a) + grid[south][east] * a
        return top * (1 - b) + bottom * b

    return sample


broad, medium, grain = (noise_field(x) for x in (6, 19, 61))


def intensity(name, u, v):
    a, b, c = broad(u, v), medium(u, v), grain(u, v)
    speckle = rng.uniform(-9, 9)
    if name == "wood":
        rings = sin((u * 27 + a * 0.31 + b * 0.11) * 2 * pi)
        return 209 + rings * 14 + a * 16 + c * 8 + speckle
    if name == "paving":
        course = (v * 6 + a * 0.065) % 6
        joint = (u * 5 + int(course) % 2 * .5 + b * .045) % 1
        edge = min(course % 1, 1 - course % 1, joint, 1 - joint)
        return (146 if edge < .04 else 210 + 24 * sin(int(joint + u * 5) * 11 + int(course) * 17)) + b * 14 + c * 11 + speckle
    if name == "clay":
        grooves = cos((u * 12 + b * .17) * 2 * pi)
        return 218 + a * 17 + b * 15 + c * 9 + grooves * 8 + speckle
    if name == "water":
        ripple = sin((v * 22 + a * .66 + b * .17) * 2 * pi)
        return 220 + a * 22 + b * 8 + max(0, ripple) ** 12 * 29 + speckle * 0.25
    if name == "foliage":
        cell_x, cell_y = u * 27, v * 36
        curve = cos((cell_x + .11 * b) * 2 * pi) * cos((cell_y + .24 * c) * 2 * pi)
        return 209 + a * 18 + b * 20 + c * 17 + 28 * curve + speckle
    if name == "meadow":
        return 212 + a * 25 + b * 22 + c * 15 + speckle
    return 224 + a * 15 + b * 14 + c * 15 + speckle


def write_texture(name):
    image = Image.new("L", (SIZE, SIZE))
    image.putdata([
        int(max(0, min(255, intensity(name, x / SIZE, y / SIZE))))
        for y in range(SIZE) for x in range(SIZE)
    ])
    image.convert("RGB").save(OUT / f"{name}.png", optimize=True)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for material in ("wood", "paving", "clay", "water", "meadow", "stone", "foliage"):
        write_texture(material)
