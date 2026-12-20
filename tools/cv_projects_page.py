"""Lay out the role-specific project page in the original CV's visual style."""
import pymupdf as pdf

from cv_projects import ORDER, PROJECTS

NAVY = (0.07, 0.13, 0.23)
TEAL = (0, 0.34, 0.30)
LIME = (0.66, 0.88, 0.23)
PALE = (0.90, 0.93, 0.94)
WHITE = (1, 1, 1)


def project_page(doc, profile, lang, bold_xref, fit_size):
    """Replace the template's second page with the relevant project order."""
    i = int(lang == "en")
    pick = lambda es, en: (es, en)[i]
    original = doc[1]
    width, height = original.rect.width, original.rect.height
    clips = {
        "match": (264, 121, 561, 288),
        "fc": (30, 421, 243, 541),
        "simulator": (30, 565, 243, 685),
    }
    images = {
        key: original.get_pixmap(matrix=pdf.Matrix(2, 2), clip=pdf.Rect(rect),
                                 annots=False).tobytes("png")
        for key, rect in clips.items()
    }
    del original
    doc.delete_page(1)
    page = doc.new_page(width=width, height=height)
    page.draw_rect(page.rect, color=None, fill=(0.97, 0.98, 0.98))

    def label(x, y, value, size=10, color=NAVY, bold=False):
        page.insert_text((x, y), value, fontsize=size,
                         fontname="hebo" if bold else "helv", color=color)

    def field(name, rect, value, size, color=NAVY, bold=False, multiline=False):
        w = pdf.Widget()
        w.field_name = name
        w.field_type = pdf.PDF_WIDGET_TYPE_TEXT
        w.rect = pdf.Rect(rect)
        w.field_flags = 4096 if multiline else 0
        w.text_font = "Helv"
        w.text_fontsize = size
        w.text_color = color
        w.text_fontsize = fit_size(w, value, bold)
        w.field_value = value
        annot = page.add_widget(w)
        xref = annot.xref
        doc.xref_set_key(xref, "DV", pdf.get_pdf_str(value))
        doc.xref_set_key(xref, "TU", pdf.get_pdf_str(value))
        if bold:
            ap = int(doc.xref_get_key(xref, "AP/N")[1].split()[0])
            doc.xref_set_key(ap, "Resources/Font/Helv", f"{bold_xref} 0 R")
            da = doc.xref_get_key(xref, "DA")[1].replace("/Helv", "/HeBo")
            doc.xref_set_key(xref, "DA", pdf.get_pdf_str(da))

    def link(rect, url):
        page.insert_link({"kind": pdf.LINK_URI, "from": pdf.Rect(rect), "uri": url})

    page.draw_rect(pdf.Rect(12, 9, 583, 75), color=NAVY, fill=NAVY)
    page.draw_rect(pdf.Rect(12, 73, 583, 76), color=LIME, fill=LIME)
    label(32, 37, pick("Proyectos e investigación", "Projects and research"), 20, WHITE, True)
    label(32, 57, pick("Experiencia aplicada", "Selected work"), 10, LIME)
    label(390, 37, "JUAN CARLOS VARGAS CAMACHO", 8.5, WHITE)

    for n, key in enumerate(ORDER[profile]):
        project = PROJECTS[key]
        top = (91, 296, 494)[n]
        image_y = top + 44
        field(f"p2_title_{n}", (30, top, 425, top + 23), project["name"][i], 17 if n == 0 else 14,
              bold=True)
        field(f"p2_context_{n}", (30, top + 24, 565, top + 39), project["context"][i], 9.5, TEAL)
        image_rect = pdf.Rect(30, image_y, 243, image_y + 120)
        if key == "citybrain":
            page.draw_rect(image_rect, color=NAVY, fill=NAVY)
            label(42, image_y + 20, pick("Integración de datos", "Data integration"), 11, WHITE, True)
            label(42, image_y + 34, pick("ESQUEMA ILUSTRATIVO", "ILLUSTRATIVE DIAGRAM"), 7, LIME)
            steps = pick(("Extracción", "Proceso", "Integración"), ("Extract", "Process", "Integrate"))
            for x, name in zip((42, 108, 174), steps):
                page.draw_rect(pdf.Rect(x, image_y + 50, x + 56, image_y + 79),
                               color=LIME, fill=NAVY, width=0.7)
                label(x + 3, image_y + 69, name, 7.5, WHITE, True)
            slug = "citybrain"
        elif key == "match-ai":
            page.draw_rect(image_rect, color=NAVY, fill=NAVY)
            label(42, image_y + 20, pick("Predicción de posiciones", "Position prediction"), 11, WHITE, True)
            label(42, image_y + 34, pick("ESQUEMA ILUSTRATIVO", "ILLUSTRATIVE DIAGRAM"), 7, LIME)
            points = [(52, 94), (74, 81), (96, 70), (118, 63), (140, 58), (162, 55)]
            for a, b in zip(points, points[1:]):
                page.draw_line((a[0], image_y + a[1]), (b[0], image_y + b[1]), color=LIME, width=1.5)
            for x, y in points:
                page.draw_circle((x, image_y + y), 2.5, color=WHITE, fill=WHITE)
            label(44, image_y + 111, pick("Secuencia de posiciones", "Position sequence"), 7, WHITE)
            slug = "match-intelligence"
        else:
            art = "fc" if key.startswith("fc-") else "match" if key.startswith("match-") else "simulator"
            page.insert_image(image_rect, stream=images[art])
            slug = "fc-assistant" if art == "fc" else "match-intelligence" if art == "match" else "simulator"
        label(30, image_y + 133, project["caption"][i], 8, TEAL)
        link(image_rect, f"https://jcvcict.github.io/projects/{slug}/" + ("en/" if i else ""))
        label(258, image_y + 13, pick("Mi aportación", "My contribution"), 10, TEAL, True)
        field(f"p2_work_{n}", (258, image_y + 19, 565, image_y + 71),
              project["work"][i], 10.2, multiline=True)
        label(258, image_y + 86, pick("Resultado y alcance", "Outcome and scope"), 10, TEAL, True)
        field(f"p2_result_{n}", (258, image_y + 91, 565, image_y + 145),
              project["result"][i], 10.2, multiline=True)
        if n < 2:
            page.draw_line((30, top + 193), (565, top + 193), color=PALE, width=1)

    page.draw_rect(pdf.Rect(25, 690, 570, 795), color=PALE, fill=PALE)
    label(36, 708, pick("PUBLICACIÓN CIENTÍFICA / IDEAL 2025", "RESEARCH PUBLICATION / IDEAL 2025"),
          9, TEAL, True)
    field("p2_publication", (36, 715, 559, 746),
          "FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System.",
          10, multiline=True)
    field("p2_authors", (36, 750, 559, 766),
          pick("J. C. Vargas-Camacho, F. J. Quesada-Real y Á. Labella",
               "J. C. Vargas-Camacho, F. J. Quesada-Real and Á. Labella"), 9.5)
    label(36, 783, "DOI 10.1007/978-3-032-10489-2_41", 9.5, TEAL, True)
    link((36, 771, 240, 786), "https://doi.org/10.1007/978-3-032-10489-2_41")
    page.draw_line((30, 808), (565, 808), color=PALE, width=1)
    label(30, 823, "Juan Carlos Vargas Camacho", 8, NAVY, True)
    label(241, 823, "jcvcict.github.io", 8, TEAL, True)
    label(545, 823, "2 / 2", 8, TEAL, True)
    link((241, 813, 315, 827), "https://jcvcict.github.io/")
