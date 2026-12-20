"""Check public PDFs and private editable CVs for identical text and links."""
from pathlib import Path
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = Path.home() / "Documents" / "Juan-Carlos-Vargas-CV-ATS"
NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
PROFILES = ("Datos", "IA", "Decision", "Software", "Deporte")
REQUIRED = {
    "Datos": ("SQL", "ETL", "CityBrain"),
    "IA": ("Match Intelligence", "WEKA", "RAG"),
    "Decision": ("FC Assistant",),
    "Software": ("Angular", "NestJS", "REST"),
    "Deporte": ("Match Intelligence", "FC Assistant"),
}


def compact(text):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", text))


def main():
    for lang in ("es", "en"):
        for profile in PROFILES:
            name = f"CV-Juan-Carlos-Vargas-{profile}"
            pdf = PRIVATE / "PDF-ATS" / ("en" if lang == "en" else "") / (name + ".pdf")
            docx = PRIVATE / ("en" if lang == "en" else "") / (name + ".docx")
            with zipfile.ZipFile(docx) as archive:
                root = ET.fromstring(archive.read("word/document.xml"))
                editable = "".join(node.text or "" for node in root.findall(".//w:t", NS))
            with pymupdf.open(pdf) as document:
                assert len(document) == 1, (pdf, "page count")
                page = document[0]
                text = page.get_text()
                assert compact(text) == compact(editable), (pdf, "text differs from DOCX")
                for term in (*REQUIRED[profile], "Nter", "Innovasur", "2026", "2025"):
                    assert term in text, (pdf, "missing", term)
                assert "WorldCore" not in text and "IMM" not in text, pdf
                urls = {link.get("uri", "") for link in page.get_links()}
                assert len(urls) == 5 and any("doi.org/" in url for url in urls), (pdf, urls)
                for block in page.get_text("blocks"):
                    x0, y0, x1, y1 = block[:4]
                    assert 0 < x0 < x1 < page.rect.width and 0 < y0 < y1 < page.rect.height, (pdf, block[:4])
    print("10 PDF/DOCX pairs checked for text, links, content and page bounds.")


if __name__ == "__main__":
    main()
