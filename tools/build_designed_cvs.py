"""Restore the original two-page CV design from the owner's fillable templates.

The private ZIP contains the five original *-rellenable.pdf templates.
Public files are flattened copies. Editable forms are saved under Documents.
Requires PyMuPDF and the original ZIP supplied by the owner.
"""
import argparse
from pathlib import Path
import shutil
import zipfile

import pymupdf as pdf

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = Path.home() / "Documents" / "Juan-Carlos-Vargas-CV-ATS"

from cv_content import PROFILES, designed_fields

SKILLS = PROFILES

def field_values(profile, lang):
    return designed_fields(profile, lang)


def fit_size(widget, value, bold):
    """Fit text to the original field rectangle with a small safety margin."""
    face = "hebo" if bold else "helv"
    multiline = bool(widget.field_flags & 4096)
    size = widget.text_fontsize or 9.5
    width, height = widget.rect.width - 5, widget.rect.height - 2
    while size > 7:
        lines = []
        for paragraph in value.split("\n"):
            line = ""
            for word in paragraph.split():
                candidate = (line + " " + word).strip()
                if line and multiline and pdf.get_text_length(candidate, fontname=face, fontsize=size) > width:
                    lines.append(line)
                    line = word
                else:
                    line = candidate
            lines.append(line)
        if (all(pdf.get_text_length(line, fontname=face, fontsize=size) <= width for line in lines)
                and len(lines) * size * 1.15 <= height):
            return round(size, 2)
        size -= .2
    raise ValueError(f"Field {widget.field_name} does not fit: {value}")


def translate_labels(page):
    labels = {"EXPERIENCIA PROFESIONAL": "PROFESSIONAL EXPERIENCE",
              "COMPETENCIAS APLICADAS": "APPLIED SKILLS", "FORMACIÓN": "EDUCATION",
              "MÉRITOS ACADÉMICOS": "ACADEMIC HONOURS",
              "TECNOLOGÍA APLICADA": "APPLIED TECHNOLOGY"}
    spans = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                if span["text"] in labels:
                    spans.append((span, labels[span["text"]]))
    for span, _ in spans:
        page.add_redact_annot(pdf.Rect(span["bbox"]), fill=False)
    if spans:
        page.apply_redactions(images=0, graphics=0, text=0)
    for span, text in spans:
        size = min(span["size"], 166 / pdf.get_text_length(text, fontname="hebo", fontsize=1))
        page.insert_text(span["origin"], text, fontsize=size, fontname="hebo", color=(1, 1, 1))


def correct_website_label(page):
    """Correct the spelling in the template while retaining the website link."""
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                if span["text"].startswith("Porfolio"):
                    rect = pdf.Rect(span["bbox"])
                    page.add_redact_annot(rect, fill=False)
                    page.apply_redactions(images=0, graphics=0, text=0)
                    page.insert_text(span["origin"], "Web · jcvcict.github.io",
                                     fontsize=span["size"], fontname="hebo", color=(1, 1, 1))
                    page.insert_link({"kind": pdf.LINK_URI, "from": rect,
                                      "uri": "https://jcvcict.github.io/"})
                    return


def translate_photo_credit(page):
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                if span["text"].startswith("Real Jaén CF y SINBAD"):
                    rect = pdf.Rect(span["bbox"])
                    page.add_redact_annot(rect, fill=False)
                    page.apply_redactions(images=0, graphics=0, text=0)
                    page.insert_text(span["origin"], "Real Jaén CF and SINBAD² · UJA photo, July 2026",
                                     fontsize=span["size"], fontname="hebo", color=(0, 0.34, 0.30))
                    page.insert_link({"kind": pdf.LINK_URI, "from": rect,
                                      "uri": "https://www.ujaen.es/servicios/otri/noticias/acuerdo-de-colaboracion-entre-el-real-jaen-y-el-grupo-de-investigacion-sinbad2-de-la-uja"})
                    return


def draw_data_diagram(page, lang):
    """Illustrate the public DERA example in the template's visual style."""
    navy = (0.07, 0.13, 0.23)
    mint = (0.64, 0.88, 0.23)
    white = (1, 1, 1)
    page.draw_rect(pdf.Rect(30, 564, 243, 685), color=navy, fill=navy, overlay=True)
    page.insert_text((42, 582), "DERA / ETL", fontsize=11, fontname="hebo", color=white)
    page.insert_text((42, 596), "DATOS GEOGRÁFICOS" if lang == "es" else "GEOSPATIAL DATA",
                     fontsize=6.5, fontname="helv", color=mint)
    captions = ("Fuente", "Validación", "Exportación") if lang == "es" else ("Source", "Validate", "Export")
    for (x, label), caption in zip(((42, "WFS"), (108, "ETL"), (174, "CSV")), captions):
        page.draw_rect(pdf.Rect(x, 613, x + 56, 642), color=mint, fill=navy, width=0.7)
        page.insert_text((x + 8, 632), label, fontsize=9, fontname="hebo", color=white)
        page.insert_text((x + 3, 655), caption, fontsize=7, fontname="helv", color=white)
    page.insert_text((42, 675), "IECA / ANDALUCIA", fontsize=6.5, fontname="helv", color=mint)


def build(template, profile, lang):
    doc = pdf.open(stream=template, filetype="pdf")
    if lang == "en":
        translate_labels(doc[0])
        translate_photo_credit(doc[1])
    correct_website_label(doc[0])
    if profile in ("Datos", "Software"):
        draw_data_diagram(doc[1], lang)
    values = field_values(profile, lang)
    bold_names = {"p1_texto_1", "p1_texto_2", "p1_texto_4", "p1_texto_7",
                  *(f"p1_texto_{n}" for n in range(10, 18, 2)),
                  "p1_texto_19", "p1_texto_22", "p1_texto_25", "p1_texto_27",
                  "p1_texto_29", "p1_texto_31", "p1_texto_33",
                  "p2_texto_1", "p2_texto_4", "p2_texto_7", "p2_texto_10", "p2_texto_13"}
    # Form appearances use a bold standard PDF font for headings.
    bold = doc.get_new_xref()
    doc.update_object(bold, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
    regular = doc.get_new_xref()
    doc.update_object(regular, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    doc.xref_set_key(doc.pdf_catalog(), "AcroForm/DR", f"<< /Font << /HeBo {bold} 0 R /Helv {regular} 0 R >> >>")
    doc.xref_set_key(doc.pdf_catalog(), "AcroForm/NeedAppearances", "false")
    seen = set()
    for page in doc:
        for widget in page.widgets() or []:
            name = widget.field_name
            value = values[name]
            is_bold = name in bold_names
            # Place both employers under the experience heading. The skill
            # rows start below the original applied-skills banner.
            positions = {
                6: (33.5, 310, 332, 325), 7: (33.5, 328, 332, 343),
                8: (33.5, 344, 332, 358), 9: (33.5, 359, 332, 392),
                10: (33.5, 421, 332, 438), 11: (33.5, 440, 332, 478),
                12: (33.5, 500, 332, 517), 13: (33.5, 519, 332, 557),
                14: (33.5, 579, 332, 596), 15: (33.5, 598, 332, 636),
                16: (33.5, 658, 332, 675), 17: (33.5, 677, 332, 715),
                18: (33.5, 735, 332, 760),
            }
            if name.startswith("p1_texto_"):
                number = int(name.rsplit("_", 1)[1])
                if number in positions:
                    widget.rect = pdf.Rect(positions[number])
                if 4 <= number <= 18:
                    widget.field_flags = 4096 if number in (6, 9, 11, 13, 15, 17, 18) else 0
                    widget.text_fontsize = (12 if number in (4, 7) else
                                            10.5 if number in (10, 12, 14, 16) else 9.5)
                    widget.text_color = ((0.07, 0.13, 0.23) if number in (4, 6, 7, 9, 11, 13, 15, 17)
                                         else (0, 0.34, 0.30))
            widget.text_font = "Helv"
            widget.text_fontsize = fit_size(widget, value, is_bold)
            widget.field_value = value
            widget.update()
            doc.xref_set_key(widget.xref, "DV", pdf.get_pdf_str(value))
            doc.xref_set_key(widget.xref, "TU", pdf.get_pdf_str(value))
            if is_bold:
                ap = int(doc.xref_get_key(widget.xref, "AP/N")[1].split()[0])
                doc.xref_set_key(ap, "Resources/Font/Helv", f"{bold} 0 R")
                da = doc.xref_get_key(widget.xref, "DA")[1].replace("/Helv", "/HeBo")
                doc.xref_set_key(widget.xref, "DA", pdf.get_pdf_str(da))
            seen.add(name)
    if seen != set(values):
        raise ValueError(f"Unexpected form fields: {seen ^ set(values)}")
    page = doc[1]
    projects = (("match-intelligence", (264, 121, 561, 288)),
                ("fc-assistant", (30, 421, 243, 541)),
                ("citybrain" if profile in ("Datos", "Software") else "simulator", (30, 565, 243, 685)))
    for project, rect in projects:
        url = f"https://jcvcict.github.io/projects/{project}/" + ("en/" if lang == "en" else "")
        page.insert_link({"kind": pdf.LINK_URI, "from": pdf.Rect(rect), "uri": url})
    title = PROFILES[profile]["title"][int(lang == "en")]
    doc.set_metadata({"title": f"{title} | Juan Carlos Vargas Camacho",
                      "author": "Juan Carlos Vargas Camacho"})
    return doc


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--templates", type=Path, default=ROOT / "CV-Juan-Carlos-Vargas.zip")
    args = parser.parse_args()
    with zipfile.ZipFile(args.templates) as templates:
        for lang in ("es", "en"):
            public = ROOT / "cv" / ("en" if lang == "en" else "")
            editable = PRIVATE / "PDF-editables" / lang
            ats = public / "ats"
            public.mkdir(parents=True, exist_ok=True)
            editable.mkdir(parents=True, exist_ok=True)
            ats.mkdir(parents=True, exist_ok=True)
            for profile in SKILLS:
                name = f"CV-Juan-Carlos-Vargas-{profile}"
                ats_source = PRIVATE / "PDF-ATS" / ("en" if lang == "en" else "") / (name + ".pdf")
                if not ats_source.exists():
                    raise FileNotFoundError("Run tools/build_cvs.py to generate the ATS versions first")
                shutil.copyfile(ats_source, ats / (name + ".pdf"))
                with build(templates.read(name + "-rellenable.pdf"), profile, lang) as doc:
                    doc.save(editable / (name + "-rellenable.pdf"), garbage=4, deflate=True)
                    doc.bake(annots=False, widgets=True)
                    doc.save(public / (name + ".pdf"), garbage=4, deflate=True)
                print(lang, profile, flush=True)


if __name__ == "__main__":
    main()
