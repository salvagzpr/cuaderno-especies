# Rutas y mapas

`rutas.js` (módulo `SENDAS`) abre recorridos, busca senderos y muestra cartografía oficial. No copia Wikiloc.

## De dónde sale cada cosa

- **Mapa en España:** WMTS del IGN, capa MTN. Incluye las curvas de nivel del topográfico.
- **Mapa en Francia:** Géoplateforme, Plan IGN más la capa de curvas de nivel.
- **Resto:** OpenTopoMap, solo en línea: sus condiciones no permiten descargas masivas.
- **Altitud en España:** WCS del IGN, MDT de 5 m; de 25 m si la ruta pasa de 40 km. Llega en metros enteros.
- **Altitud en Francia:** servicio altimétrico del IGN, RGE ALTI. **Resto:** Terrain Tiles, menos preciso.
- **Senderos:** relaciones `route=hiking` y `foot` de OpenStreetMap por Overpass. El lugar se busca con Nominatim. Las variantes y accesos se omiten.

## Cálculo

- Las altitudes del GPX se descartan: se consultan en el modelo oficial en hasta 700 puntos.
- Desnivel: se suaviza en unos 60 m y se ignoran oscilaciones de menos de 5 m. Cotas máxima y mínima, sin suavizar.
- Tiempo: 4 km/h, 400 m/h de subida y 600 m/h de bajada; el mayor más la mitad del menor (criterio MIDE para sendas).
- Pendiente de un punto: plano ajustado a 50 × 50 m. Con cotas enteras, la de celdas contiguas no sería fiable.

## Guardado

- Cada ruta es una fila `r-…` en Observaciones («Ficha» = «Ruta»), y su trazado comprimido, `t-…` en «Fotos». Así no cambia el script. `DATOS.obs.todas` las excluye; se piden con `DATOS.rutas`.
- El trazado se simplifica desde 1 m de tolerancia y hasta 4.000 puntos. Se pierden las horas de paso y las altitudes del archivo original.
- La copia `.json` incluye la fila, no el trazado: para eso está «Descargar GPX».

## Sin cobertura

- «Guardar mapa» descarga solo una franja de 600 m a cada lado, niveles 12 a 16, en la caja `cuaderno-mapas`. No se guardan ortofotos ni geología.
- Consultar la altitud de un punto suelto necesita conexión; el perfil de la ruta, no.
- «Seguirme» exige la pantalla encendida: el navegador deja de dar la posición con ella apagada. No graba recorridos.

## Recibir de otras aplicaciones

- `share_target` en los tres manifiestos: el móvil ofrece Natureza al compartir un GPX o un enlace de Wikiloc. `sw.js` recoge el envío y `rutas.js` lo abre. Aparece cuando Android actualiza la aplicación instalada.

## Wikiloc

Sus [condiciones](https://es.wikiloc.com/wikiloc/terms_es.html), consultadas el 29/12/2026, prohíben el acceso con robots y la extracción sistemática. Se enlaza cada ruta para leer allí los comentarios, y el GPX lo descarga Salvador con su cuenta.
