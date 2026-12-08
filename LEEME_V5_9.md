# PREMIAZO Studio v6.0 — Modo fácil y portadas como las de Drive

La app abre en **⚡ Fácil**, una sola pantalla. Las pestañas de antes siguen en **⚙ Más opciones**; se puede volver cuando se quiera y la app recuerda la elección.
- **Paso 1. Suelta los vídeos** (y sus audios .m4a si van sin sonido). Se analizan solos: división cámara/juego, tramo del buscador y código de la otra isla. Los segundos se pueden corregir en la tabla.
- **Paso 2. Elige qué hacer con cada vídeo:**
  - **Replicar:** el vídeo se queda igual; la búsqueda y la portada de la otra isla pasan a ser LUCKY 1V1, y el código, el nuestro.
  - **Otra skin + mi isla:** se deja la cámara del streamer.
    - El principio pasa a ser la skin elegida. Se usan los clips que sueltes en «Clips de la skin» o, si no sueltas nada, los de la biblioteca que empiezan por el nombre de la skin (primero el desbloqueo completo). La franja nítida se detecta sola y se amplía centrada en la skin.
    - En medio, nuestro buscador y la portada de Lucky 1V1.
    - Al final, **un único clip de nuestra isla**: la bóveda, de entrar a llegar a la caja fuerte (MAPA__tesoro_boveda…).
  - **Las dos versiones.**
- **Audio:** para todos o vídeo a vídeo. Opciones:
  - **Automático** (su audio; si el vídeo no tiene sonido, música aleatoria).
  - **🎲 Música aleatoria** de la biblioteca, sin repetir la misma pista seguida.
  - Audio del propio vídeo.
  - Uno de los audios soltados (si el emparejado por orden no cuadra, se cambia ahí).
  - Una canción concreta de 06_MUSICA_Y_SONIDOS.
  - Un audio que subes tú.
- **Resultado:**
  - Cada vídeo con su portada, título, descripción (con el aviso de procedencia) y comentario fijado.
  - Vista previa y descarga individual.
  - Un ZIP con todo (01_VIDEOS, 02_PORTADAS, 03_TITULOS_Y_DESCRIPCIONES y, si se marca, 04_CLIPS).
- **🖼 Portada a partir de mi vídeo:** sueltas tu vídeo (o una captura) y la app:
  - busca los 6 mejores planos;
  - detecta la franja nítida cuando el vídeo lleva el mismo plano desenfocado arriba y abajo;
  - si la skin está sobre el fondo azul de la taquilla o la recompensa, la recorta (la pieza más grande, sin las letras de la interfaz y difuminada por abajo).
  - **4 estilos**, sacados de las portadas de la carpeta Portadas de Drive:
    - **Skin grande + flecha:** skin recortada con brillo, fondo desenfocado con rayos, flecha roja curva y etiqueta roja.
    - **Panel con el código:** como «SECRET CODE / LOBBY HACK», pero el panel muestra el código real de LUCKY 1V1.
    - **Plano del vídeo + título arriba.**
    - **Clásica (rayos azules).**
  - Todas llevan el titular arriba (blanco y amarillo, Luckiest Guy) y el recuadro LUCKY 1V1 + código.
  - Los titulares que se proponen **no prometen skins gratis** («¡X YA ESTÁ AQUÍ!», «¿HAS VISTO A X?», «¡NUEVA SKIN X!»…). Se puede escribir uno propio.
- **Pruebas (pruebas/modo_facil.py, Chrome headless):**
  - Con videoplayback_15/18 y los audios 3/5 se generaron 3 vídeos: réplica, réplica con Barricade + bóveda, y réplica con música aleatoria.
  - Duración 11,6 s, con audio.
  - Las 4 portadas se generaron a partir del vídeo de desbloqueo de Barricade.
  - Sin errores de página.

---

# PREMIAZO Studio v5.9.6 — Réplica directa (formato aprobado el 6-dic)

Se conserva la v5.9.5.2 y se añade un modo nuevo en Replicar: «🎯 Réplica directa para LUCKY 1V1».
- **Qué hace:** deja el vídeo de referencia tal cual (cámara del streamer, skin, gameplay y audio). Solo cambia la búsqueda, el perfil y la portada de la otra isla por **nuestro buscador con 2678-6238-9804 y la portada de Lucky 1V1** (con flecha roja). El código fijo de la otra isla se desenfoca y se escribe el nuestro encima durante todo el vídeo.
- **Audio aparte:** sube los vídeos y sus .m4a a la vez y se emparejan por número (videoplayback_12 ↔ videoplayback, _13 ↔ _1, _14 ↔ _2…). El audio va tal cual, sin normalizar.
- **Detección automática:**
  - La división cámara/juego.
  - Los cortes.
  - El tramo del buscador: pantallas azul marino de la interfaz, ampliado al plano de inicio de Epic y a la portada de la isla.
  - El código fijo de la otra isla: texto blanco con contorno negro.
  - Los segundos detectados se pueden corregir en la tabla antes de generar.
- **Por cada referencia genera:**
  - El MP4 1080×1920.
  - Una portada al estilo del canal: plano inicial de la skin sin el código de la otra isla, flecha roja, texto grande y recuadro LUCKY 1V1 + código.
  - Título, descripción con el aviso («Algunas escenas son de otra isla… Las skins, pavos y recompensas que aparecen no se consiguen en LUCKY 1V1») y comentario fijado.
  - Opcionalmente, **los clips sueltos**: cada plano de juego sin el buscador ni el código, y la cámara del streamer. Se añaden a la biblioteca de la sesión.
  - Un ZIP con las carpetas 01_VIDEOS, 02_PORTADAS, 03_TITULOS_Y_DESCRIPCIONES y 04_CLIPS_PREMIAZO_Biblioteca_V2.
- **Pruebas:** se generó en Chrome a partir de 3 referencias (videoplayback_12/13/14 con sus audios). La detección coincidió con los cortes hechos a mano en las 5 referencias disponibles.

---

# PREMIAZO Studio v5.9.5.2 — Sistema de audio

Se conserva la v5.9.5.1. Solo cambia el audio:
1. **AUTOMÁTICO VARIADO** (opción por defecto en Replicar y en la producción por lotes). Cada réplica alterna música de la biblioteca, narración propia con ElevenLabs (si hay clave) y música + efectos. El turno se guarda en el navegador.
2. **Historial de canciones** en localStorage (`v595MusicHist`, últimas 30). No se repite la misma pista en dos Shorts seguidos, aunque se cierre la app. Lo usan las réplicas y la música por temática de la producción.
3. **Plantilla visual separada del audio:** con música, ElevenLabs o efectos no se piden los audios de LMPLAY.
4. **El selector «Audio» de la producción por lotes también manda en las réplicas.** Opciones: automático variado, música, voz ElevenLabs, efectos o audio original (manual).
5. **Réplicas en español e inglés** (Replicar → Idioma: español, inglés o ambos) con música o narración propia. El audio original solo existe en español.
6. **La narración se ajusta a la duración:** se elige el guion más largo que cabe (hay 3 longitudes) y, si aun así no cabe, se alarga el cierre para que no se corte.
7. **El audio original ya no se fuerza:** queda como opción manual compatible, igual que en la 5.9.5.1.
8. **El cartel superior viene desactivado por defecto.** Se activa en Replicar.
- En los Shorts que no son réplicas, el modo automático del lote sigue usando música de la biblioteca, ahora con historial.

---

# PREMIAZO Studio v5.9.5.1 — Ajustes de la 5.9.5 para el uso diario

Se conserva todo lo de la v5.9.5. Solo cambian estos puntos:
1. **Audio de la réplica** (Replicar → «Audio de la réplica»; vale también para la producción por lotes):
   - Voz original compatible (cortada y sin «L M») + música.
   - Música de la biblioteca.
   - Narración propia con ElevenLabs + música. El guion habla solo de Lucky 1V1: código, favorito y caja fuerte.
   - Música + efectos generados.
2. **Cartel superior configurable:** activado o desactivado, texto con `{SKIN}` / `{CODIGO}`, posición (arriba, centro o abajo) y código sí o no. Nunca se dibuja encima de escenas de otra isla, y cuando está activo no se repite el rótulo pequeño «PRUEBA LUCKY 1V1».
3. **`v592Precheck`:** las réplicas Lucky funcionan también con «Islas: solo Lucky 1V1». En ese caso las escenas de planeo, regalo y sala usan pasillo, caja y bóveda de Lucky.
4. **Sin atribuciones falsas:**
   - Con la voz original (que dice «vendrás hacia este regalo… sala secreta»), las escenas narradas usan siempre clips de Lucky 1V1.
   - El gancho ya no menciona «regalo gigante» ni «sala secreta».
   - La intro hablada de Yuri y Natsuki dice «¿Quieres reclamar…?» y «¿Obtener a…?». Solo se usa si esa skin está en la lista de obtención verificada; si no, se monta la réplica sin intro.
   - El apoyo de otras islas solo aparece con música o efectos, con su rótulo de procedencia y sin el código encima.
5. **Fragmentos de las referencias:** además del plano de la skin (si es nueva), se guardan hasta 3 fragmentos de gameplay de apoyo de la segunda mitad de cada referencia en `12_GAMEPLAY_OTRAS_ISLAS/REFERENCIAS` (biblioteca de la sesión).
   - Se descartan duplicados.
   - No se guarda la interfaz del buscador ni el perfil del otro creador.
6. **Plantillas:** se mantienen `R595_LUCKY_VOZ` y `R595_LUCKY_SIN_INTRO`. «Añadir estructura de réplica (JSON «replica595»)» registra nuevas estructuras, que quedan guardadas en el navegador y se usan automáticamente.
7. Todo lo demás sigue igual: producción por lotes, portadas, Drive, noticias de JorgeMost, tokens, analizador, reacciones y herramientas.

---

# PREMIAZO Studio v5.9.5 — Réplica automática para LUCKY 1V1

Parte de la v5.9.4 sin quitar nada: producción por lotes, analizador, plantillas, réplicas anteriores, reacciones, portadas, noticias y ajustes siguen igual.

## Novedades
- **Réplica automática para Lucky 1V1** (pestaña Replicar → «⚡ Réplica automática para LUCKY 1V1»):
  1. Sube una o varias referencias del estilo LMPLAY (skin → buscador → mapa → regalo → sala secreta) y pulsa «Generar réplicas Lucky 1V1».
  2. La app reconoce la skin protagonista sin IA. Prueba primero con el nombre del archivo y luego por parecido visual con las taquillas de la biblioteca. Mira el arranque de la referencia, después el final y, si es una pantalla dividida, la mitad inferior. Con clave de OpenAI también puede usar la IA, y si no la reconoce se escribe a mano.
  3. Si es una skin nueva sin plano de taquilla en la biblioteca, aprovecha el arranque de la referencia como clip.
  4. Monta la réplica con el motor de plantillas: plano de la skin con flecha roja, **nuestro buscador con 2678-6238-9804** (solo con los resultados ya cargados), **portada de Lucky 1V1 ya cargada** y favorito, gameplay de apoyo (planeo, regalo gigante, sala secreta), **caja fuerte de Lucky 1V1**, gameplay de la skin (o de su variante, p. ej. Hope dorada) y cierre con LUCKY 1V1 + código + «¡SUSCRÍBETE Y SÍGUEME!».
  5. Si hay una reacción de esa skin en la biblioteca (p. ej. Ibai con Midas dorado), se monta arriba en pantalla dividida, sin la voz del streamer.
- **Plantillas nuevas** (`biblioteca-v595.js`):
  - `R595_LUCKY_VOZ`: voz original de V9 Yuri / V10 Natsuki con el nombre de la skin.
  - `R595_LUCKY_SIN_INTRO`: cualquier skin. Gancho en pantalla de 0,9 s y la voz desde «busca en la lupa».
  - Ritmo y cortes de las referencias: 2,43 · 3,75 · 5,70 · 6,40 · 7,30 · 8,00 · 8,70 s.
- **Audio de la réplica:**
  - La voz original se corta antes de «y por fin podrás desbloquear tu skin gratis», porque Lucky 1V1 no da esa skin.
  - «L M» (LMPLAY) se silencia con rampas cortas y en los subtítulos sale PREMIAZO.
  - Tras la voz suena música de la biblioteca (crédito CC BY automático).
  - Con clave de ElevenLabs, el cierre añade la frase propia «¡Pruébalo en Lucky uno contra uno!» (casilla en Replicar).
  - Las voces no se alteran: solo se recortan.
  - Los demás modos de audio (música, voz ElevenLabs, efectos, audio original) siguen igual.
- **Mejoras visuales respecto a los cinco ejemplos hechos a mano:**
  - Cartel PREMIAZO compacto (unas 3 veces más pequeño).
  - Subtítulos palabra a palabra en Luckiest Guy.
  - Encuadre a pantalla completa, sin franjas desenfocadas.
  - Transición corta tipo «punch» en cada corte.
  - El buscador nunca aparece vacío y la portada de la isla siempre sale cargada.
  - Cada escena encaja con la frase de la voz (regalo → regalo, sala secreta → sala o caja fuerte).
  - El gameplay de apoyo rota entre los clips disponibles.
  - Midas lleva sonido.
- **Fuente Luckiest Guy incluida en la app** (`fonts/`, licencia Apache-2.0). Los textos de los vídeos ya no dependen de que cargue Google Fonts.
- **Producción por lotes:**
  - La familia «Skin · réplica Lucky 1V1 (estilo LMPLAY)» usa estas réplicas, con portada, título, descripción, etiquetas y comentario fijado.
  - Las réplicas de LMPLAY (que promocionaban LMPLAY) ya no se eligen solas. Siguen disponibles a mano en el selector de plantillas.
- **Flujo completo en un clic** (Biblioteca → Analizar vídeos largos → «⚡ Analizar, añadir y generar Shorts»): analiza los vídeos subidos, añade los fragmentos útiles a la biblioteca y lanza el lote con las opciones de Crear.

## Procedencia y promoción
- El único mapa promocionado es Lucky 1V1. No se muestra el código de ninguna otra isla.
- El gameplay de otras islas lleva su rótulo pequeño de procedencia.
- La descripción indica que lo que aparece en esa isla no pertenece a Lucky 1V1 y que la skin no se consigue en Lucky 1V1.

## Limitaciones
- La voz original solo nombra a Yuri y a Natsuki. Para el resto de skins la réplica empieza en «busca en la lupa». Para que otra skin tenga su intro hablada hace falta su audio original o ElevenLabs.
- Sin clave de ElevenLabs no se añade la frase de cierre (queda música). Con la clave, la frase usa la voz configurada en Ajustes.
- El reconocimiento visual de la skin necesita que la biblioteca tenga algún plano de taquilla de esa skin. Si no lo tiene, usa el nombre del archivo, la IA o la skin escrita a mano.

---

# PREMIAZO Studio v5.9.4 — Producción automática de Shorts

Parte de la v5.9.3 sin quitar nada: plantillas, réplicas con audio original, encuadre inteligente, máscaras, lote clásico y ajustes siguen igual.

## Novedades
- **Producción automática** (pestaña Crear → «🏭 Producción automática»):
  - Opciones:
    - Cantidad: 5, 10, 20, 30, 50 o personalizada.
    - Idioma: español, inglés o ambos.
    - Temáticas: automático o elegidas.
    - Duración.
    - Audio: automático, música, efectos o voz.
    - Recursos: todos o solo los nuevos.
    - Portadas, textos y guardado en Drive (desactivado por defecto).
  - «Ver plan» muestra el reparto antes de generar nada.
  - El plan solo incluye formatos que se pueden montar con la biblioteca actual: comprueba que hay suficientes clips *distintos* para cada escena.
  - Reparto con variedad: se alternan familias, skins e idiomas. Las plantillas usadas hace poco se dejan para el final.
  - Por cada Short genera MP4, portada, título, descripción, etiquetas, comentario fijado y texto para TikTok/Instagram.
  - Lo empaqueta todo en un ZIP con `01_ESPANOL`, `02_INGLES`, `03_PORTADAS`, `04_TITULOS_Y_DESCRIPCIONES` y `05_INFORME_DE_GENERACION` (INDICE.csv con escenas usadas e informe.json).
- **12 familias de formato:** réplica con audio viral, planos distintos, pregunta, viral + mapa, comparación de variantes, recompensa aparte, reacción, regalos, secretos, token, memes y promo de Lucky.
- **11 estructuras nuevas** (`biblioteca-v594.js`), entre ellas:
  - V594_COMPARACION_VARIANTES: la variante base aparece rotulada «NORMAL».
  - V594_RECOMPENSA_APARTE: la recompensa va separada del mapa, sin insinuar que sale en Lucky.
  - V594_SECRETO_ISLA, V594_REGALO_GIGANTE, V594_MEME_BR, V594_TOKEN_NOTICIA_BR, V594_LUCKY_PROMO_A y V594_LUCKY_PROMO_B.
- **Rótulo publicitario «PRUEBA LUCKY 1V1 / 2678-6238-9804»** (EN: «TRY LUCKY 1V1»):
  - Recuadro amarillo pequeño, distinto de los rótulos de procedencia.
  - Se configuran la posición, cuándo sale (automático, inicio, final, intervalo o siempre), la duración y la frecuencia.
  - Nunca aparece sobre escenas de otra isla, en las réplicas con voz de otro mapa ni duplicado cuando la escena ya dice «PRUEBA LUCKY 1V1» en grande.
- **Textos de publicación:**
  - El título sale del gancho que se ve en pantalla.
  - Ningún título ni gancho promete cómo conseguir una skin no verificada. Con una skin protagonista no verificada no se usan ganchos de regalo, obtención ni isla.
  - Los Shorts de skin añaden «X se muestra como skin de Fortnite; no se consigue en LUCKY 1V1».
  - Si hay escenas de Battle Royale, se indica.
  - Lucky 1V1 se promociona en la descripción y en el comentario fijado, separado de las recompensas del vídeo. En las réplicas de LMPLAY se aclara que esas recompensas son de LMPLAY; esto sustituye la regla de la 5.9.3, por petición de la 5.9.4.
  - Los textos de las escenas (CÓDIGO, BUSCA…) salen en inglés en los Shorts en inglés.
- **Montajes de producción más limpios:**
  - Gameplay a pantalla completa con el encuadre inteligente de la 5.9.3.
  - Sin el cartel superior antiguo.
  - Sin repetir el gancho como subtítulo cuando no hay voz.
- **Portadas:** se usa un clip propio con acción. Nunca uno de otra isla, porque la portada lleva el código de Lucky.
- **Música por tono y rotando dentro del lote:**
  - Memes: Monkeys Spinning Monkeys, Fluffing a Duck, Sneaky Snitch.
  - Secretos y regalos: Investigations, Scheming Weasel.
  - Skins, token y promo: Infected Mushroom (mixkit), Run Amok, Scheming Weasel.
  - Nunca se usan como música los audios originales de RECOMPENSA_VIRAL.
  - Los créditos CC BY de Kevin MacLeod se añaden solos.
- **Analizador de vídeos largos** (pestaña Biblioteca → «🔬 Analizar vídeos largos»):
  1. Muestrea 2 fotogramas por segundo, detecta cortes y divide los tramos largos en fragmentos de 6 s como máximo.
  2. Descarta negro, pantallas estáticas o de carga, planos sin movimiento y duplicados.
  3. Clasifica con IA (OpenAI, solo miniaturas, requiere clave) o con reglas visuales, en cuyo caso cada clip queda marcado como «dudoso».
  4. Puedes corregir la categoría y la skin en la tabla.
  5. Recorta en 9:16, sin audio, con nombre de biblioteca, y añade los clips a la biblioteca de la sesión. Los dudosos van a `10_CLIPS_IMPORTADOS/REVISAR`.
  6. «Guardar en sus carpetas de Drive» solo actúa al pulsarlo. Crea las subcarpetas que falten y nunca borra ni sobrescribe.

## Pruebas
Ver `pruebas/RESULTADOS.txt`. Las pruebas nuevas son `produccion.py` (lote real de 20) y `analizador.py`.

## Limitaciones conocidas
- **Sin clave de ElevenLabs**, los Shorts en inglés no llevan narración: llevan música, gancho y textos en inglés. Las réplicas con voz original solo existen en español.
- **Sin clave de OpenAI**, el analizador clasifica con reglas visuales: no reconoce skins ni islas y todo queda como «dudoso». La clasificación con IA no se ha podido probar aquí.
- **La subida a Drive** (producción y analizador) no se ha probado: necesita tu cuenta.
- El Chrome de pruebas no codifica AAC (exporta Opus). En tu Chrome la app usa AAC.
- **La detección de cortes del analizador es heurística:** en vídeos con muchos cortes rápidos puede dejar tramos cortos sin recortar, y solo detecta como duplicados los planos casi idénticos.
- La lista de recompensas con obtención verificada sigue vacía.

---

# PREMIAZO Studio v5.9.3 — Correcciones de la revisión de la 5.9.2

- **Encuadre vertical inteligente** en los modos virales:
  - El gameplay ocupa toda la pantalla 9:16, sin franjas desenfocadas. Se respeta el encuadre guardado en Máscaras.
  - Las interfaces, taquillas y noticias se amplían con moderación (se ve al menos el 82 % del ancho) para no cortar textos importantes.
  - Los clips que ya traían franjas grabadas se recortan a su panel útil: por metadato del paquete o detectándolo en el primer fotograma.
  - Los demás modos conservan su diseño.
- **Textos de publicación según la isla:**
  - En una réplica de LMPLAY, la descripción y el comentario fijado ya no promocionan Lucky 1V1 ni su código. Explican la isla mostrada, de otro creador.
  - En los montajes mixtos se mantiene Lucky 1V1 y se añade un aviso de que lo que aparece en la otra isla no le pertenece.
- **Cada referencia con sus tiempos:** V9 Yuri tiene su plantilla de 10,93 s (perfil 4,50–5,50, carga 5,50–5,70) y V10 Natsuki la suya de 11,13 s.
- **Recompensas: dos listas separadas.**
  - Skins que *salen* en las referencias: permiten la réplica, que conserva la frase original del canal, pero sin prometer la obtención en ganchos, títulos ni descripciones.
  - Recompensas con *obtención comprobada*: vacía por defecto. Solo estas usan ganchos del tipo «Cómo conseguir…».
  - Hope dorada no está en ninguna de las dos.
- **Volumen:** en la réplica exacta el audio original ya no se normaliza. Sale al mismo nivel que el original (diferencia medida de 0,01 dB).
- **AAC:** si el navegador no puede codificar AAC, la app avisa de que el audio saldrá en Opus.

---

# PREMIAZO Studio v5.9.2 — Audio original y réplica exacta

Parte de la rama `premiazo-v4-recompensas-en-mapa`, que contiene la v5.9 (idéntica a la entregada) más los cambios de la 5.9.1. `main` sigue en la v3.3.

## Novedades de la 5.9.2
- **RECOMPENSA / VIRAL usa ahora el audio original** de las referencias. No añade música aleatoria, efectos generados, el audio de los clips ni la voz de ElevenLabs.
  - El audio se elige solo según la skin o a mano (selector «Audio original»).
  - Si no hay un audio coherente con la skin, el idioma y las imágenes, el generador **dice qué falta** y no lo sustituye en silencio.
  - Los efectos generados pasan a un modo aparte y explícito: «Cortes rápidos + efectos generados (sin audio original)».
  - Los modos música, voz corta, meme y ElevenLabs siguen igual.
- **Plantillas de réplica exacta** (`biblioteca-v592.js`), con los cortes medidos en V10 y V9: 2,43 · 4,50 · 5,43 · 5,70 · 7,30 · 8,03 · 9,03 · 11,13 s.
  - Cada escena define su función narrativa, el tipo de plano, la pista de clip, los elementos superpuestos (flecha roja, billetes), el audio, los subtítulos con tiempos y los requisitos de contenido.
  - Los tiempos no se adaptan a la duración del clip: si un clip es más corto, se congela su último fotograma para no perder la sincronía.
- **Variantes para otras skins:** impacto original + gancho en pantalla de 0,75 s + cuerpo común, en dos estilos (flecha roja o billetes, como V7). Solo con skins de la lista editable de LMPLAY GIFT MAP, porque la voz promete «desbloquear tu skin gratis».
- **Subtítulos virales:** salen de la voz original, palabra a palabra, con contorno negro grueso, color por palabra y aparición con rebote. Los rótulos informativos siguen siendo de 26 px en la esquina.
- **Sin carteles permanentes:** el cartel PREMIAZO/código no aparece en los modos virales, y en ningún modo se muestra el código de Lucky sobre escenas de otra isla. En los modos virales, el código sale pequeño solo en escenas de Lucky 1V1 (búsqueda y máquina).
- **Ganchos variados (ES/EN)**, según lo que de verdad muestra el material: obtención (solo en réplicas de skins confirmadas), recompensa real de la skin, presentación, token, isla o noticia. Hay historial para no repetir la frase en Shorts seguidos, nombres cortos (HOPE DORADA / GOLDEN HOPE) y llamadas a la acción que rotan en las descripciones.
- **Montajes de skin solo con gameplay:** ahora terminan con la skin, no con el mapa.
- **Herramientas → Audio original:** muestra las pistas, si están en la biblioteca, si son reutilizables, su transcripción y la lista de skins de LMPLAY GIFT MAP.

## Instalación
Como en la 5.9.1, añadiendo `biblioteca-v592.js`. Sube a Drive el paquete de recursos: `06_MUSICA_Y_SONIDOS/RECOMPENSA_VIRAL` y los clips nuevos.

---

# PREMIAZO Studio v5.9.1

## Novedades de la 5.9.1
- **Rótulos discretos.** Desaparecen los carteles gigantes del centro («ESCENA APARTE», «NO ES EL RESULTADO DE LA X», «AHORA, MI MAPA») y su destello.
  - Los rótulos necesarios salen a **26 px en la esquina inferior izquierda**, por encima de la zona del título y el canal de YouTube Shorts y lejos de los botones de la derecha. No hay franjas ni pausas.
  - Textos breves: «Recompensa (escena aparte)», «Pantalla de recompensa», «Mapa: Lucky 1V1», «Imágenes de otra isla», «Battle Royale» y «Fuente: @…».
  - Si una recompensa está marcada en el índice como obtención demostrada (`demostrada: true`), no se añade ningún rótulo que la contradiga.
- **Modo de audio «RECOMPENSA / VIRAL»:**
  - escenas de 1 a 2,2 s (la recompensa, hasta 3 s);
  - subtítulos palabra a palabra;
  - música de tu biblioteca y efectos generados por la app (whoosh y golpe en cada corte, clic en la interacción, pop y brillo en la recompensa);
  - prioridad para las plantillas virales.

  El audio de los clips nunca entra en la mezcla: la app controla toda la pista.
- **5 plantillas virales** sacadas de los Shorts LMPLAY (`biblioteca-v591.js`):
  - skin → código → mapa → X → recompensa (solo de esa skin) → skin;
  - gameplay de la skin + mapa, para skins sin recompensa grabada (Yuri, Hope dorada);
  - reacción → skin → mapa;
  - mi mapa + regalos de otra isla, rotulados;
  - token → código → mapa → BR.
- **Skins en el selector:** YURI, TREASURE_HUNTER_HOPE_DORADA, NATSUKI, ARIELLA, MIDAS_DORADO (nombre provisional) y TREASURE_HUNTER_HOPE. Hope dorada y Hope normal son skins distintas, y nunca se usa la recompensa de otra skin.
- **Instalación:** igual que la 5.9, añadiendo `biblioteca-v591.js`.

## Pruebas de la 5.9.1
- Núcleo: 31/31.
- Selección: 46 Shorts simulados, incluidos Yuri, Hope dorada y el modo viral, sin recursos de otras skins.
- Interfaz en Chrome: 17/17.
- Render real en Chrome: 3 Shorts virales (Yuri, Hope dorada y mapa + otras islas). Los rótulos salen pequeños en la esquina y los efectos caen en los cortes.

---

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
