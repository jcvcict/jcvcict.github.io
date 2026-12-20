"""Verified CV copy. Profiles change emphasis while sharing the same career history."""

PROFILES = {
    "Datos": {
        "title": ("Ingeniería de datos", "Data Engineering"),
        "summary": (
            "Ingeniero informático con experiencia en extracción e integración de datos geográficos. En CityBrain desarrollé procesos ETL para fuentes públicas de la Junta de Andalucía. También he preparado series temporales para evaluar modelos de predicción.",
            "Computer engineer with experience extracting and integrating geospatial data. At CityBrain I developed ETL processes for public Andalusian government sources. I have also prepared time series for predictive model evaluation."),
        "skills": [
            ("ETL y extracción web", "Web extraction and ETL", "Extracción de datos públicos de DERA y transformación de información geográfica para CityBrain.", "Extracted public DERA data and transformed geospatial information for CityBrain."),
            ("SQL", "SQL", "Consultas con CTE, vistas y procedimientos almacenados en SQL Server.", "Queried SQL Server using CTEs, views and stored procedures."),
            ("Datos espaciales y temporales", "Spatial and temporal data", "Consultas de trayectorias con PostgreSQL y TimescaleDB; revisión de capas en QGIS.", "Queried trajectories with PostgreSQL and TimescaleDB and reviewed layers in QGIS."),
            ("Preparación para modelos", "Model preparation", "Preparación de ventanas temporales con Python y separación de partidos para validación.", "Prepared temporal windows in Python and split matches for validation.")],
        "tools": ("Python · SQL Server · PostgreSQL · TimescaleDB · QGIS · WEKA", "Python · SQL Server · PostgreSQL · TimescaleDB · QGIS · WEKA"),
        "match": ("Preparación de series temporales", "Temporal data preparation",
                  "Preparé ventanas de posiciones y marqué la visibilidad de los jugadores. Separé los partidos de entrenamiento y validación para comparar el error por horizonte.",
                  "I prepared position windows and labelled player visibility. I separated training and validation matches to compare errors by forecast horizon."),
    },
    "IA": {
        "title": ("Inteligencia artificial y visión por computador", "AI and Computer Vision"),
        "summary": (
            "Ingeniero informático centrado en aprendizaje automático y visión por computador. En mi TFM trabajo con vídeo de fútbol y predicción temporal de posiciones. He entrenado y evaluado modelos con Python y WEKA.",
            "Computer engineer focused on machine learning and computer vision. My master's thesis explores football video and temporal position prediction. I have trained and evaluated models with Python and WEKA."),
        "skills": [
            ("Aprendizaje automático", "Machine learning", "Con WEKA he realizado exploración, preprocesamiento, entrenamiento y evaluación de modelos.", "Used WEKA for exploration, preprocessing, training and model evaluation."),
            ("Predicción temporal", "Temporal prediction", "Entrenamiento de WorldCore causal y comparación con IMM según la visibilidad de los jugadores.", "Trained causal WorldCore and compared it with IMM by player visibility."),
            ("Visión por computador", "Computer vision", "Experimentos con detección, calibración y seguimiento de jugadores en vídeo.", "Experimented with player detection, calibration and tracking in video."),
            ("Recuperación de información", "Information retrieval", "Conocimientos de embeddings y generación aumentada por recuperación (RAG).", "Knowledge of embeddings and retrieval-augmented generation (RAG).")],
        "tools": ("Python · PyTorch · YOLO · WEKA · embeddings · RAG", "Python · PyTorch · YOLO · WEKA · embeddings · RAG"),
        "match": ("Predicción de posición a un segundo", "Position prediction at one second",
                  "Entrené WorldCore causal con 116.188 episodios de 13 partidos. En validación a 1 s, el error medio en jugadores ocultos fue de 3,55 m frente a 4,33 m de IMM.",
                  "I trained causal WorldCore on 116,188 episodes from 13 matches. At 1 s on validation data, mean error for hidden players was 3.55 m versus 4.33 m for IMM."),
    },
    "Decision": {
        "title": ("Optimización y ayuda a la decisión", "Optimization and Decision Support"),
        "summary": (
            "Ingeniero informático especializado en problemas de selección y optimización combinatoria. En FC Assistant combiné TOPSIS, colonia de hormigas y búsqueda local para seleccionar plantillas bajo restricciones de presupuesto y química.",
            "Computer engineer focused on selection and combinatorial optimization. In FC Assistant I combined TOPSIS, ant colony optimization and local search to select squads under budget and chemistry constraints."),
        "skills": [
            ("Decisión multicriterio", "Multi-criteria decision making", "Aplicación de TOPSIS para ordenar candidatos por rol a partir de criterios ponderados.", "Applied TOPSIS to rank candidates by role using weighted criteria."),
            ("Optimización combinatoria", "Combinatorial optimization", "Búsqueda de plantillas con colonia de hormigas y búsqueda local bajo restricciones.", "Searched for squads using ant colony optimization and local search under constraints."),
            ("Simulación por agentes", "Agent-based simulation", "Modelado de decisiones de pase y conducción mediante funciones de utilidad.", "Modelled passing and carrying decisions with utility functions."),
            ("Evaluación de modelos", "Model evaluation", "Comparación de errores de predicción por horizonte y visibilidad en series temporales.", "Compared prediction errors by horizon and visibility in time series.")],
        "tools": ("TOPSIS · colonia de hormigas · búsqueda local · Python · simulación", "TOPSIS · ant colony optimization · local search · Python · simulation"),
        "match": ("Evaluación bajo incertidumbre", "Evaluation under uncertainty",
                  "Comparé WorldCore e IMM para predecir posiciones cuando los jugadores eran visibles u ocultos. En validación a 1 s, cada método obtuvo mejores resultados en un grupo distinto.",
                  "I compared WorldCore and IMM for visible and hidden players. At 1 s on validation data, each method performed better in a different group."),
    },
    "Software": {
        "title": ("Desarrollo de software full stack", "Full-stack Software Development"),
        "summary": (
            "Ingeniero informático con experiencia en desarrollo de interfaces, servicios REST e integración de datos. En Innovasur trabajé en CityBrain y en FC Assistant desarrollé una aplicación con Angular y NestJS.",
            "Computer engineer experienced in building interfaces, REST services and data integrations. At Innovasur I worked on CityBrain; for FC Assistant I developed an Angular and NestJS application."),
        "skills": [
            ("Angular y TypeScript", "Angular and TypeScript", "Desarrollo de la interfaz de FC Assistant para configurar criterios y consultar resultados.", "Built the FC Assistant interface for configuring criteria and viewing results."),
            ("NestJS y servicios REST", "NestJS and REST services", "Implementación de servicios para gestionar presupuesto y prioridades e integrar datos mediante REST.", "Implemented services for budgets and priorities and integrated data through REST."),
            ("Persistencia y despliegue", "Persistence and deployment", "Uso de MongoDB, Redis y Docker Compose en FC Assistant.", "Used MongoDB, Redis and Docker Compose in FC Assistant."),
            ("Procesamiento asíncrono", "Asynchronous processing", "Separación de la API FastAPI y las tareas de vídeo con Celery y RabbitMQ en Match Intelligence.", "Separated the FastAPI service from video tasks using Celery and RabbitMQ in Match Intelligence.")],
        "tools": ("TypeScript · Angular · NestJS · React · FastAPI · Docker Compose", "TypeScript · Angular · NestJS · React · FastAPI · Docker Compose"),
        "match": ("Arquitectura de procesamiento de vídeo", "Video processing architecture",
                  "En Match Intelligence separé la interfaz, la API FastAPI y las tareas de análisis de vídeo. Celery y RabbitMQ permiten ejecutar el procesamiento en segundo plano.",
                  "In Match Intelligence I separated the interface, FastAPI service and video analysis tasks. Celery and RabbitMQ run processing in the background."),
    },
    "Deporte": {
        "title": ("Analítica deportiva y tecnología del fútbol", "Sports Analytics and Football Technology"),
        "summary": (
            "Ingeniero informático dedicado al análisis de fútbol mediante visión por computador y optimización. Mi TFM estudia la reconstrucción de córneres a partir de vídeo. En FC Assistant desarrollé un sistema de selección de plantillas.",
            "Computer engineer working on football analysis through computer vision and optimization. My master's thesis studies corner kick reconstruction from video. In FC Assistant I developed a squad selection system."),
        "skills": [
            ("Seguimiento de jugadores", "Player tracking", "Revisión de detecciones y trayectorias de jugadores a partir de vídeo de partidos.", "Reviewed player detections and trajectories from match video."),
            ("Calibración del campo", "Pitch calibration", "Proyección de posiciones sobre un mapa 2D mediante referencias del terreno de juego.", "Projected positions onto a 2D map using pitch references."),
            ("Selección de plantillas", "Squad selection", "Aplicación de TOPSIS y búsqueda combinatoria con restricciones de presupuesto y química.", "Applied TOPSIS and combinatorial search under budget and chemistry constraints."),
            ("Simulación de juego", "Match simulation", "Comparación de decisiones de pase y conducción mediante funciones de utilidad.", "Compared passing and carrying decisions using utility functions.")],
        "tools": ("Python · visión por computador · seguimiento · TOPSIS · simulación", "Python · computer vision · tracking · TOPSIS · simulation"),
        "match": ("Análisis de córneres", "Corner kick analysis",
                  "Relacioné vídeo, detecciones y proyecciones en un mapa 2D para revisar jugadas. En el TFM evalúo la predicción de posiciones durante oclusiones.",
                  "I linked video, detections and 2D projections to review plays. My thesis evaluates position prediction during occlusions."),
    },
}

NTER = (
    "Formación y ejercicios iniciales con Apache Spark y Hadoop.",
    "Completed introductory training and exercises with Apache Spark and Hadoop.")
INNOVASUR = (
    "Extraje datos públicos de DERA y desarrollé procesos ETL para CityBrain. Usé REST, Eclipse EDC y ODRL.",
    "Extracted public DERA data and developed ETL processes for CityBrain. Used REST, Eclipse EDC and ODRL.")
FC = (
    "Ordené candidatos por rol con TOPSIS y combiné colonia de hormigas y búsqueda local para seleccionar onces bajo restricciones de presupuesto y química.",
    "Ranked candidates by role with TOPSIS and combined ant colony optimization with local search to select lineups under budget and chemistry constraints.")
SIM = (
    "Modelé la elección de acciones mediante funciones de utilidad. Comparé el pase y la conducción cuando un rival cerraba la línea de pase.",
    "Modelled action selection using utility functions. Compared passing and carrying when an opponent closed the passing lane.")
DOI = "https://doi.org/10.1007/978-3-032-10489-2_41"

ATS_SKILLS = {
    "Datos": [
        ("Integración", "Integration", "ETL, scraping web, Python, WFS"),
        ("Bases de datos", "Databases", "SQL Server, PostgreSQL, TimescaleDB"),
        ("Análisis espacial", "Spatial analysis", "QGIS"),
        ("Modelos y recuperación", "Models and retrieval", "WEKA, embeddings y RAG (conocimientos)", "WEKA, embeddings and RAG (knowledge)")],
    "IA": [
        ("Aprendizaje automático", "Machine learning", "Python, PyTorch, WEKA"),
        ("Visión por computador", "Computer vision", "YOLO, detección, calibración, seguimiento", "YOLO, detection, calibration, tracking"),
        ("Predicción temporal", "Temporal prediction", "WorldCore, IMM"),
        ("Recuperación", "Retrieval", "Embeddings, RAG (conocimientos)", "Embeddings, RAG (knowledge)")],
    "Decision": [
        ("Decisión multicriterio", "Multi-criteria decision making", "TOPSIS"),
        ("Optimización", "Optimization", "Colonia de hormigas, búsqueda local", "Ant colony optimization, local search"),
        ("Simulación", "Simulation", "Agentes, funciones de utilidad", "Agents, utility functions"),
        ("Evaluación", "Evaluation", "Python, series temporales", "Python, time series")],
    "Software": [
        ("Frontend", "Frontend", "Angular, React, TypeScript"),
        ("Backend", "Backend", "NestJS, FastAPI, REST"),
        ("Datos y tareas", "Data and tasks", "MongoDB, Redis, Celery, RabbitMQ"),
        ("Entorno", "Environment", "Docker Compose, Gradle, Bash")],
    "Deporte": [
        ("Vídeo", "Video", "Detección, seguimiento, calibración", "Detection, tracking, calibration"),
        ("Predicción", "Prediction", "WorldCore, IMM, Python"),
        ("Selección", "Selection", "TOPSIS, colonia de hormigas, búsqueda local", "TOPSIS, ant colony optimization, local search"),
        ("Simulación", "Simulation", "Agentes, funciones de utilidad", "Agents, utility functions")],
}


def designed_fields(profile, lang):
    """Map the copy to the owner's original editable PDF layout."""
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
        "p1_texto_26": "FC Assistant · 10/10",
        "p1_texto_27": pick("Máster · Matrícula de Honor", "Master's · Honours"),
        "p1_texto_28": pick("Entornos virtuales y simulación · 9,8/10", "Virtual Environments and Simulation · 9.8/10"),
        "p1_texto_29": pick("Expediente de grado", "Undergraduate record"),
        "p1_texto_30": pick("Media 7,37/10. Bases de datos distribuidas: 9,7/10. Análisis y métodos numéricos: 9,5/10.", "Average 7.37/10. Distributed Databases: 9.7/10. Numerical Analysis and Methods: 9.5/10."),
        "p1_texto_31": pick("Minería web", "Web Mining"),
        "p1_texto_32": "9,1/10" if not i else "9.1/10",
        "p1_texto_33": pick("Herramientas y métodos", "Tools and methods"),
        "p1_texto_34": data["tools"][i],
        "p2_texto_1": pick("Proyectos e investigación", "Projects and research"),
        "p2_texto_2": data["title"][i],
        "p2_texto_3": "JUAN CARLOS VARGAS CAMACHO",
        "p2_texto_4": "Match Intelligence",
        "p2_texto_5": pick("TFM · EN CURSO", "THESIS · IN PROGRESS"),
        "p2_texto_6": pick("Vídeo y reconstrucción del terreno de juego", "Video and pitch reconstruction"),
        "p2_texto_7": data["match"][i],
        "p2_texto_8": data["match"][2 + i],
        "p2_texto_9": pick(
            "Error final medio a 1 s en validación. En ocultos, WorldCore obtuvo 3,55 m e IMM 4,33 m. En visibles, IMM obtuvo 0,65 m y WorldCore 0,83 m. Elegí la época en validación.",
            "Mean final error at 1 s on validation data. For hidden players, WorldCore achieved 3.55 m and IMM 4.33 m. For visible players, IMM achieved 0.65 m and WorldCore 0.83 m. I selected the epoch on validation data."),
        "p2_texto_10": "FC Assistant",
        "p2_texto_11": pick("TFG · Sistema de ayuda a la decisión", "Undergraduate thesis · Decision support system"),
        "p2_texto_12": FC[i],
        "p2_texto_13": pick("Simulador de partidos", "Match simulator"),
        "p2_texto_14": pick("Máster · Entornos virtuales y simulación", "Master's · Virtual Environments and Simulation"),
        "p2_texto_15": SIM[i],
        "p2_texto_16": pick("PUBLICACIÓN CIENTÍFICA   /   IDEAL 2025", "RESEARCH PUBLICATION   /   IDEAL 2025"),
        "p2_texto_17": "FC Assistant. Enhancing Squad Selection in EA SPORTS FC Ultimate Team with an Intelligent Decision Support System.",
        "p2_texto_18": pick("J. C. Vargas-Camacho, F. J. Quesada-Real y Á. Labella", "J. C. Vargas-Camacho, F. J. Quesada-Real and Á. Labella"),
    }
    for j, (es, en, body_es, body_en) in enumerate(data["skills"]):
        fields[f"p1_texto_{10 + 2*j}"] = (es, en)[i]
        fields[f"p1_texto_{11 + 2*j}"] = (body_es, body_en)[i]
    if profile == "IA":
        fields["p2_texto_8"] = pick(
            "Entrené WorldCore causal con 116.188 episodios de 13 partidos y validé en otros tres partidos.",
            "I trained causal WorldCore on 116,188 episodes from 13 matches and validated on three other matches.")
    if profile == "Software":
        fields["p2_texto_9"] = pick(
            "La API delega las tareas de análisis a Celery mediante RabbitMQ. El procesamiento se ejecuta en segundo plano.",
            "The API delegates analysis tasks to Celery through RabbitMQ. Processing runs in the background.")
        fields["p2_texto_12"] = pick(
            "Desarrollé la interfaz Angular y los servicios NestJS para configurar criterios y consultar resultados. Usé MongoDB y Redis y coordiné los servicios con Docker Compose.",
            "Built the Angular interface and NestJS services for configuring criteria and viewing results. Used MongoDB, Redis and Docker Compose.")
    if profile in ("Datos", "Software"):
        fields["p2_texto_13"] = "ETL de DERA" if not i else "DERA ETL"
        fields["p2_texto_14"] = pick("Ejemplo público · Datos geográficos", "Public example · Geospatial data")
        fields["p2_texto_15"] = pick(
            "Preparé un ejemplo independiente que consulta provincias de DERA mediante WFS, valida códigos y coordenadas y exporta los datos a CSV.",
            "Built an independent example that queries DERA province data through WFS, validates codes and coordinates, and exports the data to CSV.")
    return fields
