# PREMIAZO Studio v5.1 — nuevo estudio y seis categorías

## Cambios realizados
- Nueva interfaz adaptable a móvil y ordenador, con navegación clara, métricas y seis tarjetas de categorías: Skin gratis, Token, Bugs y secretos, Skin nueva/gameplay, Reacción a skin, Otro/mi mapa.
- Drag & drop y selector de archivos en **Crear Short**. Se indica qué muestra cada archivo antes de subirlo. Las opciones de tipo cambian al cambiar de categoría.
- Los archivos importados se etiquetan por skin y rol (`SKIN__inicio__...`, `SKIN__gameplay__...`, `SKIN__recompensa__...` o `REACCION__SKIN__IMPORTADO__...`) y se reutilizan en las plantillas v5.
- Los importados pueden usarse en esta sesión, o guardarse en Google Drive en `10_CLIPS_IMPORTADOS` sin borrar el archivo original.
- Las cinco plantillas de Crash, Fishmummy, Freddy, GREFG y SPEED se filtran automáticamente según el tipo (skin o reacción). Token, bugs y otros conservan el montaje automático clásico.
- El lote v5 previsualiza y prioriza **seis tipos distintos**. Si falta material de alguno, lo salta e informa del motivo.
- Se preservan ajustes, OAuth de Drive, los 447 archivos, plantillas, render, música, voz, portadas e historial.

## Instalación
Sube los archivos del ZIP a una **rama de pruebas distinta**, por ejemplo `premiazo-v5-1-pruebas`. Publica esa rama desde Settings → Pages si quieres probarla en GitHub Pages; no borres la rama v4/v5 anterior. Cuando publiques, pulsa `Ctrl+F5`.

## Importar
1. Elige **qué tipo de Short** quieres crear.
2. Para skins o reacciones, escribe la **skin protagonista**.
3. En **Tu material nuevo**, selecciona el rol (presentación, gameplay, recompensa, reacción, etc.).
4. Arrastra los archivos o pulsa la zona de carga.
5. Puedes usarlos localmente en la sesión. Pulsa **Guardar archivos en Drive** o activa la subida automática para conservarlos y reutilizarlos otro día.
6. Si Drive no está conectado, entra en Ajustes y autoriza Google; los originales no se borran.

## Limitaciones
- Es un **editor basado en nombres/etiquetas y reglas**, no un sistema que analiza automáticamente todos los fotogramas de un archivo.
- La importación clasifica según el **rol que tú eliges**. No afirma que un vídeo de otra isla haya sido grabado en tu mapa.
- El botón de lotes sigue renderizando en el navegador, por lo que varios MP4 grandes pueden exigir memoria. Se recomienda probar primero con un Short.
- Las llamadas a ElevenLabs/OpenAI pueden consumir créditos si se configuran; la previsualización del plan no los consume.
- No se ha conectado ni alterado directamente tu Google Drive ni tu GitHub.
