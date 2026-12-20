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


SKILLS = [
    ("Integración de datos geográficos", "Geospatial data integration", "Python · SQL · QGIS", "Python · SQL · QGIS",
     "He extraído y transformado datos geográficos de fuentes públicas para incorporarlos a una aplicación. También he trabajado con mapas y capas de información en QGIS.",
     "I extracted and transformed public geospatial data for an application. I also worked with maps and geographic layers in QGIS."),
    ("Búsqueda de información e IA generativa", "Information retrieval and generative AI",
     "Búsqueda de información · IA generativa", "Information retrieval · Generative AI",
     "Conozco cómo se buscan documentos relevantes y cómo se pueden usar para aportar contexto a las respuestas de un sistema de IA.",
     "I understand how relevant documents can be retrieved and used to provide context for AI-generated answers."),
    ("Desarrollo de aplicaciones", "Application development", "TypeScript · Angular · NestJS", "TypeScript · Angular · NestJS",
     "He desarrollado interfaces web y servicios para configurar aplicaciones, consultar datos e intercambiar información entre sistemas.",
     "I built web interfaces and services for configuring applications, querying data and exchanging information between systems."),
    ("Bases de datos", "Databases", "SQL Server · PostgreSQL · MongoDB · Redis", "SQL Server · PostgreSQL · MongoDB · Redis",
     "He realizado consultas SQL y trabajado con datos de aplicaciones y series temporales. Utilicé distintas bases de datos según las necesidades del proyecto.",
     "I wrote SQL queries and worked with application data and time series, using different databases for each project's needs."),
    ("Optimización y toma de decisiones", "Optimization and decision support", "Optimización combinatoria · Búsqueda local", "Combinatorial optimization · Local search",
     "He desarrollado herramientas para comparar alternativas según varios criterios y buscar combinaciones que respeten límites de presupuesto.",
     "I built tools to compare alternatives against several criteria and search for combinations within budget limits."),
    ("Simulación", "Simulation", "Modelado de agentes · Métodos numéricos", "Agent modelling · Numerical methods",
     "Construí un simulador para estudiar cómo cambian las decisiones y el movimiento de los jugadores al variar las condiciones de juego.",
     "I built a simulator to study how player decisions and movement change under different playing conditions."),
    ("Aprendizaje automático y visión", "Machine learning and computer vision", "Python · WEKA · PyTorch", "Python · WEKA · PyTorch",
     "He preparado datos, entrenado modelos y evaluado sus predicciones. En mi proyecto de máster trabajo con vídeo para detectar y seguir jugadores.",
     "I prepared data, trained models and evaluated predictions. My master's project uses video to detect and track players."),
    ("Integración y despliegue", "Integration and deployment", "APIs REST · Docker · Bash", "REST APIs · Docker · Bash",
     "He conectado aplicaciones mediante APIs y organizado servicios con Docker. En el proyecto del máster separé la interfaz de las tareas de procesamiento de vídeo.",
     "I connected applications through APIs and organized services with Docker. In my master's project I separated the interface from video processing tasks."),
]


def project_overview(soup):
    for selector, title, title_en, context, context_en, work, work_en in [
        ("#tfm", "Análisis de vídeo y seguimiento", "Video analysis and tracking",
         "Match Intelligence · TFM en curso", "Match Intelligence · Master's thesis in progress",
         "Desarrollo herramientas para detectar jugadores en vídeo, seguir sus movimientos y situarlos en un mapa del campo. También preparo y evalúo modelos para predecir posiciones.",
         "I develop tools to detect players in video, track their movement and place them on a pitch map. I also prepare and evaluate position prediction models."),
        ("#tfg", "Selección de plantillas", "Squad selection",
         "FC Assistant · TFG con Matrícula de Honor", "FC Assistant · Undergraduate thesis with honours",
         "Desarrollé una aplicación para comparar jugadores y buscar combinaciones según sus posiciones, el presupuesto y las preferencias del usuario.",
         "I developed an application to compare players and search for combinations based on positions, budget and user preferences."),
        ("#citybrain", "Integración de datos geográficos", "Geospatial data integration",
         "CityBrain · Innovasur", "CityBrain · Innovasur",
         "Extraje datos geográficos públicos de la Junta de Andalucía y desarrollé procesos para transformarlos e incorporarlos a una aplicación. También trabajé con APIs para intercambiar datos.",
         "I extracted public geospatial data from the Andalusian government and developed processes to transform and integrate it into an application. I also worked with APIs for data exchange."),
    ]:
        block = soup.select_one(selector)
        set_copy(block.h3, title, title_en)
        set_copy(block.small, context, context_en)
        set_copy(block.p, work, work_en)
    comparison = soup.select_one("#tfg details")
    paragraphs = comparison.select("p")
    set_copy(paragraphs[0],
             "Primero descarto las opciones que superan el presupuesto. Después comparo las restantes según los criterios y pesos elegidos. Si dos opciones obtienen la misma puntuación, priorizo la más barata.",
             "I first exclude options over budget. I then compare the remaining options using the selected criteria and weights. If two options have the same score, I prefer the cheaper one.")
    set_copy(paragraphs[1],
             "La demostración prueba todas las opciones de uno o dos jugadores. El proyecto completo utiliza métodos de búsqueda para formar una plantilla de once.",
             "The demo checks all one- or two-player options. The full project uses search methods to build an eleven-player squad.")
    simulation = soup.select_one(".simulationStudy").select("p")
    set_copy(simulation[0],
             "Construí un simulador en el que cada jugador observa su entorno, compara acciones y elige una. Puedo variar las condiciones y comparar las decisiones.",
             "I built a simulator in which each player observes the surroundings, compares actions and chooses one. I can vary conditions and compare decisions.")
    set_copy(simulation[1],
             "Cuando un rival bloquea la línea de pase, el simulador compara pasar con avanzar llevando el balón.",
             "When an opponent blocks the passing lane, the simulator compares passing with carrying the ball forward.")


def research_copy(soup):
    articles = soup.select("#investigacion article")
    paper = articles[0]
    citation = "FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System"
    set_copy(paper.small, "Publicación científica · IDEAL 2025", "Research publication · IDEAL 2025")
    paper.h3.attrs.pop("lang", None)
    set_copy(paper.h3, "Sistema de ayuda para seleccionar plantillas", "Squad selection decision support")
    if not paper.select_one("details"):
        details = soup.new_tag("details")
        summary = soup.new_tag("summary")
        set_copy(summary, "Referencia bibliográfica", "Bibliographic reference")
        details.append(summary)
        reference = soup.new_tag("p", lang="en")
        reference.string = citation
        details.append(reference)
        paper.div.append(details)
    collaboration = articles[1]
    set_copy(collaboration.h3, "Universidad de Jaén y Real Jaén CF", "University of Jaén and Real Jaén CF")
    set_copy(collaboration.p,
             "La universidad y el club firmaron un acuerdo para desarrollar herramientas de apoyo a decisiones deportivas. Mi TFM estudia el análisis de córneres mediante vídeo.",
             "The university and club signed an agreement to develop sports decision support tools. My master's thesis studies corner kicks through video analysis.")


def home_copy(soup):
    set_copy(soup.select_one("#inicio p"),
             "Soy ingeniero informático especializado en Sistemas de Información. He desarrollado software para integrar datos, preparado y evaluado modelos de IA y creado herramientas para comparar alternativas.",
             "I am a computer engineer specialising in Information Systems. I have developed software to integrate data, prepared and evaluated AI models, and built tools to compare alternatives.")
    for paragraph in soup.select("#perfil p"):
        if paragraph.get_text().startswith("Innovasur"):
            set_copy(paragraph,
                     "Innovasur · Desarrollador de software · Marzo–octubre de 2025 · Jaén. Extraje y transformé datos geográficos públicos e integré información mediante APIs REST.",
                     "Innovasur · Software Developer · March–October 2025 · Jaén. I extracted and transformed public geospatial data and integrated information through REST APIs.")
    details = soup.select("#competencias details")
    if len(details) != len(SKILLS):
        raise ValueError("Unexpected skills sections")
    for detail, (title, title_en, tools, tools_en, work, work_en) in zip(details, SKILLS):
        set_copy(detail.summary.span, title, title_en)
        set_copy(detail.strong, tools, tools_en)
        set_copy(detail.p, work, work_en)
    project_overview(soup)
    research_copy(soup)
    for link, es, en in zip(soup.select(".proofs .actions a"),
                            ("Vídeo y seguimiento", "Selección de plantillas", "Integración de datos"),
                            ("Video and tracking", "Squad selection", "Data integration")):
        set_copy(link, es, en)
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
