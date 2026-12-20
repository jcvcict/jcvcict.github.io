"""Download freely licensed Wikimedia portraits for the public match browser."""
import concurrent.futures
import hashlib
import io
import json
import re
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image, ImageOps
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "media/match-portraits"
HEADERS = {"User-Agent": "JCVCICT-Portfolio/1.0 (https://jcvcict.github.io/)"}
CLUBS = ("barcelona", "real madrid", "atletico madrid", "athletic club", "real betis",
         "sevilla", "real sociedad", "manchester", "liverpool", "arsenal", "psg",
         "bayern", "inter milan", "juventus", "chelsea", "tottenham")


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s.lower())
                   if c.isalnum() and not unicodedata.combining(c))


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=18) as r:
        return r.read()


def api(host, params):
    return json.loads(get(host + "?" + urllib.parse.urlencode(params)))


def plain(value):
    if value and "<" not in value:
        return value
    return BeautifulSoup(value or "", "html.parser").get_text(" ", strip=True)


def chunks(items, size=30):
    for i in range(0, len(items), size):
        yield items[i:i+size]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    catalog = json.loads((ROOT/"content/match-catalog.json").read_text(encoding="utf-8"))
    credits = {}
    old = json.loads((ROOT/"media/players/credits.json").read_text(encoding="utf-8"))
    for key, c in old.items():
        credits[norm(c["name"])] = {**c, "image": "media/players/"+key+".webp"}
    # Prioritize recognizable clubs, then reuse the same portraits across all fixtures.
    ranked = sorted(catalog, key=lambda m: -sum(any(club in norm(t["name"]) for club in
                  [norm(c) for c in CLUBS]) for t in m["teams"]))
    names = list(dict.fromkeys(p["name"] for m in ranked[:24] for t in m["teams"]
                               for p in t["starters"] + t["subs"] if p.get("name")))
    names = [n for n in names if norm(n) not in credits]
    pages = {}
    for group in chunks(names):
        try:
            response = api("https://en.wikipedia.org/w/api.php", {
                "action": "query", "format": "json", "prop": "pageimages|pageprops",
                "piprop": "name", "pilicense": "free", "redirects": 1, "titles": "|".join(group)})
            query = response.get("query", {})
            redirects = {r["from"]: r["to"] for r in query.get("redirects", [])}
            normalized = {r["from"]: r["to"] for r in query.get("normalized", [])}
            for name in group:
                title = normalized.get(name, name)
                title = redirects.get(title, title)
                page = next((p for p in query.get("pages", {}).values() if p.get("title") == title), {})
                # Reject redirects to clubs, lists and unrelated people.
                a, b = norm(name), norm(title.split(" (")[0])
                if page.get("pageimage") and "disambiguation" not in page.get("pageprops", {}) and (a == b or a in b or b in a):
                    pages[name] = "File:" + page["pageimage"]
        except Exception as error:
            print("Wikipedia batch:", error, flush=True)
    files = list(dict.fromkeys(pages.values()))
    info = {}
    for group in chunks(files, 20):
        try:
            response = api("https://commons.wikimedia.org/w/api.php", {
                "action": "query", "format": "json", "prop": "imageinfo",
                "iiprop": "url|extmetadata", "iiurlwidth": 220, "titles": "|".join(group)})
            for p in response.get("query", {}).get("pages", {}).values():
                ii = (p.get("imageinfo") or [{}])[0]
                meta = ii.get("extmetadata", {})
                license_name = plain(meta.get("LicenseShortName", {}).get("value"))
                if not (license_name.startswith(("CC BY", "Public domain", "CC0")) and
                        "NC" not in license_name and "ND" not in license_name):
                    continue
                info[(p.get("title") or "").replace("_", " ")] = {"url": ii.get("thumburl"), "source": ii.get("descriptionurl"),
                    "author": plain(meta.get("Artist", {}).get("value"))[:250] or "Wikimedia Commons",
                    "license": license_name, "licenseUrl": plain(meta.get("LicenseUrl", {}).get("value"))}
        except Exception as error:
            print("Commons batch:", error, flush=True)

    def download(item):
        name, file = item
        meta = info.get(file.replace("_", " "))
        if not meta or not meta["url"]:
            return
        key = hashlib.sha256(name.encode()).hexdigest()[:14] + ".webp"
        try:
            path = OUT/key
            if not path.exists():
                image = Image.open(io.BytesIO(get(meta["url"]))).convert("RGB")
                image = ImageOps.fit(image, (180, 200), centering=(.5, .28))
                image.save(path, "WEBP", quality=78)
            return name, {k: v for k, v in meta.items() if k != "url"} | {
                "name": name, "image": "media/match-portraits/"+key}
        except Exception as error:
            print("Portrait unavailable:", name, str(error), flush=True)

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for result in pool.map(download, pages.items()):
            if result:
                name, credit = result
                credits[norm(name)] = credit
    (ROOT/"content/match-portraits.json").write_text(
        json.dumps(credits, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(credits), "credited portraits")


if __name__ == "__main__":
    main()
