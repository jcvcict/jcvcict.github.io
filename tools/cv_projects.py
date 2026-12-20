"""Recruiter-facing descriptions of the work, ordered by target role."""

PROJECTS = {
    "citybrain": {
        "name": ("Integración de datos geográficos", "Geospatial data integration"),
        "context": ("CityBrain · Innovasur", "CityBrain · Innovasur"),
        "work": (
            "Extraje datos geográficos públicos de la Junta de Andalucía mediante scraping web. Desarrollé procesos ETL para integrarlos en CityBrain.",
            "Extracted public geospatial data from the Andalusian government through web scraping. Developed ETL processes to integrate it into CityBrain."),
        "result": (
            "Trabajé también con servicios REST para el intercambio de datos. En el porfolio incluí un ejemplo público de extracción, validación y exportación.",
            "Also worked with REST services for data exchange. The portfolio includes a public example of extraction, validation and export."),
        "caption": ("Ejemplo de procesamiento de datos", "Data processing example"),
    },
    "fc-assistant": {
        "name": ("Sistema de selección de plantillas", "Squad selection system"),
        "context": ("FC Assistant · TFG", "FC Assistant · Undergraduate thesis"),
        "work": (
            "Desarrollé un sistema que compara jugadores según su posición, sus atributos y las preferencias del usuario.",
            "Developed a system that compares players by position, attributes and user preferences."),
        "result": (
            "Implementé una búsqueda de combinaciones de jugadores que tiene en cuenta el presupuesto y la compatibilidad del equipo. El trabajo se publicó en IDEAL 2025.",
            "Implemented a search for player combinations under budget and team compatibility constraints. The work was published at IDEAL 2025."),
        "caption": ("Esquema del sistema de selección", "Selection system diagram"),
    },
    "fc-software": {
        "name": ("Aplicación web de selección de jugadores", "Player selection web application"),
        "context": ("FC Assistant · TFG", "FC Assistant · Undergraduate thesis"),
        "work": (
            "Desarrollé una aplicación web con Angular y NestJS para configurar criterios de selección de jugadores y consultar los resultados.",
            "Built a web application with Angular and NestJS to configure player selection criteria and review results."),
        "result": (
            "Implementé servicios para gestionar el presupuesto y las preferencias. Integré MongoDB y Redis y utilicé Docker Compose para coordinar los servicios.",
            "Implemented services for budgets and preferences. Integrated MongoDB and Redis and used Docker Compose to coordinate services."),
        "caption": ("Esquema de la aplicación", "Application diagram"),
    },
    "match-ai": {
        "name": ("Predicción de posiciones con IA", "AI position prediction"),
        "context": ("Match Intelligence · TFM", "Match Intelligence · Master's thesis"),
        "work": (
            "Preparé secuencias de posiciones de jugadores y entrené un modelo para predecir su ubicación a corto plazo a partir de datos temporales.",
            "Prepared player position sequences and trained a model to predict short-term locations from time-series data."),
        "result": (
            "Evalué las predicciones en partidos separados de los usados para entrenar. Comparé el error con un método de referencia según la visibilidad de los jugadores.",
            "Evaluated predictions on matches held out from training. Compared errors against a baseline for visible and hidden players."),
        "caption": ("Predicción de posiciones · Esquema", "Position prediction · Diagram"),
    },
    "match-sport": {
        "name": ("Análisis de córneres mediante vídeo", "Video analysis of corner kicks"),
        "context": ("Match Intelligence · TFM", "Match Intelligence · Master's thesis"),
        "work": (
            "Desarrollé experimentos para detectar y seguir jugadores en vídeo y proyectar sus posiciones sobre un mapa del campo.",
            "Developed experiments to detect and track players in video and project their positions onto a pitch map."),
        "result": (
            "Sincronicé las vistas de vídeo y mapa para revisar jugadas. También evalué la predicción de posiciones cuando los jugadores quedan ocultos.",
            "Synchronized video and pitch-map views to review plays. Also evaluated position prediction when players are hidden."),
        "caption": ("Vídeo y mapa del campo", "Video and pitch map"),
    },
    "match-software": {
        "name": ("Procesamiento de vídeo en segundo plano", "Background video processing"),
        "context": ("Match Intelligence · TFM", "Match Intelligence · Master's thesis"),
        "work": (
            "Desarrollé una interfaz y una API con FastAPI para procesar vídeos y consultar las detecciones y las posiciones en el campo.",
            "Developed an interface and a FastAPI service to process videos and review detections and pitch positions."),
        "result": (
            "Separé las tareas de análisis de la API y utilicé Celery y RabbitMQ para ejecutarlas en segundo plano.",
            "Separated analysis tasks from the API and used Celery and RabbitMQ to run them in the background."),
        "caption": ("Vídeo y mapa del campo", "Video and pitch map"),
    },
    "simulator": {
        "name": ("Simulador de partidos", "Match simulator"),
        "context": ("Máster · Simulación por agentes", "Master's · Agent-based simulation"),
        "work": (
            "Construí un simulador en el que los jugadores eligen entre distintas acciones según su entorno y las opciones disponibles.",
            "Built a simulator in which players choose between actions based on their surroundings and available options."),
        "result": (
            "Comparé cómo cambia la elección entre pasar y conducir cuando un rival cierra la línea de pase.",
            "Compared how the choice between passing and carrying changes when an opponent closes the passing lane."),
        "caption": ("Escenario simulado", "Simulated scenario"),
    },
}

ORDER = {
    "Datos": ("citybrain", "match-ai", "fc-assistant"),
    "IA": ("match-ai", "simulator", "fc-assistant"),
    "Decision": ("fc-assistant", "simulator", "match-ai"),
    "Software": ("fc-software", "citybrain", "match-software"),
    "Deporte": ("match-sport", "fc-assistant", "simulator"),
}
