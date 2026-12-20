# Revisión del porfolio

## Alcance

La revisión cubre los textos, las evidencias de proyectos, los currículums, los vídeos, la accesibilidad y el descubrimiento en buscadores. Se conserva la identidad visual del sitio.

## Hitos

- [x] Explicar el perfil de datos, IA y optimización y enlazar pruebas de proyectos.
- [x] Separar posición, pose, identidad y trayectorias hipotéticas.
- [x] Distinguir la demo de FC Assistant del sistema completo.
- [x] Describir la aportación a CityBrain y ofrecer un ejemplo independiente con datos públicos.
- [x] Incorporar experiencia, formación y conocimientos con su alcance correspondiente.
- [x] Crear cinco perfiles de CV en español e inglés.
- [x] Publicar páginas HTML independientes para ambos idiomas y añadir metadatos de búsqueda.
- [x] Preparar 34 ediciones de vídeo a partir de 17 fuentes.
- [x] Comprobar navegación, enlaces, subtítulos y extracción de texto de los PDF.

## Evidencia técnica

La evaluación de posición a 1 s distingue jugadores visibles y ocultos y especifica los recuentos válidos y la separación por partidos. La comparación de pose WP07 usa referencias estimadas y una división dentro del mismo partido. Las hipótesis de vuelo se presentan como posibilidades compatibles con una imagen.

La demo de FC Assistant compara siete candidatos y evalúa exhaustivamente las combinaciones disponibles para una o dos plazas. El sistema completo incorpora TOPSIS, colonia de hormigas y búsqueda local. El ejemplo DERA de `examples/dera/` es una demostración independiente con datos públicos.

## Vídeos

Las ediciones conservan el encuadre original durante la reproducción e incorporan una introducción, textos por fase, una pausa con el fotograma completo y un recorte señalado, y una conclusión sobre el alcance. Las fuentes permanecen disponibles. Los rótulos incrustados en las fuentes siguen en español. Las ediciones inglesas incluyen traducciones de rótulos durante la pausa y las fichas ofrecen una guía textual.

Los vídeos no tienen audio. Cada edición dispone de miniatura y una pista WebVTT opcional. `tools/check_video_editions.py` comprueba resolución, duración, pausa, correspondencia con la fuente, miniatura y tiempos de subtítulos.

La portada destaca tres extractos del gemelo digital, el seguimiento y la continuidad de pistas. La imagen de cámara está difuminada y las vistas esquemáticas se conservan. El difuminado no garantiza anonimización. Se incluye un enlace al vídeo de FC Assistant en YouTube.

## Currículums

Los PDF diseñados conservan la plantilla de dos páginas, con texto seleccionable y enlaces. Hay versiones alternativas de una columna para ATS. `tools/check_designed_cvs.py` compara los PDF diseñados con sus formularios editables y `tools/check_cvs.py` compara los PDF ATS con los documentos Word. Los archivos editables se mantienen fuera del repositorio. La compatibilidad con un ATS comercial concreto requiere una prueba en ese sistema.

## Web y accesibilidad

Las páginas incluyen títulos y descripciones propios, canonical, hreflang, sitemap y datos estructurados. Los vídeos incluyen `dateCreated`. La fecha real de publicación puede añadirse mediante `PORTFOLIO_VIDEO_UPLOAD_DATE` al generar las páginas. La visibilidad en buscadores depende de su rastreo e indexación.

Las pruebas de navegador cubren navegación, anchuras y foco de teclado. La revisión automatizada con axe cubre páginas y estados interactivos. Quedan pendientes las pruebas con lectores de pantalla y dispositivos Safari/iOS reales.

## Fuentes

- [Guía de Google sobre versiones localizadas](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Guía de Google para funciones de IA](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Guía de vídeo de Google](https://developers.google.com/search/docs/appearance/video)
- [Guía de rastreadores de OpenAI](https://developers.openai.com/api/docs/bots)
- [Directrices de Bing](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a)
- [CityBrain según Innovasur](https://www.innovasur.com/noticias/citybrain-primera-plataforma-smartcity-nocode/)
- [DERA en el catálogo de la Junta de Andalucía](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/datos-espaciales-de-referencia-andalucia-dera)
- [Publicación de FC Assistant](https://doi.org/10.1007/978-3-032-10489-2_41)
