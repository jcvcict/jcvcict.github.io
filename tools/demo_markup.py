"""Accessible, localised controls for the project demonstrations."""


def demo_markup(slug, lang):
    en = lang == "en"
    t = lambda es, eng: eng if en else es
    title = t("Demostración interactiva", "Interactive demo")
    if slug in ("match-intelligence", "simulator"):
        simulation = slug == "simulator"
        intro = t(
            "Explora un campo 3D con jugadores animados. La escena usa movimientos simulados y sirve para ilustrar el proyecto.",
            "Explore a 3D pitch with animated players. The scene uses simulated movement to illustrate the project.")
        pressure = (f'<label>{t("Situación", "Situation")} <select data-pressure>'
                    f'<option value="open">{t("Espacio libre", "Open space")}</option>'
                    f'<option value="press">{t("Presión rival", "Opponent pressure")}</option></select></label>'
                    if simulation else "")
        return f"""<section class="project-demo" id="demo" data-demo="pitch" data-mode="{'simulation' if simulation else 'tracking'}">
          <h2>{title}</h2><p>{intro}</p>
          <div class="pitch-stage" data-pitch-stage tabindex="0" aria-label="{t('Campo 3D interactivo', 'Interactive 3D pitch')}"></div>
          <div class="demo-controls">
            <button type="button" class="demo-button" data-play>{t("Pausar", "Pause")}</button>
            <button type="button" class="demo-button" data-reset>{t("Reiniciar", "Reset")}</button>
            <label>{t("Cámara", "Camera")} <select data-camera>
              <option value="action">{t("Vista de la jugada", "Play view")}</option>
              <option value="angle">{t("Campo completo", "Full pitch")}</option>
              <option value="top">{t("Cenital", "Top-down")}</option>
              <option value="follow">{t("Seguir balón", "Follow ball")}</option>
            </select></label>
            <label>{t("Velocidad", "Speed")} <select data-speed><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
            <label><input type="checkbox" data-labels> {t("Números", "Numbers")}</label>{pressure}
          </div>
          <p class="demo-note">{t("Arrastra para girar la cámara y usa la rueda para acercarte. Los movimientos son ilustrativos.", "Drag to rotate the camera and scroll to zoom. Movements are illustrative.")}</p>
        </section>"""
    if slug == "fc-assistant":
        return f"""<section class="project-demo" id="demo" data-demo="squad">
          <h2>{t("Crea tu once", "Build your starting eleven")}</h2>
          <p>{t("Elige la formación, fija el presupuesto y ajusta las cualidades que buscas. Pulsa sobre un jugador para ver su ficha.", "Choose a formation, set a budget and adjust the qualities you want. Select a player to view their profile.")}</p>
          <details class="private-import"><summary>{t("Cargar mis datos locales de FMInside", "Load my local FMInside data")}</summary>
            <p>{t("Selecciona el archivo privado generado en tu ordenador. Se procesa solo en este navegador y no se envía al servidor.", "Select the private file generated on your computer. It is processed only in this browser and is never sent to the server.")}</p>
            <label>{t("Archivo JSON privado", "Private JSON file")} <input type="file" accept=".json,application/json" data-private-file></label>
            <button type="button" class="demo-button" data-use-sample>{t("Volver a los ejemplos públicos", "Return to public examples")}</button>
            <p data-import-status aria-live="polite"></p>
          </details>
          <div class="squad-layout"><div class="demo-controls squad-controls">
            <label>{t("Formación", "Formation")} <select data-formation><option>4-3-3</option><option>4-2-3-1</option><option>3-5-2</option></select></label>
            <label>{t("Estilo", "Style")} <select data-style><option value="balanced">{t("Equilibrado", "Balanced")}</option><option value="attack">{t("Ofensivo", "Attacking")}</option><option value="defence">{t("Defensivo", "Defensive")}</option><option value="possession">{t("Posesión", "Possession")}</option></select></label>
            <label>{t("Presupuesto (millones de €)", "Budget (€ millions)")} <input data-budget-number type="number" min="0" max="2000" step="1" value="100"><input data-budget type="range" min="0" max="500" value="100" step="1"></label>
            <details><summary>{t("Ajustar criterios", "Adjust criteria")}</summary><div data-weights></div></details>
            <button type="button" class="demo-button" data-squad-reset>{t("Restablecer", "Reset")}</button>
          </div><div><div class="squad-pitch" data-squad-pitch></div><p data-squad-status aria-live="polite"></p></div></div>
          <div class="player-profile" data-player-profile></div>
          <p class="demo-note">{t("Cada posición da más importancia a ciertas cualidades. Por ejemplo, los reflejos pesan más para un portero y el remate para un delantero. Puedes ajustar el peso de cada grupo en «Ajustar criterios».", "Each position gives more weight to certain qualities. For example, reflexes matter more for a goalkeeper and finishing for a striker. Use «Adjust criteria» to change the weight of each group.")}</p>
          <details><summary>{t("Ver jugadores y atributos", "View players and attributes")}</summary>
            <label>{t("Buscar jugador", "Search players")} <input type="search" data-roster-search></label>
            <div class="table-scroll" data-roster></div></details>
          <details><summary>{t("Editar valoraciones de ejemplo", "Edit example ratings")}</summary>
            <label>{t("Jugador", "Player")} <select data-edit-player></select></label>
            <div class="attribute-grid" data-edit-fields></div>
          </details>
          <p class="demo-note" data-data-note>{t("Las fotos públicas proceden de Wikimedia Commons. Los atributos y precios iniciales son ejemplos simulados.", "Public photos come from Wikimedia Commons. Initial attributes and prices are simulated examples.")}</p>
          <details><summary>{t("Créditos de las fotos públicas", "Public photo credits")}</summary><div data-photo-credits class="photo-credits"></div></details>
        </section>"""
    if slug == "citybrain":
        return f"""<section class="project-demo" id="demo" data-demo="data">
          <h2>{t("Explora un proceso de datos", "Explore a data pipeline")}</h2>
          <p>{t("Prueba cómo se limpian y preparan registros geográficos antes de exportarlos. Los registros son de ejemplo.", "Try how geographic records are cleaned and prepared for export. The records are examples.")}</p>
          <div class="demo-controls">
            <label><input type="checkbox" data-clean checked> {t("Validar coordenadas", "Validate coordinates")}</label>
            <label><input type="checkbox" data-dedup checked> {t("Eliminar duplicados", "Remove duplicates")}</label>
            <button type="button" class="demo-button" data-export>{t("Descargar CSV", "Download CSV")}</button>
          </div>
          <p data-data-status aria-live="polite"></p><div class="table-scroll" data-data-table></div>
        </section>"""
    return ""
