# Geología

- **Catálogo** (`geologia.js`): 27 rocas, 34 minerales y 26 formaciones. Cada fila: Wikidata, nombre, clase, dónde, cómo reconocerla, curiosidad, clave e identificadores de fotos de Commons.
- **¿Qué hay aquí?** (`geologia` y `lugares` en `campo.js`): consulta por orden, según la posición:
  1. IGME, GEODE 1:50.000, WMS `GetFeatureInfo`, capa 1. Su servicio REST no admite consultas.
  2. BRGM, litología 1:1.000.000 (`LITHO_1M_SIMPLIFIEE`). La hoja 1:50.000 solo se ve como imagen: no admite consulta.
  3. Macrostrat, para el resto del mundo.
- **Lugares de interés:** inventario IELIG del IGME, REST, radio de 15 km, solo los marcados como públicos. La distancia es en línea recta al borde del polígono simplificado.
- **Rocas citadas:** se buscan raíces de palabras en español, francés e inglés (`PAL`). Que la unidad cite una roca no identifica la muestra.
- **Clave guiada:** cada respuesta que no encaja suma un fallo. Se muestran las de cero fallos y, si son menos de tres, las de uno. Dureza por solapamiento de rangos.
- **Altas propias:** búsqueda en Wikipedia; fotos de Commons etiquetadas con ese elemento.
