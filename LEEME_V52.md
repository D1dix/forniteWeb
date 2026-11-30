# PREMIAZO Studio v5.2 — Biblioteca V2

Esta versión es una **corrección de integración**, NO un nuevo motor de montaje.

- Conserva las seis categorías, plantillas, subida, creación y render v5.1.
- La carpeta raíz por defecto ahora es `PREMIAZO_Biblioteca_V2`.
- `dWalk` conserva los MIME types reales de Drive.
- Ignora atajos/Google Docs renombrados a `.mp4` para evitar errores 403 `Only files with binary content`.
- Separa `07_CLIPS_NUESTRO_MAPA/Variantes` de la selección automática (no borra nada).
- No selecciona automáticamente el original pesado de Kiriko en `Fuentes_pesadas`.
- `08_SHORTS_LISTOS` y `09_NUESTROS_SHORTS_HECHOS` siguen excluidos de selección como metraje.
- Las voces de ejemplo ya no aparecen en el selector de música de fondo.
- La selección del contenido y las plantillas se mantienen igual que en v5.1.

## Instalación
Crea una rama de pruebas, sustituye `app.js`, `index.html` (y copia todos
los demás archivos del proyecto si hacen falta). En **Ajustes**, actualiza
la carpeta raíz a `PREMIAZO_Biblioteca_V2`; el valor antiguo puede seguir
guardado en el navegador y sobreescribir el valor por defecto.
Pulsa Ctrl+F5 y carga Drive. Antes de borrar nada en la versión antigua,
verifica el inventario de la nueva.

**Limitación:** no se ha probado OAuth ni un render completo con tu Drive.
