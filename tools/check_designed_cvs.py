"""Verify public designed PDFs against their editable form counterparts."""
from pathlib import Path
import re
import unicodedata

import pymupdf as pdf

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = Path.home() / "Documents" / "Juan-Carlos-Vargas-CV-ATS" / "PDF-editables"


def compact(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", value))


def main():
    for lang in ("es", "en"):
        for profile in ("Datos", "IA", "Decision", "Software", "Deporte"):
            name = f"CV-Juan-Carlos-Vargas-{profile}"
            public = ROOT / "cv" / ("en" if lang == "en" else "") / (name + ".pdf")
            form = PRIVATE / lang / (name + "-rellenable.pdf")
            with pdf.open(public) as designed, pdf.open(form) as editable:
                assert len(designed) == len(editable) == 2, name
                assert not any(list(p.widgets() or []) for p in designed), name
                assert [len(list(p.widgets() or [])) for p in editable] == [34, 14], name
                for page, source in zip(designed, editable):
                    assert compact(page.get_text()) == compact(source.get_text()), (name, lang, page.number)
                    for widget in source.widgets() or []:
                        assert widget.field_value and source.rect.contains(widget.rect), (name, widget.field_name)
                        assert compact(widget.field_value) in compact(source.get_text()), (
                            name, lang, widget.field_name, "text clipped in PDF appearance")
                    assert len(page.get_links()) == len(source.get_links()), name
                assert "Nter" in designed[0].get_text() and "Innovasur" in designed[0].get_text(), name
                primary = {"Datos": "CityBrain", "IA": "Match Intelligence", "Decision": "FC Assistant",
                           "Software": "FC Assistant", "Deporte": "Match Intelligence"}[profile]
                assert primary in designed[1].get_text(), name
                assert not any(term in designed[1].get_text() for term in ("WorldCore", "WP07", "IMM")), name
                assert any("doi.org" in link.get("uri", "") for link in designed[1].get_links()), name
    print("10 designed PDFs and editable forms checked.")


if __name__ == "__main__":
    main()
