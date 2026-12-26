# Cielo

- **Datos** (`cielo-datos.js`): 2.851 estrellas hasta magnitud 5,5, 88 constelaciones con sus líneas, 384 nombres de estrellas y cinco asterismos. Derivados de d3-celestial (catálogo Hipparcos). Nombres en español revisados.
- **Cálculo:** Astronomy Engine. Estrellas con la matriz J2000 a horizonte; Sol, Luna y planetas con refracción.
- **Lugar:** la ubicación redondeada a dos decimales se guarda en `cuaderno-cielo-lugar`. Sin permiso se usa la última o Sevilla.
- **Apuntar con el móvil:** `deviceorientationabsolute`. No corrige la declinación magnética. Si no llega orientación fiable en 2,5 s, vuelve al modo manual.
- **De día** adelanta el mapa hasta que el Sol baja de -13°.
- **Recorridos** (`RUTAS`): cuatro, uno por estación. El de verano sigue el orden que usa el autor.
- **Repaso:** dibujos generados con los mismos datos, con y sin líneas, sin nombres.
- **No hace:** reconocer una foto del cielo.
- Distancias aproximadas y redondeadas; las de Deneb, Betelgeuse y otras supergigantes son inciertas.
