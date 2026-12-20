"""Refresh openly licensed player portraits from Wikimedia Commons.

Run manually. The site uses the checked-in photos and credits without API access.
"""
import io
import json
import re
import time
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "media" / "players"
SESSION = requests.Session()
SESSION.headers["User-Agent"] = "JuanCarlosPortfolio/1.0 (https://github.com/jcvcict)"


def request(url, **kwargs):
    for attempt in range(5):
        response = SESSION.get(url, timeout=40, **kwargs)
        if response.status_code in (429, 502, 503, 504):
            time.sleep(2 ** attempt)
            continue
        response.raise_for_status()
        return response
    response.raise_for_status()


def query(endpoint, **params):
    return request(endpoint, params={"action": "query", "format": "json",
                                     "redirects": 1, **params}).json()["query"]


def plain(value):
    return BeautifulSoup(value or "", "html.parser").get_text(" ", strip=True)


def main():
    source = (ROOT / "squad-demo.js").read_text(encoding="utf-8")
    names = re.findall(r"'([^']+)'", source.split("const PLAYER_NAMES=[", 1)[1].split("];", 1)[0])
    wiki = query("https://en.wikipedia.org/w/api.php", prop="pageimages", piprop="name",
                 titles="|".join(names))
    redirects = {r["from"]: r["to"] for key in ("normalized", "redirects") for r in wiki.get(key, [])}
    pages = {p["title"]: p.get("pageimage") for p in wiki["pages"].values()}
    files = [pages.get(redirects.get(name, name)) for name in names]
    files[9] = "NunoMendes22.jpg"
    commons = query("https://commons.wikimedia.org/w/api.php", prop="imageinfo",
                    iiprop="url|extmetadata", iiurlwidth=500,
                    titles="|".join("File:" + f for f in files if f))
    file_pages = {p["title"].removeprefix("File:"): p for p in commons["pages"].values()}
    file_redirects = {r["from"].removeprefix("File:"): r["to"].removeprefix("File:")
                      for key in ("normalized", "redirects") for r in commons.get(key, [])}
    OUT.mkdir(parents=True, exist_ok=True)
    credits = {}
    for i, (name, filename) in enumerate(zip(names, files)):
        page = file_pages.get(file_redirects.get(filename, filename), {})
        if not page.get("imageinfo"):
            print("No Commons image:", name)
            continue
        info = page["imageinfo"][0]
        meta = info.get("extmetadata", {})
        get = lambda key: meta.get(key, {}).get("value", "")
        license_name = plain(get("LicenseShortName"))
        license_url = plain(get("LicenseUrl"))
        if not (re.search(r"CC BY(?:-SA)? [1-4]\.0|CC BY(?:-SA)? 2\.5|CC BY(?:-SA)? 2\.0|Public domain|CC0", license_name, re.I)):
            print("Skipped license:", name, license_name)
            continue
        image = Image.open(io.BytesIO(request(info.get("thumburl", info["url"])).content))
        image = ImageOps.exif_transpose(image).convert("RGB")
        image.thumbnail((600, 600))
        image.save(OUT / f"{i}.webp", "WEBP", quality=83, method=6)
        credits[str(i)] = {"name": name, "title": page["title"],
                           "author": plain(get("Artist")) or "Wikimedia Commons",
                           "license": license_name, "licenseUrl": license_url,
                           "source": info["descriptionurl"]}
        print(i, name, license_name, flush=True)
        time.sleep(0.25)
    (OUT / "credits.json").write_text(json.dumps(credits, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
