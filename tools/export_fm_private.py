"""Export the local FMInside records for private, browser-only use.

The database marks these records as academic/local use without redistribution.
The output is deliberately required to live outside the public repository.
"""
import argparse
import base64
import io
import json
import os
import sqlite3
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ATTRIBUTES = ["Pace", "Stamina", "Strength", "Finishing", "Dribbling", "Passing",
              "Vision", "Decisions", "Positioning", "Tackling", "Heading", "Reflexes"]
ROLES = {"GK": "GK", "CB": "CB", "LB": "FB", "RB": "FB", "LWB": "FB", "RWB": "FB",
         "CDM": "DM", "CM": "CM", "CAM": "AM", "LW": "W", "RW": "W",
         "LM": "W", "RM": "W", "ST": "ST", "CF": "ST"}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--db", type=Path, required=True)
    parser.add_argument("--assets", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(os.environ["LOCALAPPDATA"]) /
                        "JuanCarlosPortfolio" / "fm-private.json")
    args = parser.parse_args()
    output = args.output.resolve()
    if output.is_relative_to(ROOT):
        parser.error("El archivo privado debe guardarse fuera del repositorio público.")
    db = sqlite3.connect(args.db.resolve().as_uri() + "?mode=ro", uri=True)
    players = []
    for full_name, known_as, attributes in db.execute(
            "select full_name, known_as, attributes from players where attributes like '%fminside%'"):
        data = json.loads(attributes)
        def value(key):
            entry = data.get(key, {})
            return entry.get("value") if entry.get("source") == "fminside" else None
        positions = value("positions") or []
        roles = list(dict.fromkeys(ROLES[p] for p in positions if p in ROLES))
        price = value("market_value_eur")
        attrs = value("fm_attributes") or {}
        if not roles or not isinstance(price, (int, float)) or price <= 0 or not attrs:
            continue
        values = [v if isinstance(v := attrs.get(k), (int, float)) and 1 <= v <= 20 else None
                  for k in ATTRIBUTES]
        if not any(values):
            continue
        photo = None
        relative = value("photo_path")
        if relative:
            path = (args.assets / relative).resolve()
            if path.is_relative_to(args.assets.resolve()) and path.is_file():
                with Image.open(path) as image:
                    image = ImageOps.exif_transpose(image).convert("RGBA")
                    image.thumbnail((180, 180))
                    buffer = io.BytesIO()
                    image.save(buffer, "WEBP", quality=82)
                    photo = "data:image/webp;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")
        players.append({"name": known_as or full_name, "roles": roles,
                        "cost": round(price / 1_000_000, 3), "attrs": values, "photo": photo})
    db.close()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"format": "portfolio-fm-private-v1", "players": players},
                                 ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(players)} jugadores exportados a {output}")


if __name__ == "__main__":
    main()
