from pathlib import Path
from bs4 import BeautifulSoup
from html import escape
import json
import os
import textwrap

ORIGIN = "https://jcvcict.github.io/"
def video_schema(s, slug, lang, title, description):
    data = s.new_tag("script", type="application/ld+json")
    schema = {
        "@context": "https://schema.org", "@type": "VideoObject",
        "name": title, "description": description,
        "thumbnailUrl": ORIGIN + "media/editions/" + lang + "/" + slug + ".jpg",
        "contentUrl": ORIGIN + "media/editions/" + lang + "/" + slug + ".mp4",
        "dateCreated": "2026-12-19",
    }
    if os.environ.get("PORTFOLIO_VIDEO_UPLOAD_DATE"):
        schema["uploadDate"] = os.environ["PORTFOLIO_VIDEO_UPLOAD_DATE"]
    data.string = json.dumps(schema, ensure_ascii=False)
    s.head.append(data)


def seek_control(s, root, english, time):
    button = s.new_tag("button", attrs={"type": "button", "data-seek": str(time), "class": "link"})
    button.string = ("Go to the enlarged detail" if english else "Ir al detalle ampliado") + f" · {time:g} s"
    s.figure.insert_after(button)
    s.body.append(s.new_tag("script", src=root + "video-controls.js"))


def video_context(s, root, slug, lang, editorial):
    english = lang == "en"
    video = s.video
    video["poster"] = root + "media/editions/" + lang + "/" + slug + ".jpg"
    track = s.new_tag("track", attrs={
        "kind": "captions", "srclang": lang,
        "label": "English visual guide" if english else "Guía visual en español",
        "src": root + "media/editions/" + lang + "/" + slug + ".vtt",
    })
    video.append(track)
    section = s.new_tag("section")
    heading = s.new_tag("h2")
    heading.string = "Visual guide" if english else "Guía visual"
    section.append(heading)
    listing = s.new_tag("ol")
    notes = editorial["clips"][slug]
    for label, note in zip(
        ("Watch", "Paused detail", "Scope") if english else ("Observa", "Detalle en pausa", "Alcance"),
        (notes[1], notes[3], notes[5]) if english else (notes[0], notes[2], notes[4]),
    ):
        item = s.new_tag("li")
        item.string = label + ". " + note
        listing.append(item)
    section.append(listing)
    if english:
        p = s.new_tag("p")
        p.string = "Source labels. " + editorial["source_labels_en"][slug]
        section.append(p)
    p = s.new_tag("p")
    link = s.new_tag("a", href=root + "media/" + slug + ".mp4")
    link.string = "Original footage" if english else "Metraje original"
    p.append(link)
    section.append(p)
    s.figure.insert_after(section)


def vtt_time(seconds):
    milliseconds = round(seconds * 1000)
    hours, milliseconds = divmod(milliseconds, 3600000)
    minutes, milliseconds = divmod(milliseconds, 60000)
    seconds, milliseconds = divmod(milliseconds, 1000)
    return f"{hours:02}:{minutes:02}:{seconds:02}.{milliseconds:03}"


def build_video_captions(editorial, durations, cues):
    intro, freeze, outro = (editorial[k] for k in ("intro_seconds", "freeze_seconds", "outro_seconds"))
    for slug, cue in cues.items():
        start = intro + cue + 1 / 24
        end = intro + durations[slug] + freeze + outro
        for lang, indices in (("es", (0, 2, 4)), ("en", (1, 3, 5))):
            notes = editorial["clips"][slug]
            blocks = ["WEBVTT", ""]
            for a, b, index in ((intro, start, indices[0]), (start, start + freeze, indices[1]),
                                (start + freeze, end, indices[2])):
                blocks.extend([vtt_time(a) + " --> " + vtt_time(b),
                               "\n".join(textwrap.wrap(notes[index], width=42)), ""])
            write(f"media/editions/{lang}/{slug}.vtt", "\n".join(blocks))

def ensure_head(s):
    if s.head is None:
        head = s.new_tag("head")
        for node in list(s.html.contents):
            if getattr(node, "name", None) in ("meta", "title", "link", "script"):
                head.append(node.extract())
        s.html.insert(0, head)
    return s
CASES = {
    "match-intelligence": (
        ("Match Intelligence", "Match Intelligence"),
        ("Reconstrucción de córneres desde vídeo", "Reconstructing corner kicks from video"),
        [
            ("Problema", "Problem", "Relacionar el vídeo de una cámara con las posiciones de los jugadores para revisar córneres. Los cruces, los zooms y las referencias ausentes limitan lo que se puede proyectar.", "Link footage from one camera to player positions to review corners. Crossings, zooms and missing landmarks limit what can be projected."),
            ("Mi trabajo", "My work", "Desarrollé experimentos de calibración, detección, seguimiento y predicción. Separé las referencias del campo del movimiento de los jugadores y sincronicé las vistas por instante.", "I developed calibration, detection, tracking and prediction experiments. I separated pitch references from player motion and synchronised views by time."),
            ("Posición a 1 segundo", "Position at 1 second", "WorldCore causal v0, época 9. Entrené con 116.188 episodios de 13 partidos y validé con 26.989 de otros 3. A 1 s, el error final medio fue 4,33 m con IMM y 3,55 m con WorldCore en 9.147 episodios ocultos válidos. En 9.501 visibles fue 0,65 m y 0,83 m, respectivamente. La época se eligió en validación. Los ocultos combinan oclusiones simuladas y reales.", "Causal WorldCore v0, epoch 9. I trained on 116,188 episodes from 13 matches and validated on 26,989 from three other matches. At 1 s, mean final position error was 4.33 m for IMM and 3.55 m for WorldCore across 9,147 valid hidden episodes. Across 9,501 visible episodes it was 0.65 m and 0.83 m respectively. The epoch was selected on validation data. Hidden episodes combine simulated and real occlusion."),
            ("Piloto de pose", "Pose pilot", "WP07 estudia pose hasta 1 s con tres ejemplos ilustrativos. La referencia de SkillCorner es estimada y la división usa dos partes del mismo partido. No hay validación externa en ese vídeo. La comparación de posición anterior corresponde a otro experimento.", "WP07 studies pose up to 1 s with three illustrative examples. SkillCorner provides an estimated reference and the split uses two halves of the same match. There is no external validation in that video. The position comparison above is a separate experiment."),
            ("Límites", "Limits", "Una trayectoria de balón en imagen admite varias alturas compatibles. Los IDs de pista no identifican personas. La simulación ofrece referencias conocidas y no valida por sí sola el rendimiento en retransmisiones.", "A ball path in the image can be compatible with several heights. Track IDs do not identify people. Simulation provides known references and does not by itself validate broadcast performance.")
        ]),
    "fc-assistant": (
        ("FC Assistant", "FC Assistant"),
        ("Selección de plantillas bajo restricciones", "Squad selection under constraints"),
        [
            ("Problema", "Problem", "Elegir un once implica equilibrar posiciones, presupuesto y química. El mejor candidato individual puede dejar poco margen para completar la plantilla.", "Selecting eleven players requires balancing positions, budget and chemistry. The strongest individual candidate may leave too little budget to complete the squad."),
            ("Mi trabajo", "My work", "En el TFG implementé una interfaz Angular y servicios NestJS, con MongoDB y Redis. TOPSIS ordena candidatos según criterios ponderados. La colonia de hormigas y la búsqueda local exploran combinaciones de once.", "For my undergraduate project I implemented an Angular interface and NestJS services with MongoDB and Redis. TOPSIS ranks candidates using weighted criteria. Ant colony optimization and local search explore full lineups."),
            ("Demo del porfolio", "Portfolio demo", "La demo usa siete jugadores con atributos y precios de ejemplo. Evalúa exhaustivamente siete opciones individuales o 21 parejas con referencias ideal y antiideal fijas. El presupuesto descarta opciones inviables. La demo no ejecuta la colonia de hormigas.", "The demo uses seven players with example attributes and prices. It exhaustively evaluates seven individual options or 21 pairs with fixed ideal and anti-ideal references. The budget excludes infeasible options. The demo does not run ant colony optimization."),
            ("Publicación", "Publication", "Trabajo de congreso IDEAL 2025, LNCS 16239, pp. 483–495. La demostración ilustra el procedimiento. No establece superioridad estadística.", "IDEAL 2025 conference paper, LNCS 16239, pp. 483–495. The demonstration illustrates the procedure. It does not establish statistical superiority.")
        ]),
    "citybrain": (
        ("CityBrain", "CityBrain"),
        ("Integración de datos geográficos", "Geospatial data integration"),
        [
            ("Contexto", "Context", "En Innovasur participé en el desarrollo de CityBrain, un producto que integra información para su consulta.", "At Innovasur I contributed to CityBrain, a product that integrates information for querying."),
            ("Mi aportación", "My contribution", "Extraje información pública de DERA, los Datos Espaciales de Referencia de Andalucía del IECA, mediante scraping web. Desarrollé procesos ETL para incorporarla a CityBrain y trabajé con servicios REST, Eclipse EDC y políticas ODRL para el intercambio de datos.", "I extracted public information from DERA, the Andalusian Spatial Reference Data from IECA, through web scraping. I developed ETL processes to integrate it into CityBrain and worked with REST services, Eclipse EDC and ODRL policies for data exchange."),
            ("Alcance de la evidencia", "Evidence scope", "Esta descripción resume mi trabajo. Los datos y las interfaces internas del cliente no se publican aquí. No atribuyo a estas tareas métricas de rendimiento que no he documentado públicamente.", "This description summarises my work. Client data and internal interfaces are not published here. I do not attribute unpublished performance metrics to these tasks.")
        ]),
    "simulator": (
        ("Simulador de partidos", "Match simulator"),
        ("Decisiones de agentes en escenarios simulados", "Agent decisions in simulated scenarios"),
        [
            ("Problema", "Problem", "Estudiar cómo cambia una decisión cuando un rival cierra una línea de pase.", "Study how a decision changes when an opponent blocks a passing lane."),
            ("Mi trabajo", "My work", "Construí un simulador basado en agentes en la asignatura de Entornos Virtuales y Simulación. Cada jugador observa su entorno, compara acciones mediante funciones de utilidad y actualiza su movimiento mediante integración numérica.", "I built an agent-based simulator for the Virtual Environments and Simulation course. Each player observes its surroundings, compares actions through utility functions and updates movement using numerical integration."),
            ("Ejemplo y límite", "Example and limit", "Con una línea de pase libre, el agente puede valorar pasar frente a conducir. Si un rival la cierra, cambia la utilidad del pase. El escenario ilustra las reglas del simulador y no demuestra que reproduzcan decisiones de futbolistas reales.", "With an open passing lane, the agent can weigh passing against carrying. When an opponent closes it, the utility of passing changes. The scenario illustrates the simulator’s rules and does not establish that they reproduce real players’ decisions.")
        ])
}

def localise_home():
    s = ensure_head(BeautifulSoup(Path("index.html").read_text(encoding="utf-8"), "html.parser"))
    s.html["lang"] = "en"
    s.title.string = "Juan Carlos Vargas Camacho | Software engineer and applied AI"
    s.select_one('meta[name="description"]')["content"] = "Computer engineer specialising in information systems. Explore Juan Carlos Vargas Camacho’s software, applied AI, data and decision support projects."
    for el in s.select("[data-en]"):
        el.clear()
        el.append(el["data-en"])
    for el in s.select("[data-label-en]"):
        el["aria-label"] = el["data-label-en"]
    for el in s.select("[data-aria-en]"):
        el["aria-label"] = el["data-aria-en"]
    for track in s.select("video track"):
        track["srclang"] = "en"
        track["label"] = "English visual guide"
    s.select_one("#lang")["href"] = "../"
    s.select_one("#lang")["lang"] = "es"
    s.select_one("#lang")["aria-label"] = "ES · Read in Spanish"
    s.select_one("#lang").string = "ES"
    s.select_one(".cvtop p").string = "Designed PDFs · ATS versions available"
    s.select_one(".cvtop p")["data-en"] = "Designed PDFs · ATS versions available"
    for el in s.select("[href], [src], [poster], [data-poster]"):
        for attr in ("href", "src", "poster", "data-poster"):
            val = el.get(attr, "")
            if val and not val.startswith(("#", "/", "http", "mailto:", "../")):
                if attr == "href" and val.startswith("cv/"):
                    val = val.replace("cv/", "cv/en/", 1)
                if attr in ("src", "poster", "data-poster"):
                    val = val.replace("media/editions/es/", "media/editions/en/", 1)
                    val = val.replace("media/featured/es/", "media/featured/en/", 1)
                el[attr] = "../" + val + ("en/" if attr == "href" and val.startswith("projects/") else "")
    return s


def featured_home(s):
    """Keep the featured demonstrations immediately below the introduction."""
    for old in s.select("#demostraciones"):
        old.decompose()
    actions = s.select_one("#inicio .actions")
    if not s.select_one("#featured-link"):
        link = s.new_tag("a", href="#demostraciones", id="featured-link")
        link["class"] = "btn ghost"
        link["data-en"] = "Explore videos"
        link.string = "Ver vídeos"
        actions.append(link)
    html = """
    <section class="wrap block featured-demos" id="demostraciones">
      <h2 data-en="Featured demonstrations">Demostraciones destacadas</h2>
      <p data-en="Explore the digital twin, player tracking and track continuity. Camera footage is blurred in these excerpts.">Explora el gemelo digital, el seguimiento de jugadores y la continuidad de las pistas. La imagen de cámara está difuminada en estos extractos.</p>
      <div class="featured-grid">
        <article class="featured-demo">
          <video controls playsinline preload="none" poster="media/featured/es/twin.jpg" src="media/featured/es/twin.mp4" aria-label="Gemelo digital" data-aria-en="Digital twin">
            <track kind="captions" srclang="es" label="Guía visual en español" src="media/featured/es/twin.vtt">
          </video>
          <h3 data-en="Digital twin">Gemelo digital</h3>
          <p data-en="Synchronised views of play, including a top-down representation and virtual cameras.">Vistas sincronizadas de la jugada, con una representación cenital y cámaras virtuales.</p>
        </article>
        <article class="featured-demo">
          <video controls playsinline preload="none" poster="media/featured/es/tracking.jpg" src="media/featured/es/tracking.mp4" aria-label="Seguimiento de jugadores" data-aria-en="Player tracking">
            <track kind="captions" srclang="es" label="Guía visual en español" src="media/featured/es/tracking.vtt">
          </video>
          <h3 data-en="Player tracking">Seguimiento de jugadores</h3>
          <p data-en="Estimated player tracks and their projection onto the pitch.">Pistas estimadas de jugadores y su proyección sobre el campo.</p>
        </article>
        <article class="featured-demo">
          <video controls playsinline preload="none" poster="media/featured/es/identity.jpg" src="media/featured/es/identity.mp4" aria-label="Continuidad de las pistas" data-aria-en="Track continuity">
            <track kind="captions" srclang="es" label="Guía visual en español" src="media/featured/es/identity.vtt">
          </video>
          <h3 data-en="Track continuity">Continuidad de las pistas</h3>
          <p data-en="An association experiment examining crossings and possible track errors.">Experimento de asociación en cruces y posibles errores de pista.</p>
        </article>
      </div>
      <p><a class="link" href="https://www.youtube.com/watch?v=9z6JFDtxhtU" rel="noopener noreferrer" target="_blank" data-en="Watch on YouTube · Predicting football match results with AI · FC Assistant">Ver en YouTube · Predice resultados de partidos de fútbol con IA · FC Assistant</a></p>
    </section>
    """
    section = BeautifulSoup(html, "html.parser").section
    s.select_one("#proyectos").insert_before(section)

def seo(s, path, alternate, image="juan-carlos.jpg"):
    head = s.head
    for old in head.select('link[rel="canonical"], link[hreflang], meta[property^="og:"], meta[name="twitter:card"]'):
        old.decompose()
    def tag(element, **attrs):
        x = s.new_tag(element, attrs=attrs)
        head.append(x)
    tag("link", rel="canonical", href=ORIGIN + path)
    es, en = (alternate, path) if path.startswith("en/") or path.endswith("en/") else (path, alternate)
    for lang, url in [("es", es), ("en", en), ("x-default", es)]:
        tag("link", rel="alternate", hreflang=lang, href=ORIGIN + url)
    tag("meta", property="og:title", content=s.title.get_text())
    tag("meta", property="og:description", content=s.select_one('meta[name="description"]')["content"])
    tag("meta", property="og:url", content=ORIGIN + path)
    tag("meta", property="og:type", content="website")
    tag("meta", property="og:image", content=ORIGIN + image)
    tag("meta", name="twitter:card", content="summary")

def write(path, content):
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding="utf-8")

def build():
    clips_data = json.loads(Path("content/clips.json").read_text(encoding="utf-8"))
    video_timing = json.loads(Path("content/video_notes.json").read_text(encoding="utf-8"))
    durations = json.loads(Path("content/video_durations.json").read_text(encoding="utf-8"))
    video_cues = {c[0]: q[0] for c, q in zip(clips_data["clips"], clips_data["cues"], strict=True)}
    video_cues["plantilla"] = 8
    build_video_captions(video_timing, durations, video_cues)
    write("clips-data.js", "const portfolioClips=" + json.dumps(clips_data["clips"], ensure_ascii=False)
          + ";\nconst portfolioCues=" + json.dumps(clips_data["cues"], ensure_ascii=False)
          + ";\nconst portfolioTiming=" + json.dumps({k: video_timing[k] for k in ("intro_seconds", "freeze_seconds")}) + ";\n")
    # The Spanish homepage is the editable source. Avoid accumulating generated metadata.
    es = ensure_head(BeautifulSoup(Path("index.html").read_text(encoding="utf-8"), "html.parser"))
    featured_home(es)
    film = es.select_one("#film")
    film["src"] = "media/editions/es/twin.mp4"
    film["poster"] = "media/editions/es/twin.jpg"
    if not film.select_one("track"):
        film.append(es.new_tag("track", attrs={"kind": "captions", "srclang": "es",
            "label": "Guía visual en español", "src": "media/editions/es/twin.vtt"}))
    for video in es.select("details video[data-poster]"):
        video["src"] = "media/editions/es/plantilla.mp4"
        video["data-poster"] = "media/editions/es/plantilla.jpg"
        video["aria-label"] = "Selección de plantilla de FC Assistant"
        video["data-aria-en"] = "FC Assistant squad selection"
        if not video.select_one("track"):
            video.append(es.new_tag("track", attrs={"kind": "captions", "srclang": "es",
                "label": "Guía visual en español", "src": "media/editions/es/plantilla.vtt"}))
        details = video.find_parent("details")
        if not details.select_one(".squad-video-guide"):
            guide = es.new_tag("p", attrs={"class": "squad-video-guide"})
            link = es.new_tag("a", href="projects/fc-assistant/animation/")
            link["class"] = "link"
            link["data-en"] = "Read the squad selection video guide"
            link.string = "Leer la guía del vídeo de selección"
            guide.append(link)
            details.append(guide)
    if not es.select_one('script[src="clips-data.js"]'):
        script = es.new_tag("script", src="clips-data.js")
        es.select_one('script[src="cinema.js"]').insert_before(script)
    es.select_one("#lang")["aria-label"] = "EN · Leer en inglés"
    es.select_one(".cvtop p").string = "PDF diseñados · Versiones ATS disponibles"
    es.select_one(".cvtop p")["data-en"] = "Designed PDFs · ATS versions available"
    for row in es.select(".cvrow"):
        title = row.select_one("strong").get_text(strip=True)
        title_en = row.select_one("strong").get("data-en", title)
        if not row.select_one("[data-ats]"):
            pdf_link = row.select_one("a[href$='.pdf']")
            ats = es.new_tag("a", href="cv/ats/" + pdf_link["href"].rsplit("/", 1)[-1],
                             attrs={"class": "link", "data-ats": "", "target": "_blank", "rel": "noopener"})
            ats["data-en"] = "ATS PDF"
            ats.string = "PDF ATS"
            row.find_all("div", recursive=False)[-1].append(ats)
        for link in row.select("a"):
            if link.has_attr("data-ats"):
                link["aria-label"] = "PDF ATS de " + title
                link["data-label-en"] = "ATS PDF for " + title_en
                continue
            download = link.has_attr("download")
            link["aria-label"] = ("Descargar PDF del CV de " if download else "Ver CV de ") + title
            link["data-label-en"] = ("Download PDF for " if download else "View résumé for ") + title_en
    if not es.select_one('link[rel="icon"]'):
        es.head.append(es.new_tag("link", rel="icon", href="favicon.svg", type="image/svg+xml"))
    seo(es, "", "en/")
    data = es.new_tag("script", type="application/ld+json")
    data.string = json.dumps({"@context":"https://schema.org","@type":"Person","name":"Juan Carlos Vargas Camacho","url":ORIGIN,"jobTitle":"Ingeniero informático","sameAs":["https://github.com/jcvcict","https://www.linkedin.com/in/juan-carlos-vargas-camacho-a52506373/"]}, ensure_ascii=False)
    for old in es.select('script[type="application/ld+json"]'):
        old.decompose()
    es.head.append(data)
    write("index.html", str(es))
    en = localise_home()
    seo(en, "en/", "")
    en.select_one('script[type="application/ld+json"]').decompose()
    data = en.new_tag("script", type="application/ld+json")
    data.string = json.dumps({"@context":"https://schema.org","@type":"Person","name":"Juan Carlos Vargas Camacho","url":ORIGIN,"jobTitle":"Computer engineer","sameAs":["https://github.com/jcvcict","https://www.linkedin.com/in/juan-carlos-vargas-camacho-a52506373/"]})
    en.head.append(data)
    write("en/index.html", str(en))
    paths = ["", "en/"]
    for slug, (titles, subtitles, rows) in CASES.items():
        for i, lang in enumerate(("es", "en")):
            path = f"projects/{slug}/" + ("en/" if i else "")
            alt = f"projects/{slug}/" + ("" if i else "en/")
            root = "../../../" if i else "../../"
            sections = "".join(f"<section><h2>{escape(row[i])}</h2><p>{escape(row[i+2])}</p></section>" for row in rows)
            extra = ""
            if slug == "fc-assistant":
                extra = '<p><a href="https://doi.org/10.1007/978-3-032-10489-2_41">DOI · IDEAL 2025</a></p>'
                example = ("With two places and a budget of 10 k, no pair is feasible. The cheapest pair in the demo costs 57 k: 21 k for Morata and 36 k for Álvarez. These are editable example values."
                    if i else "Con dos plazas y 10 k de presupuesto no hay pareja viable. La pareja más barata de la demo cuesta 57 k, 21 k de Morata y 36 k de Álvarez. Son valores de ejemplo editables.")
                label = "Budget example" if i else "Ejemplo de presupuesto"
                animation = "View the explanatory animation" if i else "Ver la animación explicativa"
                extra += f'<section><h2>{label}</h2><p>{example}</p><p><a href="{root}projects/fc-assistant/animation/{("en/" if i else "")}">{animation}</a></p></section>'
            if slug == "citybrain":
                extra = '<p><a href="https://www.innovasur.com/noticias/citybrain-primera-plataforma-smartcity-nocode/">' + ("Innovasur: CityBrain overview" if i else "Innovasur: información sobre CityBrain") + '</a></p>'
                extra += '<p><a href="https://www.juntadeandalucia.es/datosabiertos/portal/dataset/datos-espaciales-de-referencia-andalucia-dera">' + ("DERA · Public data source" if i else "DERA · Fuente pública de datos") + '</a></p>'
                heading = "Independent ETL example" if i else "Ejemplo independiente de ETL"
                explanation = ("This example fetches the DERA province layer via WFS, validates codes and coordinates, and exports bounding boxes for eight provinces to CSV. It was prepared for this portfolio and uses no internal CityBrain code or data."
                    if i else "Este ejemplo consulta la capa de provincias de DERA mediante WFS, valida códigos y coordenadas y exporta las envolventes de ocho provincias a CSV. Se preparó para el porfolio y utiliza datos públicos.")
                extra += f'<section><h2>{heading}</h2><p>{explanation}</p><p><a href="{root}examples/dera/provincias.csv">CSV</a> · <a href="{root}examples/dera/provincias.py">Python</a> · <a href="{root}examples/dera/README.md">README</a></p></section>'
                attribution = "Data derived from IECA, DERA. Bounding boxes and selected attributes." if i else "Datos derivados de IECA, DERA. Envolventes y atributos seleccionados."
                extra += f'<p>{attribution} <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>'
            if slug == "match-intelligence":
                extra = f'<figure><video controls playsinline preload="none" poster="{root}media/editions/{lang}/twin.jpg" src="{root}media/editions/{lang}/twin.mp4"></video><figcaption>{("Vídeo y mapa 2D · Jaén–Zaragoza" if not i else "Video and 2D map · Jaén–Zaragoza")}</figcaption></figure>'
                heading = "Video evidence" if i else "Evidencias en vídeo"
                links = "".join(f'<li><a href="{root}projects/match-intelligence/clips/{escape(c[0])}/'
                    + ("en/" if i else "") + f'">{escape(c[2+i])}</a></li>' for c in clips_data["clips"])
                extra += f'<section><h2>{heading}</h2><ul>{links}</ul></section>'
                sources = "Data sources" if i else "Fuentes de datos"
                extra += f'<section><h2>{sources}</h2><p><a href="https://github.com/spoho-datascience/idsse-data">IDSSE</a> · <a href="https://github.com/SkillCorner/opendata">SkillCorner Open Data</a></p></section>'
            home = root + ("en/" if i else "")
            label = "Back to portfolio" if i else "Volver al porfolio"
            toggle = "../" if i else "en/"
            html = f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(titles[i])} · {escape(subtitles[i])} | Juan Carlos Vargas Camacho</title><meta name="description" content="{escape(subtitles[i])} · Juan Carlos Vargas Camacho"><link rel="stylesheet" href="{root}style.css"></head><body><a class="skip" href="#main">{("Skip to content" if i else "Saltar al contenido")}</a><header><div class="wrap bar"><a class="brand" href="{home}">JCVCICT</a><a href="{toggle}" lang="{("es" if i else "en")}">{("ES" if i else "EN")}</a></div></header><main id="main" class="wrap block case"><a class="link" href="{home}">{label}</a><h1>{escape(titles[i])}</h1><p>{escape(subtitles[i])}</p>{sections}{extra}</main><footer class="wrap">© 2026 Juan Carlos Vargas Camacho</footer></body></html>'
            s = BeautifulSoup(html, "html.parser")
            if slug == "match-intelligence":
                video_context(s, root, "twin", lang, video_timing)
                seek_control(s, root, i, video_timing["intro_seconds"] + video_cues["twin"] + 0.25)
            icon = s.new_tag("link", rel="icon", href=root+"favicon.svg", type="image/svg+xml")
            s.head.append(icon)
            seo(s, path, alt)
            data = s.new_tag("script", type="application/ld+json")
            data.string = json.dumps({"@context":"https://schema.org","@type":"CreativeWork",
                "name":titles[i],"description":subtitles[i],"url":ORIGIN+path,
                "inLanguage":lang,"author":{"@type":"Person","name":"Juan Carlos Vargas Camacho","url":ORIGIN}})
            s.head.append(data)
            write(path + "index.html", str(s))
            paths.append(path)
    for i, lang in enumerate(("es", "en")):
        path = "projects/fc-assistant/animation/" + ("en/" if i else "")
        alt = "projects/fc-assistant/animation/" + ("" if i else "en/")
        root = "../../../../" if i else "../../../"
        title = "FC Assistant · Selection animation" if i else "FC Assistant · Animación de selección"
        description = ("An illustration of how budget and chemistry affect squad selection. The animation uses example values and does not show the full application running."
            if i else "Una ilustración de cómo el presupuesto y la química afectan a la selección de plantilla. La animación usa valores de ejemplo y no muestra la ejecución de la aplicación completa.")
        back = "Back to FC Assistant" if i else "Volver a FC Assistant"
        html = f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} | Juan Carlos Vargas Camacho</title><meta name="description" content="{description}"><link rel="stylesheet" href="{root}style.css"></head><body><a class="skip" href="#main">{("Skip to content" if i else "Saltar al contenido")}</a><header><div class="wrap bar"><a class="brand" href="{root}{("en/" if i else "")}">JCVCICT</a><a href="{("../" if i else "en/")}" lang="{("es" if i else "en")}">{("ES" if i else "EN")}</a></div></header><main id="main" class="wrap block case"><a class="link" href="{root}projects/fc-assistant/{("en/" if i else "")}">{back}</a><h1>{title}</h1><p>{description}</p><figure><video controls playsinline preload="none" aria-label="{title}" poster="{root}media/plantilla.jpg" src="{root}media/plantilla.mp4"></video><figcaption>{title}</figcaption></figure></main></body></html>'
        s = BeautifulSoup(html, "html.parser")
        s.video["src"] = root + "media/editions/" + lang + "/plantilla.mp4"
        note = s.new_tag("p")
        note.string = ("The video has no audio. On-screen labels may be in Spanish." if i
                       else "El vídeo no tiene audio. Los rótulos incrustados pueden aparecer en español.")
        s.figure.insert_after(note)
        video_context(s, root, "plantilla", lang, video_timing)
        seek_control(s, root, i, video_timing["intro_seconds"] + 8 + 0.25)
        seo(s, path, alt, "media/editions/" + lang + "/plantilla.jpg")
        video_schema(s, "plantilla", lang, title, description)
        s.head.append(s.new_tag("link", rel="icon", href=root+"favicon.svg", type="image/svg+xml"))
        write(path + "index.html", str(s))
        paths.append(path)
    for clip, cue in zip(clips_data["clips"], clips_data["cues"], strict=True):
        slug = clip[0]
        for i, lang in enumerate(("es", "en")):
            path = f"projects/match-intelligence/clips/{slug}/" + ("en/" if i else "")
            alt = f"projects/match-intelligence/clips/{slug}/" + ("" if i else "en/")
            root = "../../../../../" if i else "../../../../"
            title, description, evidence = clip[2+i], clip[5+i], cue[1+i]
            source = clip[4].replace("Simulación / Simulation", "Simulation" if i else "Simulación")
            back = "Back to Match Intelligence" if i else "Volver a Match Intelligence"
            html = f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} | Match Intelligence · Juan Carlos Vargas Camacho</title><meta name="description" content="{escape(evidence + ". " + description)}"><link rel="stylesheet" href="{root}style.css"></head><body><a class="skip" href="#main">{("Skip to content" if i else "Saltar al contenido")}</a><header><div class="wrap bar"><a class="brand" href="{root}{("en/" if i else "")}">JCVCICT</a><a href="{("../" if i else "en/")}" lang="{("es" if i else "en")}">{("ES" if i else "EN")}</a></div></header><main id="main" class="wrap block case"><a class="link" href="{root}projects/match-intelligence/{("en/" if i else "")}">{back}</a><h1>{escape(title)}</h1><p>{escape(evidence)} · {escape(source)}</p><figure><video controls playsinline preload="none" aria-label="{escape(title)}" poster="{root}media/{slug}.jpg" src="{root}media/{slug}.mp4#t={cue[0]}"></video><figcaption>{escape(evidence)} · {cue[0]} s</figcaption></figure><p>{escape(description)}</p></main><footer class="wrap">© 2026 Juan Carlos Vargas Camacho</footer></body></html>'
            s = BeautifulSoup(html, "html.parser")
            s.video["src"] = root + "media/editions/" + lang + "/" + slug + ".mp4"
            cue_time = video_timing["intro_seconds"] + cue[0] + 0.25
            seek_control(s, root, i, cue_time)
            s.figcaption.string = evidence
            note = s.new_tag("p")
            note.string = ("The video has no audio. On-screen labels may be in Spanish." if i
                           else "El vídeo no tiene audio. Los rótulos incrustados pueden aparecer en español.")
            s.figure.insert_after(note)
            video_context(s, root, slug, lang, video_timing)
            s.head.append(s.new_tag("link", rel="icon", href=root+"favicon.svg", type="image/svg+xml"))
            seo(s, path, alt, "media/editions/" + lang + "/" + slug + ".jpg")
            video_schema(s, slug, lang, title, description)
            write(path + "index.html", str(s))
            paths.append(path)
    from xml.sax.saxutils import escape as xml_escape
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{xml_escape(ORIGIN+p)}</loc></url>" for p in paths) + "</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {ORIGIN}sitemap.xml\n")

if __name__ == "__main__":
    build()
