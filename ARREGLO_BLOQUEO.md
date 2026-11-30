# PREMIAZO v4.2 — arreglo del bloqueo «Preparando clip»

Esta versión **no cambia los formatos ni genera vídeos nuevos**. Conserva toda la versión 4.1.

## Cambios
- Descarga de un clip de Google Drive: se interrumpe con un error identificable si supera 60 segundos.
- Carga/decodificación de vídeo: se informa del error tras 30 segundos.
- Búsqueda del fotograma inicial: se informa del error tras 15 segundos (antes podía bloquearse indefinidamente).
- Se muestra el nombre exacto de cada clip al prepararlo.
- No se ignoran los errores de posicionamiento del vídeo.

## Biblioteca
La subida de vídeos desde el ordenador a `10_CLIPS_IMPORTADOS` y la clasificación a `07_CLIPS_NUESTRO_MAPA/Gameplay` YA existían en el código original. Esta actualización no implementa por sí sola detección visual automática ni recorte automático de los 447 vídeos: eso requiere otro módulo de análisis/recorte y controles de revisión.

## Instalación
Sube `app.js` e `index.html` de este ZIP a la rama que publica GitHub Pages; deja el resto como está, o sube el ZIP completo. Recarga la página con Ctrl+F5.

## Prueba
Selecciona 1 Short, evita ElevenLabs para aislar el fallo, utiliza dos vídeos cortos y comprueba el nombre del archivo si vuelve a fallar.
