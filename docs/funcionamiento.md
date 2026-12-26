# Funcionamiento

- `index.html`: estructura y estilos. `app.js`: fichas, repaso y altas. `datos.js`: conexión con la hoja.
- **Fotos:** API de iNaturalist (`taxa`, `observations`). Flor, fruto y hoja salen de las anotaciones 12/13, 12/14 y 36/38. Los meses, del histograma de España (`place_id=6774`), con un mínimo de 20 observaciones.
- **Altas:** por nombre o pegando un enlace de taxón u observación de iNaturalist. La curiosidad se propone con la entradilla de Wikipedia en español.
- **Cambiar de especie:** sustituye el taxón y conserva nota y grupo. Sirve para concretar fichas de género.
- **Repaso:** niveles 0 a 5, con intervalos de 0, 1, 3, 7, 16 y 35 días. Un fallo vuelve al nivel 0.
- **Guardado:** primero en el dispositivo y después en la hoja. Sin cobertura queda en cola. Si dos dispositivos cambian la misma ficha, gana el último en enviar.
- **Hoja:** pestaña «Especies», una fila por especie, clave = ID de iNaturalist. Las columnas se localizan por su cabecera: se pueden mover, no renombrar.
- **Seguridad:** el script solo alcanza su hoja (`spreadsheets.currentonly`) y exige la clave guardada en sus propiedades. Quien tenga el enlace personal puede leer y cambiar el cuaderno. Para anularlo, borrar la propiedad CLAVE y ejecutar `preparar()`.
- **Enlace personal:** en la hoja, menú «Cuaderno»; en la aplicación, «Abrir en el móvil» (código QR).
- **Copias:** botones al pie de la página e historial de versiones de la hoja.
