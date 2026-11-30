// PREMIAZO — escenas de los clips de NUESTRA isla, revisadas fotograma a fotograma (30/11/2026).
// s / e = segundo de inicio / fin dentro del archivo (duraciones medidas). Si Drive da la duración, manda esa.
// tags: xp · salida · interior · pasillo → el CAMINO
//       caja_fuerte · tesoro · xp_premio → el PREMIO (algo pasa: se abre, sale oro/XP)
//       llegada → llega a la máquina / señal XP / puerta y NO pasa nada (nunca se acaba ahí)
//       aburrido → nunca se usa
// La app monta con estas escenas en vez de cortes al azar: cada Short del mapa termina en la parte
// con más «premio» (caja fuerte, tesoro, máquina) y puede usar el gameplay entero si la voz es larga.
window.PZ_MOMENTS = {
  'MAPA__gameplay_01_16-03-31.mp4': [{s:0, e:3, tag:'xp'}, {s:3, e:15.3, tag:'xp_premio'}],                // puente de XP + ráfagas de XP (sí pasa algo)
  'MAPA__gameplay_02_16-04-23.mp4': [{s:0, e:2, tag:'salida'}, {s:2, e:4.2, tag:'salida'}, {s:4.2, e:7.3, tag:'llegada'}],   // llega a la máquina «?» y no pasa nada
  'MAPA__gameplay_03_16-04-47.mp4': [{s:0, e:2.5, tag:'xp'}, {s:2.5, e:5, tag:'salida'}, {s:5, e:8.2, tag:'llegada'}],
  'MAPA__gameplay_04_16-07-02.mp4': [{s:0, e:9.5, tag:'aburrido'}, {s:9.5, e:14, tag:'llegada'}],           // 9 s quieto y luego llega a la señal de XP
  'MAPA__gameplay_05_17-48-53.mp4': [{s:0, e:4, tag:'xp'}, {s:4, e:8, tag:'salida'}, {s:8, e:12, tag:'interior'},
                                     {s:12, e:16.5, tag:'pasillo'}, {s:16.5, e:19.5, tag:'caja_fuerte'}, {s:19.5, e:23, tag:'tesoro'}],   // la historia entera
  'MAPA__gameplay_06_18-01-10.mp4': [{s:0, e:2, tag:'xp'}, {s:2, e:5, tag:'salida'}, {s:5, e:7.25, tag:'interior'}, {s:7.25, e:9.5, tag:'aburrido'},   // 7,3–9,5 s: vallas de madera, quitado a petición (30/11)
                                     {s:9.5, e:13, tag:'pasillo'}, {s:13, e:14.5, tag:'llegada'}, {s:14.5, e:16.3, tag:'llegada'}],
  'MAPA__gameplay_07_sala_secreta_cuenta_atras.mp4': [{s:0, e:6, tag:'salida'}],
  'MAPA__gameplay_08_sala_secreta_pasillo_rosa.mp4': [{s:0, e:6, tag:'pasillo'}],
  'MAPA__gameplay_09_sala_secreta_hacia_la_caja.mp4': [{s:0, e:8.5, tag:'xp'}],                               // zona «SHOOT FOR XP»
  'MAPA__gameplay_10_sala_secreta_tesoro.mp4': [{s:0, e:2, tag:'pasillo'}, {s:2, e:6, tag:'caja_fuerte'}, {s:6, e:8.5, tag:'tesoro'}],
  'MAPA__gameplay_11_sala_secreta_pasillo_2.mp4': [{s:0, e:5.5, tag:'pasillo'}],
  'MAPA__gameplay_12_sala_secreta_tesoro_2.mp4': [{s:0, e:6, tag:'tesoro'}],
  'MAPA__caja_fuerte_01.mp4': [{s:0, e:2.6, tag:'llegada'}],                                                   // llegada a la puerta, no se abre
  'MAPA__caja_fuerte__01.mp4': [{s:0, e:2, tag:'pasillo'}, {s:2, e:6, tag:'caja_fuerte'}, {s:6, e:8.5, tag:'tesoro'}],
  'MAPA__maquina_01.mp4': [{s:0, e:2.6, tag:'llegada'}], 'MAPA__maquina_02.mp4': [{s:0, e:2.6, tag:'llegada'}], 'MAPA__maquina_03.mp4': [{s:0, e:2.6, tag:'llegada'}],
  'MAPA__maquina_xp_01.mp4': [{s:0, e:2.6, tag:'llegada'}], 'MAPA__maquina_xp_02.mp4': [{s:0, e:2.6, tag:'llegada'}], 'MAPA__maquina_xp_03.mp4': [{s:0, e:2.6, tag:'llegada'}]
};

// Clips que NO entran en el montaje automático porque salían siempre (siguen disponibles a mano desde Biblioteca).
// Para quitar o añadir, edita esta lista (empieza-por-nombre).
window.PZ_AUTO_EXCLUDE = ['MAPA__gameplay_07_', 'MAPA__gameplay_08_'];

// Quién juega en cada clip: una misma historia no mezcla personajes (Freddy ↔ chica de rojo)
window.PZ_CHAR = {
  'MAPA__gameplay_01_16-03-31.mp4':'freddy', 'MAPA__gameplay_02_16-04-23.mp4':'freddy', 'MAPA__gameplay_03_16-04-47.mp4':'freddy',
  'MAPA__gameplay_04_16-07-02.mp4':'freddy', 'MAPA__gameplay_05_17-48-53.mp4':'freddy', 'MAPA__gameplay_06_18-01-10.mp4':'freddy',
  'MAPA__caja_fuerte_01.mp4':'freddy', 'MAPA__maquina_01.mp4':'freddy', 'MAPA__maquina_02.mp4':'freddy', 'MAPA__maquina_03.mp4':'freddy',
  'MAPA__maquina_xp_01.mp4':'freddy', 'MAPA__maquina_xp_02.mp4':'freddy', 'MAPA__maquina_xp_03.mp4':'freddy',
  'MAPA__gameplay_07_sala_secreta_cuenta_atras.mp4':'roja', 'MAPA__gameplay_08_sala_secreta_pasillo_rosa.mp4':'roja',
  'MAPA__gameplay_09_sala_secreta_hacia_la_caja.mp4':'roja', 'MAPA__gameplay_10_sala_secreta_tesoro.mp4':'roja',
  'MAPA__gameplay_11_sala_secreta_pasillo_2.mp4':'roja', 'MAPA__gameplay_12_sala_secreta_tesoro_2.mp4':'roja', 'MAPA__caja_fuerte__01.mp4':'roja'
};
