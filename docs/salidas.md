# Salidas de campo

- **Observación:** fecha, hora, salida, ficha, lugar, coordenadas, precisión, geología, nota y hasta cuatro fotos. Se agrupan por fecha y salida.
- **Posición:** foto de cámara, ubicación actual; foto de galería, la que traiga la foto. Si no la trae, se deja en blanco: Android suele quitarla. También a mano o en el mapa.
- **Geología:** se rellena sola al guardar, si hay conexión.
- **Fotos propias:** se reducen a unos 1.000 px, sin metadatos, y se guardan en la pestaña «Fotos» repartidas en celdas. En el dispositivo, en IndexedDB `cuaderno-fotos`. Límite por foto: 360.000 caracteres. Una hoja de Google admite diez millones de celdas, pero conviene vigilar la lentitud a partir de varios cientos de fotos y, llegado el caso, pasarlas a Drive.
- **QGIS:** «Exportar a QGIS» genera un GeoJSON en EPSG:4326 con las observaciones que tienen coordenadas.
- Borrar una observación borra sus fotos. Quitar una ficha no borra sus observaciones.
- La copia `.json` incluye fichas y observaciones, no las fotos.
