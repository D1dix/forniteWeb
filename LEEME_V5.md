# PREMIAZO Studio v5.0 — Primer prototipo funcional

Actualización sobre PREMIAZO v4.8. No borra la web anterior, Drive ni datos de los Shorts existentes.

## Novedades implementadas

1. **Crear desde plantilla:** estilos Skin gratis Crash, Skin gratis Fishmummy, actualización Freddy FNAF, Reacción GREFG y Reacción SPEED.
2. **Selección por escenas:** busca clips de **la misma skin** en `02_SKINS` y reacciones de esa misma skin en `03_REACCIONES/Videos`. Los clips `EJEMPLO__` no son entradas del montaje: sirven únicamente como modelos de estructura.
3. **Diversidad entre vídeos:** el modo lote v5 alterna las cinco estructuras y diferentes skins, usa la prioridad de las skins disponibles y reduce la reutilización de clips. Un Short no cambia de protagonista en mitad de su historia.
4. **Previsualizar el lote:** botón sin gasto de APIs ni montaje. Indica qué plantilla y archivos usaría.
5. **Montajes guardados:** guarda selección, orden, encuadre y puntos de inicio en localStorage del navegador. Se pueden recuperar tras cargar Drive. Botón opcional para crear una copia JSON en `11_PLANTILLAS_V5` de Google Drive.
6. **Montaje + portada:** se mantiene el render MP4 del proyecto anterior, generación de portada al montar manualmente y subida del lote a `08_SHORTS_LISTOS` (vídeo, portada y textos).
7. **Guiones por estilo:** plantillas de voz, gancho, título y portada centradas en la misma skin o reacción. Si no hay escena final de recompensa, el guion no afirma haber obtenido una.

## Instalación

- Descomprime el ZIP en una **rama nueva** (recomendado `premiazo-v5-pruebas`) o en otro repositorio para no sobrescribir la página estable. Todos los archivos están en la raíz y funcionan en GitHub Pages.
- Publica la rama temporal desde Settings > Pages, si deseas probarla desde Pages (esto cambia la rama que se publica en la URL principal), o utiliza otro sitio Pages de pruebas.
- Conecta Drive y pulsa `Biblioteca > Cargar biblioteca de Drive`.
- En Crear Short, selecciona una plantilla v5, elige una skin y pulsa `Elegir los clips de esta plantilla`.
- Antes de generar seis, pulsa `Previsualizar el plan sin gastar créditos`. Comprueba qué clips usaría.
- Genera **un Short** de prueba. Si funciona, habilita un lote de 3 y luego 6.

## Límites / pendientes

- Esta versión **NO** interpreta visualmente el contenido de cada fotograma. Clasifica y selecciona por nombres, carpetas, favoritos e historial.
- No reproduce frame por frame los montajes de Crash, Fishmummy, Freddy, GREFG o SPEED: replica **su orden narrativo** mediante los clips de la biblioteca.
- Las reacciones se insertan como escenas sucesivas; **no** se ha implementado aún el split-screen original sincronizado para GREFG/SPEED.
- No añade variaciones automáticas de música o de duración aparte de las capacidades ya existentes de la v4.8 (que sigue limitando la duración aproximadamente a 24–32 s).
- El lote requiere las tomas de presentación y gameplay de cada skin; las reacciones solo se generan con una reacción de la misma skin. Si faltan, se omite ese intento.
- Se ha comprobado `node --check` de JavaScript y que las referencias de IDs existen en el HTML; **no** se ha completado una prueba real de render/Drive en Chrome, porque el navegador de pruebas aquí bloqueó el acceso a páginas locales.
- Los montajes guardados se restauran en **ese navegador**. La copia JSON en Drive es un respaldo; la importación automática de respaldos en otros dispositivos está pendiente.
- Las plantillas pueden usar pantallas de recompensa como final editorial, pero no demuestran por sí mismas que se desbloquee una skin en la cuenta por visitar tu isla.

## Archivos

`index.html`, `app.js`, `templates.js`, `styles.css`, `mp4-muxer.js` y la documentación heredada. No se incluyen vídeos de terceros ni archivos de tu biblioteca privada.
