"""Prepare a small historical FC Assistant sample from the local source database."""
import json
import re
from pathlib import Path
from PIL import Image

SOURCE = Path("F:/FC Assistant")
PUBLIC = Path(__file__).resolve().parents[1] / "fc-assistant-src/public"

def main():
    cards = json.loads((SOURCE / "mongo-init/jugadores.jugadores.json").read_text(encoding="utf-8-sig"))
    sales = json.loads((SOURCE / "mongo-init/jugadores.sales.json").read_text(encoding="utf-8-sig"))
    histories = {}
    for sale in sales:
        key = sale.get("metadata", {}).get("player_id")
        date = sale.get("timestamp", {})
        date = date.get("$date", "") if isinstance(date, dict) else str(date)
        if key and sale.get("value", 0) > 0:
            histories.setdefault(key, []).append((date, sale["value"]))
    image_dir = SOURCE / "storage-server/images"
    available = [p for p in cards if re.fullmatch(r"[a-zA-Z0-9_-]+", p["_id"])
                 and (image_dir / (p["_id"] + ".png")).is_file() and p["_id"] in histories]
    chosen = {}
    for position in ["GK","CB","LB","RB","CDM","CM","CAM","LM","RM","LW","RW","ST"]:
        pool = sorted((p for p in available if position in p["positions"]),
                      key=lambda p: (p.get("overall", 0), p["_id"]))
        for i in range(min(18, len(pool))):
            p = pool[round(i * (len(pool)-1) / max(1, min(18, len(pool))-1))]
            chosen[p["_id"]] = p
    (PUBLIC / "cards").mkdir(exist_ok=True)
    result = []
    for key, p in chosen.items():
        history = [v for _, v in sorted(histories[key], reverse=True)[:10]]
        result.append({k: p.get(k) for k in ["_id","name","club","nation","league","card-type",
            "foot","skill-moves","weak-foot","height","weight","age","attributes","rols",
            "play-styles","positions","overall","principal-position"]} | {"price": history[0], "prices": history})
        with Image.open(image_dir / (key + ".png")) as im:
            im.thumbnail((210, 290))
            im.save(PUBLIC / "cards" / (key + ".png"), optimize=True)
    result.sort(key=lambda p: -p["overall"])
    (PUBLIC / "players.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",",":")), encoding="utf-8")
    print(f"Prepared {len(result)} historical cards")

if __name__ == "__main__":
    main()
