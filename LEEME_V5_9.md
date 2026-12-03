# PREMIAZO Studio v5.9 — Generador inteligente

Esta versión parte de la v5.8 (`forniteWeb-premiazo-v4-recompensas-en-mapa`) y la amplía sin rehacerla. Todo sigue siendo estático, así que funciona en GitHub Pages sin servidor.

## Instalación

1. Sustituye en la raíz del repositorio estos archivos: `index.html`, `app.js`, `styles.css`, `templates.js`, `plantillas-v2.js` y `mp4-muxer.js`.
2. Añade los dos archivos nuevos: `biblioteca-v59.js` y `premiazo-v59-core.js`.
3. Haz commit y push. Los `?v=590` de `index.html` obligan al navegador a descargar la versión nueva.
4. Abre la web, pulsa **Cargar mi biblioteca** y crea un Short. En la cabecera tiene que aparecer «v5.9».

La configuración que ya tenías en el navegador (claves, carpeta raíz, historial) se conserva. Las carpetas `docs/` y `pruebas/` son de consulta: no hace falta publicarlas.

## Qué cambia

### Selección automática (un solo botón)
- **Crear Short automáticamente** y **los lotes** usan el mismo motor. Eligen la plantilla y los clips, ajustan las duraciones, el encuadre y las máscaras guardadas, la música, los textos y la portada.
- Hay **17 plantillas v5.9**, que se suman a las anteriores:
  - Las 6 de `PLANTILLAS.json`: V1 skin/recompensa, V2 regalo y máquinas, V3 recorrido, V4 noticia/token, V5 token/BR y Horas del Tesoro.
  - 4 montajes de skin: A (17 s), B (15 s), C con reacción (22 s) y D (26 s).
  - 4 de token: noticia→token→cofre, info del evento, acceso en otra isla y noticias+BR con tu mapa aparte.
  - 3 de mapa/islas: Lucky 15 s, gameplay de islas 18 s y comparativa 30 s.
- Las plantillas rotan según el historial. También se evita repetir la duración del Short anterior, y salen de 11 a 30 s.
- **Escenas por función.** Cada escena pide una función (por ejemplo, «X real», «pantalla de recompensa» o «cofre BR»), no un archivo concreto. Si el clip de la plantilla no está, se usa otro compatible. Las escenas opcionales sin clip se saltan.
- **Variantes.**
  - Si existe la versión `__V916` de un archivo, nunca se usa la horizontal.
  - Un mismo recurso (`__V916`, `__EXTRAIDO_NN`, `(1)`, `_vN`, `VARxx`↔`IDxx`, o un fragmento y su clip largo según `parte_de` del índice) no puede salir dos veces en un mismo Short.
  - Se penaliza repetir máquina, pasillo o bóveda de los últimos Shorts y se alternan recorridos largos, medios y cortos.
- **Duraciones reales.** El tiempo de cada escena se ajusta a lo que dura el clip. La duración sale de `__DxpYs`, del índice o de la medición del primer render, que queda guardada. Si un clip es más corto que su escena, se congela su último fotograma en lugar de repetirse en bucle. La escena de la X real termina justo donde aparece la X.
- **Islas** (selector en la pantalla principal):
  - **Automático:** otras islas solo en las escenas que las piden.
  - **Solo mi mapa:** ningún recurso de otra isla, en ningún rol.
  - **Más otras islas:** también en los recorridos.
- **Reglas de procedencia.**
  - El material de otra isla se rotula siempre «IMÁGENES DE OTRA ISLA», y el de Battle Royale «BATTLE ROYALE».
  - Una X de Lucky 1V1 seguida de una máquina o acceso de otra isla **se bloquea**.
  - Una X seguida de una pantalla de recompensa lleva el separador «ESCENA APARTE».
  - Al volver de BR, noticia u otra isla a tu mapa aparece «AHORA, MI MAPA».
  - Nunca se cambian los códigos de otras islas.
- **Skins:**
  - Scott y Ramona se eligen por separado. El clip conjunto se usa solo si no hay uno individual.
  - Lobo y Gato comparten sus recursos.
  - Las pantallas de recompensa (cuadrícula, CLAIM ALL, misión) se reconocen por el índice y nunca se confunden con la taquilla.
- **Créditos:** las noticias con autoría en el índice llevan «FUENTE: @Jorge_Most / @HYPEX».

### Herramientas (pestaña nueva)
- **Máscaras y encuadre.**
  - Eliges un clip y arrastras sobre él para marcar una zona: pixelar, desenfocar, tapar o recortar/reencuadrar.
  - Cada zona tiene su intervalo de segundos y puede seguir un texto que se mueve, con posiciones en distintos segundos que se interpolan.
  - Hay vista previa 9:16 exacta y encuadre horizontal por clip. Se guarda por archivo y se aplica sola al exportar el MP4 y la portada.
  - Las máscaras sugeridas del análisis (2 clips BR) solo se aplican a archivos que no vienen ya editados.
  - Se pueden exportar e importar en JSON.
- **Plantillas.**
  - Importas un JSON de Claude u otra IA (`PLANTILLAS.json`, `templates`, `references` o `scenes`) desde un archivo o pegándolo.
  - Se valida: interpreta funciones, comprueba si el clip existe o hay sustitutos, marca las escenas pendientes y avisa de las de más de 15 s o los Shorts de más de 32 s.
  - Puedes editar funciones y segundos, guardar, incluir en la rotación automática, probar con tu biblioteca, usar, exportar o eliminar.
- **Noticias y eventos.**
  - Cada evento tiene inicio, caducidad, horarios, fuente, verificación y los recursos que le pertenecen.
  - Las noticias de eventos caducados se conservan, pero no se eligen solas salvo que actives «retrospectivas».
  - Ya viene cargado el evento Horas del Tesoro, que caduca el 5-dic a las 19:20 según @Jorge_Most.
- **Reacción sobre un Short terminado.**
  - Colocación: arriba, en la esquina, al inicio, al final o en pantalla dividida, con volumen propio.
  - Avisa si la reacción es a otra skin y no inventa el motivo de la reacción.
  - Se descarga o se guarda en 08_SHORTS_LISTOS.

### Replicar
- **Importar análisis JSON (Claude/IA):** los cortes y las funciones se cargan desde el JSON.
- Cada escena indica si su función viene de la **detección visual**, del **análisis IA** o de una corrección **manual**.
- Hay más funciones: regalo, cofre del token, gameplay de otra isla, acceso de otra isla y cierre.
- El botón **Máscaras** de cada fragmento abre el editor en ese segundo con su intervalo.
- **Guardar como plantilla reutilizable** pasa por la misma validación que la importación.
- La sustitución respeta las mismas reglas de grupos y transiciones.

## Pruebas realizadas (aquí, no en tu cuenta)

| Prueba | Cómo | Resultado |
|---|---|---|
| Sintaxis de los 6 JS | `node --check` | OK |
| Núcleo (variantes, procedencia, eventos, modos de isla, transiciones, máscaras, importación) | `pruebas/nucleo.js` | 31/31 |
| Selección con la biblioteca simulada (482 nombres reales del índice y del paquete) | `pruebas/integracion.js` en jsdom con la app real | 30 Shorts en 4 categorías y 3 modos de isla. Sin variantes repetidas, sin horizontal teniendo `__V916`, nada de otra isla en «solo mi mapa», sin noticias caducadas, sin transiciones prohibidas, todo ≤ 32 s. La plantilla del evento deja de ofrecerse el 7-dic. Se importan las 6 plantillas de `PLANTILLAS.json` |
| Render real | Google Chrome (Chrome for Testing 158, headless) con 53 clips reales de la biblioteca como archivos locales | MP4 H.264 1080×1920 a 30 fps, de 14,8 s, con portada. Una máscara de usuario aparece pixelada en el fotograma exportado. Las máscaras sugeridas (recorte + nombre + FPS) aplicadas a un fotograma real |
| Reacción en esquina | Mismo Chrome | MP4 1080×1920 de 14,8 s con la reacción y su rótulo |
| Interfaz | Mismo Chrome, botones reales | 17/17. Editor de máscaras (zona, seguimiento, encuadre, guardar), importar PLANTILLAS.json, eventos, análisis IA en Replicar, plantilla desde Replicar, botón Máscaras de un fragmento, **Crear Short automáticamente** y **lote de 2** |

## Lo que no he podido probar
- **Google Drive** (OAuth, lectura recursiva, descarga y guardado en 08_SHORTS_LISTOS) y **GitHub Pages**: necesitan tu cuenta. Ese código es el de la v5.8 sin cambios. La reacción guarda con la misma función `dUpload`.
- **Audio:** en el Chrome de pruebas salió en Opus porque esa versión no trae codificador AAC. En Chrome o Edge normales se usa AAC, como en la v5.8.
- **Fuentes:** las de Google no cargaban en el entorno de pruebas, así que los fotogramas de prueba llevan una fuente de respaldo.

## Limitaciones
- **Detección de texto.** Solo aparece si el navegador tiene `TextDetector` (Chrome normalmente no lo trae), y sus zonas son sugerencias que hay que revisar. Si no lo tiene, el botón no se muestra y las zonas se marcan a mano. No hay detección automática completa de nombres o códigos.
- **Detección de cortes en Replicar.** Es visual y no reconoce personajes ni la función de cada escena: para eso se importa el análisis de la IA o se corrige a mano.
- **Datos en el navegador.** Máscaras, plantillas importadas y eventos se guardan en ese navegador. Para llevarlos a otro equipo, usa exportar/importar JSON. No se suben a Drive.
- **Reacción.** Se compone fotograma a fotograma (más lento que el tiempo real) y necesita WebCodecs (Chrome/Edge).
- **Categorías sin v5.9.** «Reacción a skin» y «Bugs y secretos» siguen con el motor anterior.
- **Duración.** El motor principal exporta Shorts de 32 s como máximo.

## Archivos
- `biblioteca-v59.js`: índice maestro (62 recursos del paquete con procedencia, isla, duración y créditos), 17 plantillas, 4 eventos y máscaras sugeridas.
- `premiazo-v59-core.js`: núcleo sin interfaz (clasificación, funciones, eventos, transiciones, máscaras e importación). Es el mismo código que se prueba en Node.
- `app.js`: integración en el motor v5.3–5.8 (selección, render, portada, lotes, Replicar) y pestaña Herramientas.
- `docs/PLANTILLAS.json`: plantillas originales de referencia.
- `pruebas/`: scripts de prueba. Usan rutas del entorno donde se hicieron, así que son orientativos.
