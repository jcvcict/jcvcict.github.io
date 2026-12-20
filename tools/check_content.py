from pathlib import Path
from urllib.parse import urlsplit, unquote
from bs4 import BeautifulSoup
import xml.etree.ElementTree as ET
import json
import pymupdf

root = Path.cwd()
origin = "https://jcvcict.github.io/"
errors = []
pages = [root / "index.html", root / "en/index.html", *(p for p in root.glob("projects/**/index.html")
          if "projects/fc-assistant/app/" not in p.relative_to(root).as_posix())]
titles, canonicals = set(), set()
languages = {}
for page in pages:
    soup = BeautifulSoup(page.read_text(encoding="utf-8"), "html.parser")
    if len(soup.select("h1")) != 1:
        errors.append(f"{page}: expected one h1")
    canonical = soup.select_one('link[rel="canonical"]')
    expected = origin + (page.parent.relative_to(root).as_posix().strip(".") + "/"
                         if page.parent != root else "")
    if not canonical or canonical.get("href") != expected:
        errors.append(f"{page}: incorrect canonical")
    elif canonical["href"] in canonicals:
        errors.append(f"{page}: duplicate canonical")
    else:
        canonicals.add(canonical["href"])
    if not soup.select_one('link[hreflang="en"]') or not soup.select_one('link[hreflang="es"]'):
        errors.append(f"{page}: missing SEO links")
    else:
        alternates = {a["hreflang"]: a.get("href") for a in soup.select("link[hreflang]")}
        if canonical and alternates.get(soup.html.get("lang")) != canonical.get("href"):
            errors.append(f"{page}: language alternate does not point to itself")
        languages[canonical.get("href") if canonical else ""] = alternates
    description = soup.select_one('meta[name="description"]')
    if not description or not description.get("content", "").strip():
        errors.append(f"{page}: missing description")
    schema_types = set()
    for script in soup.select('script[type="application/ld+json"]'):
        try:
            data = json.loads(script.string or "")
        except (ValueError, TypeError):
            errors.append(f"{page}: invalid structured data")
            continue
        schema_types.add(data.get("@type"))
        if data.get("@type") == "VideoObject" and not all(data.get(k) for k in (
                "name", "description", "thumbnailUrl", "contentUrl", "dateCreated")):
            errors.append(f"{page}: incomplete video structured data")
    if "/clips/" in page.as_posix() or "/animation/" in page.as_posix():
        if "VideoObject" not in schema_types:
            errors.append(f"{page}: missing video structured data")
    title = soup.title.get_text(strip=True) if soup.title else ""
    if not title or title in titles:
        errors.append(f"{page}: missing or duplicate title")
    titles.add(title)
    if soup.html.get("lang") not in ("es", "en"):
        errors.append(f"{page}: missing language")
    for video in soup.select("video"):
        if not video.has_attr("data-match-video") and not any(path in video.get("src", "") for path in ("media/editions/", "media/featured/")):
            errors.append(f"{page}: video does not use an edition")
        track = video.select_one('track[kind="captions"]')
        if not track or track.get("srclang") != soup.html.get("lang"):
            errors.append(f"{page}: missing or mismatched video captions")
    for element in soup.select("[href], [src], [poster], [data-poster]"):
        for attr in ("href", "src", "poster", "data-poster"):
            if not element.has_attr(attr):
                continue
            url = urlsplit(element[attr])
            if url.scheme or url.netloc:
                continue
            target = (page.parent / unquote(url.path)).resolve() if url.path else page
            if target.is_dir():
                target /= "index.html"
            if not target.exists():
                errors.append(f"{page.relative_to(root)}: missing {element[attr]}")
            elif url.fragment and target.suffix == ".html":
                dest = soup if target == page else BeautifulSoup(target.read_text(encoding="utf-8"), "html.parser")
                if not dest.find(id=unquote(url.fragment)):
                    errors.append(f"{page.relative_to(root)}: missing anchor {element[attr]}")
for url, alternates in languages.items():
    for language in ("es", "en"):
        target = alternates.get(language)
        if target not in languages or languages[target].get("es") != alternates.get("es") or languages[target].get("en") != alternates.get("en"):
            errors.append(f"{url}: inconsistent {language} alternate")
designed = [*root.glob("cv/*.pdf"), *root.glob("cv/en/*.pdf")]
ats = [*root.glob("cv/ats/*.pdf"), *root.glob("cv/en/ats/*.pdf")]
if len(designed) != 10 or len(ats) != 10:
    errors.append(f"Expected 10 designed and 10 ATS PDFs, found {len(designed)} and {len(ats)}")
for pdf in designed + ats:
    with pymupdf.open(pdf) as doc:
        if len(doc) != (1 if pdf in ats else 2):
            errors.append(f"{pdf}: unexpected page count")
        text = "".join(page.get_text() for page in doc)
        if "Juan Carlos Vargas Camacho" not in text or not all(x in text for x in ("Nter", "Innovasur")):
            errors.append(f"{pdf}: missing key text")
        if any(term in text for term in ("WorldCore", "WP07")):
            errors.append(f"{pdf}: unexplained internal experiment name")
tree = ET.parse(root / "sitemap.xml")
sitemap_urls = [n.text for n in tree.findall("{*}url/{*}loc")]
if set(sitemap_urls) != canonicals or len(sitemap_urls) != len(canonicals):
    errors.append("Sitemap does not match canonical pages")
if errors:
    raise SystemExit("\n".join(errors))
print(f"{len(pages)} pages and 20 CV PDFs checked.")
