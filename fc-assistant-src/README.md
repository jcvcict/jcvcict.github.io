# FC Assistant para el portfolio

La interfaz de creación de plantillas y sus gráficos proceden de la aplicación local FC Assistant. Esta edición funciona de forma autónoma en GitHub Pages.

## Compilar

Desde la raíz del portfolio, instala las dependencias con `npm --prefix fc-assistant-src ci --legacy-peer-deps` y ejecuta `python tools/build_fc_app.py`.

La compilación se copia a `projects/fc-assistant/app/`. La muestra incluye cartas y precios históricos de la base local. Para utilizar la base completa, selecciona los archivos de jugadores y ventas y, si están disponibles, la carpeta de imágenes desde la barra superior. Los archivos permanecen en la memoria del navegador y se descartan al cerrar la página.

## Funcionamiento

La interfaz conserva las formaciones, la selección manual, las prioridades, los filtros, el presupuesto, la química y la comparación de jugadores. La versión estática calcula la clasificación TOPSIS en el navegador y construye plantillas mediante una búsqueda limitada por presupuesto. El servidor original utiliza una colonia de hormigas, por lo que las recomendaciones pueden diferir.

La muestra histórica no consulta precios actuales. La importación admite los JSON de MongoDB de jugadores y ventas de FC Assistant y los PNG nombrados con el identificador de carta.
