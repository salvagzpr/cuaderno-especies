# Cumbres del horizonte

`cumbres.js` calcula el horizonte que se ve desde un punto y rotula las cumbres. Hace una función parecida a la de PeakFinder con código propio y datos abiertos.

## Datos

- **Relieve:** Terrain Tiles en formato Terrarium, `s3.amazonaws.com/elevation-tiles-prod`. Cota = R × 256 + G + B / 256 − 32768. Nivel 12 hasta 9 km, 10 hasta 65 km y 8 hasta 235 km. Las cotas negativas se toman como 0.
- **Cumbres:** nodos `natural=peak` o `volcano` con nombre de OpenStreetMap, mediante Overpass. Todas hasta 40 km; las de 1.000 m o más, hasta 170 km. Servidor de reserva: `overpass.private.coffee`, sin comprobar.
- **Altitud:** la de OpenStreetMap, salvo que falte o difiera demasiado del relieve. Entonces se usa la del relieve.

## Cálculo

- 3.600 direcciones (0,1°). En cada una se avanza con pasos del 0,6 % de la distancia, 30 m como mínimo.
- Ángulo = (cota − ojo − d² × (1 − 0,13) / 2R) / d. Tiene en cuenta la curvatura terrestre y una refracción media. Ojo a 2 m del suelo.
- Una cumbre es visible si nada más cercano la supera en más de 0,03°.
- Los rótulos se eligen por altitud, artículo en Wikipedia, cercanía y si recortan el cielo. Al acercar aparecen más.
- Sol y Luna: Astronomy Engine. La hora es la de asomar sobre el relieve, no la del horizonte teórico, cada 4 minutos.

## Uso

- La orientación del móvil comparte `CIELO.orienta` con el mapa del cielo. La brújula se corrige arrastrando la vista.
- Cámara: el ángulo de visión no lo da el navegador. Se parte de 46° en vertical y 62° en horizontal, y se ajusta con + y −.
- «Guardar ficha» crea `n-<nodo de OpenStreetMap>` en el grupo f, con coordenadas. «Anotar con esta vista» abre una observación con la imagen. Las fichas `n-…` no entran en el repaso: la imagen ya lleva el nombre.
- **Sin cobertura:** `sw.js` guarda la aplicación (red primero, copia si falla) y `cuaderno-relieve` guarda las zonas abiertas, unos 10 MB cada una. El navegador puede borrarlas si falta espacio.

## Límites

- No considera árboles, edificios ni bruma. A menos de 60 m del observador no calcula nada.
- Los picos agudos salen algo rebajados en el dibujo lejano; el punto y el rótulo usan la altitud real.
