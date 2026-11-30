# PREMIAZO Studio — clips propios y recompensas (v4)

Mapa **LUCKY 1V1** · código `2678-6238-9804`.

## Regla de oro
La app solo da por buena una recompensa **si hay clips grabados en nuestra isla** que la muestren.
Si falta un clip, el formato se salta (en manual avisa; en el lote no entra). Nunca se usa material de otras islas,
vídeos de ejemplo, tweets ni Shorts ya hechos como prueba.

Lo que sale en el mapa ocurre **dentro de la partida**: los textos nunca dicen que se añade a la cuenta.

## Nombres que reconoce (en `07_CLIPS_NUESTRO_MAPA/Gameplay`)

| Archivo | Qué debe verse |
|---|---|
| `MAPA__nodo_xp__01.mp4` | Interacción con el nodo de XP |
| `MAPA__caja_fuerte__01.mp4` | Interacción con la caja fuerte |
| `MAPA__registradora__01.mp4` | Interacción con la máquina registradora |
| `MAPA__skin_aparece__<SKIN>__01.mp4` | La skin apareciendo dentro de la partida (ej. `MAPA__skin_aparece__LUFFY__01.mp4`) |
| `MAPA__token_reveal__01.mp4` | El token pirata apareciendo en nuestro mapa (también vale `01_TOKEN/Clips_del_juego/TOKEN__mapa_token_reveal_01.mp4`) |
| `MAPA__gameplay_NN_*.mp4` | Gameplay genérico: sirve de recorrido y de cierre, **no** prueba ninguna recompensa |

Los momentos marcados con 📍 en Biblioteca siguen contando como caja fuerte, pero solo si el clip marcado es de `07_CLIPS_NUESTRO_MAPA`.

## Qué formato usa qué
- **Skin en mi mapa** (`MACHINE_SKIN`): nodo de XP **o** caja fuerte/registradora (alterna cada vez; si solo hay uno, usa ese) → `MAPA__skin_aparece__<SKIN>`.
- **Token** (`FREE_TOKEN`, `STORY_TOKEN` y las variantes de token de noticias/bugs): **solo** caja fuerte o registradora + `token_reveal`. Nunca nodo de XP ni cofres de Battle Royale.
- **Bugs / glitches** (`SKIN_GLITCH`, `TOKEN_GLITCH`, `VBUCKS_GLITCH`, `FORTNITE_GLITCH`): tweet/captura/noticia de Drive como gancho «¿REAL O FAKE?», siempre como rumor. Se excluyen los archivos con `eliminado`, `tweet_token` o `_FALSO` (parecen tweets atribuidos a Epic). Capturas nuevas: nómbralas `GLITCH__skin_<SKIN>_01.png`, `GLITCH__token_01.png`, `GLITCH__pavos_01.png`, etc.
- Todos los Shorts terminan con **gameplay propio + código**. Si el último clip no es de nuestro mapa, la app añade 2 s de gameplay propio antes del cierre.

## Lote diario
6 formatos distintos, sin repetir skin protagonista ni clips, como mucho **un** formato de glitch y **uno** de token al día
(el glitch que va primero rota cada día). Las skins salen en el orden de `SKINS_PRIORIDAD_ACTUAL.txt`, con las recién subidas primero.

## Importar y clasificar
1. **Biblioteca → Añadir archivos del ordenador** y después **☁ Subir importados a 10_CLIPS_IMPORTADOS**.
   No sobrescribe: si ya existe el mismo nombre y tamaño, no lo vuelve a subir; si existe el nombre con otro tamaño, sube como `_v2`.
2. Abre el clip con **Ver**, elige qué muestra y pulsa **🗂 Clasificar en 07_CLIPS_NUESTRO_MAPA**.
   Pide confirmación de que es nuestra isla y crea una **copia** con el nombre etiquetado; el original no se mueve ni se borra.
   Rechaza `05_VIDEOS_EJEMPLO`, `09_NUESTROS_SHORTS_HECHOS` y nombres `EJEMPLO__/REF__/NUESTRO__`.
