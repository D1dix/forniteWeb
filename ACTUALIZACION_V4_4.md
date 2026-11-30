# PREMIAZO Studio v4.4 — tuits automáticos de Drive

- Busca automáticamente vídeos y capturas de X/Twitter en las 447 entradas de la biblioteca, en cualquier carpeta (nombres `tweet`, `HYPEX`, `GOLDEN_WEEK`, `NOTICIA`, `eliminado`, etc.). No es necesario renombrarlos ni modificar el código a mano.
- Prioriza los vídeos/capturas sobre token y Golden Week como primeros ganchos en categorías de token y noticias, incluyendo «Historia del token» y «Token: caja fuerte / registradora».
- Rota clips y penaliza la repetición reciente; la selección ya no depende de que estén en `Tweets_y_noticias`.
- Cuando detecta los archivos `tweet_token_eliminado`, usa guiones editoriales específicos con ganchos fuertes en vez de llamarlos siempre «fake». No atribuye automáticamente autenticidad oficial ni promete objetos en la cuenta por entrar al mapa.
- En el apartado Guion se muestra qué archivo de tuit/captura se ha seleccionado.
- Mantiene las 17 categorías, y no toca los 447 archivos ni accede a Drive por fuera de la web.

## Instalación
Sube los archivos `app.js`, `templates.js` e `index.html` del ZIP a la rama GitHub Pages; espera al despliegue y pulsa Ctrl+F5. Después, recarga la biblioteca desde Drive y prueba `Token: caja fuerte / registradora` o `Novedades / tendencia` > `⚡ Rellenar con clips`.

## Límites
Esto **no** descarga nuevos tuits desde X ni verifica el contenido de cada captura; utiliza los archivos que YA estén en Drive. Tampoco sustituye una prueba real de recompensa en tu propia isla. No se ha probado el render con tu biblioteca real.
