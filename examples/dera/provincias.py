"""Independent DERA example: WFS extraction, validation and CSV export."""
import csv
import math
from pathlib import Path

import requests

WFS = "https://www.ideandalucia.es/services/DERA_g13_limites_administrativos/wfs"
PARAMS = {
    "service": "WFS", "version": "2.0.0", "request": "GetFeature",
    "typeNames": "DERA_g13_limites_administrativos:g13_01_Provincia",
    "outputFormat": "application/json", "srsName": "EPSG:4326", "count": 100,
}


def points(coordinates):
    if not isinstance(coordinates, list) or not coordinates:
        raise ValueError("Empty or invalid coordinates")
    if isinstance(coordinates[0], (float, int)):
        if len(coordinates) < 2:
            raise ValueError("Incomplete coordinate")
        x, y = coordinates[:2]
        if not (math.isfinite(x) and math.isfinite(y) and -180 <= x <= 180 and -90 <= y <= 90):
            raise ValueError("Coordinate outside longitude/latitude range")
        yield x, y
    else:
        for child in coordinates:
            yield from points(child)


def transform(collection):
    crs = collection.get("crs", {}).get("properties", {}).get("name", "")
    if "4326" not in crs:
        raise ValueError("Expected EPSG:4326; check axis order before transforming")
    features = collection["features"]
    matched = collection.get("numberMatched")
    if isinstance(matched, int) and matched != len(features):
        raise ValueError("Incomplete WFS response")
    rows, seen = [], set()
    for feature in features:
        props, geometry = feature["properties"], feature["geometry"]
        raw_code = props.get("codigo")
        code = str(raw_code).strip().zfill(2) if raw_code is not None and str(raw_code).strip() else ""
        name = str(props.get("provincia") or "").strip()
        if not code.isdigit() or len(code) != 2 or code in seen or not name:
            raise ValueError("Invalid or duplicate province")
        if not isinstance(geometry, dict) or geometry.get("type") not in ("Polygon", "MultiPolygon"):
            raise ValueError("Expected polygon geometry")
        coords = list(points(geometry["coordinates"]))
        xs, ys = zip(*coords)
        # A broad regional envelope also catches reversed latitude/longitude.
        if not (-9 <= min(xs) <= max(xs) <= 0 and 34 <= min(ys) <= max(ys) <= 40):
            raise ValueError("Coordinates outside the expected Andalusian region; check axis order")
        # Round outwards so the box contains the source coordinates.
        lo = lambda x: math.floor(x * 100000) / 100000
        hi = lambda x: math.ceil(x * 100000) / 100000
        rows.append((code, name, lo(min(xs)), lo(min(ys)), hi(max(xs)), hi(max(ys))))
        seen.add(code)
    if not rows:
        raise ValueError("Empty result")
    return sorted(rows)


def main():
    response = requests.get(WFS, params=PARAMS, timeout=60)
    response.raise_for_status()
    rows = transform(response.json())
    output = Path(__file__).with_name("provincias.csv")
    with output.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(["codigo", "provincia", "min_lon", "min_lat", "max_lon", "max_lat"])
        writer.writerows(rows)
    print(f"{len(rows)} rows written to {output.name}")


if __name__ == "__main__":
    main()
