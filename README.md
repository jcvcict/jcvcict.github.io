# Porfolio de Juan Carlos Vargas Camacho

Sitio estático bilingüe publicado mediante GitHub Pages. La portada española es `index.html`. La versión inglesa y las fichas de proyectos se generan con `tools/build_pages.py`.

## Contenido

- `projects/` contiene las fichas de Match Intelligence, FC Assistant, CityBrain y el simulador.
- `content/clips.json` contiene los textos y momentos destacados de los vídeos.
- `content/video_notes.json` contiene las explicaciones, los recortes y las traducciones de las etiquetas.
- `media/editions/` contiene las ediciones bilingües, miniaturas y subtítulos WebVTT. Los originales se conservan en `media/`.
- `examples/dera/` contiene un ejemplo independiente de ETL con datos públicos.
- `cv/` y `cv/en/` contienen los PDF por especialidad.
- `docs/AUDITORIA_CONTENIDO.md` registra las rondas de revisión y las comprobaciones pendientes.

## Actualización

Desde la raíz, instala las dependencias de Python `beautifulsoup4`, `reportlab` y `python-docx`. Ejecuta

```sh
python tools/build_pages.py
python tools/build_cvs.py
```

Los textos de las fichas se editan en `tools/build_pages.py`. Los CV se editan en `tools/build_cvs.py` y `tools/cv_english.py`. Los Word se guardan en la carpeta privada de documentos del usuario.

Para regenerar los vídeos, instala Pillow, OpenCV y FFmpeg con `libx264`. Si FFmpeg está en PATH, ejecuta

```sh
python tools/build_video_editions.py
python tools/build_pages.py
python tools/check_video_editions.py
```

También se puede indicar el ejecutable con `--ffmpeg RUTA` y limitar la edición con `--clip SLUG --lang es`. Si cambia el contenido narrativo, hay que volver a codificar los vídeos afectados. `--posters-only` regenera únicamente las miniaturas. Al publicar las ediciones, se puede establecer `PORTFOLIO_VIDEO_UPLOAD_DATE` con la fecha real antes de generar las páginas.

Para ejecutar el ejemplo DERA instala `requests` y consulta `examples/dera/README.md`.

## Verificación

La comprobación de navegador requiere `playwright-core` y Chrome. Las variables `PLAYWRIGHT_CORE` y `CHROME_PATH` permiten indicar sus rutas.

```sh
node tools/check_site.cjs
```

La prueba comprueba rutas, anchuras y foco de controles. Tras publicar, conviene verificar las URLs y la indexación en Search Console.

Para probar Firefox o WebKit instalados mediante Playwright, indica `BROWSER_ENGINE=firefox` o `BROWSER_ENGINE=webkit`. Para Chrome y Edge se usa `CHROME_PATH` con la ruta del ejecutable.

La auditoría automatizada de accesibilidad usa `axe-core`. Indica la ruta mediante `AXE_CORE` y ejecuta `node tools/audit_accessibility.cjs`. Las pruebas de contenido y currículums requieren `pymupdf` y se ejecutan con `python tools/check_content.py` y `python tools/check_cvs.py`. Esta última compara los PDF públicos con los DOCX privados generados en el equipo.

Para medir cinco cargas en frío con Chrome y red limitada, ejecuta `node tools/measure_performance.cjs` con las mismas variables de Playwright y Chrome. Los resultados se imprimen en JSON.
