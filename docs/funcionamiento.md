# Funcionamiento

- `index.html`: estructura. `estilo.css` y `diseno.js`: aspecto (ver `diseno.md`). `datos.js`: conexión con la hoja y fotos propias. `geologia.js` y `cielo-datos.js`: catálogos. `app.js`: fichas, repaso, identificación y altas. `campo.js`: geología, clave y observaciones. `cielo.js`: mapa estelar. `cumbres.js`: horizonte. `rutas.js`: rutas y mapas. `sw.js`: apertura sin cobertura. Se cargan en ese orden.
- **Grupos:** h herbáceas, l árboles y arbustos, a animales, r rocas, m minerales, f formaciones, c cielo.
- **Identificadores:** número = taxón de iNaturalist; `Q…` = elemento de Wikidata; `ui-`, `ub-`, `um-` = unidad geológica de IGME, BRGM o Macrostrat; `l…` = lugar del inventario del IGME; `c-`, `s-`, `k-` = constelación, estrella (HIP) o asterismo; `n-…` = cumbre de OpenStreetMap.
- **Fotos:** API de iNaturalist (`taxa`, `observations`). Flor, fruto y hoja salen de las anotaciones 12/13, 12/14 y 36/38. Los meses, del histograma de España (`place_id=6774`), con un mínimo de 20 observaciones.
- **Altas:** por nombre o pegando un enlace de taxón u observación de iNaturalist. La curiosidad se propone con la entradilla de Wikipedia en español.
- **Identificar foto:** `POST /v1/computervision/score_image` de iNaturalist. La foto se reduce a 1024 px y pierde sus metadatos antes de enviarse. Ubicación opcional, redondeada a dos decimales. No crea observaciones. Exige el permiso (JWT) de la cuenta del usuario, que caduca a las 24 horas: se copia de `inaturalist.org/users/api_token` y se guarda solo en el navegador (`cuaderno-inat`). Al volver a la página se recoge del portapapeles si el navegador ya lo permite.
- **Cámara:** en Android, un campo de archivo sin `capture` puede ofrecer solo la galería. Por eso hay dos botones: «Hacer una foto» (`capture="environment"`) y «Elegir de la galería».
- **Cambiar de especie:** sustituye el taxón y conserva nota y grupo. Sirve para concretar fichas de género.
- **Repaso:** niveles 0 a 5, con intervalos de 0, 1, 3, 7, 16 y 35 días. Un fallo vuelve al nivel 0.
- **Guardado:** primero en el dispositivo y después en la hoja. Sin cobertura queda en cola. Si dos dispositivos cambian la misma ficha, gana el último en enviar.
- **Hoja:** pestañas «Especies» (fichas), «Observaciones» y «Fotos». La columna «ID iNaturalist» guarda cualquier identificador. Las columnas se localizan por su cabecera: se pueden mover, no renombrar.
- **Seguridad:** el script solo alcanza su hoja (`spreadsheets.currentonly`) y exige la clave guardada en sus propiedades. Quien tenga el enlace personal puede leer y cambiar el cuaderno. Para anularlo, borrar la propiedad CLAVE y ejecutar `preparar()`.
- **Enlace personal:** en la hoja, menú «Cuaderno»; en la aplicación, al pie, «Copias y conexión», «Conectar otro dispositivo» (copiar o código QR). La clave se guarda por navegador: si el QR se abre en Brave, Chrome sigue vacío hasta pegar el enlace. Al cambiar `app.js` o `datos.js`, subir el número `?v=` en `index.html`.
- **Copias:** antes de añadir columnas, `preparar` guarda una copia oculta de la pestaña. Botones al pie de la página e historial de versiones de la hoja.
