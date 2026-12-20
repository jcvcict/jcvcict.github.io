"""Shared navigation, project catalogue and interactive demo markup."""
from html import escape
from pathlib import PurePosixPath

PROJECTS = (
    ("match-intelligence", "Seguimiento de jugadores", "Player tracking",
     "Convierte imágenes de un partido en un mapa para seguir a los jugadores.", "Turn match footage into a map to follow players."),
    ("fc-assistant", "Selección de plantillas", "Squad selection",
     "Elige un equipo según las posiciones, las cualidades de cada jugador y el presupuesto.", "Choose a team based on positions, player qualities and budget."),
    ("citybrain", "Datos para mapas", "Data for maps",
     "Prepara información pública para consultarla en una aplicación de mapas.", "Prepare public information for use in a map application."),
    ("simulator", "Simulador de partidos", "Match simulator",
     "Prueba cómo se mueven y deciden los jugadores en distintas situaciones.", "Explore how players move and make decisions in different situations."),
)


def navigation(root="", lang="es", home=False):
    en = lang == "en"
    local = "" if home else root + ("en/" if en else "")
    def anchor(key):
        return "#" + key if home else local + "#" + key
    labels = lambda es, eng: eng if en else es
    items = "".join(
        f'<a href="{root}projects/{slug}/{"en/" if en else ""}" '
        f'data-en="{escape(eng)}">{escape(eng if en else es)}</a>'
        for slug, es, eng, _, _ in PROJECTS
    )
    return (
        f'<nav aria-label="{labels("Navegación principal", "Main navigation")}">'
        f'<a href="{anchor("inicio")}" data-en="Home">{labels("Inicio", "Home")}</a>'
        '<details class="nav-projects"><summary data-en="Projects">'
        + labels("Proyectos", "Projects") + '</summary><div class="project-menu">'
        f'<a href="{root}projects/{"en/" if en else ""}" data-en="All projects">{labels("Todos los proyectos", "All projects")}</a>'
        + items + '</div></details>'
        f'<a href="{anchor("investigacion")}" data-en="Research">{labels("Investigación", "Research")}</a>'
        f'<a href="{anchor("competencias")}" data-en="Skills">{labels("Competencias", "Skills")}</a>'
        f'<a href="{anchor("perfil")}" data-en="Profile &amp; CV">{labels("Perfil y CV", "Profile & CV")}</a></nav>'
    )


def catalogue(soup, prefix="projects/", en=False):
    section = soup.select_one("#proyectos")
    section.clear()
    heading = soup.new_tag("h2")
    heading["data-en"] = "Projects"
    heading.string = "Proyectos"
    section.append(heading)
    intro = soup.new_tag("p", attrs={"class": "catalogue-intro", "data-en": "Explore each project and try its interactive demo."})
    intro.string = "Explora cada proyecto y prueba su demostración interactiva."
    section.append(intro)
    grid = soup.new_tag("div", attrs={"class": "project-grid"})
    for slug, title, title_en, description, description_en in PROJECTS:
        card = soup.new_tag("article", attrs={"class": "project-card"})
        heading = soup.new_tag("h3", attrs={"data-en": title_en})
        heading.string = title
        card.append(heading)
        p = soup.new_tag("p", attrs={"data-en": description_en})
        p.string = description
        card.append(p)
        link = soup.new_tag("a", href=f"{prefix}{slug}/" + ("en/" if en else ""),
                            attrs={"class": "link", "data-en": "Explore project →"})
        link.string = "Explore project →" if en else "Explorar proyecto →"
        card.append(link)
        grid.append(card)
    section.append(grid)


def project_directory(lang):
    en = lang == "en"
    title = "Projects" if en else "Proyectos"
    intro = ("Choose a project to see what I built and try it yourself." if en else
             "Elige un proyecto para conocer mi trabajo y probarlo.")
    choose = "Choose a project" if en else "Elige un proyecto"
    root = "../../" if en else "../"
    links = "".join(
        f'<a href="{root}projects/{slug}/{"en/" if en else ""}">{escape(eng if en else es)}</a>'
        for slug, es, eng, _, _ in PROJECTS
    )
    cards = "".join(
        f'<article class="project-card"><h2>{escape(eng if en else es)}</h2>'
        f'<p>{escape(desc_en if en else desc)}</p>'
        f'<a class="link" href="{root}projects/{slug}/{"en/" if en else ""}#demo">'
        f'{"Open demo" if en else "Abrir demo"} →</a></article>'
        for slug, es, eng, desc, desc_en in PROJECTS
    )
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>{title} | Juan Carlos Vargas Camacho</title>
      <meta name="description" content="{intro}"><link rel="stylesheet" href="{root}style.css">
      <link rel="icon" href="{root}favicon.svg" type="image/svg+xml"></head>
      <body><header></header><main id="main" class="wrap block case"><h1>{title}</h1><p>{intro}</p>
      <details class="directory-picker"><summary>{choose}</summary><div>{links}</div></details>
      <div class="project-grid">{cards}</div></main><footer class="wrap">© 2026 Juan Carlos Vargas Camacho</footer>
      </body></html>"""


def general_home(soup):
    catalogue(soup)
    old = soup.select_one("nav")
    old.replace_with(__import__("bs4").BeautifulSoup(navigation(home=True), "html.parser").nav)
    for selector in ("#demostraciones", "#featured-link", 'script[src="app.js"]', 'script[src="cinema.js"]',
                     'script[src="squad.js"]', 'script[src="clips-data.js"]'):
        for node in soup.select(selector):
            node.decompose()
    for link in soup.select('a[href="#tfm"]'):
        link["href"] = "projects/match-intelligence/"
    for detail in soup.select("#competencias details"):
        detail.attrs.pop("open", None)
    if not soup.select_one('link[href="experience.css"]'):
        soup.head.append(soup.new_tag("link", rel="stylesheet", href="experience.css"))
    if not soup.select_one('script[src="site-nav.js"]'):
        soup.body.append(soup.new_tag("script", src="site-nav.js", defer=""))


def decorate_project_page(html, path):
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    lang = soup.html.get("lang", "es")
    depth = len(PurePosixPath(path).parent.parts)
    root = "../" * depth
    en = lang == "en"
    home = root + ("en/" if en else "")
    canonical_alt = soup.select_one(f'link[hreflang="{ "es" if en else "en" }"]')
    alt = canonical_alt["href"].removeprefix("https://jcvcict.github.io/") if canonical_alt else ""
    language_link = root + alt if alt else root
    header = (
        f'<header><div class="wrap bar"><a class="brand" href="{home}">JCVCICT</a>'
        + navigation(root, lang)
        + f'<a id="lang" href="{language_link}" lang="{ "es" if en else "en" }">{ "ES" if en else "EN" }</a>'
        + f'<button id="menu" aria-expanded="false" aria-label="{ "Menu" if en else "Menú" }">☰</button></div></header>'
    )
    if soup.header:
        soup.header.replace_with(BeautifulSoup(header, "html.parser").header)
    soup.head.append(soup.new_tag("link", rel="stylesheet", href=root + "experience.css"))
    soup.body.append(soup.new_tag("script", src=root + "site-nav.js", defer=""))
    if soup.select_one("[data-demo]"):
        soup.body.append(soup.new_tag("script", src=root + "project-demos.js", type="module"))
    return str(soup)
