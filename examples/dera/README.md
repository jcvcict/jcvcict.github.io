# DERA · Ejemplo independiente de ETL

Este ejemplo consulta el servicio WFS público de límites administrativos del IECA, selecciona la capa de provincias y solicita GeoJSON en EPSG:4326. Valida el sistema de referencia, los códigos únicos, el tipo de geometría y los rangos de coordenadas. Calcula la envolvente de cada provincia y exporta un CSV ordenado. El código conserva los ceros iniciales de los códigos.

El CSV incluido contiene ocho provincias. Es una muestra derivada de DERA. La consulta puede cambiar con las actualizaciones del proveedor. El ejemplo se preparó para este porfolio y no contiene código ni datos internos de CityBrain.

Fuente de los datos derivados: Instituto de Estadística y Cartografía de Andalucía, DERA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La transformación calcula envolventes y selecciona atributos. No implica respaldo del organismo al ejemplo.

## Ejecución

Instala `requests` y ejecuta desde esta carpeta

```sh
python provincias.py
python -m unittest test_provincias.py
```

Fuentes

- [Catálogo DERA del IECA](https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/index.php/datos-espaciales-de-referencia-de-andalucia-dera)
- [Servicio WFS](https://www.ideandalucia.es/services/DERA_g13_limites_administrativos/wfs?service=WFS&request=GetCapabilities)

## English

This independent example fetches the province layer from the public IECA WFS in EPSG:4326. It validates the reference system, unique codes, geometry types and coordinate ranges, then exports sorted bounding boxes to CSV. The included eight-row CSV is derived from DERA. The service may change over time. This example was prepared for the portfolio and contains no internal CityBrain code or data.

Data attribution: Instituto de Estadística y Cartografía de Andalucía, DERA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The example selects attributes and derives bounding boxes. The institute does not endorse this example.
