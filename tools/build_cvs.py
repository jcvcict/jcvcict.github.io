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

PROFILES = {
    "IA": ("Inteligencia artificial y visión por computador",
        "Desarrollo experimentos de visión y predicción temporal. Preparo secuencias por partido y comparo modelos con filtros de movimiento según la visibilidad.",
        [("Predicción de posición", "Entrené WorldCore causal con 116.188 episodios de 13 partidos. En validación, a 1 s, obtuvo 3,55 m de error final medio en 9.147 episodios ocultos frente a 4,33 m de IMM. En 9.501 visibles, IMM obtuvo 0,65 m y WorldCore 0,83 m. Elegí la época en validación."),
         ("Visión y pose", "Experimenté con detección, calibración y seguimiento. El piloto WP07 de pose usa referencias estimadas y una división dentro del mismo partido. Su alcance es distinto del experimento de posición."),
         ("Flujo de aprendizaje automático", "He trabajado con WEKA en exploración, preprocesamiento, entrenamiento y evaluación. Conozco recuperación de información, embeddings y generación aumentada por recuperación (RAG).")],
        "Python · PyTorch · YOLO · WEKA · embeddings · RAG"),
    "Decision": ("Sistemas de ayuda a la decisión",
        "Ingeniero informático centrado en optimización y ayuda a la decisión. En FC Assistant combiné la ordenación de candidatos con la búsqueda de combinaciones bajo restricciones.",
        [("FC Assistant", "En mi TFG utilicé TOPSIS para ordenar candidatos por rol y colonia de hormigas y búsqueda local para explorar onces bajo restricciones de presupuesto y química."),
         ("Simulación por agentes", "Separé la elección de acciones mediante funciones de utilidad del movimiento de los agentes. Comparé el pase y la conducción al cerrar un rival la línea de pase.")],
        "TOPSIS · optimización combinatoria · colonia de hormigas · búsqueda local · funciones de utilidad"),
    "Datos": ("Análisis e ingeniería de datos",
        "Ingeniero informático con experiencia en integración geoespacial y preparación de series temporales. Desarrollo extractores ETL y consultas SQL para analizar datos.",
        [("CityBrain · Integración geoespacial", "Desarrollé extractores y procesos ETL para incorporar datos geográficos de distintas fuentes. Trabajé con servicios REST para integrar información."),
         ("Match Intelligence · Datos temporales", "Preparé ventanas de posiciones y marqué la visibilidad. Separé partidos de entrenamiento y validación para comparar el error según el horizonte y la visibilidad."),
         ("SQL y datos espaciales", "Usé CTE, vistas y procedimientos almacenados en SQL Server. Consulté trayectorias por intervalos con PostgreSQL y TimescaleDB y revisé capas geográficas con QGIS."),
         ("Preparación de modelos", "He trabajado con WEKA en exploración, preprocesamiento, entrenamiento y evaluación. Conozco las bases de recuperación de información, embeddings y RAG.")],
        "Apache Spark · Hadoop · Python · SQL Server · PostgreSQL · TimescaleDB · QGIS · ETL"),
    "Software": ("Desarrollo de software full stack",
        "Desarrollo interfaces y servicios para configurar criterios y consultar resultados. He trabajado con Angular y NestJS en FC Assistant e integraciones REST en CityBrain.",
        [("FC Assistant · Aplicación de selección", "Implementé la interfaz Angular y servicios NestJS para configurar presupuesto y prioridades. Utilicé MongoDB y Redis y coordiné los servicios con Docker Compose."),
         ("Match Intelligence · Procesamiento de vídeo", "Separé la interfaz, la API FastAPI y las tareas de análisis. Utilicé Celery y RabbitMQ para procesar vídeo en segundo plano."),
         ("CityBrain · Integración", "Trabajé con interfaces e integraciones REST, extractores geográficos y tareas de intercambio de datos con Eclipse EDC y ODRL. Utilicé Gradle y Bash en el entorno de desarrollo.")],
        "TypeScript · Angular · NestJS · React · Python · FastAPI · Docker Compose"),
    "Deporte": ("Analítica deportiva y tecnología del fútbol",
        "Desarrollo herramientas para analizar jugadas y comparar decisiones deportivas. En mi TFM estudio cómo reconstruir córneres a partir de vídeo de una cámara.",
        [("Match Intelligence · Análisis de córneres", "Relacioné vídeo, detecciones y proyecciones en un mapa 2D. Revisé cruces de jugadores y referencias de cámara para distinguir observaciones de estimaciones."),
         ("Predicción durante oclusiones", "En validación con partidos separados, WorldCore obtuvo 3,55 m de error medio de posición a 1 s con jugadores ocultos frente a 4,33 m de IMM. En visibles, IMM obtuvo 0,65 m y WorldCore 0,83 m. Elegí la época en validación."),
         ("FC Assistant · Selección de plantillas", "Desarrollé un sistema de selección bajo restricciones de presupuesto, roles y química. El método combina TOPSIS con búsqueda de combinaciones.")],
        "Seguimiento de jugadores · calibración · Python · PyTorch · optimización")
}
LINKS = ["https://jcvcict.github.io/", "https://github.com/jcvcict", "https://www.linkedin.com/in/juan-carlos-vargas-camacho-a52506373/"]
DOI = "https://doi.org/10.1007/978-3-032-10489-2_41"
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
    from cv_english import PROFILES as EN_PROFILES
    private = Path.home() / "Documents" / "Juan-Carlos-Vargas-CV-ATS"
    if language == "en":
        private = private / "en"
    private.mkdir(parents=True, exist_ok=True)
    output = Path.home() / "Documents" / "Juan-Carlos-Vargas-CV-ATS" / "PDF-ATS" / ("en" if language == "en" else "")
    output.mkdir(parents=True, exist_ok=True)
    for key, (title, intro, projects, skills) in (EN_PROFILES if language == "en" else PROFILES).items():
        case_url = LINKS[0] + "projects/" + CASES[key] + ("/en/" if language == "en" else "/")
        blocks = [
            ("title", "Juan Carlos Vargas Camacho"), ("sub", title),
            ("body", ("Portfolio: " if language == "en" else "Portafolio: ") + LINKS[0]), ("body", "GitHub: " + LINKS[1]),
            ("body", "LinkedIn: " + LINKS[2]), ("body", intro),
            ("head", "Experiencia profesional"),
            ("sub", "Nter Tech Services · Big Data Engineer (prácticas)"),
            ("body", "Enero – abril de 2026 · Jornada parcial · Jaén. Realicé tareas introductorias con Apache Spark y Hadoop y cursé formación complementaria."),
            ("sub", "Innovasur · Desarrollo de software"),
            ("body", "Marzo – octubre de 2025 · Jaén. CityBrain"),
            ("body", "Extraje información pública de DERA, de la Junta de Andalucía, mediante scraping web y desarrollé procesos ETL para integrar datos geográficos. Trabajé con servicios REST, Eclipse EDC y políticas ODRL."),
            ("head", "Formación"),
            ("sub", "Máster en Ingeniería Informática · Universidad de Jaén"),
            ("body", "En curso. TFM sobre análisis de córneres mediante visión por computador."),
            ("sub", "Grado en Ingeniería Informática · Universidad de Jaén"),
            ("body", "Julio de 2025. Especialidad en Sistemas de Información. TFG: FC Assistant, Matrícula de Honor."),
            ("head", "Proyectos relevantes"),
        ]
        for heading, body in projects:
            blocks.extend([("sub", heading), ("body", body)])
        blocks.append(("body", ("Project evidence: " if language == "en" else "Evidencia del proyecto: ") + case_url))
        blocks.extend([("head", "Herramientas y métodos"), ("body", skills),
            ("head", "Publicación y presentación"),
            ("body", "Vargas-Camacho, J. C., Quesada-Real, F. J. y Labella, Á. FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System."),
            ("body", "IDEAL 2025, pp. 483–495. " + DOI)])
        if language == "en":
            translations = {
                "Experiencia profesional": "Professional experience",
                "Nter Tech Services · Big Data Engineer (prácticas)": "Nter Tech Services · Big Data Engineer Intern",
                "Enero – abril de 2026 · Jornada parcial · Jaén. Realicé tareas introductorias con Apache Spark y Hadoop y cursé formación complementaria.": "January–April 2026 · Part-time · Jaén. I completed introductory tasks with Apache Spark and Hadoop and took further training.",
                "Innovasur · Desarrollo de software": "Innovasur · Software Developer",
                "Marzo – octubre de 2025 · Jaén. CityBrain": "March–October 2025 · Jaén. CityBrain",
                "Extraje información pública de DERA, de la Junta de Andalucía, mediante scraping web y desarrollé procesos ETL para integrar datos geográficos. Trabajé con servicios REST, Eclipse EDC y políticas ODRL.": "I extracted public DERA information from the Andalusian government through web scraping and developed ETL processes to integrate geospatial data. I worked with REST services, Eclipse EDC and ODRL policies.",
                "Formación": "Education",
                "Máster en Ingeniería Informática · Universidad de Jaén": "Master’s in Computer Engineering · University of Jaén",
                "En curso. TFM sobre análisis de córneres mediante visión por computador.": "In progress. Thesis on corner kick analysis using computer vision.",
                "Grado en Ingeniería Informática · Universidad de Jaén": "Degree in Computer Engineering · University of Jaén",
                "Julio de 2025. Especialidad en Sistemas de Información. TFG: FC Assistant, Matrícula de Honor.": "July 2025. Specialisation in Information Systems. Undergraduate project: FC Assistant, with honours.",
                "Proyectos relevantes": "Selected projects",
                "Herramientas y métodos": "Tools and methods",
                "Publicación y presentación": "Publication and presentation",
                "Vargas-Camacho, J. C., Quesada-Real, F. J. y Labella, Á. FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System.": "Vargas-Camacho, J. C., Quesada-Real, F. J., and Labella, Á. FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System."
            }
            blocks = [(kind, translations.get(value, value)) for kind, value in blocks]
        doc = Document()
        sec = doc.sections[0]
        sec.page_width, sec.page_height = Mm(210), Mm(297)
        sec.top_margin = sec.bottom_margin = Mm(15)
        sec.left_margin = sec.right_margin = Mm(22)
        normal = doc.styles["Normal"]
        normal.font.name = "Arial"
        normal.font.size = Pt(10.5)
        normal.font.color.rgb = RGBColor.from_string("202A26")
        normal.paragraph_format.space_after = Pt(4)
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
