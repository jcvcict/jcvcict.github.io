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

# Five applied skills per profile, with Spanish and English versions.
SKILLS = {
    "Datos": [
        ("Preparación de datos", "Preparé ventanas de posiciones y separé partidos para entrenamiento y validación.", "Data preparation", "I prepared position windows and separated matches for training and validation."),
        ("SQL Server", "Usé CTE, vistas y procedimientos almacenados para consultar registros.", "SQL Server", "I used CTEs, views and stored procedures to query records."),
        ("PostgreSQL y TimescaleDB", "Consulté intervalos de trayectorias por instante de juego.", "PostgreSQL and TimescaleDB", "I queried trajectory intervals by match time."),
        ("QGIS y datos espaciales", "Revisé capas geográficas y relaciones de proximidad.", "QGIS and spatial data", "I reviewed geographic layers and proximity relationships."),
        ("Modelos y recuperación", "Usé WEKA para explorar, preprocesar, entrenar y evaluar. Conozco embeddings y RAG.", "Models and retrieval", "I used WEKA for exploration, preprocessing, training and evaluation. I know embeddings and RAG.")],
    "IA": [
        ("Preparación de secuencias", "Preparé ventanas temporales por partido y marqué la visibilidad.", "Sequence preparation", "I prepared temporal windows by match and marked visibility."),
        ("Predicción de posición", "Comparé WorldCore e IMM a 1 s en jugadores visibles y ocultos.", "Position prediction", "I compared WorldCore and IMM at 1 s for visible and hidden players."),
        ("Visión por computador", "Experimenté con detección, calibración y seguimiento de jugadores.", "Computer vision", "I experimented with detection, calibration and player tracking."),
        ("Pose y evaluación", "El piloto WP07 usa referencias estimadas y una división dentro del mismo partido.", "Pose evaluation", "The WP07 pilot uses estimated references and a split within one match."),
        ("WEKA y recuperación", "Trabajé con WEKA en exploración, preprocesamiento, entrenamiento y evaluación. Conozco RAG.", "WEKA and retrieval", "I used WEKA for exploration, preprocessing, training and evaluation. I know RAG.")],
    "Decision": [
        ("TOPSIS", "Ordené candidatos por rol con criterios ponderados en FC Assistant.", "TOPSIS", "I ranked candidates by role using weighted criteria in FC Assistant."),
        ("Colonia de hormigas", "Exploré onces bajo restricciones de presupuesto y química.", "Ant colony optimization", "I explored lineups under budget and chemistry constraints."),
        ("Búsqueda local", "Combiné búsqueda local y colonia de hormigas en el TFG.", "Local search", "I combined local search and ant colony optimization in my undergraduate project."),
        ("Funciones de utilidad", "Comparé el pase y la conducción cuando se cerraba una línea de pase.", "Utility functions", "I compared passing and carrying when a passing lane closed."),
        ("Simulación por agentes", "Separé la elección de acciones del movimiento de los agentes.", "Agent-based simulation", "I separated action selection from agent movement.")],
    "Software": [
        ("Angular y TypeScript", "Implementé la interfaz de FC Assistant para configurar criterios y consultar resultados.", "Angular and TypeScript", "I implemented the FC Assistant interface for configuring criteria and viewing results."),
        ("NestJS y REST", "Desarrollé servicios para presupuesto y prioridades e integraciones REST.", "NestJS and REST", "I developed services for budget and priorities and REST integrations."),
        ("MongoDB y Redis", "Usé MongoDB y Redis en FC Assistant.", "MongoDB and Redis", "I used MongoDB and Redis in FC Assistant."),
        ("FastAPI y Celery", "Separé la API y las tareas de vídeo con Celery y RabbitMQ.", "FastAPI and Celery", "I separated the API and video tasks using Celery and RabbitMQ."),
        ("Docker Compose y Gradle", "Coordiné servicios con Docker Compose y usé Gradle y Bash en el entorno de desarrollo.", "Docker Compose and Gradle", "I coordinated services with Docker Compose and used Gradle and Bash in development.")],
    "Deporte": [
        ("Vídeo y posiciones", "Sincronicé vídeo y trayectorias para revisar cruces de jugadores.", "Video and positions", "I synchronised video and trajectories to review player crossings."),
        ("Calibración", "Usé referencias del campo para proyectar posiciones sobre un mapa 2D.", "Calibration", "I used pitch references to project positions onto a 2D map."),
        ("Predicción temporal", "Comparé WorldCore e IMM por visibilidad a un segundo.", "Temporal prediction", "I compared WorldCore and IMM by visibility at one second."),
        ("Selección de plantillas", "Apliqué TOPSIS y búsqueda de combinaciones bajo restricciones.", "Squad selection", "I applied TOPSIS and constrained combinatorial search."),
        ("Simulación", "Comparé decisiones de pase y conducción con funciones de utilidad.", "Simulation", "I compared passing and carrying decisions using utility functions.")],
}
from build_cvs import PROFILES as ES_PROFILES
from cv_english import PROFILES as EN_PROFILES

MATCH = {
    "Datos": ("Preparación de series temporales", "Separé partidos de entrenamiento y validación y marqué la visibilidad de las posiciones.", "Comparé errores por horizonte y visibilidad. Las proyecciones dependen de la calibración.",
              "Temporal data preparation", "I separated training and validation matches and marked position visibility.", "I compared errors by horizon and visibility. Projections depend on calibration."),
    "IA": ("Predicción de posición a 1 s", "Entrené WorldCore causal con 116.188 episodios de 13 partidos. Validé en partidos separados.", "En ocultos: 3,55 m frente a 4,33 m de IMM. En visibles: 0,83 m frente a 0,65 m de IMM.",
           "Position prediction at 1 s", "I trained causal WorldCore on 116,188 episodes from 13 matches, with separate validation matches.", "Hidden: 3.55 m versus 4.33 m for IMM. Visible: 0.83 m versus 0.65 m for IMM."),
    "Decision": ("Decisiones bajo incertidumbre", "Separé la acción elegida por cada agente de su movimiento en el simulador.", "Comparé alternativas cuando un rival cerraba la línea de pase.",
                 "Decisions under uncertainty", "I separated each agent's action choice from its movement in the simulator.", "I compared alternatives when an opponent closed the passing lane."),
    "Software": ("Vídeo y procesamiento", "Separé la interfaz, la API FastAPI y las tareas de análisis de vídeo.", "Celery y RabbitMQ permiten ejecutar las tareas en segundo plano.",
                 "Video processing", "I separated the interface, FastAPI service and video analysis tasks.", "Celery and RabbitMQ run tasks in the background."),
    "Deporte": ("Análisis de córneres", "Relacioné vídeo, detecciones y proyecciones en un mapa 2D para revisar jugadas.", "En validación a 1 s, WorldCore obtuvo 3,55 m en ocultos frente a 4,33 m de IMM.",
                "Corner kick analysis", "I linked video, detections and 2D projections to review plays.", "At 1 s on validation data, WorldCore achieved 3.55 m for hidden players versus 4.33 m for IMM."),
}

def field_values(profile, lang):
    en = lang == "en"
    title, intro, _, tools = (EN_PROFILES if en else ES_PROFILES)[profile]
    choose = lambda es, eng: eng if en else es
    result = {
        "p1_texto_1": "JUAN CARLOS\nVARGAS CAMACHO",
        "p1_texto_2": title,
        "p1_texto_3": intro,
        "p1_texto_4": choose("Innovasur · Desarrollo de software", "Innovasur · Software Developer"),
        "p1_texto_5": choose("Marzo–octubre 2025 · CityBrain · Jaén", "March–October 2025 · CityBrain · Jaén"),
        "p1_texto_6": choose("Extraje datos de DERA por scraping y desarrollé ETL geoespaciales. Usé REST, Eclipse EDC y ODRL.",
                             "I scraped DERA data and developed geospatial ETL. I used REST, Eclipse EDC and ODRL."),
        "p1_texto_7": choose("Nter Tech Services · Prácticas Big Data", "Nter Tech Services · Big Data Intern"),
        "p1_texto_8": choose("Ene–abr 2026 · Parcial, Jaén. Inicio con Spark y Hadoop.",
                             "Jan–Apr 2026 · Part-time, Jaén. Introductory Spark and Hadoop tasks."),
        "p1_texto_19": choose("Máster en Ingeniería Informática", "Master's in Computer Engineering"),
        "p1_texto_20": choose("Universidad de Jaén · En curso", "University of Jaén · In progress"),
        "p1_texto_21": choose("TFM sobre análisis de córneres mediante visión por computador.", "Thesis on corner kick analysis using computer vision."),
        "p1_texto_22": choose("Grado en Ingeniería Informática", "Degree in Computer Engineering"),
        "p1_texto_23": choose("Universidad de Jaén · Julio de 2025", "University of Jaén · July 2025"),
        "p1_texto_24": choose("Especialidad en Sistemas de Información.", "Specialisation in Information Systems."),
        "p1_texto_25": choose("TFG · Matrícula de Honor", "Undergraduate project · Honours"),
        "p1_texto_26": "FC Assistant",
        "p1_texto_27": choose("Publicación · IDEAL 2025", "Publication · IDEAL 2025"),
        "p1_texto_28": choose("FC Assistant · Capítulo de congreso", "FC Assistant · Conference chapter"),
        "p1_texto_29": choose("Autores", "Authors"),
        "p1_texto_30": choose("J. C. Vargas-Camacho, F. J. Quesada-Real y Á. Labella.", "J. C. Vargas-Camacho, F. J. Quesada-Real and Á. Labella."),
        "p1_texto_31": choose("Área", "Area"),
        "p1_texto_32": choose("Ayuda a la decisión", "Decision support"),
        "p1_texto_33": choose("Métodos y herramientas", "Methods and tools"),
        "p1_texto_34": tools,
        "p2_texto_1": choose("Proyectos e investigación", "Projects and research"),
        "p2_texto_2": title,
        "p2_texto_3": "JUAN CARLOS VARGAS CAMACHO",
        "p2_texto_4": "Match Intelligence",
        "p2_texto_5": choose("TFM  /  EN CURSO", "THESIS  /  IN PROGRESS"),
        "p2_texto_6": choose("Vídeo y reconstrucción del terreno de juego", "Video and pitch reconstruction"),
        "p2_texto_7": MATCH[profile][3 if en else 0],
        "p2_texto_8": MATCH[profile][4 if en else 1],
        "p2_texto_9": MATCH[profile][5 if en else 2],
        "p2_texto_10": "FC Assistant",
        "p2_texto_11": choose("TFG · Ayuda a la decisión", "Undergraduate project · Decision support"),
        "p2_texto_12": choose("Usé TOPSIS para ordenar candidatos por rol y combiné colonia de hormigas y búsqueda local para explorar onces con restricciones de presupuesto y química.",
                              "I used TOPSIS to rank candidates by role and combined ant colony optimization with local search to explore lineups under budget and chemistry constraints."),
        "p2_texto_13": choose("Simulador de partidos", "Match simulator"),
        "p2_texto_14": choose("Máster · Entornos virtuales y simulación", "Master's · Virtual environments and simulation"),
        "p2_texto_15": choose("Modelé decisiones mediante funciones de utilidad y comparé el pase y la conducción cuando un rival cerraba la línea de pase.",
                              "I modelled decisions with utility functions and compared passing and carrying when an opponent closed the passing lane."),
        "p2_texto_16": choose("PUBLICACIÓN CIENTÍFICA   /   IDEAL 2025", "RESEARCH PUBLICATION   /   IDEAL 2025"),
        "p2_texto_17": "FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System.",
        "p2_texto_18": choose("J. C. Vargas-Camacho, F. J. Quesada-Real y Á. Labella", "J. C. Vargas-Camacho, F. J. Quesada-Real and Á. Labella"),
    }
    for j, row in enumerate(SKILLS[profile]):
        title, body = row[2:4] if en else row[0:2]
        result[f"p1_texto_{9+2*j}"] = title
        result[f"p1_texto_{10+2*j}"] = body
    return result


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
              "MÉRITOS ACADÉMICOS": "ACADEMIC ACHIEVEMENTS",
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


def build(template, profile, lang):
    doc = pdf.open(stream=template, filetype="pdf")
    if lang == "en":
        translate_labels(doc[0])
    values = field_values(profile, lang)
    bold_names = {"p1_texto_1", "p1_texto_2", "p1_texto_4", "p1_texto_7",
                  *(f"p1_texto_{n}" for n in range(9, 19, 2)),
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
                6: (33.5, 315, 332, 350), 7: (33.5, 351, 332, 366),
                8: (33.5, 367, 332, 392), 9: (33.5, 421, 332, 437),
                10: (33.5, 438, 332, 480), 11: (33.5, 489, 332, 505),
                12: (33.5, 506, 332, 540), 13: (33.5, 552, 332, 568),
                14: (33.5, 569, 332, 603), 15: (33.5, 615, 332, 631),
                16: (33.5, 632, 332, 666), 17: (33.5, 678, 332, 694),
                18: (33.5, 695, 332, 760),
            }
            if name.startswith("p1_texto_") and int(name.rsplit("_", 1)[1]) in positions:
                widget.rect = pdf.Rect(positions[int(name.rsplit("_", 1)[1])])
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
    title = (EN_PROFILES if lang == "en" else ES_PROFILES)[profile][0]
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
