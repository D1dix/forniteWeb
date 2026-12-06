// Pruebas unitarias del núcleo v5.9 (sin navegador): node tests/nucleo.js app
const path = require('path'); const APP = process.argv[2];
globalThis.window = globalThis; require(path.resolve(APP, 'biblioteca-v59.js')); const P = require(path.resolve(APP, 'premiazo-v59-core.js'));
let n = 0, f = 0; const t = (c, m) => { n++; if(!c){ f++; console.log('✗', m); } };
const it = p => P.splitPath(p);
// variantes y grupos
t(P.groupKey(it('a/MAPA__x__IDM03__D2p6s__V916.mp4'))===P.groupKey(it('a/MAPA__x__VARM03__D2p6s.mp4')), 'VARxx ↔ IDxx mismo grupo');
t(P.groupKey(it('a/X__clip__EXTRAIDO_07.mp4'))===P.groupKey(it('a/X__clip.mp4')), '__EXTRAIDO_NN mismo grupo');
t(P.groupKey(it('a/X__clip(1).mp4'))===P.groupKey(it('a/X__clip.mp4')), 'copia (1) mismo grupo');
const a02 = it('02_SKINS/Recompensa_completa/SCOTT_PILGRIM__recompensa_objetos_reclamar__V1.mp4');
t(P.conflictKeys(a02).includes(P.groupKey(it('02_SKINS/Recompensa_completa/SCOTT_PILGRIM_Y_RAMONA__regalo_y_recompensa_objetos__EXTRAIDO_01.mp4'))), 'parte_de: A02 entra en conflicto con su clip largo E01');
// procedencia
t(P.classify(it('12_GAMEPLAY_OTRAS_ISLAS/03_BOVEDAS/OTRA_ISLA_5591__boveda_puerta_y_sala_skin__V1.mp4')).origin==='otra_isla', 'otra isla por carpeta 12');
t(P.classify(it('12_GAMEPLAY_OTRAS_ISLAS/03_BOVEDAS/OTRA_ISLA_5591__boveda_puerta_y_sala_skin__V1.mp4')).island==='5591-8860-8656', 'código de la otra isla desde el índice');
t(P.classify(it('07_CLIPS_NUESTRO_MAPA/Gameplay/03_RECORRIDOS_CORTOS/MAPA__recorrido_corto__pasillo_rosa__ID08__D6p0s.mp4')).origin==='lucky', 'Lucky por carpeta 07');
t(P.classify(it('07_CLIPS_NUESTRO_MAPA/Variantes/MAPA__maquina_02(1).mp4')).origin!=='lucky', 'Variantes no cuentan como clip editorial de Lucky');
t(P.classify(it('11_GAMEPLAY_BR/Eventos/TOKEN__br_cofre_calavera_dorado.mp4')).origin==='br', 'BR');
// eventos
const evs = window.PZ_V59_DATA.events, j = it('01_TOKEN/Tweets_y_noticias/NOTICIA__HORAS_DEL_TESORO_5DIC__jorge_most__tuit_token_x10_horarios__V916.png');
t(P.newsState(j, evs, new Date('2026-12-05T18:00:00+01:00'))==='active', 'Horas del Tesoro activo el 5-dic 18:00');
t(P.newsState(j, evs, new Date('2026-12-05T19:30:00+01:00'))==='expired', 'Horas del Tesoro caducado el 5-dic 19:30');
const ctx = {islandMode:'auto', category:'token', events:evs, now:new Date('2026-12-06'), allowExpired:false};
t(P.roleMatch(j, 'noticia_evento', ctx)===false, 'noticia caducada no se elige automáticamente');
t(P.roleMatch(j, 'noticia_evento', Object.assign({}, ctx, {allowExpired:true}))===true, 'noticia caducada sí con permiso (retrospectiva)');
// modos de isla
const ox = it('12_GAMEPLAY_OTRAS_ISLAS/01_PASILLOS_Y_SALAS/OTRA_ISLA_5591__sala_roja_expositor_pared_armas__V2.mp4');
t(P.roleMatch(ox, 'otra_isla_pasillo', {islandMode:'lucky'})===false, 'modo solo Lucky: sin otras islas');
t(P.roleMatch(ox, 'otra_isla_pasillo', {islandMode:'auto'})===true, 'modo auto: otra isla en su escena propia');
t(P.roleMatch(ox, 'isla_recorrido', {islandMode:'auto', v59Template:true})===false, 'modo auto: otra isla NO sustituye un recorrido de Lucky');
t(P.roleMatch(ox, 'isla_recorrido', {islandMode:'otras'})===true, 'modo otras: también en recorridos');
t(P.roleMatch(ox, 'isla_busqueda_codigo', {islandMode:'otras'})===false, 'nunca como búsqueda de TU código');
t(P.roleMatch(it('01_TOKEN/Recursos_externos/TOKEN__you_found_pirate_shop_access.mp4'), 'token_resultado_visual', {islandMode:'lucky'})===false, 'modo solo Lucky: sin recursos de otra isla en ningún rol');
// transiciones
const X = {item:it('07_CLIPS_NUESTRO_MAPA/Gameplay/04_INTERACCION_X_REAL/MAPA__maquina_interaccion_x__zona_central__IDM01__D2p6s__V916.mp4'), roles:['isla_maquina_interaccion']};
const ext = {item:it('01_TOKEN/Recursos_externos/OTRA_ISLA_5891__TOKEN__banner_you_found_pirate_shop_access__V5.mp4'), roles:['token_acceso_otra_isla']};
const rew = {item:it('02_SKINS/Recompensa_completa/SCOTT_PILGRIM__recompensa_objetos__V916.mp4'), roles:['skin_recompensa']};
const br = {item:it('11_GAMEPLAY_BR/Eventos/TOKEN__br_cofre_calavera_dorado__V916.mp4'), roles:['token_cofre_br']};
const menu = {item:it('07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo/MAPA__menu_codigo_y_isla__V916.mp4'), roles:['isla_busqueda_codigo']};
t(P.transition(X, ext).block===true, 'X de Lucky → acceso de otra isla: bloqueado');
t(P.transition(X, rew).label==='Recompensa (escena aparte)', 'X de Lucky → recompensa: rótulo breve y discreto');
t(P.transition(br, menu).label==='Mapa: Lucky 1V1', 'BR → mi mapa: rótulo de cambio');
// máscaras
const m = {x:0, y:0, w:.1, h:.1, keys:[{t:0, x:0, y:0, w:.1, h:.1}, {t:2, x:.4, y:.2, w:.1, h:.1}], t0:0, t1:3};
const r = P.maskRectAt(m, 1); t(Math.abs(r.x-.2)<1e-9 && Math.abs(r.y-.1)<1e-9, 'interpolación de posición entre fotogramas clave');
t(P.activeMasks({masks:[m]}, 3.5).length===0 && P.activeMasks({masks:[m]}, 2.5).length===1, 'intervalo t0–t1');
t(P.activeMasks({masks:[Object.assign({}, m, {enabled:false})]}, 1).length===0, 'máscara desactivada no se aplica');
// importación de plantillas
const json = {templates:[{name:'Prueba IA', category:'mapa', scenes:[{rol:'BUSCADOR', duracion_s:2}, {rol:'RECORRIDO', duracion_s:20}, {rol:'algo raro', duracion_s:1}]}]};
const res = P.importTemplates(json, [], null);
t(res.templates.length===1 && res.templates[0].id.startsWith('IMP_'), 'importa con id IMP_');
t(res.templates[0].scenes[0].roles.includes('isla_busqueda_codigo'), 'rol textual → rol del motor');
t(res.templates[0].scenes[1].duration_s===15 && res.report[0].warnings.some(w=>/15 s/.test(w)), 'escena >15 s recortada con aviso');
t(res.templates[0].scenes[2].optional===true && res.report[0].scenes[2].status==='pendiente', 'escena sin función queda opcional y pendiente');
t(P.importTemplates({foo:1}).errors.length===1, 'JSON sin plantillas: error claro');
const ex = P.exportTemplates(res.templates); t(ex.schema==='premiazo.templates.v59' && P.importTemplates(ex).templates.length===1, 'exportar → reimportar');
console.log((f ? '✗ ' + f + ' de ' : '✓ ') + n + ' pruebas del núcleo' + (f ? ' fallidas' : ' superadas'));
process.exit(f ? 1 : 0);
