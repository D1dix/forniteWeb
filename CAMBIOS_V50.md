# PREMIAZO Studio v5.0 — montaje por escenas

## Qué cambia
- **Escenas revisadas de tus gameplays** (`moments.js`): cada clip del mapa tiene marcadas sus partes
  (XP, salida, interior, pasillo, caja fuerte, tesoro, máquina, y lo aburrido). El 05 cuenta la historia
  entera: XP → salida → flechas → pasillo → caja fuerte → tesoro. Los 9 primeros segundos del 04 (quieto) no se usan nunca.
- **Gameplay 07 y 08 fuera del automático** (`PZ_AUTO_EXCLUDE` en `moments.js`). Siguen disponibles a mano desde Biblioteca.
- **Ya no se castigan los gameplays 01–06** por nombre ni tanto por tamaño: por eso salía siempre la sala secreta.
- **Duración libre (15–58 s)**: con voz, la marca la voz; sin voz, lo que dan de sí los clips. Si la voz es larga,
  el gameplay del mapa entra entero (hasta 23 s del 05).
- **Orden con sentido**: gancho → skin / Battle Royale → recompensa → CÓDIGO → nuestra isla (acaba en el premio) → cierre.
  La taquilla ya no vuelve a salir después del mapa. Si el final ya es la caja fuerte, la escena del mapa enseña el camino.
- **Cortes en las pausas de la voz**: los subtítulos no se parten entre dos escenas.
- **Textos con tiempo de lectura**: el gancho dura hasta la primera pausa (2,1–3,6 s); «¡LA CAJA FUERTE!» sale cuando se abre;
  el texto del mapa solo los primeros 2,6 s de su escena.
- **Battle Royale**: los `BR__` de 07 ya no se descartan; noticias, bugs, pavos, conjuntos y token llevan un clip de BR.
  Los Shorts de una skin usan las partidas de ESA skin (hasta 3). Etiquetas en pantalla: «BATTLE ROYALE» / «EN MI ISLA · LUCKY 1V1».
- **Duración real de cada vídeo** desde Drive (`videoMediaMetadata`): ningún clip se estira hasta repetirse en bucle.

## Pruebas hechas
- `node --check` de `app.js`, `templates.js`, `moments.js`; 77/77 IDs del DOM.
- Simulación con los nombres reales de la biblioteca: duraciones exactas, sin 07/08, escenas ≥ 1,2 s, sin bucles, termina en la isla.
- **Montaje real** en Chrome sin conexión (todo lo externo bloqueado; sin voz ni música de pago) con tus clips:
  Skin nueva (Scott Pilgrim), Descubre el mapa (40 s), Sala secreta y Glitch con Battle Royale. Sin errores de página.

## No probado
- Con tu sesión de Drive, la voz de OpenAI y la música de ElevenLabs (no se han llamado).
- Lote de 6 Shorts seguidos en el navegador.

# v5.1 — historias con lógica y Battle Royale sin mapa (30/11, tarde)
- **Llegar no es un premio**: llegar a la máquina «?», a la señal de XP o a la puerta de la caja sin que pase nada se marca
  como `llegada` y ningún Short termina ahí. Premio = la caja se abre, el tesoro o las ráfagas de XP del 01.
- **Gameplay 06, 7,3–9,5 s (vallas de madera) fuera**: no encajaba con nada; marcado como aburrido.
- **Mismo personaje en toda la historia** (`PZ_CHAR`): Freddy (01–06) y la chica de rojo (07–12) no se mezclan.
- **Sala secreta**: alterna personaje; camino → código → la caja abriéndose y el tesoro en UNA toma continua
  (el tiempo que sobra va a la carrerilla del pasillo, no a otra escena suelta). «¡LA CAJA FUERTE!» y el sonido
  salen cuando se abre. Si la toma final ya trae el recorrido (05), basta un gancho (ráfagas de XP).
- **Nuevo formato «Skins en Battle Royale (sin mapa)»** (`BR_SKINS`): 3–5 partidas de skins distintas en BR,
  sin gameplay del mapa, y al final el código. Guion honesto: «¿Cómo subo de nivel tan rápido con todas estas skins?
  Jugando a mi mapa: da XP y tiene recompensas dentro de la partida». No dice que el mapa dé skins.
- El cierre ya no se estira: si faltan imágenes, el Short dura menos.
