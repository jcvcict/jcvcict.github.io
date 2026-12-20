"""Attach the match explorer to the generated Spanish and English pages."""
from pathlib import Path
import os

ROOT = Path(__file__).resolve().parents[1]


def install():
    for relative in ("projects/match-intelligence/index.html",
                     "projects/match-intelligence/en/index.html"):
        page = ROOT / relative
        prefix = os.path.relpath(ROOT, page.parent).replace("\\", "/") + "/"
        html = page.read_text(encoding="utf-8")
        if "match-explorer.js" in html:
            continue
        html = html.replace("</head>", f'<link rel="stylesheet" href="{prefix}match-explorer.css"></head>')
        html = html.replace("</body>", f'<script type="module" src="{prefix}match-explorer.js"></script></body>')
        page.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    install()
