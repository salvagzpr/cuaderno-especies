# Pruebas

- Script: `node pruebas/prueba_script.js` (hoja simulada: ampliación de columnas, lectura, escritura, fotos y seguridad).
- Página: `python3 pruebas/prueba.py copia.json carpeta_bibliotecas`. Necesita Playwright, Pillow y NumPy. `copia.json` se guarda desde la aplicación y no se sube. La carpeta contiene `leaflet.min.js`, `leaflet.min.css`, `lite.umd.js` (exifr) y `astronomy.browser.min.js`.
- `pruebas/simulador.py` imita iNaturalist, Wikipedia, Commons, IGME, BRGM, Macrostrat, el relieve (terreno inventado), Overpass, el MDT, los mapas y la hoja. No comprueba que esos servicios sigan respondiendo igual.
- `python3 pruebas/sin_red.py copia.json carpeta_bibliotecas`: prepara una ruta, corta toda la red y comprueba que se abre con mapa, perfil, notas y fotos.
