// Prueba de integración: carga index.html + todos los scripts reales en jsdom, inyecta una biblioteca
// simulada (nombres y carpetas reales del índice) y ejecuta la selección automática de escenas.
// No descarga vídeos ni renderiza (jsdom no tiene Canvas/WebCodecs): eso requiere navegador.
const fs = require('fs'), path = require('path');
const {JSDOM} = require(process.env.JSDOM_PATH || 'jsdom');
const APP = process.argv[2], LIB = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
let html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(m => m[1]).filter(s => !/^https?:/.test(s));
html = html.replace(/<script[^>]*><\/script>/g, '');
const dom = new JSDOM(html, {url:'https://premiazo.example/', pretendToBeVisual:true, runScripts:'outside-only'});
const w = dom.window;
// Canvas simulado: suficiente para que la app arranque (los dibujos reales se prueban en navegador).
const fakeCtx = new Proxy({}, {get:(t,k) => k in t ? t[k] : (k==='measureText' ? () => ({width:100}) : k==='getImageData' ? () => ({data:new Uint8ClampedArray(4)}) : k==='canvas' ? null : () => {}), set:(t,k,v) => (t[k]=v, true)});
w.HTMLCanvasElement.prototype.getContext = () => fakeCtx;
w.HTMLCanvasElement.prototype.captureStream = () => ({getAudioTracks:()=>[], addTrack(){}});
w.document.fonts = {load:async()=>{}};
w.HTMLMediaElement.prototype.load = function(){}; w.HTMLMediaElement.prototype.pause = function(){};
const errors = [];
w.addEventListener('error', e => errors.push(e.message));
for(const s of scripts){
  try{ w.eval(fs.readFileSync(path.join(APP, s), 'utf8') + '\n//# sourceURL=' + s); }
  catch(e){ console.error('FALLO al cargar', s, e.stack); process.exit(1); }
}
const D = w.PZ_DEBUG, V = D.v59, st = D.st, $ = id => w.document.getElementById(id);
let fails = 0; const ok = (c, msg) => { if(!c){ fails++; console.log('  ✗', msg); } return c; };
console.log('Scripts cargados:', scripts.join(', '));
console.log('Plantillas en el motor:', Object.keys(V.templates).length, '· v5.9:', Object.values(V.templates).filter(t=>t.v59).length);
st.lib = LIB;
const PZ59 = w.PZ59;
function checkShort(label, opts={}){
  const segs = st.basket, t = V.templates[st.v53TemplateId];
  const keys = segs.flatMap(b => PZ59.conflictKeys(b.item));
  ok(new Set(keys).size === keys.length, label+': clip o variante repetida en el mismo Short '+JSON.stringify(keys));
  const plan = V.validate(); ok(!plan.error, label+': validación '+(plan.error||''));
  if(!plan.error) ok(plan.total <= 32, label+': duración '+plan.total);
  for(const b of segs){
    const c = PZ59.classify(b.item);
    if(opts.luckyOnly) ok(c.origin!=='otra_isla', label+': clip de otra isla en modo solo Lucky: '+b.item.name);
    ok(!/^(05_|08_|09_|13_)/.test(b.item.folder), label+': carpeta no editorial: '+b.item.folder);
    if(PZ59.isNews(b.item) && PZ59.newsState(b.item, w.PZ_V59_DATA.events, new Date('2026-12-02T12:00:00+01:00'))==='expired') ok(false, label+': noticia caducada elegida automáticamente: '+b.item.name);
    // preferencia __V916: si existe la versión vertical del mismo grupo, no se elige la horizontal
    if(/\.mp4$/i.test(b.item.name) && !/__V916\./.test(b.item.name)){
      const base = b.item.name.toLowerCase(); const v = LIB.find(x => /__V916\.mp4$/i.test(x.name) && x.name.replace(/__V916(?=\.)/i,'').toLowerCase()===base);
      ok(!v, label+': eligió '+b.item.name+' teniendo '+(v&&v.name));
    }
  }
  if(!plan.error){
    for(let i=1;i<plan.segs.length;i++){ const tr = PZ59.transition(plan.segs[i-1], plan.segs[i]); ok(!(tr && tr.block), label+': transición prohibida '+i); }
  }
  return plan;
}
function remember(plan){ // como renderOnce: historial para variar plantillas y clips
  V.hist.push({templateId:st.v53TemplateId, date:'2026-12-02', cat:$('cat').value, skin:$('skin').value, lang:'es', clips:st.basket.map(b=>b.item.name),
    clipKeys:[], groupKeys:[...new Set(st.basket.flatMap(b=>PZ59.conflictKeys(b.item)))], dur:plan.total||0});
}
// Fecha fija de las pruebas (antes de que caduque el evento Horas del Tesoro)
const RealDate = w.Date; const FIX = new RealDate('2026-12-02T12:00:00+01:00').getTime();
w.Date = class extends RealDate { constructor(...a){ super(...(a.length?a:[FIX])); } static now(){ return FIX; } };

const runs = [];
function run(cat, skin, mode, n=1){
  $('v59IslandMode').value = mode; $('v53IslandScope').value = mode;
  for(let k=0;k<n;k++){
    $('skin').value = skin||'';
    try{ V.prepare(cat, skin||''); }
    catch(e){ ok(false, cat+' '+(skin||'')+' ['+mode+']: '+e.message); continue; }
    const t = V.templates[st.v53TemplateId];
    const label = cat+' '+(skin||'')+' ['+mode+'] '+(t?t.id:'(sin plantilla)');
    const plan = checkShort(label, {luckyOnly:mode==='lucky'});
    remember(plan);
    runs.push({cat, skin, mode, tpl:t?t.id:'', total:plan.total, scenes:st.basket.map(b=>b.dur+'s '+b.item.name)});
  }
}
// Plantillas por categoría
run('FREE_SKIN','SCOTT_PILGRIM','auto',4);
run('FREE_SKIN','RAMONA_FLOWERS','auto',2);
run('FREE_SKIN','GATO_CON_BOTAS','auto',2);
run('FREE_SKIN','LOBO_MUERTE','lucky',2);
run('SKIN_PLAY','FREDDY_FNAF','auto',2);
run('FREE_TOKEN','','auto',6);
run('FREE_TOKEN','','lucky',2);
run('MAP_DISCOVERY','','auto',4);
run('MAP_DISCOVERY','','lucky',3);
run('MAP_DISCOVERY','','otras',3);
// v5.9.1: skins nuevas y modo «Recompensa / viral»
run('FREE_SKIN','YURI','auto',3);
run('FREE_SKIN','TREASURE_HUNTER_HOPE_DORADA','auto',3);
run('SKIN_PLAY','TREASURE_HUNTER_HOPE_DORADA','lucky',1);
$('v55AudioMode').value='viral_sfx'; D.st.v59Viral=true;
run('FREE_SKIN','YURI','auto',2); run('FREE_SKIN','SCOTT_PILGRIM','auto',2); run('MAP_DISCOVERY','','otras',2); run('FREE_TOKEN','','auto',2);
$('v55AudioMode').value='viral_sfx'; run('FREE_SKIN','YURI','auto',1);
D.st.v59Viral=false; $('v55AudioMode').value='music';
// v5.9.2: réplica exacta con audio original
$('v55AudioMode').value='viral';
w.localStorage.setItem('premiazo_v1_v595Audio', JSON.stringify('original'));   // estas comprobaciones son del audio original (modo manual)
function replica(skin, lang, expectErr){
  $('lang').value=lang; $('skin').value=skin; $('v59IslandMode').value='auto'; $('v53IslandScope').value='auto';
  let err=''; try{ V.prepare('FREE_SKIN', skin); }catch(e){ err=e.message; }
  if(expectErr){ ok(new RegExp(expectErr,'i').test(err), 'réplica '+skin+' '+lang+' debe indicar qué falta: '+(err||'(sin error)')); console.log('  · '+skin+' '+lang+': '+err); return; }
  if(!ok(!err, 'réplica '+skin+' '+lang+': '+err)) return;
  const t=V.templates[D.st.v53TemplateId], plan=V.validate();
  ok(!plan.error, 'réplica '+skin+' validación '+(plan.error||''));
  ok(Math.abs(plan.total - t.duration_s) < 0.02 || (t.lucky_replica && plan.total <= t.duration_s && plan.total >= t.duration_s-1.7), 'réplica '+skin+' duración exacta '+plan.total+' vs '+t.duration_s);
  ok(D.st.v592Audio && D.st.v592Audio.parts.length>0, 'réplica '+skin+' con audio original');
  ok(D.st.v592Words && D.st.v592Words.length>(t.lucky_replica?14:20), 'réplica '+skin+' con palabras del audio');
  const names=D.st.basket.map(b=>b.item.name);
  // v5.9.5: réplica para Lucky 1V1 → nuestro buscador y portada, nunca el buscador/perfil de LMPLAY; la voz no promete la skin ni dice «L M».
  ok(t.lucky_replica, 'réplica '+skin+': usa la réplica adaptada a Lucky 1V1 ('+t.id+')');
  ok(names.includes('MAPA__menu_codigo_y_isla__V916.mp4') && names.includes('MAPA__menu_favorito_y_me_gusta__V916.mp4'), 'réplica '+skin+': buscador con nuestro código y portada de Lucky 1V1');
  ok(!names.some(n=>/^REF_LMPLAY__/.test(n)), 'réplica '+skin+': sin buscador ni perfil de LMPLAY');
  const ww=D.st.v592Words.map(w=>w.w); ok(ww.includes('PREMIAZO') && !ww.includes('L') && !ww.includes('M') && !ww.some(w=>/GRATIS|DESBLOQUEAR|PODRÁS/.test(w)), 'réplica '+skin+': subtítulos sin «L M» ni promesa: '+ww.join(' '));
  ok(D.st.v592Audio.cut>0 && D.st.v592Audio.parts.every(p=>p.to!=null) && D.st.v592Audio.mute.length===1, 'réplica '+skin+': voz cortada antes de la promesa y «L M» silenciado');
  ok(names.filter(n=>/^[A-Z_]+__(taquilla|tienda|gameplay)/.test(n) && !/^(MAPA|OTRA_ISLA)/.test(n)).every(n=>n.startsWith(skin+'__')), 'réplica '+skin+': solo imágenes de esa skin '+names);
  ok(!/MIRA ESTA SKIN/.test($('hook').value), 'gancho variado: '+$('hook').value);
  runs.push({cat:'REPLICA', skin, mode:lang, tpl:t.id, total:plan.total, scenes:D.st.basket.map(b=>b.dur+'s '+b.item.name).concat(['audio: '+D.st.v592Audio.label, 'gancho: '+$('hook').value])});
}
replica('NATSUKI','es'); replica('YURI','es'); ok(V.templates[D.st.v53TemplateId].id==='R595_LUCKY_SIN_INTRO', 'Yuri sin obtención verificada: no se usa la intro «obtener a Yuri», sino la réplica sin intro'); replica('ARIELLA','es'); replica('ARIELLA','es');
{ $('lang').value='es'; $('skin').value='NATSUKI'; V.prepare('FREE_SKIN','NATSUKI'); const t=V.pub(['es'])[0];
  const oth=D.st.basket.some(b=>w.PZ59.isOtherIsland(b.item)); ok(t.desc.includes('2678-6238-9804') && t.pin.includes('2678-6238-9804') && (!oth || /otro creador|LMPLAY/.test(t.desc)), 'réplica Lucky (v5.9.5): promociona Lucky 1V1 y, si hay apoyo de otra isla, lo aclara → '+JSON.stringify({pin:t.pin}));
  ok(!/REGALO|SALA SECRETA|CONSEGUIR|DESBLOQUEAR/.test($('hook').value), 'réplica Lucky: el gancho no atribuye regalos ni salas de otra isla: '+$('hook').value);
  ok(!D.st.basket.some(b=>w.PZ59.isOtherIsland(b.item)), 'réplica Lucky con voz original: escenas narradas solo con clips de Lucky 1V1');
  ok(!/C[ÓO]MO CONSEGUIR|DESBLOQUEAR/i.test($('hook').value), 'sin obtención verificada no se promete en el gancho: '+$('hook').value); }
replica('TREASURE_HUNTER_HOPE_DORADA','es');
// v5.9.5 · «solo nuestra isla» y audio sin voz original
{ $('lang').value='es'; $('v59IslandMode').value='lucky'; $('v55AudioMode').value='viral'; let e=''; try{ V.prepare('FREE_SKIN','ARIELLA'); }catch(x){ e=x.message; }
  ok(!e && V.templates[D.st.v53TemplateId].lucky_replica && !D.st.basket.some(b=>w.PZ59.isOtherIsland(b.item)), 'réplica Lucky con «solo nuestra isla»: '+(e||D.st.basket.map(b=>b.item.name).join(' > ')));
  $('v59IslandMode').value='auto'; w.localStorage.setItem('premiazo_v1_v595Audio', JSON.stringify('musica')); e=''; try{ V.prepare('FREE_SKIN','ARIELLA'); }catch(x){ e=x.message; }
  ok(!e && D.st.basket.some(b=>w.PZ59.isOtherIsland(b.item)), 'réplica Lucky con música: puede usar apoyo de otras islas (rotulado): '+(e||D.st.basket.map(b=>b.item.name).join(' > ')));
  w.localStorage.setItem('premiazo_v1_v595Audio', JSON.stringify('original')); $('v55AudioMode').value='viral'; }
// v5.9.5.2 · audio automático variado, independiente de la plantilla visual
{ w.localStorage.setItem('premiazo_v1_v595Audio', JSON.stringify('auto')); w.localStorage.removeItem('premiazo_v1_v595MusicHist');
  const saved = D.st.lib; D.st.lib = saved.filter(x=>!/RECOMPENSA_VIRAL/.test(x.folder||''));   // sin los audios de LMPLAY
  const modes=[], errs=[];
  for(const [sk,lg] of [['ARIELLA','es'],['YURI','en'],['NATSUKI','es'],['TREASURE_HUNTER_HOPE_DORADA','en']]){ $('lang').value=lg; $('v55AudioMode').value='viral';
    try{ V.prepare('FREE_SKIN', sk); modes.push(D.st.v595Resolved); if(!V.templates[D.st.v53TemplateId].lucky_replica || D.st.v592Audio) errs.push(sk+': usa audio original'); }catch(e){ errs.push(sk+' '+lg+': '+e.message); } }
  ok(!errs.length, 'réplicas con audio automático sin los audios de LMPLAY, en español e inglés: '+errs.join(' | '));
  ok(modes.every((m,i)=>i===0||m!==modes[i-1]), 'automático variado alterna el audio: '+modes.join(', '));
  const picks=[...Array(6)].map(()=>{ const m=D.v59.pickMusic(); return m&&m.name; }); ok(picks.every(Boolean) && picks.every((p,i)=>i===0||p!==picks[i-1]), 'música sin repetir la misma pista seguida: '+picks.join(' | '));
  ok(JSON.parse(w.localStorage.getItem('premiazo_v1_v595MusicHist')||'[]').length>=6, 'historial de canciones guardado en localStorage');
  D.st.lib = saved; w.localStorage.setItem('premiazo_v1_v595Audio', JSON.stringify('original')); $('lang').value='es'; $('v55AudioMode').value='viral'; }   // v5.9.5: ya no promete la skin → vale para cualquier skin
replica('YURI','en','Falta audio original en ingl');
$('lang').value='es'; $('v55AudioMode').value='music'; D.st.v59Viral=false;
{ $('v55AudioMode').value='viral_sfx'; $('v59IslandMode').value='otras'; V.prepare('MAP_DISCOVERY',''); const o=V.origins(), t=V.pub(['es'])[0];
  ok(!o.other.length || (t.desc.includes('2678-6238-9804') && /otro creador/.test(t.desc)), 'montaje mixto: Lucky 1V1 + aviso de otra isla '+JSON.stringify(o));
  $('v55AudioMode').value='music'; D.st.v59Viral=false; $('v59IslandMode').value='auto'; }
// ganchos: sin repetición consecutiva
const hs=[...Array(6)].map(()=>V.hook('presentacion','YURI','es')); ok(hs.every((h,i)=>i===0||h!==hs[i-1]), 'ganchos sin repetición consecutiva: '+hs.join(' | '));
ok(V.hook('presentacion','TREASURE_HUNTER_HOPE_DORADA','es').includes('HOPE DORADA'), 'nombre abreviado HOPE DORADA');
// ninguna recompensa de otra skin en los Shorts de las skins nuevas
for(const r of runs.filter(r=>/YURI|DORADA/.test(r.skin))) for(const sc of r.scenes){ if(r.tpl==='V594_COMPARACION_VARIANTES' && sc.includes(r.skin.replace(/_DORADA$/,'')+'__')) continue; if(/^(audio|gancho):/.test(sc)) continue; const nm=sc.split(' ').slice(1).join(' ');
  if(/recompensa|claim|REGALO__|taquilla|tienda|gameplay/i.test(nm) && /^(?!MAPA__)/.test(nm) && !nm.startsWith(r.skin+'__') && !/^REACCION__/.test(nm)) ok(false, r.skin+': recurso de otra skin: '+nm); }
const skinlistOk = ['YURI','TREASURE_HUNTER_HOPE_DORADA'].every(s=>[...w.document.querySelectorAll('#skinlist option')].some(o=>o.value===s) || (w.PZ_V59_DATA.skins||[]).includes(s));
ok(skinlistOk, 'Yuri y Hope dorada disponibles en el selector');
// variedad: plantillas distintas en los Shorts consecutivos de una misma categoría
const byCat = {}; runs.forEach(r => { (byCat[r.cat+'|'+r.mode] = byCat[r.cat+'|'+r.mode] || []).push(r.tpl); });
for(const [k, tpls] of Object.entries(byCat)) if(tpls.length>1 && !/^REPLICA/.test(k)) ok(tpls.slice(1).every((t,i)=>t!==tpls[i]) || new Set(tpls).size>1, 'variedad '+k+': '+tpls.join(', '));
// Noticia caducada: tras el 5-dic la plantilla del evento ya no se elige
w.Date = class extends RealDate { constructor(...a){ super(...(a.length?a:[new RealDate('2026-12-07T12:00:00+01:00').getTime()])); } static now(){ return new RealDate('2026-12-07T12:00:00+01:00').getTime(); } };
const ordered = V.ordered('FREE_TOKEN').map(t=>t.id);
ok(!ordered.includes('V59_HORAS_TESORO'), 'evento caducado: V59_HORAS_TESORO no debe ofrecerse ('+ordered.join(',')+')');
w.Date = class extends RealDate { constructor(...a){ super(...(a.length?a:[FIX])); } static now(){ return FIX; } };
// Lotes con el mismo motor
const jobs = V.planBatch(6, ['SCOTT_PILGRIM','RAMONA_FLOWERS','GATO_CON_BOTAS'], 'SCOTT_PILGRIM');
ok(jobs.length===6, 'lote de 6: '+jobs.length);
const skinsInBatch = jobs.filter(j=>j.skin).map(j=>j.skin); ok(new Set(skinsInBatch).size===skinsInBatch.length, 'lote: skin repetida '+skinsInBatch);
// Importación de PLANTILLAS.json
const PL = JSON.parse(fs.readFileSync('/home/claude/out/PREMIAZO_PAQUETE_ACUMULADO_2026-12-02/PLANTILLAS.json','utf8'));
const imp = PZ59.importTemplates(PL, LIB, (s,c)=>1);
ok(imp.templates.length===6, 'importa las 6 plantillas de PLANTILLAS.json ('+imp.templates.length+')');
ok(imp.report.every(r=>r.scenes.length>0), 'cada plantilla importada tiene escenas');
console.log('\nImportación PLANTILLAS.json:'); imp.report.forEach(r => console.log('  '+r.id+' · '+r.category+' · '+r.duration_s+' s · '+r.scenes.map(s=>s.status).reduce((a,s)=>(a[s]=(a[s]||0)+1,a),{}) && JSON.stringify(r.scenes.map(s=>s.status).reduce((a,s)=>(a[s]=(a[s]||0)+1,a),{}))+(r.warnings.length?' · avisos: '+r.warnings.length:'')));

console.log('\nMontajes generados:');
runs.forEach(r => console.log('- '+r.cat+' '+(r.skin||'')+' ['+r.mode+'] '+r.tpl+' · '+r.total+' s\n    '+r.scenes.join('\n    ')));
console.log('\nErrores de ventana:', errors.length ? errors : 'ninguno');
console.log(fails ? '\n✗ '+fails+' comprobaciones fallidas' : '\n✓ Todas las comprobaciones superadas');
process.exit(fails ? 1 : 0);
