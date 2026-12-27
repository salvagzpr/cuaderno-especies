# Diseño

Archivos: `estilo.css` (todo el aspecto), `diseno.js` (corte, hora del cielo y ficha del día), `icono.svg` y sus versiones PNG de 192 y 512 px.

- **Idea:** un corte del terreno, del cielo a los minerales. Es a la vez la portada, el logotipo y el filtro por grupos. En escritorio ocupa el lateral; en el móvil, la parte superior.
- **Color:** no hay un color fijo. Cada grupo define `--gr` (fondo), `--gi` (texto sobre el fondo) y `--jac` (enlaces y botones, con versión clara y oscura) mediante `data-g`. Lo reciben `body`, las secciones y los diálogos. Sin filtro manda el grupo de la ficha del día.
- **Grupos:** cielo azul según la hora, formaciones `#4f5f86`, árboles `#1f6a4d`, animales `#c23a4f`, herbáceas `#f0c02c`, rocas `#8a5a3c`, minerales `#0d6f78`.
- **Formatos de ficha:** cielo en círculo, árboles en arco, animales y formaciones apaisados, herbáceas en tira vertical, rocas irregulares y minerales en hexágono.
- **Letra:** Archivo, con anchuras distintas para títulos y etiquetas; Literata cursiva para los nombres científicos.
- **Movimiento:** solo como respuesta a una acción, y se anula si el sistema pide reducirlo.
- **Cielo de la cabecera:** cambia con la hora del dispositivo. La posición del Sol o la Luna es decorativa.
- **Ficha del día:** se elige sin azar entre las que tienen curiosidad o clave de reconocimiento. Cambia a medianoche.
- **Navegación:** en el móvil, barra inferior con Fichas, Salidas, Anotar, Repasar y Añadir. Las cinco herramientas van aparte, con dibujo.
- **Pie:** plegado. Queda a la vista solo el aviso sobre plantas comestibles, por seguridad.
