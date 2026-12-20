"""Spanish and English CV copy, focused on work a recruiter can understand."""

PROFILES = {
    "Datos": {
        "title": ("Ingeniería de datos", "Data Engineering"),
        "summary": (
            "Ingeniero informático con experiencia en extracción, transformación e integración de datos. En Innovasur desarrollé procesos para incorporar información geográfica pública a CityBrain.",
            "Computer engineer experienced in extracting, transforming and integrating data. At Innovasur I developed processes to bring public geospatial data into CityBrain."),
        "skills": [
            ("Extracción e integración", "Extraction and integration", "Extracción de datos web y desarrollo de procesos ETL para integrarlos en aplicaciones.", "Extracted web data and developed ETL processes to integrate it into applications."),
            ("SQL", "SQL", "Consultas con vistas, expresiones de tabla y procedimientos almacenados en SQL Server.", "Queried SQL Server using views, common table expressions and stored procedures."),
            ("Datos geográficos", "Geospatial data", "Revisión de capas geográficas con QGIS y consulta de datos de localización.", "Reviewed geographic layers with QGIS and queried location data."),
            ("Preparación de datos", "Data preparation", "Preparación de series temporales con Python para entrenar y evaluar modelos.", "Prepared time series in Python to train and evaluate models.")],
        "tools": ("Python · SQL Server · PostgreSQL · TimescaleDB · QGIS", "Python · SQL Server · PostgreSQL · TimescaleDB · QGIS"),
    },
    "IA": {
        "title": ("Inteligencia artificial y visión por computador", "AI and Computer Vision"),
        "summary": (
            "Ingeniero informático con experiencia en preparación de datos, entrenamiento y evaluación de modelos. En mi TFM trabajo con vídeo de fútbol para detectar jugadores y predecir sus posiciones.",
            "Computer engineer experienced in data preparation, model training and evaluation. My master's thesis uses football video to detect players and predict their positions."),
        "skills": [
            ("Aprendizaje automático", "Machine learning", "Exploración, preprocesamiento, entrenamiento y evaluación de modelos con WEKA.", "Explored and preprocessed data, trained models and evaluated them using WEKA."),
            ("Visión por computador", "Computer vision", "Detección y seguimiento de jugadores en vídeo y proyección de sus posiciones al campo.", "Detected and tracked players in video and projected their positions onto the pitch."),
            ("Predicción temporal", "Time-series prediction", "Preparación de secuencias de posiciones y comparación de predicciones en partidos separados.", "Prepared position sequences and compared predictions on separate matches."),
            ("Recuperación de información", "Information retrieval", "Conocimientos de embeddings y generación aumentada por recuperación (RAG).", "Knowledge of embeddings and retrieval-augmented generation (RAG).")],
        "tools": ("Python · PyTorch · YOLO · WEKA", "Python · PyTorch · YOLO · WEKA"),
    },
    "Decision": {
        "title": ("Optimización y ayuda a la decisión", "Optimization and Decision Support"),
        "summary": (
            "Ingeniero informático con experiencia en el desarrollo de sistemas de ayuda a la decisión. He creado soluciones para comparar candidatos y buscar combinaciones que cumplan restricciones de presupuesto.",
            "Computer engineer experienced in building decision support systems. I developed solutions to compare candidates and search for combinations that meet budget constraints."),
        "skills": [
            ("Comparación de alternativas", "Comparing alternatives", "Ordenación de candidatos según sus atributos y las preferencias del usuario.", "Ranked candidates by their attributes and user preferences."),
            ("Optimización combinatoria", "Combinatorial optimization", "Búsqueda de combinaciones de jugadores bajo restricciones de presupuesto y compatibilidad.", "Searched for player combinations under budget and compatibility constraints."),
            ("Simulación", "Simulation", "Desarrollo de un simulador para comparar decisiones de pase y conducción.", "Built a simulator to compare passing and carrying decisions."),
            ("Evaluación", "Evaluation", "Comparación de resultados de distintos métodos sobre los mismos datos.", "Compared the results of different methods on the same data.")],
        "tools": ("Python · Optimización combinatoria · Búsqueda local · Simulación", "Python · Combinatorial optimization · Local search · Simulation"),
    },
    "Software": {
        "title": ("Desarrollo de software full stack", "Full-stack Software Development"),
        "summary": (
            "Ingeniero informático con experiencia en desarrollo de interfaces web, servicios REST e integración de datos. He desarrollado aplicaciones con Angular y NestJS y trabajado en integraciones para CityBrain.",
            "Computer engineer experienced in web interfaces, REST services and data integration. I have built applications with Angular and NestJS and worked on CityBrain integrations."),
        "skills": [
            ("Desarrollo web", "Web development", "Interfaces con Angular y TypeScript para configurar criterios y consultar resultados.", "Built Angular and TypeScript interfaces for configuring criteria and viewing results."),
            ("Servicios y APIs", "Services and APIs", "Desarrollo de servicios con NestJS e integración de datos mediante APIs REST.", "Developed NestJS services and integrated data through REST APIs."),
            ("Bases de datos", "Databases", "Uso de MongoDB y Redis en una aplicación de selección de jugadores.", "Used MongoDB and Redis in a player selection application."),
            ("Procesamiento en segundo plano", "Background processing", "Separación de la API y las tareas de análisis de vídeo con Celery y RabbitMQ.", "Separated the API from video analysis tasks using Celery and RabbitMQ.")],
        "tools": ("TypeScript · Angular · NestJS · FastAPI · Docker Compose", "TypeScript · Angular · NestJS · FastAPI · Docker Compose"),
    },
    "Deporte": {
        "title": ("Analítica deportiva y tecnología del fútbol", "Sports Analytics and Football Technology"),
        "summary": (
            "Ingeniero informático con experiencia en análisis de vídeo, seguimiento de jugadores y optimización de plantillas. Mi TFM estudia cómo reconstruir córneres a partir de vídeo.",
            "Computer engineer experienced in video analysis, player tracking and squad optimization. My master's thesis studies how to reconstruct corner kicks from video."),
        "skills": [
            ("Seguimiento de jugadores", "Player tracking", "Detección y seguimiento de jugadores en vídeo de partidos.", "Detected and tracked players in match video."),
            ("Mapas del campo", "Pitch maps", "Proyección de posiciones de jugadores sobre un mapa del campo.", "Projected player positions onto a pitch map."),
            ("Selección de plantillas", "Squad selection", "Comparación de jugadores y búsqueda de combinaciones según presupuesto y compatibilidad.", "Compared players and searched for combinations based on budget and compatibility."),
            ("Simulación de juego", "Match simulation", "Comparación de decisiones de pase y conducción en escenarios simulados.", "Compared passing and carrying decisions in simulated scenarios.")],
        "tools": ("Python · Visión por computador · Seguimiento · Optimización", "Python · Computer vision · Tracking · Optimization"),
    },
}

NTER = (
    "Formación y ejercicios iniciales con Apache Spark y Hadoop.",
    "Completed introductory training and exercises with Apache Spark and Hadoop.")
INNOVASUR = (
    "Extraje y transformé datos geográficos públicos de la Junta de Andalucía para CityBrain. Trabajé con APIs REST.",
    "Extracted and transformed public geospatial data from the Andalusian government for CityBrain. Worked with REST APIs.")
DOI = "https://doi.org/10.1007/978-3-032-10489-2_41"

ATS_SKILLS = {
    "Datos": [
        ("Integración de datos", "Data integration", "ETL, scraping web, Python", "ETL, web scraping, Python"),
        ("Bases de datos", "Databases", "SQL Server, PostgreSQL, TimescaleDB"),
        ("Datos geográficos", "Geospatial data", "QGIS, WFS"),
        ("Aprendizaje automático", "Machine learning", "WEKA")],
    "IA": [
        ("Aprendizaje automático", "Machine learning", "Python, PyTorch, WEKA"),
        ("Visión por computador", "Computer vision", "YOLO, detección y seguimiento", "YOLO, detection and tracking"),
        ("Predicción", "Prediction", "Series temporales", "Time series"),
        ("Recuperación", "Retrieval", "Embeddings, RAG (conocimientos)", "Embeddings, RAG (knowledge)")],
    "Decision": [
        ("Decisión multicriterio", "Multi-criteria decisions", "Comparación de alternativas"),
        ("Optimización", "Optimization", "Búsqueda local, optimización combinatoria", "Local search, combinatorial optimization"),
        ("Simulación", "Simulation", "Modelado por agentes", "Agent-based modelling"),
        ("Evaluación", "Evaluation", "Python, comparación de métodos", "Python, method comparison")],
    "Software": [
        ("Frontend", "Frontend", "Angular, TypeScript"),
        ("Backend", "Backend", "NestJS, FastAPI, REST"),
        ("Datos y tareas", "Data and tasks", "MongoDB, Redis, Celery, RabbitMQ"),
        ("Entorno", "Environment", "Docker Compose, Git")],
    "Deporte": [
        ("Vídeo", "Video", "Detección, seguimiento, calibración", "Detection, tracking, calibration"),
        ("Predicción", "Prediction", "Python, series temporales", "Python, time series"),
        ("Selección", "Selection", "Optimización de plantillas", "Squad optimization"),
        ("Simulación", "Simulation", "Modelado por agentes", "Agent-based modelling")],
}


def designed_fields(profile, lang):
    """Map first-page text to the original editable template."""
    i = int(lang == "en")
    pick = lambda es, en: (es, en)[i]
    data = PROFILES[profile]
    fields = {
        "p1_texto_1": "JUAN CARLOS\nVARGAS CAMACHO",
        "p1_texto_2": data["title"][i],
        "p1_texto_3": data["summary"][i],
        "p1_texto_4": pick("Nter Tech Services · Big Data Engineer (prácticas)", "Nter Tech Services · Big Data Engineer Intern"),
        "p1_texto_5": pick("Enero–abril 2026 · Jornada parcial · Jaén", "January–April 2026 · Part-time · Jaén"),
        "p1_texto_6": NTER[i],
        "p1_texto_7": pick("Innovasur · Desarrollador de software", "Innovasur · Software Developer"),
        "p1_texto_8": pick("Marzo–octubre 2025 · CityBrain · Jaén", "March–October 2025 · CityBrain · Jaén"),
        "p1_texto_9": INNOVASUR[i],
        "p1_texto_18": " ",
        "p1_texto_19": pick("Máster en Ingeniería Informática", "Master's in Computer Engineering"),
        "p1_texto_20": pick("Universidad de Jaén · En curso", "University of Jaén · In progress"),
        "p1_texto_21": pick("TFM sobre análisis de córneres mediante visión por computador.", "Thesis on corner kick analysis using computer vision."),
        "p1_texto_22": pick("Grado en Ingeniería Informática", "Degree in Computer Engineering"),
        "p1_texto_23": pick("Universidad de Jaén · Julio de 2025", "University of Jaén · July 2025"),
        "p1_texto_24": pick("Especialidad en Sistemas de Información.", "Specialisation in Information Systems."),
        "p1_texto_25": pick("TFG · Matrícula de Honor", "Undergraduate thesis · Honours"),
        "p1_texto_26": "FC Assistant",
        "p1_texto_27": pick("Publicación científica", "Research publication"),
        "p1_texto_28": pick("IDEAL 2025 · Coautor", "IDEAL 2025 · Co-author"),
        "p1_texto_29": pick("Área", "Area"),
        "p1_texto_30": pick("Ayuda a la decisión y optimización de plantillas.", "Decision support and squad optimization."),
        "p1_texto_31": pick("Referencia", "Reference"),
        "p1_texto_32": "DOI: 10.1007/978-3-032-10489-2_41",
        "p1_texto_33": pick("Tecnologías", "Technologies"),
        "p1_texto_34": data["tools"][i],
    }
    for j, (es, en, body_es, body_en) in enumerate(data["skills"]):
        fields[f"p1_texto_{10 + 2*j}"] = (es, en)[i]
        fields[f"p1_texto_{11 + 2*j}"] = (body_es, body_en)[i]
    return fields
