"""Plain-language descriptions for the public homepage."""

WORK = [
    ("Calibración del campo", "Pitch calibration",
     "Relacioné puntos visibles del campo con el vídeo para situar las jugadas en un mapa.",
     "Linked visible pitch landmarks to video to place plays on a map.",
     "Comprobé la alineación con las líneas del campo y con vistas reservadas para la evaluación.",
     "I checked alignment against pitch lines and views reserved for evaluation."),
    ("Detección de jugadores", "Player detection",
     "Desarrollé y comparé métodos para detectar jugadores en vídeo, incluidos los que aparecen a pequeña escala.",
     "Developed and compared methods for detecting players in video, including players far from the camera.",
     "Revisé detecciones perdidas, duplicados y tiempo de procesamiento.",
     "Reviewed missed detections, duplicates and processing time."),
    ("Seguimiento de jugadores", "Player tracking",
     "Relacioné detecciones entre fotogramas para reconstruir trayectorias y estudiar los cruces entre jugadores.",
     "Linked detections across frames to reconstruct trajectories and study player crossings.",
     "Comprobé cuándo una trayectoria se interrumpía o se asociaba al jugador equivocado.",
     "Checked when a track was interrupted or associated with the wrong player."),
    ("Detección del balón", "Ball detection",
     "Comparé detecciones del balón y utilicé el movimiento entre fotogramas para revisar las alternativas.",
     "Compared ball detections and used movement across frames to review alternatives.",
     "Separé los casos por tamaño y velocidad para analizar los errores.",
     "Grouped cases by size and speed to analyse errors."),
    ("Predicción de posiciones", "Position prediction",
     "Preparé secuencias de posiciones, entrené modelos de predicción y comparé sus resultados con métodos de referencia.",
     "Prepared position sequences, trained prediction models and compared their results with baseline methods.",
     "Evalué las predicciones en partidos separados del entrenamiento y distinguí los casos con jugadores visibles y ocultos.",
     "Evaluated predictions on matches held out from training, separating visible and hidden players."),
]


def set_copy(element, spanish, english):
    element.clear()
    element.string = spanish
    element["data-en"] = english


def home_copy(soup):
    set_copy(soup.select_one("#inicio p"),
             "Soy ingeniero informático especializado en Sistemas de Información. He desarrollado software para integrar datos, preparado y evaluado modelos de IA y creado herramientas para comparar alternativas.",
             "I am a computer engineer specialising in Information Systems. I have developed software to integrate data, prepared and evaluated AI models, and built tools to compare alternatives.")
    for paragraph in soup.select("#perfil p"):
        if paragraph.get_text().startswith("Innovasur"):
            set_copy(paragraph,
                     "Innovasur · Desarrollador de software · Marzo–octubre de 2025 · Jaén. Extraje y transformé datos geográficos públicos e integré información mediante APIs REST.",
                     "Innovasur · Software Developer · March–October 2025 · Jaén. I extracted and transformed public geospatial data and integrated information through REST APIs.")
    units = soup.select(".bench .unit")
    if len(units) != len(WORK):
        raise ValueError("Unexpected homepage work sections")
    for unit, (title, title_en, work, work_en, check, check_en) in zip(units, WORK):
        set_copy(unit.h4, title, title_en)
        set_copy(unit.div.p, work, work_en)
        set_copy(unit.aside.small, "Qué comprobé", "What I checked")
        set_copy(unit.aside.p, check, check_en)
    bench = soup.select_one(".bench")
    set_copy(bench.small, "Proyecto de máster", "Master's project")
    set_copy(bench.h3, "Trabajo con vídeo y datos", "Work with video and data")
    set_copy(bench.find("p"),
             "Desarrollé y evalué herramientas para analizar vídeo, seguir objetos y estimar posiciones.",
             "Developed and evaluated tools to analyse video, track objects and estimate positions.")
    summaries = [
        ("Aprendizaje automático · Visión por computador", "Machine learning · Computer vision"),
        ("Optimización · Simulación", "Optimization · Simulation"),
        ("SQL · Extracción e integración de datos", "SQL · Data extraction and integration"),
        ("Aplicaciones web · APIs REST", "Web applications · REST APIs"),
        ("Análisis de vídeo · Seguimiento", "Video analysis · Tracking"),
    ]
    for row, (es, en) in zip(soup.select(".cvrow"), summaries):
        set_copy(row.select_one("p"), es, en)
