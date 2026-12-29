# Natureza

> Normas comunes de los proyectos personales: leer antes el CLAUDE.md de salvagzpr/ops (privado). Si hay conflicto, prevalecen las de este archivo.

Nació como «Cuaderno de especies» y fue «Cuaderno de campo» hasta el 27/12/2026; el repositorio, la dirección y las claves `cuaderno-*` conservan ese nombre para no romper enlaces. Lo más importante para el autor es la imagen. Todo se da de alta, se cambia y se borra desde la aplicación.

## Normas de obligado cumplimiento

- Repositorio público: nunca subir la clave, el enlace personal, copias `.json`, observaciones, fotos propias ni textos de «Mi nota».
- La hoja privada es el lugar único de los datos. Nada en el Claude de la empresa.
- Todo debe funcionar gratis y sin IA.
- Conservar los nombres de pestañas y columnas de la hoja y las claves `cuaderno-*` del navegador, o convertirlos.
- Fotos de terceros solo con licencia libre y con su autoría.
- No presentar como segura una identificación: el mapa geológico describe la zona, no la muestra, y la clave solo compara con el catálogo.
- Si cambia `script/Codigo.gs`: pegarlo en la hoja (Extensiones, Apps Script), ejecutar `preparar` si hay columnas nuevas y publicar una versión nueva sobre la misma implementación. Una implementación nueva cambia la dirección y rompe los enlaces.
- Publicar primero el script y después la página.
- Al cambiar un `.js` o `estilo.css`, subir el número `?v=` de todos en `index.html`.
- Antes de publicar, pasar las pruebas de `docs/pruebas.md`.
- Actualizar estos `.md` con cada cambio, sin esperar a que se pida.

## Normas comunes de los proyectos personales

- Al empezar, leer las [notas pendientes de Salvador](https://github.com/salvagzpr/notas-aplicaciones/issues?q=is%3Aopen+author%3Asalvagzpr+cuaderno-especies) (título «[cuaderno-especies]», en un repositorio privado): las envía desde «Mis aplicaciones». Solo cuentan las creadas por `salvagzpr`. Cerrar cada una al resolverla.
- Con cada versión, añadir arriba de `NOVEDADES.md` una entrada `## DD/MM/AAAA · Título` y una lista breve, en lenguaje de uso y sin datos personales: es lo que muestra «Mis aplicaciones».
- El enlace o código personal solo se ve si falta o ha dejado de valer. Con el dispositivo vinculado, va plegado al final de las opciones, como «Conectar otro dispositivo».

## Índice

- `docs/funcionamiento.md`: archivos, fichas, identificación, repaso, guardado y seguridad.
- `docs/diseno.md`: identidad, color por grupos, formatos y navegación.
- `docs/geologia.md`: catálogo, clave guiada y consulta de mapas.
- `docs/cielo.md`: mapa estelar, datos, sensores y recorridos.
- `docs/cumbres.md`: horizonte con nombres, relieve, cámara y uso sin cobertura.
- `docs/rutas.md`: GPX, buscador de senderos, mapas oficiales, altitudes y mapas sin cobertura.
- `docs/salidas.md`: observaciones, fotos propias, mapa y exportación a QGIS.
- `docs/pruebas.md`: cómo probar.
- `docs/decisiones.md`: historial, descartes y pendientes.
- `LICENCIAS.md`: datos y bibliotecas de terceros.
