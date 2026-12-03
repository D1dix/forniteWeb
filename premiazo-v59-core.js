/* PREMIAZO Studio v5.9 · núcleo sin DOM (clasificación, roles, eventos, plantillas, máscaras).
   Se carga en el navegador (window.PZ59) y en Node para las pruebas (module.exports). */
(function(root){
'use strict';
const DATA = () => (root.PZ_V59_DATA || {index:[],templates:[],events:[],masks:{},role_labels:{}});
const PZ59 = {VERSION:'5.9'};

// ---------- utilidades ----------
const norm = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'');
const isVideoName = n => /\.(mp4|mov|webm|m4v)$/i.test(n||'');
const isImageName = n => /\.(png|jpe?g|webp)$/i.test(n||'');
const stripExt = n => String(n||'').replace(/\.[^.]+$/,'');
PZ59.norm = norm;
PZ59.fileKey = it => (String(it.folder||'')+'|'+String(it.name||'')).toLowerCase();
PZ59.pathOf = it => (it.folder && it.folder!=='(raíz)' ? it.folder+'/' : '')+it.name;
PZ59.splitPath = p => { const s=String(p||'').replace(/^PREMIAZO_Biblioteca_V2\//,''); const i=s.lastIndexOf('/'); return {folder:i<0?'':s.slice(0,i), name:i<0?s:s.slice(i+1)}; };

// ---------- índice maestro ----------
let _idx = null, _idxName = null;
function buildIndex(){
  _idx = new Map(); _idxName = new Map();
  for(const e of DATA().index||[]){
    const p = PZ59.splitPath(e.path);
    _idx.set((p.folder+'|'+p.name).toLowerCase(), e);
    const k = p.name.toLowerCase();
    _idxName.set(k, _idxName.has(k) ? null : e);   // null = nombre ambiguo
  }
}
PZ59.indexEntry = it => {
  if(!_idx) buildIndex();
  return _idx.get(PZ59.fileKey(it)) || _idxName.get(String(it.name||'').toLowerCase()) || null;
};
PZ59.resetIndex = () => { _idx = null; _idxName = null; };

// ---------- grupos de variantes ----------
// Mismo recurso con otro sufijo (__V916, __EXTRAIDO_07, (1), _v2) o variante VARxx ↔ IDxx = mismo grupo.
PZ59.groupKey = it => {
  let n = stripExt(it.name||'');
  n = n.replace(/__V916$/i,'').replace(/__EXTRAIDO_\d+$/i,'').replace(/\s*\(\d+\)$/,'').replace(/_v\d+$/i,'');
  n = n.replace(/__VAR([A-Z]*\d+)__/i, '__ID$1__');
  return norm(n);
};
// Claves de conflicto: el grupo propio + el del clip largo del que forma parte (parte_de del índice).
PZ59.conflictKeys = it => {
  const keys = [PZ59.groupKey(it)];
  const e = PZ59.indexEntry(it);
  if(e && e.parent){ const p = PZ59.splitPath(e.parent); keys.push(PZ59.groupKey(p)); }
  return keys;
};

// ---------- clasificación ----------
PZ59.isLucky = it => /^07_CLIPS_NUESTRO_MAPA(\/|$)/i.test(it.folder||'') && /^MAPA__/.test(it.name||'') && !/\/Variantes(\/|$)/i.test(it.folder||'');
PZ59.isOtherIsland = it => /^12_GAMEPLAY_OTRAS_ISLAS(\/|$)/i.test(it.folder||'') || /^OTRA_ISLA_|^REF_LMPLAY__/i.test(it.name||'') ||
  (/^01_TOKEN\/Recursos_externos/i.test(it.folder||'') && /OTRA_ISLA|TOKEN__mapa_|you_found|maquinas_tienda|animacion_you_found/i.test(it.name||''));
PZ59.isNews = it => /^01_TOKEN\/Tweets_y_noticias/i.test(it.folder||'') || /^NOTICIA__/i.test(it.name||'') ||
  /tweet|twitter|hypex|noticia|golden[_ .-]?week/i.test(it.name||'');
PZ59.classify = it => {
  const e = PZ59.indexEntry(it), f = it.folder||'', n = it.name||'';
  const origin = PZ59.isLucky(it) ? 'lucky' : PZ59.isOtherIsland(it) ? 'otra_isla' :
    /^11_GAMEPLAY_BR/i.test(f) ? 'br' : PZ59.isNews(it) ? 'noticia' : /^03_REACCIONES/i.test(f) ? 'reaccion' :
    /^02_SKINS/i.test(f) ? 'skin' : /^01_TOKEN/i.test(f) ? 'token' : 'otro';
  const m = n.match(/__D(\d+)p(\d+)s(?:__|\.)/i);
  const dur = (e && e.dur) || (m ? +(m[1]+'.'+m[2]) : null);
  const length = /recorrido_largo|00_RECORRIDOS_LARGOS/i.test(f+'/'+n) ? 'largo' : /recorrido_medio/i.test(n) ? 'medio' :
    /recorrido_corto/i.test(n) ? 'corto' : dur ? (dur>=9?'largo':dur>=4.5?'medio':'corto') : '';
  const island = origin==='lucky' ? '2678-6238-9804' : (e && e.island) || ((n.match(/OTRA_ISLA_(\d{4})/i)||[])[1] ? 'OTRA_ISLA_'+n.match(/OTRA_ISLA_(\d{4})/i)[1] : '');
  return {origin, island, isV916:/__V916\./i.test(n), isExtracted:/__EXTRAIDO_\d+\./i.test(n), edited:!!(e && e.edited),
    duration:dur, length, group:PZ59.groupKey(it), entry:e, credit:(e && e.credit)||''};
};

// ---------- eventos y noticias ----------
const glob = p => new RegExp('^'+String(p).split('*').map(s=>s.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$','i');
PZ59.eventStatus = (ev, now=new Date()) => {
  const t = +now, a = Date.parse(ev.start||'')||-Infinity, b = Date.parse(ev.end||'')||Infinity;
  return t<a ? 'proximo' : t>b ? 'caducado' : 'activo';
};
PZ59.eventsFor = (it, events) => (events||[]).filter(ev => (ev.resources||[]).some(p => glob(p).test(it.name||'') || glob(p).test(stripExt(it.name||''))));
// true = se puede usar automáticamente; 'expired' = solo manual/retrospectivo; 'unlinked' = noticia sin evento asociado
PZ59.newsState = (it, events, now=new Date()) => {
  const evs = PZ59.eventsFor(it, events);
  if(!evs.length) return 'unlinked';
  return evs.some(ev => PZ59.eventStatus(ev, now)!=='caducado') ? 'active' : 'expired';
};

// ---------- roles ----------
const ISLA_LEGACY_REC = new Set(['isla_recorrido','isla_gameplay','isla_pasillo','isla_sala_secreta']);
const V59_ROLES = new Set(['skin_regalo','pavos_recompensa','reaccion_video','isla_cierre_codigo','isla_xp','isla_boveda',
  'otra_isla_recorrido','otra_isla_pasillo','otra_isla_lanzamiento','otra_isla_boveda','otra_isla_maquina','otra_isla_regalos','otra_isla_xp',
  'token_acceso_otra_isla','token_cofre_br','noticia_evento']);
PZ59.V59_ROLES = V59_ROLES;
PZ59.REWARDISH = new Set(['skin_recompensa','skin_regalo','pavos_recompensa','token_pantalla_recompensa','token_resultado_visual','token_aparicion',
  'token_acceso_otra_isla','token_br_obtencion_verificada']);
/* ctx: {islandMode:'auto'|'lucky'|'otras', category, subject, events, now, allowExpired, v59Template:boolean}
   Devuelve true/false para roles v5.9 y para los ajustes de roles antiguos; null = usar la regla antigua tal cual. */
PZ59.roleMatch = (it, role, ctx={}) => {
  const f = it.folder||'', n = it.name||'', mode = ctx.islandMode||'auto';
  if(!isVideoName(n) && !isImageName(n)) return false;
  const lucky = PZ59.isLucky(it), other = PZ59.isOtherIsland(it);
  // «Solo nuestro mapa»: ningún recurso de otra isla, sea cual sea el rol.
  if(mode==='lucky' && other) return false;
  // Noticias de eventos caducados: nunca en la selección automática (salvo permiso expreso para retrospectivas).
  if(PZ59.isNews(it) && !ctx.allowExpired && PZ59.newsState(it, ctx.events, ctx.now)==='expired') return false;
  // v5.9.2: escenas de interfaz de LMPLAY (referencia de estructura, carpeta 13) solo para las plantillas de réplica.
  if(role.startsWith('lmplay_')){
    if(mode==='lucky' || !/^13_REFERENCIAS_REPLICA\/LMPLAY/i.test(f) || !/^REF_LMPLAY__/i.test(n)) return false;
    return role==='lmplay_busqueda' ? /busqueda/i.test(n) : role==='lmplay_perfil' ? /perfil/i.test(n) : role==='lmplay_carga' ? /carga/i.test(n) : false;
  }
  // v5.9.4: variante base de una skin especial (p. ej. TREASURE_HUNTER_HOPE para TREASURE_HUNTER_HOPE_DORADA) y momentos de Battle Royale.
  if(role==='skin_variante_base'){ const sub = norm(ctx.subject||''), base = sub.replace(/_(DORADA|DORADO|GOLD|GOLDEN|ORO|NEGRA|NEGRO|PLATA)$/,'');
    return !!sub && base!==sub && /^02_SKINS\//i.test(f) && isVideoName(n) && norm(n.split('__')[0])===base; }
  if(role==='br_momento') return /^11_GAMEPLAY_BR\//i.test(f) && /^BR__/i.test(n) && isVideoName(n);
  switch(role){
    case 'skin_regalo': return /^02_SKINS\//i.test(f) && /^REGALO__/i.test(n);
    case 'pavos_recompensa': return /^02_SKINS\/Recompensa_completa/i.test(f) && /^PAVOS__/i.test(n);
    case 'reaccion_video': {
      if(!/^(03_REACCIONES\/(Videos|Token)|10_CLIPS_IMPORTADOS)/i.test(f) || !/^REACCION__/i.test(n) || !isVideoName(n)) return false;
      if(ctx.category==='skin' && ctx.subject) return norm(n.split('__')[1])===norm(ctx.subject);
      if(ctx.category==='token') return /token|pirat/i.test(f+'/'+n);
      return true;
    }
    case 'isla_cierre_codigo': return /^07_CLIPS_NUESTRO_MAPA\/Menu_con_el_codigo/i.test(f) && /^MAPA__menu_(favorito|seguir|codigo_y_isla)/i.test(n);
    case 'isla_xp': return lucky && /xp_visual|zona_de_xp|zona_xp|xp_hacia|xp_y_portales/i.test(n);
    case 'isla_boveda': return lucky && /tesoro_boveda|caja_acercamiento|boveda/i.test(n) && !/maquina_interaccion/i.test(n);
    case 'token_acceso_otra_isla': return mode!=='lucky' && /^01_TOKEN\/Recursos_externos/i.test(f) && other && isVideoName(n);
    case 'token_cofre_br': return (/^11_GAMEPLAY_BR/i.test(f) || (/^01_TOKEN/i.test(f) && !/Recursos_externos|Archivados/i.test(f))) && /cofre/i.test(n);
    case 'noticia_evento': {
      if(!PZ59.isNews(it)) return false;
      const s = PZ59.newsState(it, ctx.events, ctx.now);
      return s==='active' || (s==='expired' && !!ctx.allowExpired);
    }
  }
  if(role.startsWith('otra_isla_')){
    if(mode==='lucky' || !/^12_GAMEPLAY_OTRAS_ISLAS\//i.test(f)) return false;
    const all = f+'/'+n;
    switch(role){
      case 'otra_isla_recorrido': return !/04_MAQUINAS/i.test(f);
      case 'otra_isla_pasillo': return /01_PASILLOS|pasillo|sala_/i.test(all);
      case 'otra_isla_lanzamiento': return /02_PLATAFORMAS|lanzamiento|plataforma|planeo/i.test(all);
      case 'otra_isla_regalo_gigante': return /regalo_gigante/i.test(n);
      case 'otra_isla_sala_secreta': return /sala_secreta/i.test(n);
      case 'otra_isla_boveda': return /03_BOVEDAS|boveda/i.test(all);
      case 'otra_isla_maquina': return /04_MAQUINAS|maquina/i.test(all);
      case 'otra_isla_regalos': return /regalo/i.test(n);
      case 'otra_isla_xp': return /_xp|tobogan/i.test(n);
    }
    return false;
  }
  // ---- ajustes a roles antiguos ----
  if(role.startsWith('isla_')){
    if(other){
      // Otras islas solo en recorridos genéricos y solo si el usuario lo permite; nunca código, X real ni cierre.
      if(!ISLA_LEGACY_REC.has(role)) return false;   // búsqueda de código, X real, cierre: solo Lucky 1V1
      if(mode==='otras' && /^12_GAMEPLAY_OTRAS_ISLAS\//i.test(f)) return true;
      if(ctx.v59Template || mode==='lucky') return false;
      return null;
    }
    if(mode==='lucky' && !lucky) return false;
    return null;
  }
  if(role.startsWith('noticia_')){
    if(PZ59.isNews(it) && PZ59.newsState(it, ctx.events, ctx.now)==='expired' && !ctx.allowExpired) return false;
    return null;
  }
  return null;
};

// ---------- puntuación ----------
/* ctx: {v916Groups:Set, recentGroups:[[...keys de cada Short, del más antiguo al más reciente]], lastLengths:[], events, now} */
PZ59.scoreAdjust = (it, scene, ctx={}) => {
  const c = PZ59.classify(it); let s = 0;
  if(c.isV916) s += 60;
  else if(ctx.v916Groups && ctx.v916Groups.has(c.group) && isVideoName(it.name)) s -= 90;   // existe su versión vertical
  if(c.isExtracted) s += 8;
  if(c.edited) s += 10;
  const want = +scene.duration_s || 3;
  if(c.duration){ if(c.duration < want*0.55) s -= 150; else if(c.duration >= want) s += 15; }
  const roles = scene.roles||[];
  const islandScene = roles.some(r=>r.startsWith('isla_')||r.startsWith('otra_isla_'));
  if(islandScene && c.length && (ctx.lastLengths||[]).slice(-1)[0]===c.length) s -= 22;
  const rec = ctx.recentGroups||[];
  const keys = PZ59.conflictKeys(it);
  rec.slice(-4).forEach(h=>{ if(keys.some(k=>h.includes(k))) s -= 150; });
  rec.slice(-12).forEach(h=>{ if(keys.some(k=>h.includes(k))) s -= 20; });
  if(scene.hint && scene.hint.path){
    const hp = PZ59.splitPath(scene.hint.path);
    if((hp.folder+'|'+hp.name).toLowerCase()===PZ59.fileKey(it)) s += 90;
    else if(PZ59.groupKey(hp)===c.group) s += 60;
  }
  if(roles.includes('noticia_evento') || roles.some(r=>r.startsWith('noticia_'))){
    const evs = PZ59.eventsFor(it, ctx.events);
    if(evs.some(ev=>PZ59.eventStatus(ev, ctx.now)==='activo')) s += 40;
    if(evs.some(ev=>ev.verification==='sin_verificar')) s -= 10;
    if(isVideoName(it.name)) s += 4;
  }
  return s;
};

// ---------- reglas de secuencia ----------
/* Devuelve {label, block} para la transición prev → cur. block=true: combinación prohibida. */
PZ59.transition = (prev, cur) => {
  if(!prev || !cur) return null;
  const p = PZ59.classify(prev.item), c = PZ59.classify(cur.item);
  const curRoles = cur.roles||[], prevRoles = prev.roles||[];
  const prevInteraction = p.origin==='lucky' && (prevRoles.includes('isla_maquina_interaccion') || /maquina_interaccion_x/i.test(prev.item.name||''));
  const curReward = curRoles.some(r=>PZ59.REWARDISH.has(r)) || /recompensa|you_found|pirate_shop|pantalla_reclamar|claim/i.test(cur.item.name||'');
  // v5.9.1: rótulos breves y discretos (esquina inferior). Si la grabación demuestra la obtención
  // (índice: demostrada=true), no se añade ningún rótulo que la contradiga.
  const demo = !!(c.entry && c.entry.demostrada);
  if(prevInteraction && c.origin!=='lucky' && (curReward || c.origin==='otra_isla'))
    return c.origin==='otra_isla' || curRoles.includes('token_acceso_otra_isla')
      ? {block:true, label:'La X de Lucky 1V1 no puede ir seguida de una recompensa o máquina de otra isla'}
      : (demo ? null : {label:'Recompensa (escena aparte)'});
  if(p.origin==='lucky' && c.origin!=='lucky' && curReward) return demo ? null : {label:'Pantalla de recompensa'};
  if(p.origin!=='lucky' && c.origin==='lucky' && ['br','noticia','otra_isla','token'].includes(p.origin)) return {label:'Mapa: Lucky 1V1'};
  return null;
};
PZ59.originBadge = it => { const c = PZ59.classify(it);
  return c.origin==='otra_isla' ? (/LMPLAY/i.test(it.name||'') ? 'Otra isla · LMPLAY' : 'Imágenes de otra isla') : c.origin==='br' ? 'Battle Royale' : ''; };

// ---------- máscaras ----------
PZ59.maskRectAt = (m, t) => {
  const k = (m.keys||[]).filter(x=>isFinite(x.t)).sort((a,b)=>a.t-b.t);
  if(!k.length) return {x:m.x, y:m.y, w:m.w, h:m.h};
  if(t<=k[0].t) return {x:k[0].x, y:k[0].y, w:k[0].w, h:k[0].h};
  const L = k[k.length-1]; if(t>=L.t) return {x:L.x, y:L.y, w:L.w, h:L.h};
  for(let i=0;i<k.length-1;i++){ const a=k[i], b=k[i+1]; if(t>=a.t && t<=b.t){ const u=(t-a.t)/Math.max(1e-6,b.t-a.t);
    return {x:a.x+(b.x-a.x)*u, y:a.y+(b.y-a.y)*u, w:a.w+(b.w-a.w)*u, h:a.h+(b.h-a.h)*u}; } }
  return {x:m.x, y:m.y, w:m.w, h:m.h};
};
PZ59.activeMasks = (cfg, t) => ((cfg && cfg.masks)||[]).filter(m => m.enabled!==false && t >= (+m.t0||0) - 1e-6 && t <= (m.t1==null?1e9:+m.t1) + 1e-6)
  .map(m => Object.assign({}, m, PZ59.maskRectAt(m, t)));
PZ59.clampRect = r => { const x=Math.max(0,Math.min(1,r.x)), y=Math.max(0,Math.min(1,r.y)); return {x, y, w:Math.max(0.005,Math.min(1-x,r.w)), h:Math.max(0.005,Math.min(1-y,r.h))}; };

// ---------- importación de plantillas ----------
const V58_TO_ROLES = {skin_intro:['skin_taquilla','skin_lobby'], skin_gameplay:['skin_gameplay_br'], island_code:['isla_busqueda_codigo'],
  island_gameplay:['isla_recorrido','isla_pasillo','isla_gameplay'], machine_x:['isla_maquina_interaccion'], skin_reward:['skin_recompensa'],
  skin_gift:['skin_regalo'], token:['token_aparicion','token_resultado_visual'], token_br:['token_br_gameplay','token_br_aparicion'],
  token_chest:['token_cofre_br'], other_island:['otra_isla_recorrido'], other_island_access:['token_acceso_otra_isla'],
  news:['noticia_evento','noticia_x','noticia_web'], reaction:['reaccion_video'], closing:['isla_cierre_codigo','isla_busqueda_codigo']};
PZ59.V58_TO_ROLES = V58_TO_ROLES;
const KNOWN_ROLES = () => new Set([...Object.keys(DATA().role_labels||{}), 'isla_sala_secreta','isla_caja_recompensa','isla_maquina','token_maquina','token_caja','token_br_obtencion_verificada']);
PZ59.rolesFromText = (txt, category) => {
  const t = norm(txt);
  if(!t) return [];
  if(V58_TO_ROLES[String(txt).toLowerCase()]) return V58_TO_ROLES[String(txt).toLowerCase()].slice();
  const R = [
    [/OTRA_ISLA/, ['otra_isla_recorrido']],
    [/REACCION/, ['reaccion_video']],
    [/REGALO/, ['skin_regalo']],
    [/PAVOS/, ['pavos_recompensa']],
    [/CIERRE|FAVORITO|SEGUIR/, ['isla_cierre_codigo','isla_busqueda_codigo']],
    [/BUSCADOR|BUSQUEDA|CODIGO|FICHA|TRANSICION_MAPA/, ['isla_busqueda_codigo']],
    [/INTERACCION|MAQUINA|X_REAL/, ['isla_maquina_interaccion']],
    [/COFRE/, ['token_cofre_br','token_br_aparicion']],
    [/TOKEN_BR|APARICION|GANCHO_TOKEN/, ['token_br_aparicion','token_cofre_br']],
    [/NOTICIA|TUIT|TWEET|HORARIO|PROBABILIDAD|CARTEL|EVENTO/, ['noticia_evento','noticia_x','noticia_web']],
    [/RECOMPENSA_TOKEN|PANTALLA_ACCESO|PIRATE_SHOP/, ['token_pantalla_recompensa','token_resultado_visual']],
    [/RECOMPENSA|CUADRICULA|CLAIM|MISION/, category==='token' ? ['token_pantalla_recompensa','token_resultado_visual'] : ['skin_recompensa']],
    [/XP/, ['isla_xp','isla_recorrido']],
    [/BOVEDA|CAJA|SALA_PREMIOS|TESORO|PANTALLA_FINAL/, ['isla_boveda']],
    [/RECORRIDO|PASILLO|SALIDA|LANZAMIENTO/, ['isla_recorrido','isla_pasillo','isla_gameplay']],
    [/GANCHO_BR|BATTLE|^BR$|_BR$|GAMEPLAY_BR/, category==='skin' ? ['skin_gameplay_br'] : ['token_br_gameplay']],
    [/PRESENTACION|TAQUILLA|LOBBY|INTRO/, ['skin_taquilla','skin_lobby']],
    [/GAMEPLAY/, category==='skin' ? ['skin_gameplay_br'] : ['isla_recorrido','isla_gameplay']],
  ];
  for(const [re, roles] of R) if(re.test(t)) return roles.slice();
  return [];
};
// Roles plausibles para un archivo concreto (sirve para interpretar la pista "clip" de una plantilla).
PZ59.rolesForPath = (path, category) => {
  const it = PZ59.splitPath(path), f = it.folder, n = it.name;
  const all = Object.keys(DATA().role_labels||{});
  const ctx = {islandMode:'otras', category, events:DATA().events, now:new Date(), allowExpired:true, v59Template:true};
  const hits = all.filter(r => V59_ROLES.has(r) && PZ59.roleMatch(it, r, ctx)===true);
  if(PZ59.isLucky(it)){
    if(/maquina_interaccion_x/i.test(n)) hits.push('isla_maquina_interaccion');
    else if(/menu_(buscar_codigo|codigo_y_isla)/i.test(n)) hits.push('isla_busqueda_codigo');
    else if(/recorrido|gameplay/i.test(n)) hits.push('isla_recorrido','isla_pasillo');
  }
  if(/^02_SKINS\/Recompensa_completa/i.test(f) && /recompensa|objetos|claim/i.test(n)) hits.push('skin_recompensa');
  if(/^02_SKINS\//i.test(f) && /__taquilla|__inicio|__lobby/i.test(n)) hits.push('skin_taquilla','skin_lobby');
  if(/^02_SKINS\/Gameplay_con_la_skin/i.test(f) || /__gameplay/i.test(n)) hits.push('skin_gameplay_br');
  if(/^11_GAMEPLAY_BR/i.test(f)) hits.push(/^TOKEN__br_/i.test(n) ? 'token_br_aparicion' : 'token_br_gameplay');
  return [...new Set(hits)];
};
const inferCategory = (t) => {
  const s = norm([t.id, t.name, t.formato, t.category, t.categoria].filter(Boolean).join(' '));
  if(/REACCION/.test(s) && !/SKIN/.test(s)) return 'reaccion';
  if(/SKIN|RECOMPENSA_SKIN/.test(s)) return 'skin';
  if(/TOKEN|NOTICIA|TESORO|EVENTO/.test(s)) return 'token';
  if(/MAPA|RECORRIDO|MAQUINA|ISLA|REGALO/.test(s)) return 'mapa';
  return 'mapa';
};
const CATS_OK = new Set(['skin','token','mapa','noticia','reaccion']);
/* lib: lista de archivos {folder,name} (opcional). candidatesFor(scene, category) opcional para contar sustitutos. */
PZ59.importTemplates = (json, lib, candidatesFor) => {
  const out = {templates:[], report:[], errors:[]};
  let list = [];
  if(!json || typeof json!=='object'){ out.errors.push('El archivo no es un objeto JSON.'); return out; }
  if(Array.isArray(json)) list = json;
  else if(Array.isArray(json.plantillas)) list = json.plantillas;
  else if(Array.isArray(json.templates)) list = json.templates;
  else if(Array.isArray(json.references)) list = json.references.map((r,i)=>({id:'REF_'+norm(stripExt(r.name||('referencia_'+(i+1)))), name:'Réplica · '+(r.name||'referencia '+(i+1)),
      category:r.category, scenes:(r.scenes||[]).map((z,k)=>({id:'escena_'+(k+1), role:z.role, duration_s:(+z.end||0)-(+z.start||0), ref_start:z.start, ref_end:z.end}))}));
  else if(Array.isArray(json.scenes) || Array.isArray(json.escenas)) list = [json];
  if(!list.length){ out.errors.push('No encuentro plantillas: se esperaba "plantillas", "templates", "references" o "scenes".'); return out; }
  const libKeys = new Set((lib||[]).map(x=>PZ59.fileKey(x)));
  const known = KNOWN_ROLES();
  const usedIds = new Set();
  list.forEach((t, ti) => {
    const rep = {id:'', name:'', category:'', scenes:[], warnings:[]};
    const scenesIn = t.scenes || t.escenas || [];
    if(!scenesIn.length){ out.errors.push('Plantilla '+(ti+1)+' sin escenas.'); return; }
    const category = CATS_OK.has(t.category) ? (t.category==='noticia'?'token':t.category) : inferCategory(t);
    let id = norm(t.id || t.name || ('PLANTILLA_'+(ti+1))).slice(0,48) || ('PLANTILLA_'+(ti+1));
    if(!/^IMP_|^V59_/.test(id)) id = 'IMP_'+id;
    while(usedIds.has(id)) id += '_B'; usedIds.add(id);
    const scenes = [];
    scenesIn.forEach((s, si) => {
      const hintPath = s.clip || (s.hint && s.hint.path) || null;
      let roles = Array.isArray(s.roles) ? s.roles.filter(r=>known.has(r)) : [], how = roles.length ? 'roles' : '';
      const unknown = Array.isArray(s.roles) ? s.roles.filter(r=>!known.has(r)) : [];
      if(unknown.length) rep.warnings.push('Escena '+(si+1)+': roles desconocidos '+unknown.join(', '));
      if(!roles.length && (s.rol || s.role)){ roles = PZ59.rolesFromText(s.rol || s.role, category); if(roles.length) how = 'rol'; }
      if(hintPath){ const fromClip = PZ59.rolesForPath(hintPath, category); if(!roles.length && fromClip.length){ roles = fromClip; how = 'clip'; } }
      let dur = +(s.duration_s ?? s.duracion_s ?? s.dur ?? ((+s.clip_out_s||0)-(+s.clip_in_s||0)) ?? 0);
      if(!(dur>0)) dur = +s.ref_duracion_s || (+s.ref_fin_s - +s.ref_inicio_s) || 2.5;
      if(dur>15){ rep.warnings.push('Escena '+(si+1)+': '+dur+' s recortada a 15 s'); dur = 15; }
      if(dur<0.4){ rep.warnings.push('Escena '+(si+1)+': '+dur+' s ampliada a 0,4 s'); dur = 0.4; }
      const pending = /^FALTA/i.test(s.estado||'') || (!hintPath && /FALTA/i.test(s.notas||''));
      const scene = {id:norm(s.id || s.rol || s.role || ('escena_'+(si+1))).toLowerCase().slice(0,40) || ('escena_'+(si+1)),
        duration_s:Math.round(dur*100)/100, roles, text:s.text || s.texto_pantalla_sugerido || ''};
      if(hintPath) scene.hint = {path:String(hintPath).replace(/^PREMIAZO_Biblioteca_V2\//,''), in:+s.clip_in_s||0, out:s.clip_out_s!=null?+s.clip_out_s:null};
      if(s.optional || pending || !roles.length) scene.optional = true;
      if(s.ref_inicio_s!=null || s.ref_start!=null) scene.ref = {start:+(s.ref_inicio_s ?? s.ref_start), end:+(s.ref_fin_s ?? s.ref_end)};
      if(s.notas || s.notes) scene.notes = String(s.notas || s.notes).slice(0,240);
      const hintFound = hintPath ? libKeys.has(PZ59.fileKey(PZ59.splitPath(hintPath))) : null;
      const cands = typeof candidatesFor==='function' && roles.length ? candidatesFor(scene, category) : null;
      const status = !roles.length ? 'pendiente' : hintFound ? 'ok' : (cands==null ? (hintPath?'sin_comprobar':'por_rol') : cands>0 ? 'sustituto' : 'pendiente');
      rep.scenes.push({id:scene.id, roles, how, duration_s:scene.duration_s, hint:scene.hint?scene.hint.path:'', hintFound, candidates:cands, status, optional:!!scene.optional});
      if(!roles.length) rep.warnings.push('Escena '+(si+1)+' ('+scene.id+'): no he podido interpretar su función; queda como opcional y pendiente.');
      scenes.push(scene);
    });
    const total = scenes.filter(s=>!s.optional).reduce((a,s)=>a+s.duration_s,0);
    if(total>32) rep.warnings.push('Duración '+total.toFixed(1)+' s: el motor exporta como máximo 32 s; ajusta los tiempos.');
    const tpl = {id, name:String(t.name || t.formato || t.id || id).slice(0,90), category, description:String(t.description || t.aviso || t.referencia || '').slice(0,300),
      scenes, duration_s:Math.round(total*10)/10, source:'importada'+(t.referencia?' · '+t.referencia:''), v59:true, imported:true};
    if(t.event || t.evento) tpl.event = t.event || t.evento;
    if(t.caduca) tpl.expires = t.caduca;
    Object.assign(rep, {id, name:tpl.name, category, duration_s:tpl.duration_s});
    out.templates.push(tpl); out.report.push(rep);
  });
  return out;
};
PZ59.exportTemplates = list => ({schema:'premiazo.templates.v59', version:'5.9', exported:new Date().toISOString(),
  templates:list.map(t=>({id:t.id, name:t.name, category:t.category, description:t.description||'', duration_s:t.duration_s, event:t.event,
    scenes:t.scenes.map(s=>({id:s.id, duration_s:s.duration_s, roles:s.roles, text:s.text||'', hint:s.hint, optional:!!s.optional, notes:s.notes}))}))});

if(typeof module!=='undefined' && module.exports) module.exports = PZ59;
root.PZ59 = PZ59;
})(typeof window!=='undefined' ? window : globalThis);
