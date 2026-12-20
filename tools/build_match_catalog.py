"""Build a public, allow-listed match index and OSM stadium footprints.

The private inventory is read locally. No video, local paths or file hashes are exported.
OSM data © OpenStreetMap contributors, ODbL. Network responses are cached outside git.
"""
import argparse
import collections
import json
import math
import re
import tempfile
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from shapely.geometry import Polygon, Point

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir()) / "portfolio-match-assets"
HEADERS = {"User-Agent": "JCVCICT-Portfolio/1.0 (https://jcvcict.github.io/)"}
SEARCHES = {"Santiago Bernabéu": "Estadio Santiago Bernabéu Madrid",
            "Nuevo Colombino": "Estadio Nuevo Colombino Huelva",
            "Nuevo Estadio Municipal de La Victoria": "Estadio La Victoria Jaén",
            "Estadio Benito Villamarín": "Estadio Benito Villamarín Sevilla",
            "Ciutat de València": "Estadi Ciutat de València",
            "Estadi Olímpic de Terrassa": "Estadi Olímpic Terrassa"}


def fetch(url, key):
    CACHE.mkdir(exist_ok=True)
    path = CACHE / key
    if path.exists():
        return path.read_bytes()
    request = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=15) as response:
        data = response.read()
    path.write_bytes(data)
    return data


def slug(value):
    import hashlib
    return hashlib.sha256(value.encode()).hexdigest()[:14]


def public_url(value):
    return value if isinstance(value, str) and value.startswith("https://") else None


def player(p):
    profile = p.get("perfil") or {}
    return {"name": p.get("nombre"), "number": p.get("dorsal"),
            "position": p.get("posicion"), "height": profile.get("altura_cm")}


def catalog(source):
    matches = []
    for file in sorted(source.glob("*/FICHA.json")):
        try:
            data = json.loads(file.read_text(encoding="utf-8-sig"))
            d = data["datos_partido"]
            teams = d.get("equipos") or []
            stadium = d.get("estadio") or {}
            if len(teams) != 2 or not all(t.get("nombre") for t in teams):
                continue
            dims = next((v for v in stadium.get("medidas", []) if
                         isinstance(v.get("largo_m"), (int, float)) and
                         isinstance(v.get("ancho_m"), (int, float))), {})
            sources = [{"title": s.get("titulo"), "url": public_url(s.get("url"))}
                       for s in d.get("fuentes", []) if public_url(s.get("url"))]
            source = dims.get("fuente")
            dimension_source = source.get("url") if isinstance(source, dict) else None
            provenance = data.get("procedencia") or {}
            matches.append({
                "id": slug(file.parent.name), "date": d.get("fecha"),
                "competition": d.get("competicion"), "round": d.get("jornada") or d.get("ronda"),
                "score": d.get("marcador"), "halfTime": d.get("marcador_descanso"),
                "stadium": stadium.get("nombre"), "city": stadium.get("ciudad"),
                "dimensions": [dims.get("largo_m"), dims.get("ancho_m")] if dims else None,
                "dimensionSource": public_url(dimension_source),
                "video": public_url(provenance.get("url")),
                "videoChannel": provenance.get("canal"),
                "teams": [{"name": t.get("nombre"), "formation": t.get("formacion"),
                           "coach": t.get("entrenador"),
                           "starters": [player(p) for p in t.get("titulares", []) if p.get("nombre")],
                           "subs": [player(p) for p in t.get("suplentes", []) if p.get("nombre")]}
                          for t in teams],
                "sources": sources,
                "events": [{"minute": e.get("minuto"), "type": e.get("tipo"),
                            "team": e.get("equipo"), "detail": e.get("detalle")}
                           for e in d.get("eventos", [])[:40]]
            })
        except (ValueError, KeyError, TypeError, AttributeError) as error:
            print("Skipped", file.parent.name, str(error))
    return sorted(matches, key=lambda x: x["date"] or "", reverse=True)


def stadium_geometry(name, city, search=None):
    query = urllib.parse.urlencode({"q": search or ", ".join(filter(None, [name, city])),
                                   "format": "jsonv2", "polygon_geojson": 1, "limit": 4})
    rows = json.loads(fetch("https://nominatim.openstreetmap.org/search?" + query,
                            "geo-" + slug(search or name) + ".json"))
    row = next((r for r in rows if r.get("type") == "stadium" and
                r.get("geojson", {}).get("type") == "Polygon"), None)
    if not row:
        return None
    ring = row["geojson"]["coordinates"][0]
    lon0, lat0 = float(row["lon"]), float(row["lat"])
    factor = math.cos(math.radians(lat0))

    def metric(lon, lat):
        return ((lon-lon0)*111320*factor, (lat-lat0)*111320)

    poly = Polygon([metric(*p[:2]) for p in ring]).buffer(0)
    if poly.geom_type != "Polygon" or poly.area < 3500:
        return None
    corners = list(poly.minimum_rotated_rectangle.exterior.coords)
    edges = [(corners[i+1][0]-corners[i][0], corners[i+1][1]-corners[i][1]) for i in range(4)]
    dx, dy = max(edges, key=lambda v: math.hypot(*v))
    angle = math.atan2(dy, dx)
    c, s = math.cos(angle), math.sin(angle)
    center = poly.centroid
    pitch = None
    # OSM often maps the pitch separately. Use its actual centre and bearing when available.
    try:
        lonc = lon0 + center.x / (111320*factor)
        latc = lat0 + center.y / 111320
        bbox = f"{lonc-.0022:.6f},{latc-.0016:.6f},{lonc+.0022:.6f},{latc+.0016:.6f}"
        xml = fetch("https://api.openstreetmap.org/api/0.6/map?bbox="+bbox,
                    "map-"+slug(name)+".xml")
        tree = ET.fromstring(xml)
        nodes = {n.attrib["id"]: metric(float(n.attrib["lon"]), float(n.attrib["lat"]))
                 for n in tree.findall("node")}
        candidates = []
        for way in tree.findall("way"):
            tags = {t.attrib["k"]: t.attrib["v"] for t in way.findall("tag")}
            if tags.get("leisure") != "pitch" or tags.get("sport") not in ("soccer", "football"):
                continue
            coords = [nodes[n.attrib["ref"]] for n in way.findall("nd") if n.attrib["ref"] in nodes]
            if len(coords) < 4:
                continue
            p = Polygon(coords).buffer(0)
            if p.geom_type != "Polygon" or not poly.buffer(12).contains(p.centroid):
                continue
            box = list(p.minimum_rotated_rectangle.exterior.coords)
            es = [(box[i+1][0]-box[i][0], box[i+1][1]-box[i][1]) for i in range(4)]
            es.sort(key=lambda e: math.hypot(*e), reverse=True)
            length, width = math.hypot(*es[0]), math.hypot(*es[2])
            if 75 <= length <= 125 and 45 <= width <= 90:
                candidates.append((p.centroid.distance(center), p, es[0], length, width, way.attrib["id"]))
        if candidates:
            _, p, (dx, dy), length, width, wid = min(candidates, key=lambda x: x[0])
            center = p.centroid
            angle = math.atan2(dy, dx)
            c, s = math.cos(angle), math.sin(angle)
            pitch = {"dimensions": [round(length, 1), round(width, 1)],
                     "source": "https://www.openstreetmap.org/way/"+wid}
    except Exception as error:
        print("Pitch geometry unavailable", name, str(error), flush=True)

    def rotate(x, y):
        x, y = x-center.x, y-center.y
        return (round(c*x+s*y, 2), round(-s*x+c*y, 2))

    # Sample the boundary at even distances to keep the browser mesh small.
    simplified = poly.simplify(1.5, preserve_topology=True)
    outline = [rotate(x, y) for x, y in list(simplified.exterior.coords)[:-1]]
    structures = []
    def metres(value):
        try:
            return float(str(value).replace(" m", "").replace(",", "."))
        except (ValueError, TypeError):
            return None
    if "tree" in locals():
        for way in tree.findall("way"):
            tags = {t.attrib["k"]: t.attrib["v"] for t in way.findall("tag")}
            if not (tags.get("building:part") or tags.get("building")):
                continue
            height = metres(tags.get("height") or tags.get("building:height"))
            if height is None:
                levels = metres(tags.get("building:levels"))
                height = levels*3 if levels else None
            bottom = metres(tags.get("min_height")) or 0
            if not height or not 1 <= height <= 75 or bottom >= height:
                continue
            refs = [n.attrib["ref"] for n in way.findall("nd")]
            if len(refs) < 4 or refs[0] != refs[-1] or any(r not in nodes for r in refs):
                continue
            p = Polygon([nodes[r] for r in refs]).buffer(0)
            if p.geom_type != "Polygon" or p.area < 12 or not poly.buffer(3).contains(p.centroid):
                continue
            if p.area > poly.area*.65:
                continue
            p = p.simplify(.5, preserve_topology=True)
            structures.append({"outline": [rotate(x, y) for x, y in list(p.exterior.coords)[:-1]],
                               "height": height, "bottom": bottom,
                               "source": "https://www.openstreetmap.org/way/"+way.attrib["id"]})
    return {"outline": outline, "source": "https://www.openstreetmap.org/" +
            ("way" if row["osm_type"] == "way" else "relation") + "/" + str(row["osm_id"]),
            "name": row.get("name") or name, "pitch": pitch, "structures": structures, "approximate": True}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=Path(r"E:\TFM-datos\sports_slam\partidos"))
    parser.add_argument("--stadiums", type=int, default=20)
    parser.add_argument("--augment", action="store_true")
    parser.add_argument("--refresh-geometry", action="store_true")
    args = parser.parse_args()
    if args.refresh_geometry:
        target = ROOT/"content/match-stadiums.json"
        stadiums = json.loads(target.read_text(encoding="utf-8"))
        for name in stadiums:
            geometry = stadium_geometry(name, None, SEARCHES.get(name) or name)
            if geometry:
                stadiums[name] = geometry
        target.write_text(json.dumps(stadiums, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print("Structures:", [(name, len(g["structures"])) for name, g in stadiums.items()])
        return
    if args.augment:
        target = ROOT/"content/match-stadiums.json"
        stadiums = json.loads(target.read_text(encoding="utf-8"))
        for name, query in SEARCHES.items():
            try:
                geometry = stadium_geometry(name, None, query)
                if geometry:
                    stadiums[name] = geometry
                    print("OSM", name, flush=True)
            except Exception as error:
                print("OSM unavailable", name, error, flush=True)
            time.sleep(1.1)
        target.write_text(json.dumps(stadiums, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        return
    matches = catalog(args.source)
    counts = collections.Counter(m["stadium"] for m in matches if m["stadium"])
    stadiums = {}
    for name, _ in counts.most_common(args.stadiums):
        city = next((m["city"] for m in matches if m["stadium"] == name), None)
        try:
            geometry = stadium_geometry(name, city)
            if geometry:
                stadiums[name] = geometry
                print("OSM", name, flush=True)
        except Exception as error:
            print("OSM unavailable", name, str(error), flush=True)
        time.sleep(1.1)  # Nominatim public service rate limit
    (ROOT/"content/match-catalog.json").write_text(json.dumps(matches, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (ROOT/"content/match-stadiums.json").write_text(json.dumps(stadiums, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(matches), "matches;", len(stadiums), "stadium footprints")


if __name__ == "__main__":
    main()
