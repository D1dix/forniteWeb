# Auditoría PREMIAZO — 447 archivos (30-11-2026)

**Fuente:** `Mapa del Drive de PREMIAZO.docx`, 14 páginas. No se ha borrado ni movido nada de Drive.

## Prioridad 1 — liberar duplicados con seguridad

En `07_CLIPS_NUESTRO_MAPA/Gameplay` hay **36 copias mal ubicadas** documentadas: 

- **20 copias de `02_SKINS/Gameplay_con_la_skin`** (ACE, ACE_Y_LUFFY, CARA_AMARILLA ×3, DORADAS ×4, GOKU_BLACK ×3, LOBO_MUERTE ×2, LOBO_Y_GATO ×4, LUFFY ×2).
- **13 archivos `EJEMPLO__TOKEN__*`** copiados desde `01_TOKEN/Videos_ejemplo`.
- **3 `BR__*`**: `BR__gameplay_lanzacohetes_pagoda`, `BR__gameplay_skin_dorada_isla`, `BR__henry_rana_gigante`.

**Acción recomendada**: primero comprueba en Drive que cada copia tiene original reproducible; luego mueve **solo las 36 copias de `07` a una papelera/revisión**. No toques originales de `01_TOKEN` ni `02_SKINS`. La app actualizada ya ignora estas copias como fuentes automáticas.

## Prioridad 2 — no borrar; renombrar o revisar

- `MAPA__caja_fuerte_01.mp4` (llegada a puerta) → `MAPA__caja_fuerte_llegada_01.mp4` para distinguirlo de `MAPA__caja_fuerte__01.mp4` (sí abre).
- `MAPA__maquina_01...03`: máquina roja con interrogación, **registradora NO confirmada**. No etiquetar registradora hasta revisar vídeo.
- `MAPA__maquina_xp_01...03`: señal XP, **nodo XP NO confirmado**. No inferir recompensa por el nombre.
- `MAPA__gameplay_01...06`: originales grandes (22–81 MB); **conservar**. Revisar y sacar recortes antes de decidir nada.
- `MAPA__gameplay_07...12` y `MAPA__caja_fuerte__01`: **conservar**, son los mejores planos por ahora.
- `INDICE.csv`: no borrar hasta regenerarlo; está fechado el 26/11 y carece de ~200 altas.

## Prioridad 3 — archivar, no eliminar

- `SKINS_PRIORIDAD.txt`: sustituido por `SKINS_PRIORIDAD_ACTUAL.txt`, archivar el anterior.
- `02_SKINS/Comparaciones`: carpeta vacía; puede dejarse o archivarse.
- `06_MUSICA_Y_SONIDOS/Voces_de_videos_ejemplo` (10 pistas): voces para estudiar ritmo, **no publicarlas** sin derechos.
- `01_TOKEN/Portadas` (11) y `04_PORTADAS` (10): referencias de estilo; no forman parte del montaje automático.
- `05_VIDEOS_EJEMPLO` (27): conservar solo como referencia; no mezclar con originales.
- `musica_01...11.m4a`: origen/licencia no establecidos, revisar antes de distribuir.

## Importante para el peso y los bloqueos

Tener 447 metadatos NO debería colgar Chrome. Lo que pesa es descargar muchos MP4, mantener `Blob` en caché, decodificar simultáneamente y codificar a 1080×1920. Borrar sin comprobar originales puede perder recursos y no solucionará el atasco. Recomendado: procesar 1 Short, limpiar recursos entre renders y mantener los recortes de 2–8 s en lugar de cargar los MP4 de 22–81 MB.

## Reglas v4.7

- Todas las fuentes se buscan en **todas las carpetas adecuadas**: 01 Token, 02 Skins, 03 Reacciones, 07 Mapa, 10 Importados.
- Material de `05_VIDEOS_EJEMPLO`, `08_SHORTS_LISTOS` y `09_NUESTROS_SHORTS_HECHOS` excluido del autoselector (sigue visible en Biblioteca).
- Misma skin/tema antes que material genérico; roles `gancho → aproximación → interacción → revelación → código`.
- Preferencias manuales ⭐, 45 Shorts de historial y antigüedad influyen en la selección.
- El clip `MAPA__gameplay_09` es **llegada**; `MAPA__gameplay_10` / `MAPA__caja_fuerte__01` es **apertura**. No son equivalentes.
- Los vídeos de otra isla pueden comentar el token como material editorial, pero no demostrar que el token se obtiene en esta isla. No convertir una captura atribuida a Epic en noticia oficial sin corroboración.
