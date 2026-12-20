from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.pagesizes import A4
from docx import Document
from docx.shared import Pt, Mm, RGBColor
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from xml.sax.saxutils import escape

from cv_content import PROFILES, ATS_SKILLS, NTER, INNOVASUR, FC, SIM, DOI

LINKS = ["https://jcvcict.github.io/", "https://github.com/jcvcict", "https://www.linkedin.com/in/juan-carlos-vargas-camacho-a52506373/"]
CASES = {"IA": "match-intelligence", "Datos": "citybrain", "Decision": "fc-assistant",
         "Software": "fc-assistant", "Deporte": "match-intelligence"}


def add_hyperlink(paragraph, url):
    relationship = paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True)
    link = OxmlElement("w:hyperlink")
    link.set(qn("r:id"), relationship)
    run = OxmlElement("w:r")
    properties = OxmlElement("w:rPr")
    colour = OxmlElement("w:color")
    colour.set(qn("w:val"), "174536")
    properties.append(colour)
    run.append(properties)
    text = OxmlElement("w:t")
    text.text = url
    run.append(text)
    link.append(run)
    paragraph._p.append(link)

def build(language="es"):
    private = Path.home() / "Documents" / "Juan-Carlos-Vargas-CV-ATS"
    if language == "en":
        private = private / "en"
    private.mkdir(parents=True, exist_ok=True)
    output = Path.home() / "Documents" / "Juan-Carlos-Vargas-CV-ATS" / "PDF-ATS" / ("en" if language == "en" else "")
    output.mkdir(parents=True, exist_ok=True)
    i = int(language == "en")
    pick = lambda es, en: (es, en)[i]
    for key, profile in PROFILES.items():
        title = profile["title"][i]
        case_url = LINKS[0] + "projects/" + CASES[key] + ("/en/" if i else "/")
        match_body = profile["match"][2 + i]
        if key == "Deporte":
            match_body += pick(
                " En validación a 1 s, WorldCore obtuvo 3,55 m frente a 4,33 m de IMM en jugadores ocultos.",
                " At 1 s on validation data, WorldCore achieved 3.55 m versus IMM's 4.33 m for hidden players.")
        selected = {
            "Datos": [(pick("ETL de DERA", "DERA ETL"), pick("Preparé un ejemplo independiente que consulta provincias de DERA mediante WFS, valida códigos y coordenadas y exporta los datos a CSV.", "Built an independent example that queries DERA province data through WFS, validates codes and coordinates, and exports the data to CSV.")), ("Match Intelligence", match_body)],
            "IA": [("Match Intelligence", match_body), ("FC Assistant", FC[i])],
            "Decision": [("FC Assistant", FC[i]), (pick("Simulador de partidos", "Match simulator"), SIM[i])],
            "Software": [("FC Assistant", pick("Desarrollé la interfaz Angular y servicios NestJS para configurar criterios y consultar resultados. Usé MongoDB, Redis y Docker Compose.", "Built the Angular interface and NestJS services for configuring criteria and viewing results. Used MongoDB, Redis and Docker Compose.")), ("Match Intelligence", match_body)],
            "Deporte": [("Match Intelligence", match_body), ("FC Assistant", FC[i])],
        }[key]
        blocks = [
            ("title", "Juan Carlos Vargas Camacho"), ("sub", title),
            ("body", pick("Portafolio: ", "Portfolio: ") + LINKS[0]),
            ("body", "GitHub: " + LINKS[1]), ("body", "LinkedIn: " + LINKS[2]),
            ("body", profile["summary"][i]),
            ("head", pick("Experiencia profesional", "Professional experience")),
            ("sub", pick("Nter Tech Services | Big Data Engineer (prácticas)", "Nter Tech Services | Big Data Engineer Intern")),
            ("body", pick("Enero–abril 2026 | Jornada parcial | Jaén", "January–April 2026 | Part-time | Jaén") + ". " + NTER[i]),
            ("sub", pick("Innovasur | Desarrollador de software", "Innovasur | Software Developer")),
            ("body", pick("Marzo–octubre 2025 | Jaén", "March–October 2025 | Jaén") + ". " + INNOVASUR[i]),
            ("head", pick("Formación", "Education")),
            ("sub", pick("Máster en Ingeniería Informática | Universidad de Jaén", "Master's in Computer Engineering | University of Jaén")),
            ("body", pick("En curso. TFM sobre análisis de córneres mediante visión por computador.", "In progress. Thesis on corner kick analysis using computer vision.")),
            ("sub", pick("Grado en Ingeniería Informática | Universidad de Jaén", "Degree in Computer Engineering | University of Jaén")),
            ("body", pick("Julio de 2025. Especialidad en Sistemas de Información. TFG: FC Assistant, Matrícula de Honor.", "July 2025. Information Systems specialisation. Undergraduate thesis: FC Assistant, with honours.")),
            ("head", pick("Proyectos seleccionados", "Selected projects")),
        ]
        for heading, body in selected:
            blocks.extend([("sub", heading), ("body", body)])
        blocks.extend([
            ("body", pick("Proyecto: ", "Project: ") + case_url),
            ("head", pick("Competencias técnicas", "Technical skills")),
        ])
        for row in ATS_SKILLS[key]:
            detail = row[3] if i and len(row) == 4 else row[2]
            blocks.append(("body", row[i] + " · " + detail))
        blocks.extend([
            ("head", pick("Publicación", "Publication")),
            ("body", "FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System. IDEAL 2025. " + DOI),
        ])
        doc = Document()
        sec = doc.sections[0]
        sec.page_width, sec.page_height = Mm(210), Mm(297)
        sec.top_margin = sec.bottom_margin = Mm(15)
        sec.left_margin = sec.right_margin = Mm(22)
        normal = doc.styles["Normal"]
        normal.font.name = "Arial"
        normal.font.size = Pt(10)
        normal.font.color.rgb = RGBColor.from_string("202A26")
        normal.paragraph_format.space_after = Pt(3)
        normal.paragraph_format.line_spacing = 1.05
        for name, size, before, after in (("Title", 20, 0, 5), ("Heading 1", 13, 8, 4), ("Heading 2", 11, 2, 2)):
            style = doc.styles[name]
            style.font.name = "Arial"
            style.font.size = Pt(size)
            style.font.bold = True
            style.font.color.rgb = RGBColor.from_string("174536" if name == "Heading 1" else "202A26")
            style.paragraph_format.space_before = Pt(before)
            style.paragraph_format.space_after = Pt(after)
            style.paragraph_format.line_spacing = 1.05
            style.paragraph_format.keep_with_next = True
            for border in style.element.xpath("./w:pPr/w:pBdr"):
                border.getparent().remove(border)
            fonts = style.element.xpath("./w:rPr/w:rFonts")
            if fonts:
                for attribute in ("asciiTheme", "hAnsiTheme", "eastAsiaTheme", "cstheme"):
                    fonts[0].attrib.pop(qn("w:" + attribute), None)
        styles = getSampleStyleSheet()
        pdfstyles = {
            "title": ParagraphStyle("CVTitle", fontName="Helvetica-Bold", fontSize=20, leading=23, spaceAfter=5),
            "sub": ParagraphStyle("CVSub", fontName="Helvetica-Bold", fontSize=11, leading=14, spaceAfter=3),
            "head": ParagraphStyle("CVHead", fontName="Helvetica-Bold", fontSize=13, leading=16, textColor=colors.HexColor("#174536"), spaceBefore=8, spaceAfter=4),
            "body": ParagraphStyle("CVBody", fontName="Helvetica", fontSize=10.5, leading=13, spaceAfter=5),
        }
        story = []
        urls = sorted(LINKS + [DOI, case_url], key=len, reverse=True)
        for kind, value in blocks:
            if kind == "break":
                doc.add_page_break()
                story.append(PageBreak())
                continue
            if kind == "title":
                doc.add_heading(value, 0)
            elif kind == "head":
                doc.add_heading(value, 1)
            elif kind == "sub":
                doc.add_heading(value, 2)
            else:
                paragraph = doc.add_paragraph()
                url = next((u for u in urls if u in value), None)
                if url:
                    before, after = value.split(url, 1)
                    paragraph.add_run(before)
                    add_hyperlink(paragraph, url)
                    paragraph.add_run(after)
                else:
                    paragraph.add_run(value)
            url = next((u for u in urls if u in value), None)
            if url:
                before, after = value.split(url, 1)
                markup = escape(before) + f'<link href="{url}">{url}</link>' + escape(after)
            else:
                markup = escape(value)
            story.append(Paragraph(markup, pdfstyles[kind]))
        base = output / f"CV-Juan-Carlos-Vargas-{key}"
        doc.save(private / (base.name + ".docx"))
        SimpleDocTemplate(str(base) + ".pdf", pagesize=A4, rightMargin=22*mm, leftMargin=22*mm,
            topMargin=15*mm, bottomMargin=15*mm, title=title + " | Juan Carlos Vargas Camacho",
            author="Juan Carlos Vargas Camacho").build(story)

if __name__ == "__main__":
    build()
    build("en")
