# PREMIAZO 4.8 — ÚNICO CAMBIO: coherencia narrativa

- El primer tuit/noticia seleccionado determina si la historia habla de Golden Week, de la captura del token eliminado, o de la categoría general. No se mezclan noticias porque aparezca un clip secundario de otro tema.
- Un único grupo e índice de plantilla se comparte para guion, voz, título, textos de publicación y portada, también en el lote diario y en ES/EN/PT/FR.
- La portada se crea a partir del clip que representa la historia: tweet para noticia, skin protagonista para skins, recompensa/clip relevante para token y caja abierta para sala secreta.
- Si se cambian clips, skin, categoría o idioma después de generar el guion, al renderizar se regenera la historia antes de grabar y se descarta la voz antigua. Si quieres voz generada por ElevenLabs, vuelve a pulsar «Generar voz» después de modificar clips.
- No se ha tocado clipsFor, el orden, la selección, favoritos, reglas de recompensas, tweets, configuración ni Drive. No se han inventado hechos.
- Verificación: node --check; prueba simulada de coherencia de historias. Pendiente: probar render real con Google Drive y navegador.
