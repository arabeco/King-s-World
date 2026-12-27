"""Compare points on painted castle turns with the campaign's orthographic projection."""

import argparse
import json
from math import cos, pi, sin
from pathlib import Path

import numpy as np


def fit(points, pivot):
    rows = []
    samples = []
    for view, point in enumerate(points):
        if point is None:
            continue
        angle = -view * pi / 2
        c, s = cos(angle), sin(angle)
        # x and y here are the unrotated, equal-scale ground axes before the 2:1 projection.
        rows.extend([[c, -s, 0], [s / 2, c / 2, -1]])
        samples.extend([point[0] - pivot[0], point[1] - pivot[1]])
    fit_point, _, rank, _ = np.linalg.lstsq(rows, samples, rcond=None)
    if rank != 3:
        raise ValueError("Marque o mesmo ponto em pelo menos duas vistas não coincidentes.")
    residual = (np.array(rows) @ fit_point - samples).reshape(-1, 2)
    return {
        "predictedOffsets": (np.array(rows) @ fit_point).reshape(-1, 2).round(2).tolist(),
        "pixelErrors": np.linalg.norm(residual, axis=1).round(2).tolist(),
        "maxPixelError": round(float(np.linalg.norm(residual, axis=1).max()), 2),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("marks", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("--max-error", type=float, default=6)
    args = parser.parse_args()
    marks = json.loads(args.marks.read_text(encoding="utf-8"))
    if "landmarks" not in marks:
        # Registration records the highest opaque vertex to measure this same
        # repeated landmark across the four images, without hand-picking it.
        marks["reference"] = marks["tier"] + " · registro"
        marks["landmarks"] = [{
            "name":"Ponta da torre-mestra",
            "views":[[view["apexX"],view["apexY"]] for view in marks["views"]],
        }]
    results = {}
    for mark in marks["landmarks"]:
        if len(mark["views"]) != 4:
            raise ValueError("Forneça quatro posições em ordem de giro. Use null para oclusões.")
        results[mark["name"]] = fit(mark["views"], marks["pivot"])
    report = {
        "reference": marks["reference"],
        "maxAllowedPixels": args.max_error,
        "ok": all(result["maxPixelError"] <= args.max_error for result in results.values()),
        "landmarks": results,
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
