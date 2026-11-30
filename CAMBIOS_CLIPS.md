# PREMIAZO — actualización flexible de clips (v4.1)

## Qué cambia
- La biblioteca ya no elimina archivos diferentes con el mismo nombre en distintas carpetas.
- Selección por tema, skins y medios: aprovecha clips de token, reacciones, pavos, noticias y material de apoyo, sin requerir un nombre exacto de archivo para todos los formatos.
- `MACHINE_SKIN`: alterna nodo XP/caja fuerte únicamente si dispone de escena propia y aparición propia. Si falta, monta un Short editorial usando los clips de skin y mapa, sin afirmar que se haya conseguido la skin en esa partida.
- `FREE_TOKEN` / `STORY_TOKEN`: si hay prueba propia de caja + token, usa el guion de recompensa. Si no, usa clips sobre el token y sala del mapa con guion de noticia o pregunta, sin inventar recompensa. **Nunca usa el nodo de XP como mecanismo del token.**
- El lote permite reutilizar clips cuando es necesario, sin cancelar varios formatos distintos por coincidencia de vídeos.
- La categoría de pavos aprovecha nombres y carpetas variados y los glitches aceptan tweets/capturas almacenados.
- Se mantiene el código del mapa 2678-6238-9804, todas las categorías existentes, el render, portada, audio y subida a Drive.

## Instalación
Sube `app.js`, `templates.js` e `index.html` al repositorio de GitHub, manteniendo el resto. Mejor en la rama `premiazo-v4-recompensas-en-mapa` o en una rama nueva; revisa antes de fusionar a `main`. El ZIP incluye el proyecto completo por comodidad.

## Precaución
Los vídeos de referencia pueden servir de montaje o noticia, pero no se deben presentar como grabaciones propias de recompensas.
Prueba un Short manual en Chrome y después un lote pequeño antes de activar la subida automática. No se han utilizado las APIs de ElevenLabs/OpenAI.
