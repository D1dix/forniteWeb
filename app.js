// PREMIAZO Studio — app estática (GitHub Pages). Sin servidor: claves en localStorage de este navegador.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const W = 1080, H = 1920, FPS = 30;
const LS = 'premiazo_v1_';
const DEF = {
  el:'', voiceEs:'9iaRiYAiGlZImkI1Ruyh', voiceEn:'TX3LPaxmHKxFdv7VOQHJ',
  gid:'', root:'PREMIAZO_Biblioteca_FINAL',
  map:'LUCKY 1V1', code:'2678-6238-9804', mapFull:'LUCKY 1V1 CHRISTMAS 🎄 TODAS LAS ARMAS',
  menuCuts:'26.1:0.9, 27.08:0.72, 29.3:1.2', oa:'', oaModel:'gpt-image-2',
  facts: JSON.stringify(window.PZ_DEFAULT_FACTS, null, 1)
};
const S = Object.assign({}, DEF, load('settings', {}));
const st = { lib:[], basket:[], voice:null, music:null, sfx:null, words:[], tplIdx:0, out:null, outName:'', cover:null, token:null, tokenExp:0, folderIds:{} };
const cache = new Map(); // id -> {blob,url}

function load(k, d){ try{ const v = localStorage.getItem(LS+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function save(k, v){ try{ localStorage.setItem(LS+k, JSON.stringify(v)); }catch(e){} }
function toast(msg, ms=3500){ const t=$('toast'); t.textContent=msg; t.hidden=false; clearTimeout(toast._t); toast._t=setTimeout(()=>t.hidden=true, ms); }
const APP_VERSION='5.0';
function setStatus(){ const p=['v'+APP_VERSION]; p.push(S.el ? 'ElevenLabs ✓' : 'ElevenLabs ✗'); p.push(st.token ? 'Drive ✓' : 'Drive ✗'); $('status').textContent = p.join(' · '); }
function esc(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function today(){ return new Date().toISOString().slice(0,10); }
function facts(){ try{ return JSON.parse(S.facts); }catch(e){ return window.PZ_DEFAULT_FACTS; } }
function verified(id){ return facts().some(f => f.feature_id===id && f.verified===true) || (id==='token_pirata_en_mapa' && st.lib.length>0 && tokenEvidence().ok); }
function skinOf(name){ const n = name.replace(/\.[^.]+$/,''); const p = n.split('__'); if(['REACCION','VOZ','EJEMPLO','PORTADA','NUESTRO','MAPA','BR','REF'].includes(p[0]) && p[1]) return p[1]; return p[0]; }
const isVideo = n => /\.(mp4|mov|webm|m4v)$/i.test(n), isAudio = n => /\.(mp3|m4a|wav|ogg)$/i.test(n), isImage = n => /\.(png|jpe?g|webp)$/i.test(n);

// ---------------- Tabs ----------------
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on', x===b));
  document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on', x.id==='tab-'+b.dataset.tab));
  if(b.dataset.tab==='publicar') fillCoverClips();
});

// ---------------- Ajustes ----------------
const setMap = {setEl:'el',setVoiceEs:'voiceEs',setVoiceEn:'voiceEn',setGid:'gid',setRoot:'root',setMap:'map',setCode:'code',setMapFull:'mapFull',setMenuCuts:'menuCuts',setFacts:'facts',setOa:'oa',setOaModel:'oaModel'};
for(const [id,k] of Object.entries(setMap)) $(id).value = S[k] || '';
$('btnSave').onclick = () => {
  for(const [id,k] of Object.entries(setMap)) S[k] = $(id).value.trim();
  try{ JSON.parse(S.facts); }catch(e){ $('saveNote').textContent='Los hechos no son JSON válido: revisa comas y comillas.'; $('saveNote').className='hint bad'; return; }
  if(!/^\d{4}-\d{4}-\d{4}$/.test(S.code)){ $('saveNote').textContent='El código debe tener el formato 0000-0000-0000.'; $('saveNote').className='hint bad'; return; }
  save('settings', S); $('saveNote').textContent='Guardado en este navegador.'; $('saveNote').className='hint ok'; setStatus();
};

// ---------------- ElevenLabs ----------------
async function el(path, body, accept){
  if(!S.el) throw new Error('Falta la clave de ElevenLabs (Ajustes).');
  const r = await fetch('https://api.elevenlabs.io'+path, { method: body ? 'POST':'GET', headers: Object.assign({'xi-api-key':S.el}, body?{'Content-Type':'application/json'}:{}, accept?{'Accept':accept}:{}), body: body?JSON.stringify(body):undefined });
  if(!r.ok){ let t=''; try{ t = await r.text(); }catch(e){} throw new Error('ElevenLabs '+r.status+': '+t.slice(0,200)); }
  return r;
}
$('btnTestEl').onclick = async () => {
  S.el = $('setEl').value.trim(); $('elTest').textContent='Probando…';
  try{ const r = await el('/v1/user'); const j = await r.json(); $('elTest').textContent='Conectado ✓ ('+(j.subscription && j.subscription.tier || 'ok')+')'; $('elTest').className='hint ok'; }
  catch(e){ $('elTest').textContent = (e.message.includes('Failed to fetch') ? 'El navegador no pudo conectar (¿bloqueo de red o CORS?). ' : '') + e.message; $('elTest').className='hint bad'; }
  setStatus();
};
// caché de voz en IndexedDB para no pagar dos veces la misma locución
function idb(){ return new Promise((res,rej)=>{ const o = indexedDB.open('premiazo',1); o.onupgradeneeded=()=>o.result.createObjectStore('kv'); o.onsuccess=()=>res(o.result); o.onerror=()=>rej(o.error); }); }
async function kvGet(k){ try{ const db=await idb(); return await new Promise(r=>{ const q=db.transaction('kv').objectStore('kv').get(k); q.onsuccess=()=>r(q.result); q.onerror=()=>r(null); }); }catch(e){ return null; } }
async function kvSet(k,v){ try{ const db=await idb(); db.transaction('kv','readwrite').objectStore('kv').put(v,k); }catch(e){} }
async function sha(s){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }

async function ttsWithTimestamps(text, voiceId){
  const settings = {stability:0.45, similarity_boost:0.8, style:0.45, use_speaker_boost:true, speed:1.04};   // algo más clara y natural
  const key = 'tts_'+await sha(JSON.stringify([text,voiceId,'eleven_multilingual_v2',settings]));
  let j = await kvGet(key);
  if(!j){
    const r = await el('/v1/text-to-speech/'+encodeURIComponent(voiceId)+'/with-timestamps?output_format=mp3_44100_128', {text, model_id:'eleven_multilingual_v2', voice_settings:settings});
    j = await r.json(); await kvSet(key, j);
  }
  const al = j.normalized_alignment || j.alignment;
  const bin = Uint8Array.from(atob(j.audio_base64), c=>c.charCodeAt(0));
  return { blob:new Blob([bin],{type:'audio/mpeg'}), words: wordsFromAlignment(al) };
}
function wordsFromAlignment(al){
  const out=[]; let cur='', s=null, e=0;
  al.characters.forEach((ch,i)=>{
    if(/\s/.test(ch)){ if(cur){ out.push({w:cur,s,e}); cur=''; s=null; } return; }
    if(s===null) s = al.character_start_times_seconds[i];
    cur += ch; e = al.character_end_times_seconds[i];
  });
  if(cur) out.push({w:cur,s,e});
  return out;
}
async function elAudio(path, body, cacheKey){
  const key = cacheKey ? 'aud_'+await sha(cacheKey) : null;
  if(key){ const c = await kvGet(key); if(c) return c; }
  const r = await el(path, body, 'audio/mpeg'); const blob = await r.blob();
  if(key) await kvSet(key, blob);
  return blob;
}

// ---------------- Google Drive ----------------
let tokenClient = null;
function login(){
  return new Promise((res, rej) => {
    if(!S.gid) return rej(new Error('Falta el ID de cliente de Google (Ajustes).'));
    if(!window.google || !google.accounts || !google.accounts.oauth2) return rej(new Error('No se ha podido cargar el acceso de Google. Recarga la página.'));
    if(!tokenClient) tokenClient = google.accounts.oauth2.initTokenClient({client_id:S.gid, scope:'https://www.googleapis.com/auth/drive', callback:()=>{}});
    tokenClient.callback = r => { if(r.error) return rej(new Error(r.error)); st.token = r.access_token; st.tokenExp = Date.now()+ (r.expires_in-60)*1000; setStatus(); res(); };
    tokenClient.requestAccessToken({prompt: st.token ? '' : 'consent'});
  });
}
async function gfetch(url, opts={}){
  if(!st.token || Date.now()>st.tokenExp) await login();
  opts.headers = Object.assign({Authorization:'Bearer '+st.token}, opts.headers||{});
  const r = await fetch(url, opts);
  if(!r.ok) throw new Error('Drive '+r.status+': '+(await r.text()).slice(0,200));
  return r;
}
const DQ = 'https://www.googleapis.com/drive/v3/files';
async function dList(q){
  let files=[], page='';
  do{
    const r = await gfetch(DQ+'?q='+encodeURIComponent(q)+'&fields=nextPageToken,files(id,name,mimeType,size,createdTime,videoMediaMetadata(durationMillis))&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true'+(page?'&pageToken='+page:''));
    const j = await r.json(); files = files.concat(j.files||[]); page = j.nextPageToken||'';
  } while(page);
  return files;
}
async function dFindFolder(name, parent){
  const q = "name='"+name.replace(/'/g,"\\'")+"' and mimeType='application/vnd.google-apps.folder' and trashed=false"+(parent?" and '"+parent+"' in parents":'');
  const f = await dList(q); return f[0] ? f[0].id : null;
}
async function dWalk(id, path){
  const kids = await dList("'"+id+"' in parents and trashed=false");
  for(const k of kids){
    if(k.mimeType==='application/vnd.google-apps.folder'){ st.folderIds[path? path+'/'+k.name : k.name] = k.id; await dWalk(k.id, path? path+'/'+k.name : k.name); }
    else st.lib.push({id:'d_'+k.id, did:k.id, name:k.name, folder:path||'(raíz)', size:+k.size||0, created:Date.parse(k.createdTime||'')||0, dur:(+(k.videoMediaMetadata||{}).durationMillis||0)/1000, src:'drive'});
  }
}
// Descarga de Drive con límite de tiempo y mensaje de archivo concreto.
async function dBlob(item){
  if(cache.has(item.id)) return cache.get(item.id);
  let blob;
  if(item.src==='local') blob = item.file;
  else {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(), 60000);
    try {
      const response = await gfetch(DQ+'/'+item.did+'?alt=media&supportsAllDrives=true', {signal:controller.signal});
      blob = await response.blob();
    } catch(e) {
      throw new Error('No se pudo descargar '+item.name+' de Drive: '+(e.name==='AbortError'?'superó 60 s':e.message));
    } finally { clearTimeout(timer); }
  }
  const v = {blob, url:URL.createObjectURL(blob)}; cache.set(item.id, v); return v;
}
async function dUpload(blob, name, folderPath){
  let parent = st.folderIds[folderPath];
  if(!parent){ const root = st.folderIds[''] || await dFindFolder(S.root); if(!root) throw new Error('No encuentro la carpeta '+S.root+' en tu Drive.'); parent = await dFindFolder(folderPath.split('/').pop(), root) || root; }
  return dUploadTo(blob, name, parent);
}
async function dUploadTo(blob, name, parent){
  const meta = {name, parents:[parent]};
  const init = await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {method:'POST', headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':blob.type||'application/octet-stream'}, body:JSON.stringify(meta)});
  const loc = init.headers.get('Location');
  const r = await fetch(loc, {method:'PUT', headers:{'Content-Type':blob.type||'application/octet-stream'}, body:blob});
  if(!r.ok) throw new Error('Subida fallida '+r.status);
  return r.json();
}
$('btnLogin').onclick = async () => { S.gid = $('setGid').value.trim(); try{ await login(); $('gTest').textContent='Conectado ✓'; $('gTest').className='hint ok'; }catch(e){ $('gTest').textContent=e.message; $('gTest').className='hint bad'; } };
async function loadDrive(){
    $('libInfo').textContent='Leyendo tu Drive…';
    const root = await dFindFolder(S.root);
    if(!root) throw new Error('No encuentro la carpeta "'+S.root+'" en tu Drive.');
    st.lib = st.lib.filter(x=>x.src==='local'); st.folderIds = {'':root};
    await dWalk(root, '');
    renderLib(); toast('Biblioteca cargada: '+st.lib.length+' archivos.');
}
$('btnDriveLoad').onclick = async () => { const b=$('btnDriveLoad'); b.disabled=true; try{ await loadDrive(); }catch(e){ $('libInfo').textContent = e.message; } b.disabled=false; };
async function dEnsureFolder(name, parent){
  const f = await dFindFolder(name, parent); if(f) return f;
  const r = await gfetch(DQ+'?supportsAllDrives=true', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name, mimeType:'application/vnd.google-apps.folder', parents:[parent]})});
  return (await r.json()).id;
}
// ---- Importados → Drive/10_CLIPS_IMPORTADOS (nunca sobrescribe; no sube dos veces el mismo nombre+tamaño) ----
async function importFolderId(){
  const root = st.folderIds[''] || await dFindFolder(S.root);
  if(!root) throw new Error('No encuentro la carpeta '+S.root+' en tu Drive.');
  st.folderIds[''] = root;
  if(!st.folderIds['10_CLIPS_IMPORTADOS']) st.folderIds['10_CLIPS_IMPORTADOS'] = await dEnsureFolder('10_CLIPS_IMPORTADOS', root);
  return st.folderIds['10_CLIPS_IMPORTADOS'];
}
function freeName(name, taken){ if(!taken.has(name)) return name; const m = name.match(/^(.*?)(\.[^.]+)?$/); let i=2; while(taken.has(m[1]+'_v'+i+(m[2]||''))) i++; return m[1]+'_v'+i+(m[2]||''); }
async function uploadImported(item){
  if(item.did) return item.did;
  const folder = await importFolderId();
  const existing = await dList("'"+folder+"' in parents and trashed=false");
  const same = existing.find(f=>f.name===item.name && +f.size===item.size);
  if(same){ item.did = same.id; return same.id; }   // ya estaba subido: no se duplica
  const name = freeName(item.name, new Set(existing.map(f=>f.name)));
  const r = await dUploadTo(item.file, name, folder); item.did = r.id; item.driveName = name; return r.id;
}
$('btnUploadLocalClips').onclick = async () => {
  const b=$('btnUploadLocalClips'); b.disabled=true;
  try{
    const list = st.lib.filter(x=>x.src==='local' && isVideo(x.name));
    if(!list.length) throw new Error('Primero añade vídeos desde el ordenador.');
    let up=0, skip=0;
    for(const f of list){ const had = !!f.did; await uploadImported(f); had ? skip++ : up++; }
    toast(up+' clip(s) subidos a 10_CLIPS_IMPORTADOS'+(skip?' · '+skip+' ya estaban':'')+'. Revisa y clasifica los de nuestro mapa con 🗂.', 7000);
  }catch(e){ toast('Error subiendo clips: '+e.message, 8000); }
  b.disabled=false;
};
// Clasificación EXPLÍCITA a 07_CLIPS_NUESTRO_MAPA/Gameplay: copia con nombre etiquetado (el original no se mueve ni se borra)
$('btnClassify').onclick = async () => {
  const it = previewItem; if(!it) return toast('Abre primero un clip con «Ver».');
  if(!isVideo(it.name)) return toast('Solo vídeos.');
  if(/^(05_VIDEOS_EJEMPLO|09_NUESTROS_SHORTS_HECHOS)/.test(it.folder) || /^(EJEMPLO|REF|NUESTRO)__/.test(it.name)) return toast('Ese clip es una referencia o un Short ya hecho: no puede ser prueba de nuestro mapa.', 7000);
  const label = $('classLabel').value, skin = ($('classSkin').value||'').trim().toUpperCase().replace(/\s+/g,'_');
  if(label==='skin_aparece' && !/^[A-Z0-9_]+$/.test(skin)) return toast('Escribe el nombre de la skin (ej. LUFFY).');
  if(!confirm('¿Confirmas que «'+it.name+'» está grabado en NUESTRA isla ('+S.code+') y muestra: '+$('classLabel').selectedOptions[0].text+(label==='skin_aparece'?' ('+skin+')':'')+'?')) return;
  const b=$('btnClassify'); b.disabled=true; $('classInfo').textContent='Clasificando…';
  try{
    const src = it.src==='local' ? await uploadImported(it) : it.did;
    const root = st.folderIds[''] || await dFindFolder(S.root); if(!root) throw new Error('No encuentro '+S.root);
    const f07 = st.folderIds['07_CLIPS_NUESTRO_MAPA'] || await dEnsureFolder('07_CLIPS_NUESTRO_MAPA', root);
    const dest = st.folderIds['07_CLIPS_NUESTRO_MAPA/Gameplay'] || await dEnsureFolder('Gameplay', f07);
    const ext = (it.name.match(/\.[^.]+$/)||['.mp4'])[0];
    const prefix = label==='skin_aparece' ? 'MAPA__skin_aparece__'+skin+'__' : 'MAPA__'+label+'__';
    const taken = new Set([...st.lib.map(x=>x.name), ...(await dList("'"+dest+"' in parents and trashed=false")).map(f=>f.name)]);
    let n=1; while(taken.has(prefix+String(n).padStart(2,'0')+ext)) n++;
    const name = prefix+String(n).padStart(2,'0')+ext;
    const r = await gfetch(DQ+'/'+src+'/copy?supportsAllDrives=true&fields=id,name,size,createdTime', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name, parents:[dest], description:'Clasificado desde '+it.name+' ('+it.folder+') con PREMIAZO Studio'})});
    const j = await r.json();
    st.lib.push({id:'d_'+j.id, did:j.id, name:j.name, folder:'07_CLIPS_NUESTRO_MAPA/Gameplay', size:+j.size||it.size||0, created:Date.parse(j.createdTime||'')||Date.now(), src:'drive'});
    renderLib(); $('classInfo').textContent='✓ Copiado como '+j.name+' en 07_CLIPS_NUESTRO_MAPA/Gameplay.'; toast('Clasificado: '+j.name, 6000);
  }catch(e){ $('classInfo').textContent='Error: '+e.message; }
  b.disabled=false;
};
$('localFiles').onchange = e => {
  for(const f of e.target.files) st.lib.push({id:'l_'+f.name+'_'+f.size, name:f.name, folder:'(ordenador)', size:f.size, src:'local', file:f});
  renderLib(); e.target.value='';
};

// ---------------- Biblioteca UI ----------------
function renderLib(){
  const q = $('libSearch').value.trim().toUpperCase(), fsel = $('libFolder').value;
  const folders = [...new Set(st.lib.map(x=>x.folder))].sort();
  $('libFolder').innerHTML = '<option value="">Todas las carpetas</option>' + folders.map(f=>'<option'+(f===fsel?' selected':'')+'>'+esc(f)+'</option>').join('');
  const items = st.lib.filter(x => (!q || x.name.toUpperCase().includes(q)) && (!fsel || x.folder===fsel));
  $('libInfo').textContent = st.lib.length ? items.length+' de '+st.lib.length+' archivos' : 'Biblioteca vacía.';
  $('libGrid').innerHTML = items.slice(0,500).map(x => '<div class="item"><div class="nm">'+(isPreferred(x)?'⭐ ':'')+esc(x.name)+'</div><div class="fd">'+esc(x.folder)+(x.size?' · '+(x.size/1048576).toFixed(1)+' MB':'')+'</div><div class="acts">'+(isVideo(x.name)?'<button class="ghost" data-v="'+esc(x.id)+'">Ver</button><button data-a="'+esc(x.id)+'">＋</button><button class="ghost" data-star="'+esc(x.id)+'" title="'+(isPreferred(x)?'Quitar prioridad':'Marcar clip favorito')+'">'+(isPreferred(x)?'⭐':'☆')+'</button>':'')+'</div></div>').join('');
  const skins = [...new Set(st.lib.filter(x=>x.folder.startsWith('02_SKINS')||x.folder.startsWith('03_')).map(x=>skinOf(x.name)))].sort();
  $('skinlist').innerHTML = skins.map(s=>'<option value="'+esc(s)+'">').join('');
  const mus = st.lib.filter(x=>isAudio(x.name) && x.folder.startsWith('06_'));
  $('libMusic').innerHTML = '<option value="">— ninguna —</option>' + mus.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
}
$('libSearch').oninput = renderLib; $('libFolder').onchange = renderLib;
let previewItem = null;
$('libGrid').addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return;
  const it = st.lib.find(x=>x.id===(b.dataset.v||b.dataset.a||b.dataset.star)); if(!it) return;
  if(b.dataset.star){ togglePreferred(it); return; }
  if(b.dataset.a){ addToBasket(it); return; }
  b.disabled = true; try{ const c = await dBlob(it); previewItem = it; $('previewVideo').src = c.url; $('previewName').textContent = it.name; $('previewBox').hidden=false; $('previewVideo').play().catch(()=>{}); }catch(err){ toast(err.message); } b.disabled=false;
});
$('btnMarkMachine').onclick = () => {
  if(!previewItem) return toast('Abre primero un clip con «Ver».');
  if(!ownMap(previewItem)) return toast('Para la caja fuerte marca un clip clasificado de nuestra isla en 07_CLIPS_NUESTRO_MAPA.',6000);
  const at = $('previewVideo').currentTime;
  machineMarks.push({id:previewItem.id, name:previewItem.name, t:Math.max(0, +(at-2).toFixed(2))});
  save('machineMarks', machineMarks); showMarks();
  toast('📍 Marcado '+previewItem.name+' a los '+at.toFixed(1)+' s. Ya lo usa el formato «Máquina → sale skin».', 5000);
};
$('btnUndoMark').onclick = () => { if(machineMarks.pop()){ save('machineMarks', machineMarks); showMarks(); toast('Última marca borrada.'); } };
$('btnAddPreview').onclick = () => { if(previewItem) addToBasket(previewItem, +$('previewVideo').currentTime.toFixed(1)); };
function addToBasket(it, start=0){ st.basket.push({item:it, start, dur:0, frame:'auto'}); renderBasket(); toast('Añadido: '+it.name); if(!$('skin').value) $('skin').value = skinOf(it.name); }
function renderBasket(){
  $('basket').innerHTML = st.basket.map((b,i)=>'<li><span class="nm">'+(i===0?'🎣 ':i===st.basket.length-1&&i>0?'🏁 ':'')+esc(b.item.name)+'</span><input type="number" step="0.1" min="0" value="'+b.start+'" data-i="'+i+'" title="Segundo de inicio"><select data-f="'+i+'" title="Encuadre">'+[['auto','Auto'],['L','Izquierda'],['C','Centro'],['R','Derecha'],['full','Entero']].map(o=>'<option value="'+o[0]+'"'+(b.frame===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select><button class="ghost" data-up="'+i+'">↑</button><button class="ghost" data-del="'+i+'">✕</button></li>').join('') || '<li><span class="nm">Sin clips todavía</span></li>';
}
$('basket').addEventListener('input', e => { const i=e.target.dataset.i; if(i!==undefined) st.basket[i].start = +e.target.value||0; });
$('basket').addEventListener('change', e => { const f=e.target.dataset.f; if(f!==undefined) st.basket[f].frame = e.target.value; });
$('basket').addEventListener('click', e => {
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.del!==undefined) st.basket.splice(+b.dataset.del,1);
  if(b.dataset.up!==undefined && +b.dataset.up>0){ const i=+b.dataset.up; [st.basket[i-1],st.basket[i]]=[st.basket[i],st.basket[i-1]]; }
  renderBasket();
});

// Rellena el Short con clips de la skin: presentación (gancho), gameplay con la skin y taquilla (revelación)
// Biblioteca limpia: un solo archivo por nombre (el de la carpeta buena), sin las versiones «con_titulo» si existe la «sin_titulo»,
// y nada que no sea del mapa dentro de 07_CLIPS_NUESTRO_MAPA/Gameplay (copias puestas ahí por error)
function cleanLib(list){
  const names = new Set(list.map(x=>x.name));
  const bad = x => (/_con_titulo/i.test(x.name) && names.has(x.name.replace(/_con_titulo/i,'_sin_titulo'))) || (/07_CLIPS_NUESTRO_MAPA\/Gameplay/.test(x.folder) && !/^(MAPA|BR)__/.test(x.name));
  const seen = new Set(); return list.filter(x => { if(bad(x)) return false; const k = String(x.did || (x.folder+'|'+x.name)).toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true; });
}
// Los 447 archivos se muestran en Biblioteca; los exports/referencias quedan fuera del montaje automatico.
const editorialAllowed = x => !/^(05_VIDEOS_EJEMPLO|08_SHORTS_LISTOS|09_NUESTROS_SHORTS_HECHOS)/i.test(x.folder||'') && !/^(EJEMPLO|NUESTRO|REF)__/i.test(x.name||'') && !(/07_CLIPS_NUESTRO_MAPA\/Gameplay/i.test(x.folder||'') && !/^(MAPA|BR)__/.test(x.name||'')) && !autoExcluded(x);
// Clips fuera del montaje automático (moments.js → PZ_AUTO_EXCLUDE): siguen disponibles a mano
function autoExcluded(x){ const l = [...(window.PZ_AUTO_EXCLUDE||[]), ...(load('autoExclude', [])||[])]; return l.some(p=>String(x&&x.name||'').startsWith(p)); }
// Escenas revisadas (moments.js). Sin escenas = el clip entero cuenta como una sola escena.
const momentsOf = x => (x && (window.PZ_MOMENTS||{})[x.name]) || null;
// Gameplay de partidas (Battle Royale / otras islas): NUNCA cuenta como nuestro mapa; en pantalla lleva la etiqueta «BATTLE ROYALE»
const isBR = x => !!x && (/^BR__|__br_|_BR(_|\.)|gameplay_BR|victoria_magistral/i.test(x.name||'') || (/Gameplay_con_la_skin/.test(x.folder||'') && !/lobby|playa|baile/i.test(x.name||'')));
const vids = () => cleanLib(st.lib.filter(x => isVideo(x.name) && editorialAllowed(x)));
const media = () => cleanLib(st.lib.filter(x => (isVideo(x.name) || isImage(x.name)) && editorialAllowed(x)));
const recentClips = () => new Set(load('hist', []).slice(-8).flatMap(h=>h.clips||[]));
// baraja; si son clips de la biblioteca, los usados en los últimos Shorts van al final (para no repetir)
const newSince = () => Math.min(load('lastLote', 0) || Date.now(), Date.now() - 3*864e5);
const isNew = x => !!(x && x.created && x.created > newSince());
// baraja: primero lo NUEVO (subido desde el último lote o en los últimos 3 días); al final lo usado en los últimos Shorts
// Preferencias guardadas en el navegador (por archivo Drive). No se modifican archivos en Drive.
const preferredClipKeys = load('preferredClipKeys', []);
const clipKey = x => String(x.did || (x.folder+'|'+x.name)).toLowerCase();
const isPreferred = x => !!x && preferredClipKeys.includes(clipKey(x));
function togglePreferred(x){
  const k=clipKey(x), pos=preferredClipKeys.indexOf(k);
  if(pos>=0) preferredClipKeys.splice(pos,1); else preferredClipKeys.push(k);
  save('preferredClipKeys',preferredClipKeys); renderLib();
  toast((pos>=0?'Quitado de favoritos: ':'⭐ Clip prioritario: ')+x.name);
}
function usageCount(x){
  const k=clipKey(x), h=load('hist', []).slice(-45); let count=0;
  for(const entry of h){
    if((entry.clipKeys||[]).includes(k) || (!(entry.clipKeys||[]).length && (entry.clips||[]).includes(x.name))) count++;
  }
  return count;
}
// Preferencia manual > repetición reciente > novedad > variación pequeña. Nunca azar puro.
const shuffle = a => { const ns=newSince(); return a.map(x=>({x, score:(isPreferred(x)?-8:0) + usageCount(x)*2.5 + (x && x.created>ns?-0.5:0) })).sort((p,q)=>p.score-q.score).map(p=>p.x); };
// Ranking comun a toda la biblioteca. Sin reconocimiento visual: usa la taxonomia de Drive.
const ROLE = {
  intro:/inicio|taquilla|lobby|cuerpo|estilo|pose|presentacion/i,
  action:/gameplay|camino|pasillo|hacia_la_caja|maquina|registradora/i,
  reveal:/final|recompensa|adquirid|reveal|objetos|mision_completada|tesoro/i,
  hook:/tweet|hypex|noticia|golden.week|captura/i,
  map:/^MAPA__gameplay|^MAPA__caja_fuerte|^MAPA__registradora/i
};
function scoreClip(x, role='', subject=''){
  const n=x.name||'', f=x.folder||'', t=n+' '+f;
  if(!editorialAllowed(x)) return -1e6;
  let score=(isPreferred(x)?90:0) - usageCount(x)*12;
  // La coincidencia exacta de skin o tema es mas importante que la novedad.
  const normalized = v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]+/g,'_');
  const sn=normalized(subject), nn=normalized(n);
  if(sn && (nn.startsWith(sn+'__') || nn.startsWith(sn+'_'))) score+=80;
  else if(sn && nn.includes(sn)) score+=25;
  else if(sn && role!=='map' && role!=='hook') score-=70;
  if(ROLE[role]?.test(n)) score+=35;
  if(role==='intro' && /__inicio|__taquilla/i.test(n)) score+=16;
  if(role==='reveal' && /__recompensa_recortada|__final|__recompensa_objetos/i.test(n)) score+=19;
  if(role==='reveal' && /Recompensa_completa/i.test(f)) score+=32;
  if(role==='hook' && /tweet|noticia|hypex/i.test(n)) score+=12;
  if(role==='map' && ownMap(x)) score+=45;
  if(/horizontal_original|__recompensa_con_titulo/i.test(n)) score-=20;
  if(role==='map' && momentsOf(x)) score += 4 + Math.min(14, momentsOf(x).filter(m=>m.tag!=='aburrido').reduce((s,m)=>s+Math.min(m.e,x.dur||m.e)-m.s,0)) - 4*momentsOf(x).filter(m=>m.tag==='aburrido').length;   // escenas revisadas: premia el metraje útil
  if(/pantalla_reclamar|aparece_en_partida/i.test(n) && /01_TOKEN/i.test(f)) score-=8;
  if(x.size && x.size>50*1024*1024) score-=6;
  if(x.created>newSince()) score+=5;
  return score;
}
function pickRanked(pool,role='',subject='',count=1,used=new Set()){
  return pool.filter(x=>x && !used.has(clipKey(x)))
    .map(x=>({x,v:scoreClip(x,role,subject)})).filter(o=>o.v>-1e5)
    .sort((a,b)=>b.v-a.v || clipKey(a.x).localeCompare(clipKey(b.x)))
    .slice(0,count).map(o=>{used.add(clipKey(o.x));return o.x});
}
function coherentSkinSequence(skin,nIntro=1,nGame=1,nReveal=1){
  const pool=vids().filter(x=>/^02_SKINS\//.test(x.folder||'') && skinOf(x.name)===skin && !/__pico|^PICO_|PAVOS/i.test(x.name));
  const used=new Set();
  const intro=pickRanked(pool.filter(x=>/Cuando_sale_inicio_y_final|__inicio|__taquilla|__cuerpo|__estilo/i.test(x.folder+'/'+x.name)),'intro',skin,nIntro,used);
  const game=pickRanked(pool.filter(x=>/Gameplay_con_la_skin|__gameplay/i.test(x.folder+'/'+x.name)),'action',skin,nGame,used);
  const reveal=pickRanked(pool.filter(x=>/Recompensa_completa|__final|__recompensa|mision_completada/i.test(x.folder+'/'+x.name)),'reveal',skin,nReveal,used);
  if(!intro.length) intro.push(...pickRanked(pool,'intro',skin,1,used));
  if(!reveal.length) reveal.push(...pickRanked(pool,'reveal',skin,1,used));
  return {intro,game,reveal};
}
function skinClips(skin,nIntro=2,nGame=2,nReveal=1){ return coherentSkinSequence(skin,nIntro,nGame,nReveal); }
// Momentos de caja fuerte / máquina marcados a mano en clips largos de gameplay (se guardan en este navegador)
const machineMarks = load('machineMarks', []);
// ---- Clips PROPIOS de nuestra isla (v4) ----
// Solo cuenta como «nuestro mapa» lo que está en 07_CLIPS_NUESTRO_MAPA y empieza por MAPA__ (nunca ejemplos, tuits ni Shorts hechos).
// Nombres que reconoce (ver GUIA_CLIPS.md): MAPA__nodo_xp__01 · MAPA__caja_fuerte__01 · MAPA__registradora__01 ·
// MAPA__skin_aparece__<SKIN>__01 · MAPA__token_reveal__01 (o TOKEN__mapa_token_reveal_01 en 01_TOKEN).
const NOT_OWN = /^(EJEMPLO|REF|NUESTRO|NOTICIA|REACCION)__|_(externo|youtube|ref)(_|\.|$)/i;
const ownMap = x => !!x && /^07_CLIPS_NUESTRO_MAPA/.test(x.folder||'') && /^MAPA__/.test(x.name) && !NOT_OWN.test(x.name);
const xpNodeClips = () => vids().filter(x=>ownMap(x) && /^MAPA__nodo_xp__/i.test(x.name)); // maquina_xp sin confirmar NO equivale a nodo XP
const vaultClips = () => vids().filter(x=>ownMap(x) && (/^MAPA__caja_fuerte__(?:\d+)/i.test(x.name) || /^MAPA__(registradora|caja_abierta|boton)__/.test(x.name)));
// Llegada, maquina roja y senales XP no acreditan automaticamente apertura ni entrega.
const approachClips = () => vids().filter(x=>ownMap(x) && /gameplay_(?:07|08|09|11)_|caja_fuerte_01\./i.test(x.name));
const tokenRevealClips = () => vids().filter(x=>(ownMap(x) && /^MAPA__token_reveal__/i.test(x.name)) || (/^01_TOKEN/.test(x.folder||'') && /^TOKEN__mapa_token_reveal_/i.test(x.name)));
const skinInMapClips = skin => vids().filter(x=>ownMap(x) && /^MAPA__skin_aparece__/i.test(x.name) && (x.name.split('__')[2]||'').toUpperCase()===String(skin||'').toUpperCase());
const isOwnMapItem = x => ownMap(x) || tokenRevealClips().includes(x);
// Caja fuerte / registradora: archivos etiquetados + momentos marcados a mano con 📍 (solo si el clip marcado es de nuestra isla)
const machineSources = () => {
  const files = vaultClips().map(it=>({item:it, start:0.3}));
  const marked = machineMarks.map(m=>({item: st.lib.find(x=>x.id===m.id) || st.lib.find(x=>x.name===m.name), start:m.t})).filter(m=>m.item && ownMap(m.item));
  return [...files, ...marked];
};
// Token demostrado = clip de la caja fuerte/registradora + clip real del token en NUESTRO mapa. Si falta uno, no hay token.
function tokenEvidence(){
  const vault = shuffle(machineSources())[0], reveal = shuffle(tokenRevealClips())[0];
  return {ok: !!(vault && reveal), vault, reveal};
}
// Skins en el mapa: alterna nodo de XP ↔ caja fuerte/registradora (si solo hay uno, usa ese). Nunca para el token.
function pickRewardPath(advance){
  const node = xpNodeClips().map(it=>({item:it, start:0.3})), vault = machineSources();
  const n = load('skinRewardRotation', 0);
  const order = n%2===0 ? [['nodo_xp',node],['caja',vault]] : [['caja',vault],['nodo_xp',node]];
  const hit = order.find(([,l])=>l.length); if(!hit) return null;
  if(advance) save('skinRewardRotation', n+1);
  return {kind:hit[0], src:shuffle(hit[1])[0]};
}
// Biblioteca editorial: todos los vídeos/capturas sobre el tema pueden servir de GANCHO.
// La apariencia de un tuit no acredita autoría; la comprobación de hechos es independiente.
// Detecta automáticamente los tuits, capturas y vídeos que YA tienes en Drive,
// independientemente de la carpeta. No hace falta renombrarlos ni clasificarlos.
const tweetMedia = x => /tweet|twitter|hypex|epicgames|epic_games|captura|screenshot|golden[_ .-]?week|noticia/i.test((x.name||'')+' '+(x.folder||''));
const tokenMedia = x => /token|pirat|golden[_ .-]?week|pirate.shop|gold.skin/i.test((x.name||'')+' '+(x.folder||''));
function newsScore(x, topic){
  const n=(x.name||'').toLowerCase(), f=(x.folder||'').toLowerCase();
  let score=isPreferred(x)?100:0;
  score-=usageCount(x)*3;
  if(tweetMedia(x)) score+=8;
  if(/tweet|hypex/.test(n)) score+=9;
  if(/golden[_ .-]?week/.test(n)) score+=topic==='token'?12:4;
  if(/token|pirat/.test(n)) score+=topic==='token'?10:2;
  if(/noticia/.test(n)) score+=4;
  if(/captura|screenshot/.test(n)) score+=3;
  if(/eliminado/.test(n)) score+=3; // título del archivo no implica que la afirmación sea real
  if(/con_fondo/.test(n)) score+=1;
  if(/05_videos_ejemplo|09_nuestros_shorts_hechos/.test(f)) score-=8;
  if(/08_shorts_listos/.test(f)) score-=99;
  if(recentClips().has(x.name)) score-=7;
  return score;
}
function hookMedia(topic, skin){
  const subject = topic==='token' ? /token|pirat|golden[_ .-]?week/i :
    topic==='pavos' ? /pavos|v.bucks|vbucks/i :
    topic==='skin' ? (skin ? new RegExp(skin.split('_')[0].replace(/[^a-zA-Z0-9]/g,''),'i') : /skin|golden[_ .-]?week/i) : /./;
  const pool=media().filter(x=> !/^08_SHORTS_LISTOS|^09_NUESTROS_SHORTS_HECHOS/i.test(x.folder||'') &&
    (tweetMedia(x) || /^(GLITCH|BUG|NOTICIA|TOKEN__|SCREENSHOT|PAVOS__)/i.test(x.name) ||
    /^(01_TOKEN|02_SKINS|04_PORTADAS|10_CLIPS_IMPORTADOS)/i.test(x.folder||'')));
  const relevant=pool.filter(x=>subject.test((x.name||'')+' '+(x.folder||'')));
  const chosen = relevant.length?relevant:pool;
  // Prioridad al material informativo específico; rotación entre los de puntuación similar.
  return chosen.map(x=>({x,score:newsScore(x,topic)+scoreClip(x,'hook',topic)*0.15}))
    .sort((a,b)=>b.score-a.score).map(v=>v.x);
}
const ownGameplay = () => vids().filter(x=>ownMap(x) && /^MAPA__gameplay/.test(x.name));
const brPool = () => vids().filter(x=>isBR(x) && !ownMap(x) && !/^(05_VIDEOS_EJEMPLO|09_NUESTROS)/.test(x.folder||''));
// BR de ESA skin si lo hay; si no (y se permite), BR genérico (coche volando, cofres, victoria…). Nunca de otro creador.
function brClips(skin, n=1, generic=true){
  const own = skin ? brPool().filter(x=>skinOf(x.name)===skin) : [];
  const pool = own.length ? own : (generic ? brPool().filter(x=>!skin || !/^[A-Z_]+__gameplay_BR/.test(x.name) || skinOf(x.name)===skin) : []);
  return pickRanked(pool,'action',own.length?skin:'',n);
}
// mete n clips de BR justo después del gancho
const withBR = (clips, n=1, skin='') => { const br = brClips(skin,n).filter(x=>!clips.some(c=>c.item===x)).map(x=>({item:x, start:0.3, dur:0, frame:'auto'})); return clips.length ? [clips[0], ...br, ...clips.slice(1)] : br; };
// Complementos editoriales de la biblioteca; NO son demostraciones de premios en nuestra isla.
const exampleClip = x => /^(05_VIDEOS_EJEMPLO|09_NUESTROS_SHORTS_HECHOS)/.test(x.folder||'') || /^(EJEMPLO|REF)__/.test(x.name);
const supportClips = (re, count=2) => shuffle(vids().filter(x=>!ownMap(x) && !exampleClip(x) && re.test(x.folder+'/'+x.name))).slice(0,count);
const referenceClips = (re, count=1) => shuffle(vids().filter(x=>exampleClip(x) && re.test(x.folder+'/'+x.name))).slice(0,count);
const topicClips = (topic, count=2) => {
  const re = topic==='token' ? /token|pirat|01_TOKEN/i : topic==='pavos' ? /pavos|v.bucks|vbucks/i : /skin|02_SKINS/i;
  return [...supportClips(re,count), ...referenceClips(re,1)].slice(0,count);
};
// Evita poner el mismo archivo dos veces, pero permite que un mismo clip se reutilice en Shorts diferentes.
const uniqueBasket = xs => xs.filter((x,i,a)=>x && x.item && a.findIndex(y=>y && y.item && (y.item.id===x.item.id))===i);
const filler = (xs, count=2, thematic=[]) => {
  const base=uniqueBasket(xs); const used=new Set(base.map(b=>clipKey(b.item)));
  // Solo mismo tema y gameplay propio, nunca un Short de otro creador.
  const pool=[...thematic.filter(x=>editorialAllowed(x)),...pickRanked(ownGameplay(),'map','',5)];
  for(const item of pool){ if(base.length>=count) break; if(item && !used.has(clipKey(item))){used.add(clipKey(item));base.push({item,start:0.2,dur:0,frame:'auto'});} }
  return base;
};
const hasMachineClip = () => machineSources().length > 0;
function showMarks(){ const n = machineMarks.length; $('markInfo').textContent = n ? n+' momento'+(n>1?'s':'')+' de caja fuerte marcado'+(n>1?'s':'')+': '+machineMarks.slice(-3).map(m=>m.name.replace(/\.\w+$/,'')+' @'+(m.t+2).toFixed(1)+'s').join(' · ') : 'Pon el vídeo justo cuando sale la X y pulsa 📍. La app usará los 2 s de antes (cuando te acercas).'; }
const skinsWith = re => [...new Set(vids().filter(x=>re.test(x.folder+'/'+x.name)).map(x=>skinOf(x.name)))];
// Clips para cada tipo de Short (devuelve la lista de clips y la skin usada)
let preferReward = null;
function clipsFor(cat, skin){
  const B = it => ({item:it, start:+(0.2+Math.random()*1.2).toFixed(2), dur:0, frame:'auto'});
  if(cat==='FREE_TOKEN'){
    // Token SOLO con caja fuerte/registradora propia + clip real del token en nuestro mapa. Sin cofres de Battle Royale ni nodo XP.
    const ev = tokenEvidence();
    const pre = shuffle(ownGameplay().filter(x=>/sala_secreta/.test(x.name) && !/tesoro/.test(x.name)))[0];
    if(ev.ok) return {skin:'TOKEN', clips:filler([...hookMedia('token').filter(tweetMedia).slice(0,1).map(B), ...(pre?[B(pre)]:[]), {item:ev.vault.item,start:ev.vault.start,dur:0,frame:'auto'}, B(ev.reveal)],2), reward:'token'};
    // Sin la prueba del token: noticia/token de la biblioteca + caja fuerte propia si existe, sin afirmar resultado.
    const vault = shuffle(machineSources())[0];
    const hooks = [...hookMedia('token').filter(tweetMedia), ...hookMedia('token')].slice(0,1);
    const clips = uniqueBasket([...(hooks.length?hooks.map(B):topicClips('token',1).map(B)), ...(pre?[B(pre)]:[]), ...(vault?[{item:vault.item,start:vault.start,dur:0,frame:'auto'}]:[])]);
    return {skin:'TOKEN', clips:filler(withBR(clips,1),2,topicClips('token',2)), islandLast:!vault};
  }
  if(cat==='SKIN_PLAY'){
    // la skin (taquilla/estilo, nunca pantallas de recompensa) → partidas con la skin → al final: buscador + nuestra isla + código
    const sc = skinClips(skin, 1, 3, 0);
    const intro = sc.intro.filter(x=>!/recompensa|claim|restaurad/i.test(x.name));
    const clips = [...intro, ...sc.game].map(B);
    return {skin, clips, islandLast:true};
  }
  if(cat==='FORTNITE_NEWS'){
    // Noticia / tendencia (como rumor) → si hay pruebas del token en NUESTRO mapa: caja fuerte + token; si no, gameplay propio al final
    const news = pickRanked(hookMedia('token').filter(x=>tweetMedia(x) && tokenMedia(x)),'hook','',1);
    if(!news.length) return {skin:'',clips:filler(shuffle(ownGameplay()).slice(0,2).map(B),2),islandLast:true};
    const ev = tokenEvidence();
    if(ev.ok && /token|pirat/i.test(news[0].name)) return {skin:'TOKEN', clips:[{item:news[0], start:0, dur:0, frame:'C'}, {item:ev.vault.item, start:ev.vault.start, dur:0, frame:'auto'}, {item:ev.reveal, start:0.2, dur:0, frame:'auto'}], reward:'token'};
    const g = shuffle(ownGameplay())[0];
    return {skin:'', clips:filler(withBR([{item:news[0], start:0, dur:0, frame:isImage(news[0].name)?'C':'auto'}, ...(g?[B(g)]:[])],1),2), islandLast:true};
  }
  if(cat==='STORY_TOKEN'){
    // Historia (skin o lobby) → caja fuerte/registradora → token en NUESTRO mapa. Sin pruebas, no se hace.
    const ev = tokenEvidence();
    const story = skin ? [...skinClips(skin,1,1,0).game, ...skinClips(skin,1,0,0).intro.filter(x=>!/recompensa|claim/i.test(x.name))].slice(0,2) : [];
    const vault = ev.vault || shuffle(machineSources())[0];
    const tweet=hookMedia('token').filter(tweetMedia).slice(0,1);
    const clips = [...tweet.map(B), ...story.map(B), ...(vault?[{item:vault.item,start:vault.start,dur:0,frame:'auto'}]:[]), ...(ev.ok?[B(ev.reveal)]:topicClips('token',1).map(B))];
    return {skin, clips:filler(clips,2,topicClips('token',2)), reward:ev.ok?'token':null, islandLast:!ev.ok};
  }
  if(cat==='MAP_REWARD'){
    // Sala secreta con lógica: el MISMO personaje recorre el camino (XP, salida, pasillo) y al final se abre la caja / sale el tesoro.
    // Nunca termina en una «llegada» (llegar a la máquina o a la puerta sin que pase nada). Alterna Freddy ↔ chica de rojo.
    const g0 = ownGameplay().filter(x=>momentsOf(x)), has=(x,t)=>momentsOf(x).some(m=>m.tag===t), pays=x=>has(x,'caja_fuerte')||has(x,'tesoro');
    const chars = [...new Set(g0.filter(pays).map(charOf).filter(Boolean))], n = load('salaRot',0), ch = chars.length ? chars[n%chars.length] : '';
    save('salaRot', n+1);
    const g = g0.filter(x=>!ch || charOf(x)===ch), used = new Set();
    const opening = pickRanked(g.filter(pays),'reveal','',1,used);
    const op = opening[0], om = op ? momentsOf(op) : [], pi = om.findIndex(m=>PAYOFF.includes(m.tag));
    const fullRun = pi>0 && om.slice(0,pi).filter(m=>['salida','interior','pasillo'].includes(m.tag)).length>=2;   // la toma del premio ya enseña el recorrido
    const path = pickRanked(g.filter(x=>!used.has(clipKey(x)) && (fullRun ? has(x,'xp_premio')||has(x,'xp') : ['xp','salida','pasillo','interior'].some(t=>has(x,t)))),'action','',fullRun?1:2,used);
    const clips = [...path, ...opening].map(item=>({item, start:0, dur:0, frame:'auto'}));
    return {skin:'', clips, reward:'sala'};
  }
  if(cat==='MACHINE_SKIN'){
    // Skin en NUESTRO mapa: 1) interacción propia (nodo de XP o caja fuerte/registradora, alternando)  2) la skin apareciendo en la partida (clip propio)
    // Sin clip propio de la aparición NO se inventa (ni se usan pantallas de recompensa de otros mapas): el formato se salta.
    const appear = shuffle(skinInMapClips(skin));
    const path = pickRewardPath(false);
    const sClips = skin ? skinClips(skin,2,2,1) : {intro:[],game:[],reveal:[]};
    const fallback = shuffle([...sClips.intro,...sClips.game,...sClips.reveal])[0];
    // Hay dos posibilidades: clip de aparición VERIFICADA o vídeo editorial de la skin sin atribuirlo a la isla.
    const clips = [...(path?[{item:path.src.item,start:path.src.start,dur:0,frame:'auto'}]:[]), ...(appear.length?[B(appear[0])]:fallback?[B(fallback)]:[])];
    if(!clips.length) return {skin, clips:[]};
    if(path && appear.length) pickRewardPath(true);  // alternancia solo al elegir una recompensa realmente mostrada
    return {skin, clips:filler(clips,2,[...sClips.game,...sClips.intro]), reward:path && appear.length?path.kind:null, islandLast:!appear.length};
  }
  if(cat==='BR_SKINS'){
    // Varias skins jugando en Battle Royale, sin enseñar el mapa: una partida por skin (las de la lista de prioridad primero)
    const pool = brPool().filter(x=>/Gameplay_con_la_skin/.test(x.folder||'') && !/lobby|playa|baile|_Y_/i.test(x.name));
    const bySkin = {}; pool.forEach(x=>{ const k=skinOf(x.name); (bySkin[k]=bySkin[k]||[]).push(x); });
    const prioL = (window.__prio||[]).filter(k=>bySkin[k]); const ks = [...prioL, ...shuffle(Object.keys(bySkin)).filter(k=>!prioL.includes(k))].slice(0,5);
    const clips = ks.map(k=>pickRanked(bySkin[k],'action',k,1)[0]).filter(Boolean).map(x=>({item:x, start:0.3, dur:0, frame:'auto'}));
    if(clips.length<3) return {skin:'', clips:[]};
    return {skin:'', clips, islandLast:true, noMap:true};
  }
  if(cat==='MAP_DISCOVERY'){
    const g = pickRanked(ownGameplay(),'map','',3);
    return {skin:'', clips:g.map(B)};
  }
  if(cat==='STREAMER_REACTION'){
    const withR = skinsWith(/^03_REACCIONES\/Videos/);
    const rs = withR.includes(skin) ? skin : shuffle(withR)[0];
    const reac = vids().filter(x=>/^REACCION__/.test(x.name) && x.name.split('__')[1]===rs);
    const ini = pickRanked(reac.filter(x=>/inicio|sale/.test(x.name)),'intro',rs,1)[0] || pickRanked(reac,'intro',rs,1)[0], fin = pickRanked(reac.filter(x=>/final/.test(x.name) && x!==ini),'reveal',rs,1)[0];
    const sc = skinClips(rs, 1, 1, 0);
    return {skin:rs, clips:[...sc.intro, ini, ...sc.game, fin].filter(Boolean).map(B)};
  }
  if(cat==='FORTNITE_GLITCH'){
    // Bugs de Battle Royale (coche volando, etc.) → al final buscador + mapa + código
    const pool = hookMedia('any').slice(0,1), g = supportClips(/bug|glitch|br_|partida/i,2);
    return {skin:'', clips:filler([...pool,...g].map(B),2,g), islandLast:true};
  }
  if(cat==='SKIN_GLITCH' || cat==='TOKEN_GLITCH' || cat==='VBUCKS_GLITCH'){
    // Tuit / captura / noticia que YA está en Drive como gancho «¿REAL O FAKE?» → (si es de skin, la skin) → gameplay propio + código
    const topic = cat==='TOKEN_GLITCH' ? 'token' : cat==='VBUCKS_GLITCH' ? 'pavos' : 'skin';
    let hook = hookMedia(topic, skin).slice(0,1);
    if(!hook.length) hook = topicClips(topic,1);
    if(!hook.length && topic==='pavos') hook = shuffle(vids().filter(x=>/^(REACCION__)?PAVOS__/i.test(x.name))).slice(0,2);
    if(!hook.length) return {skin:'', clips:[]};
    const extra = topic==='skin' && skin ? skinClips(skin,1,0,0).intro.slice(0,1) : [];
    const ev = topic==='token' ? tokenEvidence() : {ok:false};
    if(ev.ok) return {skin:'TOKEN', clips:[...hook.map(x=>({item:x, start:0, dur:0, frame:'C'})), {item:ev.vault.item, start:ev.vault.start, dur:0, frame:'auto'}, {item:ev.reveal, start:0.2, dur:0, frame:'auto'}], reward:'token'};
    const g = shuffle(ownGameplay())[0];
    return {skin: topic==='skin' ? skin : '', clips:withBR([...hook.map(x=>({item:x, start:0, dur:0, frame: isImage(x.name)?'C':'auto'})), ...extra.map(B), ...(g?[B(g)]:[])], 1, topic==='skin'?skin:''), islandLast:true};
  }
  if(cat==='FREE_VBUCKS'){
    // Pavos: pantalla de pavos + reacción del streamer → gameplay propio + código (nunca se promete pavos reales)
    const pv = vids().filter(x=>/pavos|v.bucks|vbucks/i.test(x.folder+'/'+x.name));
    const ini = shuffle(pv.filter(x=>/inicio|sale|pantalla/i.test(x.name))).slice(0,2), fin = shuffle(pv.filter(x=>/final|reaccion/i.test(x.name) && !ini.includes(x)))[0];
    const clips = [...ini,fin].filter(Boolean);
    return {skin:'PAVOS', clips:filler(withBR(clips.map(B),1),2,pv), islandLast:true};
  }
  if(cat==='PICKAXE_ITEM'){
    // Pico / objeto: SOLO clips de picos (nunca la skin). Mismo dueño primero, luego otros picos para completar.
    const all = vids().filter(x=>/__pico|^PICO_/i.test(x.name) && /^02_SKINS/.test(x.folder) && !/reaccion/i.test(x.name));
    const mine = shuffle(all.filter(x=>skinOf(x.name)===skin)), rest = shuffle(all.filter(x=>skinOf(x.name)!==skin));
    return {skin, clips:[...mine, ...rest].filter((x,i,arr)=>arr.findIndex(y=>y.name===x.name)===i).slice(0,3).map(B)};
  }
  if(cat==='SKIN_BUNDLE' || cat==='TOP_COMPARISON'){
    let out = [];
    if(cat==='TOP_COMPARISON') out = shuffle(vids().filter(x=>/Comparaciones/.test(x.folder))).slice(0,1);
    const others = shuffle(skinsWith(/02_SKINS\/(Cuando_sale|Gameplay_con)/).filter(k=>!k.includes('_Y_') && !/^(PAVOS|PICO|TOKEN|MAPA|SKIN_\d)/.test(k))).slice(0, 4-out.length);   // solo skins con nombre (sin pavos ni picos)
    others.forEach(k=>{ const c = skinClips(k,1,0,0).intro.find(x=>!/recompensa|claim|__pico|pavos/i.test(x.name)); if(c) out.push(c); });
    return {skin:'', clips:withBR(out.map(B),1)};
  }
  const sc = skinClips(skin,2,3,1); // FREE_SKIN y el resto: presentación → partidas con la skin (BR) → recompensa
  return {skin, clips:[...sc.intro, ...sc.game, ...sc.reveal].map(B)};
}
$('btnAutoClips').onclick = () => {
  const skin = ($('skin').value||'').trim().toUpperCase().replace(/\s+/g,'_');
  if(!st.lib.length) return toast('Carga primero la Biblioteca.');
  const r = clipsFor($('cat').value, skin);
  if(!r.clips.length && $('cat').value==='MACHINE_SKIN') return toast('No hay clips de esa skin ni del mapa. Importa vídeos a Biblioteca.', 6000);
  if(!r.clips.length && /TOKEN/.test($('cat').value)) return toast('No encuentro clips sobre el token en la biblioteca.',6000);
  if(!r.clips.length) return toast('No encuentro clips para esto en la biblioteca.');
  st.basket = r.noMap ? r.clips : filler(r.clips,2); st.reward = r.reward || null; st.islandLast = !!r.islandLast; st.noMap = !!r.noMap; if(r.skin && r.skin!=='TOKEN') $('skin').value = r.skin; renderBasket(); makeScript(false);
  toast(r.clips.length+' clips añadidos.');
};

// ---------------- Categorías y guion ----------------
const CATS = window.PZ_CATS;
const prominent=['MAP_REWARD','FREE_TOKEN','FREE_SKIN','MACHINE_SKIN','MAP_DISCOVERY','FORTNITE_NEWS'];
$('cat').innerHTML = '<optgroup label="⭐ PRINCIPALES: atraen jugadores">'+prominent.map(k=>'<option value="'+k+'">'+esc(CATS[k].label)+'</option>').join('')+'</optgroup>'+
  '<optgroup label="🎬 MÁS FORMATOS">'+Object.entries(CATS).filter(([k])=>!prominent.includes(k)).map(([k,v])=>'<option value="'+k+'">'+esc(v.label)+'</option>').join('')+'</optgroup>';
const hist = load('hist', []);
function checkCat(){ const used = hist.filter(h=>h.date===today() && h.lang===$('lang').value).map(h=>h.cat); $('catWarn').textContent = used.includes($('cat').value) ? '⚠️ Ya hiciste hoy un Short de esta categoría en este idioma.' : (used.length? 'Hoy ya: '+used.map(c=>(CATS[c]||{label:c}).label).join(', '):''); }
$('cat').onchange = checkCat; $('lang').onchange = checkCat; checkCat();
$('btnSugerir').onclick = () => {
  const usedToday = hist.filter(h=>h.date===today()).map(h=>h.skin);
  const prio = ['LOBO_MUERTE','GATO_CON_BOTAS','TRAVIS_SCOTT','RENEGADA','LUFFY','ALASTOR','CHARLIE','FREDDY_FNAF','CRASH','SILVER','SORA','KIRIKO','GOKU_BLACK','ACE'];
  const avail = new Set(st.lib.map(x=>skinOf(x.name)));
  const pick = prio.find(s => !usedToday.includes(s) && (avail.size===0 || avail.has(s))) || prio[0];
  $('skin').value = pick; $('libSearch').value = pick.split('_')[0]; renderLib(); toast('Sugerida: '+pick+'. Mira la Biblioteca para añadir sus clips.');
};
function fill(t){ const skin = ($('skin').value||'').replace(/_/g,' ').trim() || 'esta skin'; return t.replace(/\{SKIN\}/g, skin).replace(/\{CODE\}/g, S.code).replace(/\{MAP\}/g, S.map); }
// La voz no lee el código (son 12 cifras y tarda ~4 s): lo dice «en pantalla», que es donde está siempre
function voiceNoCode(v){
  return v.replace(/\bCódigo \{CODE\}/g, 'Código en pantalla').replace(/\bcódigo \{CODE\}/g, 'código de la pantalla').replace(/\b([Cc])ode \{CODE\}/g, (m,c)=> (c==='C'?'The code':'the code')+' on screen')
          .replace(/\{CODE\}/g, 'el código de la pantalla').replace(/Enter the code on screen/g,'Enter the code on screen').replace(/enter the code on screen/g,'enter the code on screen');
}
// Una plantilla que habla de una recompensa (token, nodo XP, caja) solo vale si los clips del Short la muestran de verdad
function tplOk(t){ return t.needs.every(id=>verified(id) || (id==='token_pirata_en_mapa' && st.reward==='token' && tokenEvidence().ok) || (id==='xp_en_mapa' && st.reward==='nodo_xp' && xpNodeClips().length>0)) && (!t.reward || t.reward===st.reward); }
function inferReward(basket){
  const items = basket.map(b=>b.item), names = items.map(x=>x.name);
  const vault = items.some(x=>vaultClips().includes(x)) || basket.some(b=>machineMarks.some(m=>(m.id===b.item.id||m.name===b.item.name) && ownMap(b.item)));
  if(vault && items.some(x=>tokenRevealClips().includes(x))) return 'token';
  if(items.some(x=>xpNodeClips().includes(x)) && items.some(x=>/^MAPA__skin_aparece__/i.test(x.name))) return 'nodo_xp';
  if(vault && items.some(x=>/^MAPA__skin_aparece__/i.test(x.name))) return 'caja';
  if(names.some(n=>/sala_secreta/.test(n))) return 'sala';
  return null;
}
// Una historia por Short. El primer material informativo elegido determina el asunto de
// la noticia; el mismo grupo + índice de plantilla se reutiliza para voz, título,
// portada y textos multilingües. No modifica la selección ni las reglas de recompensas.
function storySignature(){
  return JSON.stringify([$('cat').value,$('lang').value,$('skin').value,st.reward,
    st.basket.map(b=>clipKey(b.item))]);
}
function storyGroup(){
  const cat=$('cat').value;
  const special=['FORTNITE_NEWS','FREE_TOKEN','TOKEN_GLITCH','STORY_TOKEN'].includes(cat);
  if(!special) return 'normal';
  // La PRIMERA noticia de los clips marca el asunto, no cualquier archivo suelto.
  const hook=st.basket.find(b=>tweetMedia(b.item))?.item;
  const n=hook?.name||'';
  if(/golden[_. -]?week/i.test(n)) return 'golden';
  if(/tweet_token_eliminado|token.*eliminado/i.test(n)) return 'tokenTweet';
  return 'normal';
}
function storyTemplates(lang,group,cat){
  if(group==='golden') return window.PZ_NEWS_TEMPLATES?.[lang]||[];
  if(group==='tokenTweet') return window.PZ_TWEET_TOKEN_TEMPLATES?.[lang]||[];
  return ((window.PZ_TEMPLATES[lang]||{})[cat]||[]).filter(tplOk);
}
function storyCoverClip(){
  const b=st.basket; if(!b.length) return null;
  const cat=$('cat').value, skin=($('skin').value||'').toUpperCase();
  const sameSkin=x=>skin && (x.item.name||'').toUpperCase().startsWith(skin+'__');
  let selected;
  if(st.story?.group==='golden' || st.story?.group==='tokenTweet' || cat==='FORTNITE_NEWS' || /_GLITCH$/.test(cat)){
    selected=b.find(x=>tweetMedia(x.item)) || b[0];
  }else if(/TOKEN/.test(cat)){
    selected=b.find(x=>/token_reveal|token.*(?:aparece|reveal|you_found)/i.test(x.item.name)) ||
      b.find(x=>tweetMedia(x.item)) || b.find(x=>/caja_fuerte|registradora/i.test(x.item.name)) || b[0];
  }else if(/SKIN|PICKAXE/.test(cat)){
    selected=b.find(x=>sameSkin(x) && /recompensa|final|aparece|taquilla/i.test(x.item.name)) ||
      b.find(x=>sameSkin(x)) || b.find(x=>/02_SKINS/i.test(x.item.folder||'')) || b[0];
  }else if(cat==='MAP_REWARD'){
    selected=b.find(x=>/gameplay_10_|caja_fuerte__/i.test(x.item.name)) || b[b.length-1];
  }else selected=b[0];
  return selected;
}
function ensureStory(){
  if(!st.story || st.story.signature!==storySignature() || !$('voiceText').value.trim()){
    st.voice=null; st.words=[];
    st.tplIdx=0; makeScript(false);
    if(!st.story || st.story.signature!==storySignature()) throw new Error('No hay guion coherente para estos clips.');
  }
}
function makeScript(next){
  const lang=$('lang').value, cat=$('cat').value;
  if(!st.reward && st.basket.length) st.reward = inferReward(st.basket);
  const group=storyGroup();
  const ok=storyTemplates(lang,group,cat);
  if(!ok.length){ st.story=null; $('factsNote').textContent='No hay una plantilla aplicable a los clips seleccionados. Añade clips o revisa los hechos comprobados.'; $('factsNote').className='hint bad'; return; }
  if(next) st.tplIdx++;
  else if(st.autoPick){ const used = load('hist', []).filter(h=>h.cat===cat).slice(-4).map(h=>h.tpl); const off = Math.floor(Math.random()*ok.length);
    for(let k=0;k<ok.length;k++){ const c=(off+k)%ok.length; if(!used.includes(ok[c].hook+'|'+ok[c].title)){ st.tplIdx=c; break; } } }
  const index=((st.tplIdx%ok.length)+ok.length)%ok.length;
  const t=ok[index]; st.curTpl = t.hook+'|'+t.title;
  st.story={group,index,cat,signature:storySignature()};
  st.cover=null; // No reutilizar la portada de una historia anterior.
  $('hook').value = fill(t.hook); $('voiceText').value = fill(voiceNoCode(t.voice)) + ({es:' ¡Suscríbete y sígueme en Fortnite!', en:' Subscribe and follow me in Fortnite!', pt:' Se inscreva e me siga no Fortnite!', fr:' Abonne-toi et suis-moi sur Fortnite !'}[lang]||''); $('screenTitle').value = fill(t.title); st.coverText = fill(t.cover); $('coverText').value = st.coverText; st.revealText = t.reveal ? fill(t.reveal) : ''; st.reveal2Text = t.reveal2 ? fill(t.reveal2).toUpperCase() : ''; st.midText = t.mid ? fill(t.mid) : ''; st.teaser = !!t.teaser; st.fixedTitle = !!t.fixed; st.bubble = !!t.bubble; st.montage = !!t.montage;
  $('factsNote').textContent = t.reward ? 'Recompensa respaldada por clips clasificados: '+t.reward :
    st.basket.some(b=>tweetMedia(b.item)) ? 'Gancho elegido automáticamente de tus tuits/capturas: '+st.basket.filter(b=>tweetMedia(b.item)).map(b=>b.item.name).slice(0,2).join(' · ') :
    'Montaje editorial: los clips de apoyo no prueban una recompensa dentro del mapa.'; $('factsNote').className='hint ok';
  st.voice=null; st.words=[]; $('voicePlayer').hidden=true;
}
$('btnGuion').onclick = () => makeScript(false); $('btnOtro').onclick = () => makeScript(true);

// ---------------- Audio ----------------
$('btnVoz').onclick = async () => {
  const b=$('btnVoz'); b.disabled=true; $('audioNote').textContent='Generando voz…'; $('audioNote').className='hint';
  try{
    const voice = $('lang').value==='en' ? S.voiceEn : S.voiceEs;
    const r = await ttsWithTimestamps($('voiceText').value.trim(), voice);
    st.voice = r.blob; st.words = r.words;
    $('voicePlayer').src = URL.createObjectURL(r.blob); $('voicePlayer').hidden=false;
    $('audioNote').textContent = 'Voz lista: '+r.words.length+' palabras, '+(r.words.length? r.words[r.words.length-1].e.toFixed(1):'0')+' s.'; $('audioNote').className='hint ok';
  }catch(e){ $('audioNote').textContent=e.message; $('audioNote').className='hint bad'; }
  b.disabled=false;
};
async function decode(ctx, blob){ return await ctx.decodeAudioData(await blob.arrayBuffer()); }
function fakeWords(text, start, dur){ // sin ElevenLabs: reparte las palabras a ritmo de lectura
  const ws = text.split(/\s+/).filter(Boolean); const step = Math.min(0.42, dur/Math.max(ws.length,1));
  return ws.map((w,i)=>({w, s:start+i*step, e:start+(i+1)*step}));
}

// ---------------- Montaje ----------------
const cv = $('cv'), cx = cv.getContext('2d');
const cxRef = { c: cx };
const small = document.createElement('canvas'); small.width=54; small.height=96; const sx = small.getContext('2d');
function loadStill(url){ return new Promise((res,rej)=>{ const im=new Image(); im.onload=()=>{ Object.assign(im, {videoWidth:im.naturalWidth, videoHeight:im.naturalHeight, duration:Infinity, currentTime:0, play(){ return Promise.resolve(); }, pause(){}, isStill:true}); res(im); }; im.onerror=()=>rej(new Error('No se pudo leer una imagen')); im.src=url; }); }
async function loadMedia(item){ const u = (await dBlob(item)).url; return isImage(item.name) ? loadStill(u) : loadVideo(u); }
// Las promesas de vídeo antes podían quedar esperando para siempre al cargar o buscar un fotograma.
function loadVideo(url){ return new Promise((res,rej)=>{
  const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.preload='auto';
  const timer=setTimeout(()=>finish(new Error('Tiempo agotado al decodificar vídeo (30 s)')),30000);
  function finish(err){clearTimeout(timer); v.onloadeddata=null; v.onerror=null; err?rej(err):res(v);}
  v.onloadeddata=()=>finish(); v.onerror=()=>finish(new Error('No se pudo decodificar el vídeo'));
  v.src=url; v.load();
}); }
function seek(v,t){ return new Promise((res,rej)=>{
  if(v.isStill || Math.abs(v.currentTime-t)<0.02) return res();
  const timer=setTimeout(()=>finish(new Error('Tiempo agotado al buscar fotograma (15 s)')),15000);
  function finish(err){clearTimeout(timer); v.onseeked=null; v.onerror=null; err?rej(err):res();}
  v.onseeked=()=>finish(); v.onerror=()=>finish(new Error('Error al buscar un fotograma'));
  try { v.currentTime=Math.max(0, Math.min(t, Number.isFinite(v.duration)&&v.duration>0 ? Math.max(0,v.duration-.05) : t)); }
  catch(e){finish(e);}
}); }
function frameX(name, mode){
  if(mode==='L') return 0.27; if(mode==='C') return 0.5; if(mode==='R') return 0.66;
  const n = name.toLowerCase();
  if(/estilo|pose|fantasma|edit/.test(n)) return 0.25;       // «Editar estilo»: skin a la izquierda
  if(/taquilla|locker|juntos|mochila|pico|companero/.test(n)) return 0.6; // taquilla: skin a la derecha del centro
  if(/gameplay|victoria|lobby/.test(n)) return 0.45;          // tercera persona
  return 0.5;
}
function drawVideo(v, fx=0.45, full=false, z=1){
  const vw=v.videoWidth, vh=v.videoHeight; if(!vw) return;
  // fondo: el mismo clip, muy ampliado y desenfocado (barato: se pinta pequeño y se escala)
  sx.drawImage(v, 0, 0, 54, 96); cx.imageSmoothingEnabled=true; cx.drawImage(small, 0, 0, W, H); cx.fillStyle='rgba(0,0,0,.45)'; cx.fillRect(0,0,W,H);
  // panel 3:4 centrado (en horizontales se encuadra un poco a la izquierda, donde suele ir el personaje)
  const PW=1080, PH=1440, PY=240, ar=PW/PH; let sw, sh, sxx, syy;
  if(full && vw/vh > 1.2){ const dh = PW*vh/vw*1.25, dw = PW*1.25; cx.drawImage(v, (PW-dw)/2, PY+(PH-dh)/2, dw, dh); return; }
  if(vw/vh > ar){ sh=vh; sw=vh*ar; sxx=Math.max(0,Math.min(vw-sw, vw*fx-sw/2)); syy=0; }
  else { sw=vw; sh=vw/ar; sxx=0; syy=(vh-sh)/2; }
  if(z>1){ const nw=sw/z, nh=sh/z; sxx+= (sw-nw)/2; syy+=(sh-nh)/2; sw=nw; sh=nh; }
  cx.drawImage(v, sxx, syy, sw, sh, 0, PY, PW, PH);
}
// Botón rojo «SUSCRÍBETE» con pulso en el cierre
// Cierre animado: un cursor pulsa «SUSCRIBIRSE» (pasa a «SUSCRITO» + campana que suena)
// y luego «SEGUIR» en Fortnite (pasa a «SIGUIENDO» + estrellas)
const END_TXT = {
  es:{capF:'¡SÍGUEME EN FORTNITE!', capL:'¡DALE A FAVORITO Y ME GUSTA!', sub:'SUSCRIBIRSE', subd:'SUSCRITO ✓', fol:'SEGUIR EN FORTNITE · PREMIAZO', fold:'SIGUIENDO A PREMIAZO ✓'},
  en:{capF:'FOLLOW ME IN FORTNITE!', capL:'FAVORITE AND LIKE IT!', sub:'SUBSCRIBE', subd:'SUBSCRIBED ✓', fol:'FOLLOW IN FORTNITE · PREMIAZO', fold:'FOLLOWING PREMIAZO ✓'},
  pt:{capF:'ME SIGA NO FORTNITE!', capL:'FAVORITE E CURTA!', sub:'INSCREVER-SE', subd:'INSCRITO ✓', fol:'SEGUIR NO FORTNITE · PREMIAZO', fold:'SEGUINDO PREMIAZO ✓'},
  fr:{capF:'SUIS-MOI SUR FORTNITE !', capL:'METS EN FAVORI ET LIKE !', sub:"S'ABONNER", subd:'ABONNÉ ✓', fol:'SUIVRE SUR FORTNITE · PREMIAZO', fold:'TU SUIS PREMIAZO ✓'} };
const ease = x => 1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
const pop = (u,a) => { const x=(u-a)/0.28; if(x<=0) return 0; if(x>=1) return 1; return 1+0.25*Math.sin(x*Math.PI)*(1-x)+ (ease(x)-1); };
function endButton(c, cy, w, h, sc, fill, stroke, label, txtCol, press){
  const s = sc*(press?0.92:1), W2=w*s, H2=h*s, x=540-W2/2, y=cy-H2/2;
  c.save(); c.fillStyle='rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(x+8, y+12, W2, H2, H2/2); c.fill();
  c.fillStyle=fill; c.beginPath(); c.roundRect(x, y, W2, H2, H2/2); c.fill(); c.lineWidth=8; c.strokeStyle=stroke; c.stroke(); c.restore();
  txt(label, 540, cy+2, Math.round(h*0.42*s), txtCol, {maxW:W2-70});
}
function drawBell(c, x, y, r, ang){
  c.save(); c.translate(x, y-r); c.rotate(ang); c.translate(0, r);
  c.fillStyle='#ffd400'; c.strokeStyle='#000'; c.lineWidth=7;
  c.beginPath(); c.moveTo(-r*0.8, r*0.45); c.quadraticCurveTo(-r*0.7, -r*0.9, 0, -r*0.95); c.quadraticCurveTo(r*0.7, -r*0.9, r*0.8, r*0.45); c.lineTo(r, r*0.7); c.lineTo(-r, r*0.7); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.arc(0, r*0.85, r*0.22, 0, Math.PI*2); c.fill(); c.stroke(); c.restore();
}
function drawCursor(c, x, y, press){
  const s = press ? 0.85 : 1; c.save(); c.translate(x, y); c.scale(s*1.5, s*1.5); c.rotate(-0.35);
  c.fillStyle='#fff'; c.strokeStyle='#000'; c.lineWidth=4; c.lineJoin='round';
  c.beginPath(); c.moveTo(0,0); c.lineTo(0,62); c.lineTo(15,48); c.lineTo(26,72); c.lineTo(37,67); c.lineTo(26,44); c.lineTo(46,44); c.closePath(); c.fill(); c.stroke(); c.restore();
  if(press){ c.save(); c.strokeStyle='rgba(255,255,255,.8)'; c.lineWidth=6; c.beginPath(); c.arc(x, y, 50, 0, Math.PI*2); c.stroke(); c.restore(); }
}
function drawSub(u, o={}){
  const c = cxRef.c, L = END_TXT[$('lang').value] || END_TXT.es, SC = o.sc||1;
  const Y1 = o.y||1265, Y2 = 1445, T1 = o.click||1.05, T2 = o.fn===false ? 99 : 2.05;           // clics en YouTube y en Fortnite
  const p1 = pop(u, 0.3)*SC, p2 = o.fn===false ? 0 : pop(u, 1.25);
  if(p1){ const done = u>=T1; endButton(c, Y1, 760, 150, p1, done?'#3a3a3a':'#ff1f1f', '#ffffff', done?L.subd:L.sub, '#ffffff', u>=T1 && u<T1+0.12);
    if(done){ const k = pop(u, T1); drawBell(c, 540+760/2*p1+40*SC, Y1-10, 52*k*SC, 0.45*Math.sin((u-T1)*22)*Math.exp(-(u-T1)*1.6)); } }
  if(p2){ const done = u>=T2; endButton(c, Y2, 980, 128, p2, done?'#ffd400':'#1b5fff', done?'#1b5fff':'#ffd400', done?L.fold:L.fol, '#ffffff', u>=T2 && u<T2+0.12);
    if(done){ const k=(u-T2)/0.7; if(k<1){ c.save(); for(let i=0;i<12;i++){ const a=i/12*Math.PI*2, d=120+380*ease(k);
      const x=540+Math.cos(a)*d, y=Y2+Math.sin(a)*d*0.45; c.globalAlpha=1-k; c.fillStyle=i%2?'#ffd400':'#ffffff'; c.beginPath();
      for(let p=0;p<10;p++){ const rr=p%2?9:22, aa=p/10*Math.PI*2+k*3; c.lineTo(x+Math.cos(aa)*rr, y+Math.sin(aa)*rr); } c.closePath(); c.fill(); } c.restore(); } } }
  // cursor: entra desde abajo a la derecha → clic en SUSCRIBIRSE → baja a SEGUIR → clic → se va
  if(o.fn===false){ if(u>T1-0.6 && u<T1+0.7){ const k=ease((u-T1+0.6)/0.6), x=1000+(640-1000)*k, y=1920+(Y1+25-1920)*k; drawCursor(c, u>T1+0.3 ? x+300*ease((u-T1-0.3)/0.4) : x, u>T1+0.3 ? y+300*ease((u-T1-0.3)/0.4) : y, u>=T1 && u<T1+0.15); } return; }
  if(u>0.55 && u<T2+0.6){
    let x, y; const tx1=640, ty1=Y1+30, tx2=700, ty2=Y2+25;
    if(u<T1){ const k=ease((u-0.55)/(T1-0.55)); x=1000+(tx1-1000)*k; y=1800+(ty1-1800)*k; }
    else if(u<T1+0.35){ x=tx1; y=ty1; }
    else if(u<T2){ const k=ease((u-T1-0.35)/(T2-T1-0.35)); x=tx1+(tx2-tx1)*k; y=ty1+(ty2-ty1)*k; }
    else { const k=ease((u-T2-0.2)/0.4); x=tx2+300*k; y=ty2+400*k; }
    drawCursor(c, x, y, (u>=T1 && u<T1+0.15) || (u>=T2 && u<T2+0.15));
  }
}
function drawBubble(text){
  // gancho en bocadillo blanco, como el texto de TikTok/Shorts del vídeo de referencia
  const c = cxRef.c; c.save(); c.font = '600 58px Inter, "Segoe UI", Arial, sans-serif'; c.textBaseline='middle';
  const words = text.split(/\s+/), lines=[]; let cur='';
  words.forEach(w=>{ const tst = cur ? cur+' '+w : w; if(c.measureText(tst).width > 860 && cur){ lines.push(cur); cur=w; } else cur=tst; }); if(cur) lines.push(cur);
  const lh=70, bw = Math.max(...lines.map(l=>c.measureText(l).width))+70, bh = lines.length*lh+44, bx=540-bw/2, by=300;
  c.fillStyle='#fff'; c.shadowColor='rgba(0,0,0,.35)'; c.shadowBlur=18; c.beginPath(); c.roundRect(bx, by, bw, bh, 22); c.fill(); c.shadowBlur=0;
  c.fillStyle='#111'; c.textAlign='left'; lines.forEach((l,k)=>c.fillText(l, bx+35, by+22+lh/2+k*lh));
  c.restore();
}
function drawBanner(title, accent){
  const c = cxRef.c; c.save();
  c.fillStyle='rgba(8,10,28,.78)'; c.beginPath(); c.roundRect(24, 22, 1032, 214, 30); c.fill();
  c.lineWidth=5; c.strokeStyle=accent; c.stroke();
  c.fillStyle=accent; c.beginPath(); c.roundRect(52, 6, 230, 46, 23); c.fill();
  c.font='30px "Luckiest Guy", Impact, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#111'; c.fillText('PREMIAZO', 167, 31);
  c.restore();
  txt(title, 540, 100, 88, '#ffffff', {maxW:990}); txt(S.code, 540, 192, 74, '#ffd400', {maxW:990});
}
// Etiqueta pequeña bajo el título: deja claro qué es Battle Royale y qué es nuestra isla
const CHIP_TXT = {es:{br:'BATTLE ROYALE', map:'EN MI ISLA · LUCKY 1V1'}, en:{br:'BATTLE ROYALE', map:'IN MY ISLAND · LUCKY 1V1'}, pt:{br:'BATTLE ROYALE', map:'NA MINHA ILHA · LUCKY 1V1'}, fr:{br:'BATTLE ROYALE', map:'DANS MON ÎLE · LUCKY 1V1'}};
function drawChip(text, color){
  const c = cxRef.c; c.save(); c.font='34px "Luckiest Guy", Impact, sans-serif'; c.textBaseline='middle';
  const w = c.measureText(text).width + 44, x = 540 - w/2, y = 262;
  c.fillStyle = color; c.globalAlpha = 0.92; c.beginPath(); c.roundRect(x, y, w, 52, 26); c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(text, 540, y+28); c.restore();
}
function txt(t, x, y, size, fill, opts={}){
  const cx = cxRef.c;
  cx.save(); cx.font = size+'px "Luckiest Guy", Impact, sans-serif'; cx.textAlign='center'; cx.textBaseline='middle';
  let s=size; while(cx.measureText(t).width > (opts.maxW||1000) && s>30){ s-=4; cx.font = s+'px "Luckiest Guy", Impact, sans-serif'; }
  if(opts.rot) { cx.translate(x,y); cx.rotate(opts.rot); x=0; y=0; }
  cx.lineJoin='round'; cx.lineWidth = Math.max(8, s*0.16); cx.strokeStyle='rgba(0,0,0,.5)'; cx.strokeText(t, x, y+Math.round(s*0.07));
  cx.strokeStyle='#000'; cx.strokeText(t, x, y); cx.fillStyle=fill; cx.fillText(t, x, y); cx.restore();
}
function captionGroups(words){ // grupos de máx. 3 palabras, cortando en pausas > 0,2 s o puntuación fuerte
  const g=[]; let cur=[];
  words.forEach((w,i)=>{ cur.push(w); const next=words[i+1]; if(cur.length===3 || !next || next.s-w.e>0.2 || /[.!?¡¿,;:]$/.test(w.w)){ g.push(cur); cur=[]; } });
  return g;
}
function drawCaption(groups, t, accent){
  const g = groups.find(gr => t>=gr[0].s-0.05 && t<=gr[gr.length-1].e+0.15); if(!g) return;
  cx.save(); cx.font='96px "Luckiest Guy", Impact, sans-serif';
  const parts = g.map(w=>w.w.toUpperCase()); const sp = 34;
  let widths = parts.map(p=>cx.measureText(p).width); let total = widths.reduce((a,b)=>a+b,0)+sp*(parts.length-1);
  const scale = Math.min(1, 980/total); let x = 540 - total*scale/2; const y = $('cat').value==='STORY_TOKEN' ? 1000 : 1560;
  parts.forEach((p,i)=>{ const w=g[i]; const on = t>=w.s && t<=w.e+0.05; const size = Math.round(96*scale); txt(p, x+widths[i]*scale/2, y + (on?-6:0), size, on?accent:'#ffffff', {maxW:9999}); x += (widths[i]+sp)*scale; });
  cx.restore();
}
// Clips de nuestro mapa: 02/03 = ir a la máquina · 06 = sala y máquina · 01 = XP (no se usa) · 04/05 = paseos (solo si no hay otro)
function pickMapClip(mapItems){
  if(!mapItems.length) return null;
  const cat=$('cat').value;
  const purpose=cat==='MAP_REWARD'?'sala':/STORY_TOKEN|FREE_TOKEN/.test(cat)?'machine':'any';
  const prefs={
    sala:[/gameplay_09_|hacia_la_caja/i,/gameplay_08_|pasillo_rosa/i,/gameplay_07_|cuenta_atras/i,/sala_secreta/i],
    machine:[/caja_fuerte|registradora|hacia_la_caja/i,/sala_secreta/i,/gameplay_02|gameplay_05/i],
    any:[/hacia_la_caja|sala_secreta/i,/gameplay_05|gameplay_02/i,/gameplay_03|gameplay_06/i]
  }[purpose];
  // Un favorito del usuario manda; de lo contrario, calidad según escena y menos reutilización.
  const ranked=mapItems.map(x=>({x, priority:isPreferred(x)?-10:(()=>{const p=prefs.findIndex(re=>re.test(x.name));return p<0?prefs.length:p;})(), used:usageCount(x)}));
  ranked.sort((a,b)=>a.priority-b.priority || a.used-b.used || a.x.name.localeCompare(b.x.name));
  return ranked[0].x;
}
// Menú del código en UN trozo seguido (antes eran 3 microcortes y parecía que iba a saltos)
function menuSpan(){
  if(st.menuNew) return [[0, Math.min(2.5, st.menuNew.dur||2.5)]];
  const c = S.menuCuts.split(',').map(s=>s.trim().split(':').map(Number)).filter(a=>a.length===2 && !isNaN(a[0]) && !isNaN(a[1]));
  if(!c.length) return [];
  const a = Math.min(...c.map(x=>x[0])), b = Math.max(...c.map(x=>x[0]+x[1]));
  const d = Math.min(1.9, b-a); return [[Math.max(a, b-d), d]];   // resultado de la búsqueda → página de la isla (sin la pantalla vacía)
}
// Cierre: si están los clips reales (seguir al creador + favorito/me gusta) se usan; si no, el menú con el código
function pushClosing(segs, menuItem, cuts, closing){
  if(st.endFollow && st.endLike){ segs.push({item:st.endFollow, start:0.15, dur:1.5, closing:'follow'}); segs.push({item:st.endLike, start:0.3, dur:closing-1.5, closing:'like'}); return; }
  const endItem = menuItem && cuts.length ? {item:menuItem, start:cuts[cuts.length-1][0], dur:closing, closing:true} : (segs.length ? Object.assign({}, segs[segs.length-1], {dur:closing, closing:true}) : null);
  if(endItem) segs.push(endItem);
}
// ---- Montaje por escenas (v5) ----
// Tema del Short → qué escenas de nuestra isla encajan mejor
function mapTheme(){ const c=$('cat').value; return /MAP_REWARD|TOKEN|MACHINE_SKIN|NEWS/.test(c) ? 'reward' : /SKIN|REACTION|PICKAXE|BUNDLE|TOP/.test(c) ? 'skin' : 'any'; }
const THEME_TAGS = { reward:['caja_fuerte','tesoro','pasillo','interior','xp_premio'], skin:['xp','xp_premio','salida','interior','pasillo','caja_fuerte','tesoro'], any:['xp','xp_premio','salida','interior','pasillo','caja_fuerte','tesoro'] };
const PAYOFF = ['caja_fuerte','tesoro','xp_premio'];   // aquí PASA algo; «llegada» (llegar y nada más) nunca cierra una escena
const charOf = x => (window.PZ_CHAR||{})[x && x.name] || '';
// Mejor trozo de NUESTRA isla de «need» segundos: termina en la escena con premio y nunca entra en lo aburrido
const TAG_ORDER = ['xp','xp_premio','salida','interior','pasillo','llegada','caja_fuerte','tesoro'];
const storyRank = x => { const ms=momentsOf(x); const m=ms && ms.find(z=>z.tag!=='aburrido'); return m ? TAG_ORDER.indexOf(m.tag) : 9; };
function mapScene(items, theme, need, avoid=new Set(), noPayoff=false, char=''){
  const want = THEME_TAGS[theme] || THEME_TAGS.any; let best = null;
  for(const x of items){
    if(avoid.has(clipKey(x))) continue;
    const dd = x.dur>0 ? x.dur-0.1 : 99, ms = momentsOf(x), list = (ms || [{s:0, e:99, tag:'clip'}]).map(m=>({s:Math.min(m.s,dd), e:Math.min(m.e,dd), tag:m.tag})).filter(m=>m.e-m.s>0.3), useful0 = list.filter(m=>m.tag!=='aburrido' && !(noPayoff && PAYOFF.includes(m.tag))), useful = useful0.slice(0, useful0.length - [...useful0].reverse().findIndex(m=>m.tag!=='llegada'));
    if(!useful.length) continue;
    let pi = -1; if(!noPayoff) useful.forEach((m,i)=>{ if(PAYOFF.includes(m.tag) && want.includes(m.tag)) pi = i; });
    const endM = pi>=0 ? useful[pi] : useful[useful.length-1];
    const floor = list.filter(m=>m.tag==='aburrido' && m.e<=endM.e).reduce((a,m)=>Math.max(a,m.e),0);
    const end = endM.e, start = Math.max(floor, end-need), len = end-start;
    const tags = useful.filter(m=>m.e>start && m.s<end).map(m=>m.tag);
    const score = (ms?15:0) + Math.min(1,len/need)*40 + new Set(tags.filter(t=>want.includes(t))).size*6 + (theme==='reward' && pi>=0 ? 20 : 0)
      - usageCount(x)*8 - (recentClips().has(x.name)?10:0) + (isPreferred(x)?60:0) - (x.size>50*1048576?4:0)
      + (char ? (charOf(x)===char ? 35 : charOf(x) ? -45 : 0) : 0);   // mismo personaje en toda la historia
    if(!best || score>best.score) best = {item:x, start, dur:Math.min(len,need), score};
  }
  return best;
}
// Si el corte cae en una escena «aburrida», salta al final de esa escena
function usefulStart(item, start){ const ms=momentsOf(item); if(!ms) return start; const bad=ms.find(m=>m.tag==='aburrido' && start>=m.s-0.01 && start<m.e); return bad ? bad.e : start; }
// La revelación propia empieza 0,4 s antes del momento de premio (caja fuerte, tesoro, máquina) y lo enseña entero
function payoffWindow(item){ const ms=momentsOf(item); if(!ms) return null; const i=ms.findIndex(m=>PAYOFF.includes(m.tag)); if(i<0) return null;
  const s=Math.max(0, ms[i].s-0.4), nx=ms[i+1] && PAYOFF.includes(ms[i+1].tag) ? ms[i+1].e : ms[i].e; const dd=item.dur>0?item.dur-0.1:99; return {start:s, dur:Math.max(2.2, Math.min(4.8, Math.min(nx,dd)-s))}; }
// Cuánto puede durar un clip en pantalla sin repetirse ni aburrir
function clipCap(b){ const c = clipCap0(b), d = b.item && b.item.dur; return d>0 ? Math.max(1.2, Math.min(c, d - (b.start||0) - 0.1)) : c; }
function clipCap0(b){
  const x=b.item, ms=momentsOf(x);
  if(ms){ const u0=ms.filter(m=>m.tag!=='aburrido'), u=u0.slice(0, u0.length - [...u0].reverse().findIndex(m=>m.tag!=='llegada')); if(!u.length) return 2; return Math.max(2, Math.min(12, (u.length?u[u.length-1].e:99) - Math.max(b.start||0, u.length?u[0].s:0))); }
  if(isImage(x.name)) return 3.2;
  if(isBR(x) || /gameplay|victoria/i.test(x.name)) return 6;
  if(/REACCION__/.test(x.name)) return 3.4;
  if(/Recompensa_completa|__recompensa|ULTIMA/i.test(x.folder+'/'+x.name)) return 4.2;
  return 3.0;
}
// Reparte «budget» segundos entre clips sin pasar del máximo de cada uno (mín. 1,6 s)
function spread(budget, caps, min=1.6){
  const d = caps.map(()=>min); let left = budget - min*caps.length;
  for(let it=0; it<6 && left>0.05; it++){ const open = d.map((v,i)=>v<caps[i]-0.01?i:-1).filter(i=>i>=0); if(!open.length) break;
    const each = left/open.length; open.forEach(i=>{ const add=Math.min(each, caps[i]-d[i]); d[i]+=add; left-=add; }); }
  return {d, left:Math.max(0,left)};
}
// Orden: gancho + desarrollo (skin, BR, noticia) → recompensa de fuera → CÓDIGO → nuestra isla (termina en el premio) → premio propio → cierre
function plan(total, menuItem, mapItems){
  const segs=[]; const b = st.basket; const closing = 3.3; let t = 0;
  const mHook = st.montage ? (b.find(x=>/NOTICIA__|mapa_gold|mapa_pirate|maquinas/.test(x.item.name)) || b[0]) : null;
  const mRev = st.montage ? (b.find(x=>/animacion_you_found_en_mapa|you_found/.test(x.item.name) && x!==mHook) || null) : null;
  const pre = st.islandLast ? b.slice() : st.montage ? [mHook] : (b.length>1 ? b.slice(0,-1) : b.slice());
  if(b.length && b.every(x=>isOwnMapItem(x.item))) pre.sort((p,q)=>storyRank(p.item)-storyRank(q.item));   // clips del mapa en el orden del recorrido
  let last = st.islandLast ? null : st.montage ? (mRev || (b.length>1 ? b[b.length-1] : null)) : (b.length>1 ? b[b.length-1] : null);
  const lastOwn = !!(last && isOwnMapItem(last.item));
  const cuts = menuSpan(), menuDur = (menuItem && cuts.length) ? cuts.reduce((a,c)=>a+c[1],0) : 0;
  const pw = last ? payoffWindow(last.item) : null; if(pw) last = Object.assign({}, last, {start:pw.start});
  let revDur = last ? (pw ? pw.dur : Math.min(clipCap(last), 3.2)) : 0, revAt = 0;
  const ownStory = !!(last && lastOwn && pw);   // el final es un premio de nuestra isla: se cuenta como toma continua
  const body = Math.max(0, total - closing - menuDur - revDur - (st.teaser&&last?1.6:0));
  const allOwn = b.length && b.every(x=>isOwnMapItem(x.item));
  const mapMin = (mapItems.length && !allOwn) ? Math.max(4, Math.min(14, body*0.4)) : 0;
  const caps = pre.map(x=>Math.min(pre.length>1 ? 7 : 6, clipCap(Object.assign({}, x, {start:usefulStart(x.item, x.start||0)}))));
  const {d:preD} = spread(Math.max(pre.length*1.6, body - mapMin), caps);
  let preUsed = preD.reduce((a,v)=>a+v,0), mapNeed = Math.max(0, body - preUsed);
  if(st.teaser && last){ segs.push({item:last.item, start:last.start+0.6, dur:1.6, frame:last.frame, reveal:true}); t+=1.6; }
  pre.forEach((x,i)=>{ segs.push({item:x.item, start:usefulStart(x.item, x.start||0), dur:preD[i], frame:x.frame, br:isBR(x.item)}); t+=preD[i]; });
  if(last && !lastOwn){ segs.push({item:last.item, start:last.start, dur:revDur, frame:last.frame, reveal:true}); t+=revDur; }
  if(menuItem && cuts.length){ cuts.forEach(([s,d])=>{ segs.push({item:menuItem, start:s, dur:d, menu:true}); t+=d; }); }
  // nuestra isla: una o dos escenas que acaban en el premio; si la voz es larga, el gameplay va entero
  const used = new Set(b.map(x=>clipKey(x.item))), scenes=[];
  let char = charOf((b.find(x=>charOf(x.item))||{}).item);
  if(ownStory && mapNeed>0.3){   // el tiempo que sobra va a la carrerilla ANTES del premio (pasillo → caja → tesoro), en la misma toma
    const ms = momentsOf(last.item); let k = ms.findIndex(m=>PAYOFF.includes(m.tag));
    while(k>0 && !['aburrido','llegada'].includes(ms[k-1].tag)) k--;
    const add = Math.min(mapNeed, Math.max(0, last.start - ms[Math.max(0,k)].s));
    if(add>0.2){ last = Object.assign({}, last, {start:last.start-add}); revDur += add; revAt = add; mapNeed -= add; }
  }
  for(let k=0; k<3 && mapNeed>1.2 && mapItems.length && !ownStory; k++){
    const pool = char ? mapItems.filter(x=>!charOf(x) || charOf(x)===char) : mapItems;   // nunca otro personaje en la misma historia
    const sc = mapScene(pool, mapTheme(), mapNeed, used, false, char); if(!sc) break;
    if(!char) char = charOf(sc.item);
    used.add(clipKey(sc.item)); scenes.unshift(sc); mapNeed -= sc.dur;
  }
  scenes.forEach(sc=>{ segs.push({item:sc.item, start:sc.start, dur:sc.dur, map:true}); t+=sc.dur; });
  // sobra tiempo: primero a los clips que aún tienen metraje (sin pasar de su duración real), y si no, al cierre con el código
  for(const s of segs){ if(mapNeed<=0.05) break; if(s.menu || s.closing || s.map) continue;
    const bb = b.find(x=>x.item===s.item); const room = bb ? clipCap(Object.assign({}, bb, {start:s.start})) - s.dur : 0; if(room>0.1){ const add=Math.min(room,mapNeed); s.dur+=add; t+=add; mapNeed-=add; } }
  let closeExtra = Math.min(1, Math.max(0, mapNeed));
  if(last && lastOwn){ segs.push({item:last.item, start:last.start, dur:revDur, frame:last.frame, reveal:true, revAt}); t+=revDur; }
  pushClosing(segs, menuItem, cuts, closing + closeExtra);
  return segs;
}
// Los cortes caen en las pausas de la voz (entre frases), así el texto no se parte entre dos escenas
function snapCuts(segs, words){
  if(!words || words.length<2) return segs;
  const gaps=[]; for(let i=0;i<words.length-1;i++){ const g=words[i+1].s-words[i].e; gaps.push({t:(words[i].e+words[i+1].s)/2, g, strong:/[.!?¡¿]$/.test(words[i].w)}); }
  let acc=0; const starts=segs.map(s=>{ const a=acc; acc+=s.dur; return a; });
  for(let k=1;k<segs.length;k++){
    if(segs[k].closing || segs[k-1].closing || segs[k].menu || segs[k-1].menu) continue;
    const c=starts[k], rank=g=>Math.abs(g.t-c) - (g.strong?0.5:0) - Math.min(0.3,g.g);
    const cand = gaps.filter(g=>Math.abs(g.t-c)<=0.9 && (g.g>0.08 || g.strong)).sort((p,q)=>rank(p)-rank(q))[0];
    if(!cand) continue;
    const dl = cand.t-c; if(segs[k-1].dur+dl<1.2 || segs[k].dur-dl<1.2) continue;
    segs[k-1].dur+=dl; segs[k].dur-=dl; starts[k]=cand.t;
  }
  return segs;
}
// El gancho se queda hasta la primera pausa de la voz (entre 2,1 y 3,6 s): da tiempo a leerlo
function hookEndFrom(words){
  const w = (words||[]).find((x,i)=>x.e>=1.8 && (/[.!?,;:]$/.test(x.w) || (words[i+1] && words[i+1].s-x.e>0.15)));
  return Math.max(2.1, Math.min(3.6, w ? w.e+0.1 : 2.1));
}
// Formato «Máquina → sale skin»:
// buscar el código en el menú → gameplay del mapa → AL FINAL: máquina/caja fuerte con la X → sale la skin → cierre con código
const MACH_T = 2.0, SKIN_T = [2.6, 1.6];
function planMachine(total, menuItem, mapItems){
  const segs=[]; const b = st.basket; const closing = 3.3; let t = 0;
  const [mach, ...skins] = b;
  const cuts = menuSpan();
  if(menuItem && cuts.length){ cuts.forEach(([s,d])=>{ segs.push({item:menuItem, start:s, dur:d, menu:true}); t+=d; }); }
  const tail = (mach?MACH_T:0) + skins.reduce((a,x,i)=>a+(SKIN_T[i]||1.4),0);
  let left = total - t - tail - closing;
  if(left > 0.3 && mapItems.length){ const used=new Set(b.map(x=>clipKey(x.item))), sc=[];
    let ch=''; for(let k=0;k<2 && left>1.2;k++){ const s0 = mapScene(mapItems, 'skin', left, used, false, ch); if(!s0) break; ch = ch || charOf(s0.item); used.add(clipKey(s0.item)); sc.unshift(s0); left-=s0.dur; }
    sc.forEach(s0=>{ segs.push({item:s0.item, start:s0.start, dur:s0.dur, map:true}); t+=s0.dur; }); }
  if(mach){ segs.push({item:mach.item, start:mach.start, dur:MACH_T + Math.max(0,left), frame:mach.frame, machine:true}); t+=MACH_T+Math.max(0,left); }
  skins.forEach((x,i)=>{ const d = SKIN_T[i] || 1.4; segs.push({item:x.item, start:x.start, dur:d, frame:x.frame, reveal:true}); t+=d; });
  pushClosing(segs, menuItem, cuts, closing);
  return segs;
}
// Botón X de Xbox (azul, con pulso) que aparece justo antes de que salga la skin
function drawXButton(k, pressed){
  const x=540, y=1150, r = 95*(pressed?0.85:(1+0.08*Math.sin(k*Math.PI*6)));
  cx.save();
  cx.globalAlpha = Math.min(1, k*4);
  cx.beginPath(); cx.arc(x, y, r+22+18*((k*3)%1), 0, Math.PI*2); cx.strokeStyle='rgba(255,255,255,'+(0.55*(1-((k*3)%1)))+')'; cx.lineWidth=10; cx.stroke();
  cx.beginPath(); cx.arc(x, y+8, r, 0, Math.PI*2); cx.fillStyle='rgba(0,0,0,.45)'; cx.fill();
  cx.beginPath(); cx.arc(x, y, r, 0, Math.PI*2); const g = cx.createRadialGradient(x-30,y-30,10,x,y,r); g.addColorStop(0,'#5aa8ff'); g.addColorStop(1,'#0b5fd1'); cx.fillStyle=g; cx.fill();
  cx.lineWidth=8; cx.strokeStyle='#ffffff'; cx.stroke();
  cx.font = Math.round(r*1.15)+'px "Luckiest Guy", Impact, sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillStyle='#ffffff'; cx.fillText('X', x, y+Math.round(r*0.08));
  cx.restore();
}
const SR = 48000;
// Sonoridad integrada aproximada (ITU-R BS.1770: filtro K + bloques de 400 ms con puertas −70 / −10)
async function measureLufs(buf){
  // Filtro K exacto de la norma (coeficientes para 48 kHz, que es a lo que mezcla la app)
  const S1b=[1.53512485958697,-2.69169618940638,1.19839281085285], S1a=[-1.69065929318241,0.73248077421585];
  const S2b=[1,-2,1], S2a=[-1.99004745483398,0.99007225036621];
  const biq=(x,b,a)=>{ const y=new Float32Array(x.length); let x1=0,x2=0,y1=0,y2=0; for(let i=0;i<x.length;i++){ const v=b[0]*x[i]+b[1]*x1+b[2]*x2-a[0]*y1-a[1]*y2; x2=x1; x1=x[i]; y2=y1; y1=v; y[i]=v; } return y; };
  const ch=[...Array(buf.numberOfChannels)].map((_,c)=>biq(biq(buf.getChannelData(c),S1b,S1a),S2b,S2a));
  const blk = Math.round(0.4*buf.sampleRate), hop = Math.round(0.1*buf.sampleRate);
  const ms=[]; for(let s=0; s+blk<=buf.length; s+=hop){ let sum=0; for(const d of ch){ let a=0; for(let i=s;i<s+blk;i++) a+=d[i]*d[i]; sum+=a/blk; } ms.push(sum); }
  const L = m => -0.691 + 10*Math.log10(m||1e-12);
  let g = ms.filter(m=>L(m)>-70); if(!g.length) return -70;
  const rel = L(g.reduce((a,b)=>a+b,0)/g.length) - 10; g = g.filter(m=>L(m)>rel);
  return L(g.reduce((a,b)=>a+b,0)/g.length);
}
async function normalizeLoudness(buf, target=-14, peakDb=-1.5){
  try{
    const lufs = await measureLufs(buf); if(!isFinite(lufs) || lufs < -60) return buf;
    const gain = Math.pow(10, (target-lufs)/20), thr = Math.pow(10, peakDb/20);
    const n = buf.length, ch=[...Array(buf.numberOfChannels)].map((_,c)=>buf.getChannelData(c));
    // limitador con 5 ms de anticipación y 80 ms de relajación
    const need = new Float32Array(n); for(let i=0;i<n;i++){ let p=0; for(const d of ch) p=Math.max(p, Math.abs(d[i])); need[i] = p*gain>thr ? thr/(p*gain) : 1; }
    const la = Math.round(0.005*buf.sampleRate), rel = 1/(0.08*buf.sampleRate); const env = new Float32Array(n); let cur=1;
    const minAhead = new Float32Array(n); { const dq=[]; for(let i=n-1;i>=0;i--){ while(dq.length && need[dq[dq.length-1]]>=need[i]) dq.pop(); dq.push(i); while(dq[0]>i+la) dq.shift(); minAhead[i]=need[dq[0]]; } }
    for(let i=0;i<n;i++){ const tg=minAhead[i]; cur = tg<cur ? tg : Math.min(tg, cur+rel); env[i]=cur; }
    const out = new AudioBuffer({numberOfChannels:buf.numberOfChannels, length:n, sampleRate:buf.sampleRate});
    ch.forEach((d,c)=>{ const o = out.getChannelData(c); for(let i=0;i<n;i++) o[i] = d[i]*gain*env[i]; });
    return out;
  }catch(e){ console.warn('normalización', e); return buf; }
}
async function pickEncoder(hw='no-preference'){
  if(!(window.VideoEncoder && window.AudioEncoder && window.VideoFrame && window.Mp4Muxer)) return null;
  let vcfg=null;
  for(const codec of ['avc1.640028','avc1.4d0028','avc1.42e028','avc1.640032']){
    const c = {codec, width:W, height:H, bitrate:12e6, framerate:FPS, avc:{format:'avc'}, hardwareAcceleration:hw};
    try{ if((await VideoEncoder.isConfigSupported(c)).supported){ vcfg=c; break; } }catch(e){}
  }
  if(!vcfg) return null;
  for(const [codec,aMux] of [['mp4a.40.2','aac'],['opus','opus']]){
    const c = {codec, sampleRate:SR, numberOfChannels:2, bitrate:192000};
    try{ if((await AudioEncoder.isConfigSupported(c)).supported) return {vcfg, acfg:c, aMux}; }catch(e){}
  }
  return null;
}
// Prueba los modos de grabación en orden y recuerda el que funciona en este ordenador
const REC_MODES = ['wc', 'wc-sw', 'mr'];
async function render(){
  let modes = REC_MODES.slice(); const saved = load('recMode', null);
  if(saved && modes.includes(saved)) modes = [saved, ...modes.filter(m=>m!==saved)];
  let lastErr = null;
  for(const m of modes){
    try{
      const blob = await renderOnce(m);
      if(blob && blob.size > 100000){ save('recMode', m); return blob; }
      lastErr = new Error('el vídeo salió vacío ('+(blob?blob.size:0)+' bytes) en modo '+m);
    }catch(e){ lastErr = e; }
    toast('La grabación falló ('+lastErr.message+'). Reintento con otro modo…', 5000);
    st.outName=''; st.out=null;
  }
  throw new Error('No se pudo grabar el vídeo: '+(lastErr?lastErr.message:'error desconocido'));
}
async function renderOnce(mode){
  if(!st.basket.length) throw new Error('Añade al menos un clip al Short (pestaña Biblioteca).');
  ensureStory();
  await document.fonts.load('96px "Luckiest Guy"');
  const prog = $('renderProg'); prog.textContent='Preparando clips…';
  st.menuNew = $('useMenu').checked ? st.lib.find(x=>/MAPA__menu_codigo_y_isla/i.test(x.name)) : null;
  st.endFollow = $('useMenu').checked ? st.lib.find(x=>/MAPA__menu_seguir_creador/i.test(x.name)) : null;
  st.endLike = $('useMenu').checked ? st.lib.find(x=>/MAPA__menu_favorito_y_me_gusta/i.test(x.name)) : null;
  const menuItem = $('useMenu').checked ? (st.menuNew || st.lib.find(x=>/MAPA__menu_buscar_codigo/i.test(x.name))) : null;
  const mapItems = ($('useMap').checked && !st.noMap) ? st.lib.filter(x=>ownMap(x) && !autoExcluded(x) && (/^MAPA__gameplay/i.test(x.name) || (momentsOf(x) && /^MAPA__(caja_fuerte|maquina)/i.test(x.name)))) : [];
  const ctx = new (window.AudioContext||window.webkitAudioContext)();
  let voiceBuf=null, words=st.words;
  if(st.voice){ voiceBuf = await decode(ctx, st.voice); }
  const voiceDur = voiceBuf ? voiceBuf.duration : 11;
  const isMach = $('cat').value==='MACHINE_SKIN' && !!st.reward && ['caja','nodo_xp'].includes(st.reward);
  const nPre = Math.max(1, st.basket.length-1);
  const needed = isMach
    ? MACH_T + SKIN_T.slice(0, Math.max(0, st.basket.length-1)).reduce((a,b)=>a+b,0) + (menuItem?2.9:0) + (mapItems.length?5:0) + 2.2
    : Math.min(9, Math.max(3, nPre*2.2)) + (menuItem?2.9:0) + (mapItems.length?3:0) + (st.basket.length>1?2:0) + 2.2 + (st.teaser?1.6:0);
  // sin duración fija: con voz, lo que dura la voz + el cierre; sin voz, lo que dan de sí los clips (15–58 s)
  const content = st.basket.reduce((a,x)=>a+clipCap(x),0)*0.85 + (menuItem?2.5:0) + (mapItems.length?6:0) + 3.3;
  let total = Math.round(Math.min(58, Math.max(15, voiceBuf ? voiceDur + 0.25 + 0.6 + 2.5 : Math.min(40, content), isMach ? needed : 0))*100)/100;
  if(!voiceBuf) words = fakeWords($('voiceText').value, 2.1, total-2.1-2.6);
  else words = words.map(w=>({w:w.w, s:w.s+0.25, e:w.e+0.25}));
  const segs = snapCuts(isMach ? planMachine(total, menuItem, mapItems) : plan(total, menuItem, mapItems), words);
  { const sum = Math.round(segs.reduce((s0,x)=>s0+x.dur,0)*100)/100;   // si faltan imágenes, el Short dura menos (nunca un cierre larguísimo)
    if(sum < total-0.05 && (!voiceBuf || sum >= voiceDur+0.25+2.6)){ total = Math.max(sum, 12); if(!voiceBuf) words = fakeWords($('voiceText').value, 2.1, total-2.1-2.6); } }
  const hookEnd = hookEndFrom(words);
  // música y efectos
  const cat = CATS[$('cat').value];
  let musicBuf=null, sfxBuf=null, dingBuf=null; const musicVar = hist.filter(h=>h.cat===$('cat').value).length % 3;
  try{
    if($('libMusic').value){ const it = st.lib.find(x=>x.id===$('libMusic').value); musicBuf = await decode(ctx, (await dBlob(it)).blob); }
    else if($('useMusic').checked && S.el){ prog.textContent='Componiendo música (ElevenLabs)…'; musicBuf = await decode(ctx, await elAudio('/v1/music?output_format=mp3_44100_128', {prompt:cat.music+', short form video background, no vocals'+['',', variation with punchy drums',', variation with bright synth lead'][musicVar], music_length_ms:Math.ceil(total*1000)+1000, model_id:'music_v1'}, 'music|'+cat.music+'|'+Math.ceil(total)+'|v'+musicVar)); }
    if($('useSfx').checked && S.el){ prog.textContent='Creando efecto de transición…'; sfxBuf = await decode(ctx, await elAudio('/v1/sound-generation', {text:'quick punchy whoosh transition for gaming video', duration_seconds:0.8, prompt_influence:0.6}, 'sfx|whoosh1'));
      if(segs.some(x=>x.reveal)) dingBuf = await decode(ctx, await elAudio('/v1/sound-generation', {text:'bright magical reward chime tada, video game item unlocked', duration_seconds:1.2, prompt_influence:0.6}, 'sfx|ding1')); }
  }catch(e){ toast('Audio extra no disponible: '+e.message, 6000); }
  // vídeos
  // Un reproductor por trozo, ya colocado en su segundo de inicio antes de grabar: los cortes son instantáneos (sin tirones al buscar)
  const segV = [];
  for(const [k,s] of segs.entries()){
    prog.textContent='Preparando clip '+(k+1)+'/'+segs.length+': '+s.item.name+'…';
    let v;
    try {
      v = await loadMedia(s.item); v.loop = true;
      const d = v.duration;
      if(isFinite(d) && d>0 && s.start+s.dur>d) s.start=Math.max(0,d-s.dur-0.05);
      await seek(v,s.start);
    } catch(e) {
      throw new Error('Problema en clip '+(k+1)+'/'+segs.length+' ('+s.item.name+'): '+e.message+'. Prueba a retirar ese clip o convertirlo a MP4 H.264.');
    }
    segV.push(v);
  }
  const vids = { get: () => null, forEach: f => segV.forEach(f) };
  // grabación: preferimos WebCodecs + MP4 (H.264/AAC, se abre en Windows y en cualquier móvil);
  // si el navegador no puede, usamos MediaRecorder como antes.
  function scheduleAudio(ac, out, t0){
    const master = ac.createGain(); master.connect(out);
    master.gain.setValueAtTime(1, t0); master.gain.setValueAtTime(1, t0+total-1); master.gain.linearRampToValueAtTime(0, t0+total);
    if(voiceBuf){ const s=ac.createBufferSource(); s.buffer=voiceBuf; s.connect(master); s.start(t0+0.25); }
    if(musicBuf){ const s=ac.createBufferSource(); s.buffer=musicBuf; const g=ac.createGain(); g.gain.value = voiceBuf?0.16:0.45; if(voiceBuf){ g.gain.setValueAtTime(0.16,t0); g.gain.setValueAtTime(0.16,t0+total-2.3); g.gain.linearRampToValueAtTime(0.4,t0+total-2.0);} s.connect(g); g.connect(master); s.start(t0, 0, total); }
    let tt=0, dinged=false; segs.forEach((s,i)=>{
      const flashCut = isMach ? (s.reveal && segs[i-1] && segs[i-1].machine) : (i>0 && i%2===1 && !s.menu);
      if(flashCut && sfxBuf){ const x=ac.createBufferSource(); x.buffer=sfxBuf; const g=ac.createGain(); g.gain.value=0.4; x.connect(g); g.connect(master); x.start(Math.max(0, t0+tt-0.15)); }
      if(s.reveal && !dinged && dingBuf){ dinged=true; const x=ac.createBufferSource(); x.buffer=dingBuf; const g=ac.createGain(); g.gain.value=0.5; x.connect(g); g.connect(master); x.start(t0+tt+(s.revAt||0)+0.05); }
      tt+=s.dur; });
  }
  const enc = mode==='mr' ? null : await pickEncoder(mode==='wc-sw' ? 'prefer-software' : 'no-preference');
  if(mode!=='mr' && !enc) throw new Error('este navegador no tiene el codificador '+mode);
  let vCount=0, aCount=0;
  let rec=null, chunks=[], done=null, mime='', muxer=null, venc=null, encErr=null, mixPromise=null, t0, now;
  if(enc){
    muxer = new Mp4Muxer.Muxer({ target:new Mp4Muxer.ArrayBufferTarget(), video:{codec:'avc', width:W, height:H, frameRate:FPS}, audio:{codec:enc.aMux, numberOfChannels:2, sampleRate:SR}, fastStart:'in-memory', firstTimestampBehavior:'offset' });
    venc = new VideoEncoder({ output:(c,m)=>{ vCount++; muxer.addVideoChunk(c,m); }, error:e=>encErr=e });
    venc.configure(enc.vcfg);
    mixPromise = (async()=>{ const oc = new OfflineAudioContext(2, Math.ceil(SR*total), SR); scheduleAudio(oc, oc.destination, 0); return await oc.startRendering(); })();
    t0 = 0; now = null;   // reloj virtual (ver más abajo)
    await new Promise(r=>setTimeout(r,50));
  } else {
    const dest = ctx.createMediaStreamDestination();
    const stream = cv.captureStream(FPS);
    dest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr));
    const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.4d002a,mp4a.40.2','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm','video/mp4'];
    mime = types.find(t=>window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    rec = new MediaRecorder(stream, {mimeType:mime, videoBitsPerSecond:14e6, audioBitsPerSecond:192e3});
    rec.ondataavailable = e=>{ if(e.data.size) chunks.push(e.data); };
    done = new Promise(r=>rec.onstop=r);
    t0 = ctx.currentTime + 0.15; scheduleAudio(ctx, dest, t0); now = () => ctx.currentTime - t0;
    await new Promise(r=>setTimeout(r, Math.max(0,(t0-ctx.currentTime)*1000-30)));
    rec.start(250);
  }
  let lastFi = -1, nFrames = 0;
  const pushFrame = t => { if(!venc) return; const fi = Math.round(t*FPS); if(fi<=lastFi || venc.encodeQueueSize>8) return; lastFi=fi;
    const vf = new VideoFrame(cv, {timestamp: Math.round(fi*1e6/FPS), duration: Math.round(1e6/FPS)}); venc.encode(vf, {keyFrame: nFrames%60===0}); vf.close(); nFrames++; };
  // bucle de dibujo en tiempo real
  const RATE = enc ? 0.5 : 1; let vt = 0, lastP = 0;
  const clock = () => { if(!enc) return now(); const p = performance.now(); if(!lastP){ lastP = p; return vt; }
    let dt = (p-lastP)/1000*RATE; lastP = p; const cv0 = idx>=0 ? segV[idx] : null; if(cv0 && !cv0.isStill && cv0.readyState < 3) dt = 0; vt += Math.min(dt, 0.05); return vt; };
  const groups = captionGroups(words), accent = cat.accent;
  const hookRaw = $('hook').value.trim(), hook = hookRaw.toUpperCase(), title = $('screenTitle').value.trim().toUpperCase();
  let idx=-1, segStart=0, flash=0; const starts=[]; { let a=0; segs.forEach(s=>{ starts.push(a); a+=s.dur; }); }
  await new Promise(resolve => {
    const frame = async () => {
      const t = clock();
      if(t >= total){ resolve(); return; }
      let i = starts.findIndex((s,k)=> t>=s && (k===segs.length-1 || t<starts[k+1]));
      if(i<0) i=0;
      if(i!==idx){ const v=segV[i]; if(idx>=0 && segV[idx]!==v) segV[idx].pause();
        idx=i; segStart=starts[i]; try{ v.playbackRate = RATE; v.play().catch(()=>{}); }catch(e){} if(isMach ? (segs[i].reveal && segs[i-1] && segs[i-1].machine) : (i>0 && i%2===1 && !segs[i].menu)) flash=1; }
      const v = segV[idx];
      cx.fillStyle='#000'; cx.fillRect(0,0,W,H);
      const seg = segs[idx];
      const u = t-segStart, zoomOn = !seg.menu && !seg.closing && idx%3!==2;
      const spring = 1 - Math.exp(-5*u)*Math.cos(7*u);              // entra con un pequeño rebote y se queda quieto
      drawVideo(v, frameX(seg.item.name, seg.frame), seg.frame==='full', zoomOn ? 1 + 0.07*Math.min(1.15, spring) : 1);
      if(seg.closing==='follow' || seg.closing==='like'){
        const c0 = starts[segs.findIndex(x=>x.closing)], cu = t - c0, uu = t - segStart;
        const g = cx.createLinearGradient(0,0,0,700); g.addColorStop(0,'rgba(0,0,0,.75)'); g.addColorStop(1,'rgba(0,0,0,0)'); cx.fillStyle=g; cx.fillRect(0,0,W,700);
        const k=Math.min(1,cu/0.35); txt('CÓDIGO', 540, 300, 96, '#ffffff'); txt(S.code, 540, 430, Math.round(110+20*k), cat.accent==='#ffffff'?'#ffd400':cat.accent, {maxW:1020});
        const L = END_TXT[$('lang').value] || END_TXT.es, kk = pop(uu, 0.05);
        if(kk) txt(seg.closing==='follow' ? L.capF : L.capL, 540, 1560, Math.round(96*kk), '#ffd400', {maxW:1000, rot:-0.03});
        drawSub(cu, {y:1790, sc:0.72, fn:false, click:1.6});
      }
      else if(seg.closing){ cx.fillStyle='rgba(0,0,0,.55)'; cx.fillRect(0,0,W,H); const k=Math.min(1,(t-segStart)/0.35); txt('CÓDIGO', 540, 760, 110, '#ffffff'); txt(S.code, 540, 900, Math.round(120+30*k), cat.accent==='#ffffff'?'#ffd400':cat.accent, {maxW:1020}); txt(S.map, 540, 1050, 90, '#ffffff'); drawSub(t-segStart); }
      else {
        const revCat = /MAP_REWARD|STORY_TOKEN|FORTNITE_NEWS/.test($('cat').value) || isMach;
        if(seg.machine){ const left = segStart+seg.dur - t; if(left < 1.1){ drawXButton((1.1-left)/1.1, left < 0.22); } }
        if(seg.reveal && st.revealText && revCat && seg.dur>=1 && t-segStart >= (seg.revAt||0)){ const k=Math.min(1,(t-segStart-(seg.revAt||0))/0.3); txt(st.revealText, 540, 400, Math.round(120*(0.6+0.4*k)), accent, {maxW:1020, rot:-0.04}); if(st.reveal2Text && isMach){ const k2=Math.max(0,Math.min(1,(t-segStart-0.25)/0.3)); if(k2>0) txt(st.reveal2Text, 540, 540, Math.round(104*(0.6+0.4*k2)), '#ffffff', {maxW:1000, rot:-0.04}); } }
        else if(seg.menu && isMach && t >= 2.1){ txt('CÓDIGO', 540, 330, 96, '#ffffff', {rot:-0.03}); txt(S.code, 540, 450, 112, '#ffd400', {maxW:1020, rot:-0.03}); }
        else if(seg.map && st.midText && revCat && t-segStart<2.6){ txt(st.midText, 540, 400, 104, '#ffffff', {maxW:1000, rot:-0.03}); }
        if(st.bubble && t < hookEnd+0.4){ drawBubble(hookRaw); }
        else if(t < hookEnd && !st.fixedTitle){ const k=Math.min(1,t/0.25), sz=Math.round(110*(0.8+0.2*k)); const hw=hook.split(/\s+/);
          if(hook.length>16 && hw.length>2){ const h=Math.ceil(hw.length/2); txt(hw.slice(0,h).join(' '), 540, 330, sz, '#ffffff', {maxW:1000, rot:-0.03}); txt(hw.slice(h).join(' '), 540, 450, sz, accent, {maxW:1000, rot:-0.03}); }
          else txt(hook, 540, 380, sz, '#ffffff', {maxW:1000, rot:-0.03}); }
        else drawBanner(title, accent);
        if(t >= hookEnd){ if(seg.br || isBR(seg.item)) drawChip((CHIP_TXT[$('lang').value]||CHIP_TXT.es).br, '#ff5a1f'); else if(seg.map || (ownMap(seg.item) && !seg.menu)) drawChip((CHIP_TXT[$('lang').value]||CHIP_TXT.es).map, '#1fa8ff'); }
        drawCaption(groups, t, accent);
      }
      if(flash>0){ cx.fillStyle='rgba(255,255,255,'+(flash*0.7)+')'; cx.fillRect(0,0,W,H); flash=Math.max(0,flash-0.25); }
      pushFrame(t);
      prog.textContent = 'Grabando… '+t.toFixed(1)+' / '+total+' s';
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  vids.forEach(v=>v.pause());
  let blob;
  if(enc){
    prog.textContent = 'Guardando el MP4…';
    const ab = await normalizeLoudness(await mixPromise, -14, -1.5);
    const aenc = new AudioEncoder({ output:(c,m)=>{ aCount++; muxer.addAudioChunk(c,m); }, error:e=>encErr=e });
    aenc.configure(enc.acfg);
    const L0 = ab.getChannelData(0), L1 = ab.numberOfChannels>1 ? ab.getChannelData(1) : L0, step = 4800;
    for(let off=0; off<ab.length; off+=step){ const n = Math.min(step, ab.length-off); const d = new Float32Array(n*2); d.set(L0.subarray(off,off+n),0); d.set(L1.subarray(off,off+n),n);
      const ad = new AudioData({format:'f32-planar', sampleRate:SR, numberOfFrames:n, numberOfChannels:2, timestamp:Math.round(off/SR*1e6), data:d}); aenc.encode(ad); ad.close(); }
    await venc.flush(); await aenc.flush(); venc.close(); aenc.close();
    if(encErr) throw new Error('Error al codificar el vídeo: '+encErr.message);
    if(!vCount) throw new Error('el codificador no devolvió imágenes ('+nFrames+' enviadas)');
    muxer.finalize();
    blob = new Blob([muxer.target.buffer], {type:'video/mp4'});
  } else {
    rec.stop(); await done;
    blob = new Blob(chunks, {type: mime.split(';')[0] || 'video/webm'});
  }
  ctx.close();
  if(blob.size < 100000) return blob;
  const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
  const name = today()+'_'+String(hist.filter(h=>h.date===today()).length+1).padStart(2,'0')+'_'+$('cat').value+'_'+(($('skin').value||({FREE_TOKEN:'TOKEN',SKIN_BUNDLE:'PACK',TOP_COMPARISON:'TOP'})[$('cat').value]||'MAPA').replace(/\W+/g,'_'))+'_'+$('lang').value.toUpperCase()+'.'+ext;
  st.out = blob; st.outName = name;
  $('outVideo').src = URL.createObjectURL(blob); $('outVideo').hidden=false; $('outActions').hidden=false; $('outVideo').scrollIntoView({behavior:'smooth', block:'center'});
  hist.push({date:today(), cat:$('cat').value, skin:$('skin').value, lang:$('lang').value, clips:st.basket.map(b=>b.item.name), clipKeys:st.basket.map(b=>clipKey(b.item)), dur:total, tpl:st.curTpl||''}); save('hist', hist.slice(-500)); checkCat();
  prog.textContent = 'Listo: '+name+' ('+(blob.size/1048576).toFixed(1)+' MB · '+(enc?'H.264+'+enc.aMux.toUpperCase()+(mode==='wc-sw'?' (software)':''):'modo compatible')+(ext==='webm'?' · WebM: YouTube lo acepta':'')+')';
  return blob;
}
$('btnRender').onclick = async () => {
  const b=$('btnRender'); b.disabled=true;
  try {
    await render();
    // Portada manual automática: usar un fotograma de un clip pertinente y visible.
    if(st.basket.length){
      const cat=$('cat').value;
      const chosen=storyCoverClip();
      if(!chosen) throw new Error('No hay clip para la portada de esta historia.');
      try {
        $('renderProg').textContent='Short listo. Generando portada automáticamente…';
        st.cover=await makeCover(chosen.item, Math.max(0.2,chosen.start||0.5),chosen.frame, st.coverText||$('screenTitle').value,cat);
        $('renderProg').textContent='Short y portada listos. Puedes descargar ambos desde sus botones.';
        toast('Short + portada generados ✓',5000);
      } catch(coverError){ toast('Short creado. La portada falló: '+coverError.message,9000); }
    }
  } catch(e){ $('renderProg').textContent=e.message; toast(e.message, 6000); }
  finally { b.disabled=false; }
};
function download(blob, name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();}, 120000); }
$('btnDl').onclick = () => st.out && download(st.out, st.outName);
$('btnDriveSave').onclick = async () => { if(!st.out) return; try{ toast('Subiendo a Drive…'); await dUpload(st.out, st.outName, '08_SHORTS_LISTOS'); if(st.cover) await dUpload(st.cover, st.outName.replace(/\.\w+$/,'')+'_PORTADA.jpg', '08_SHORTS_LISTOS'); toast('Vídeo'+(st.cover?' y portada':'')+' guardados en 08_SHORTS_LISTOS ✓'); }catch(e){ toast(e.message, 6000); } };

// ---------------- Portada ----------------
function fillCoverClips(){ $('coverClip').innerHTML = st.basket.map((b,i)=>'<option value="'+i+'">'+esc(b.item.name)+'</option>').join('') || '<option value="">Añade clips al Short primero</option>'; if(!$('coverText').value) $('coverText').value = st.coverText || ''; }
async function makeCover(it, time, frame, text, catKey){
  // Estilo de las portadas de 04_PORTADAS: rayos de color, imagen enmarcada en el centro,
  // texto tipo pegatina grande arriba, flecha roja señalando y el código en una píldora amarilla.
  await document.fonts.load('96px "Luckiest Guy"');
  const v = await loadMedia(it); await seek(v, time);
  const c = $('cvCover'), g = c.getContext('2d'); const cat = CATS[catKey];
  const acc = cat.accent==='#ffffff' ? '#ffd400' : cat.accent;
  const vw=v.videoWidth, vh=v.videoHeight;
  // 1) fondo: la misma imagen ampliada y oscurecida
  const sm = document.createElement('canvas'); sm.width=54; sm.height=96; sm.getContext('2d').drawImage(v, 0, 0, 54, 96);
  g.imageSmoothingEnabled = true; g.drawImage(sm, 0, 0, W, H); g.fillStyle='rgba(5,8,30,.55)'; g.fillRect(0,0,W,H);
  // 2) rayos desde el centro
  g.save(); g.translate(540, 1050);
  for(let k=0;k<24;k++){ g.rotate(Math.PI/12); g.beginPath(); g.moveTo(0,0); g.lineTo(-90, -1500); g.lineTo(90, -1500); g.closePath(); g.fillStyle = k%2 ? cat.color+'55' : 'rgba(255,255,255,.06)'; g.fill(); }
  g.restore();
  const glow = g.createRadialGradient(540,1050,60,540,1050,720); glow.addColorStop(0, cat.color+'bb'); glow.addColorStop(1, cat.color+'00'); g.fillStyle=glow; g.fillRect(0,0,W,H);
  // 3) imagen enmarcada (3:4), un poco girada, con borde blanco y brillo
  const CW=860, CH=1000, ar=CW/CH; let sw,sh,sxx,syy;
  if(vw/vh>ar){ sh=vh; sw=vh*ar; sxx=Math.max(0,Math.min(vw-sw, vw*frameX(it.name, frame)-sw/2)); syy=0; } else { sw=vw; sh=vw/ar; sxx=0; syy=(vh-sh)/2; }
  g.save(); g.translate(540, 1080); g.rotate(0.03);
  g.shadowColor = acc; g.shadowBlur = 60; g.fillStyle='#fff'; g.beginPath(); g.roundRect(-CW/2-14, -CH/2-14, CW+28, CH+28, 46); g.fill(); g.shadowBlur=0;
  g.beginPath(); g.roundRect(-CW/2, -CH/2, CW, CH, 36); g.clip(); g.drawImage(v, sxx, syy, sw, sh, -CW/2, -CH/2, CW, CH);
  g.restore();
  // 4) texto pegatina (2 líneas, girado, borde negro grueso y sombra de color)
  const words = (text||'').toUpperCase().split(/\s+/).filter(Boolean); const half = Math.ceil(words.length/2);
  const lines = words.length>2 ? [words.slice(0,half).join(' '), words.slice(half).join(' ')] : [words.join(' ')];
  const sticker = (t, y, size, fill) => {
    g.save(); g.translate(540, y); g.rotate(-0.07); let sz=size; g.font = sz+'px "Luckiest Guy", Impact, sans-serif';
    while(g.measureText(t).width > 1000 && sz>60){ sz-=6; g.font = sz+'px "Luckiest Guy", Impact, sans-serif'; }
    g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round';
    g.lineWidth = sz*0.30; g.strokeStyle='#b0001e'; g.strokeText(t, 0, sz*0.09);     // extrusión roja
    g.lineWidth = sz*0.22; g.strokeStyle='#000'; g.strokeText(t, 0, 0);
    g.fillStyle = fill; g.fillText(t, 0, 0); g.restore();
  };
  lines.forEach((l,k)=> sticker(l, 200 + k*190, 200, k===lines.length-1 ? acc : '#ffffff'));
  // 5) flecha roja curva señalando la imagen
  const ay = 200 + (lines.length-1)*190 + 120;
  g.save(); g.lineCap='round'; g.lineJoin='round';
  const path = () => { g.beginPath(); g.moveTo(880, ay); g.quadraticCurveTo(960, ay+170, 790, ay+290); };
  path(); g.lineWidth=46; g.strokeStyle='#fff'; g.stroke(); path(); g.lineWidth=30; g.strokeStyle='#e8122d'; g.stroke();
  g.translate(790, ay+290); g.rotate(2.45); g.beginPath(); g.moveTo(0,-62); g.lineTo(54,30); g.lineTo(-54,30); g.closePath();
  g.lineWidth=12; g.strokeStyle='#fff'; g.stroke(); g.fillStyle='#e8122d'; g.fill(); g.restore();
  // 6) píldora amarilla con el código y nombre del mapa
  g.save(); g.fillStyle='#ffd400'; g.beginPath(); g.roundRect(150, 1660, 780, 150, 75); g.fill(); g.lineWidth=10; g.strokeStyle='#000'; g.stroke();
  g.font='96px "Luckiest Guy", Impact, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#000'; g.fillText(S.code, 540, 1742);
  g.font='50px "Luckiest Guy", Impact, sans-serif'; g.lineWidth=10; g.strokeStyle='#000'; g.strokeText(S.map, 540, 1610); g.fillStyle='#fff'; g.fillText(S.map, 540, 1610);
  g.restore();
  return await new Promise(r=>c.toBlob(r, 'image/jpeg', 0.92));
}
// ---------------- Portadas con IA (OpenAI) ----------------
async function oaFetch(path, opts={}){
  if(!S.oa) throw new Error('Falta la clave de OpenAI (Ajustes).');
  opts.headers = Object.assign({Authorization:'Bearer '+S.oa}, opts.headers||{});
  const r = await fetch('https://api.openai.com/v1'+path, opts);
  if(!r.ok){ let t=''; try{ t = await r.text(); }catch(e){} throw new Error('OpenAI '+r.status+': '+t.slice(0,240)); }
  return r;
}
$('btnTestOa').onclick = async () => { S.oa = $('setOa').value.trim(); $('oaTest').textContent='Probando…';
  try{ await oaFetch('/models'); $('oaTest').textContent='Conectado ✓'; $('oaTest').className='hint ok'; }catch(e){ $('oaTest').textContent=e.message; $('oaTest').className='hint bad'; } };
const toPng = (src, w, h, fx=0.5) => { const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); const sw0=src.videoWidth||src.naturalWidth||src.width, sh0=src.videoHeight||src.naturalHeight||src.height, ar=w/h; let sw,sh,sx0,sy0;
  if(sw0/sh0>ar){ sh=sh0; sw=sh0*ar; sx0=Math.max(0,Math.min(sw0-sw, sw0*fx-sw/2)); sy0=0; } else { sw=sw0; sh=sw0/ar; sx0=0; sy0=(sh0-sh)/2; }
  g.drawImage(src, sx0, sy0, sw, sh, 0, 0, w, h); return new Promise(r=>c.toBlob(r,'image/png')); };
const loadImg = url => new Promise((res,rej)=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=()=>rej(new Error('No se pudo leer una imagen de referencia')); im.src=url; });
function coverRefs(catKey){
  const tokenish = /FREE_TOKEN|STORY_TOKEN|FORTNITE_NEWS/.test(catKey) || (catKey==='MAP_REWARD' && st.reward==='token');
  const imgs = st.lib.filter(x=>isImage(x.name) && (tokenish ? /01_TOKEN\/Portadas/.test(x.folder) : /^04_PORTADAS/.test(x.folder)));
  return shuffle(imgs).slice(0,3);
}
async function makeCoverAI(it, time, frame, text, catKey){
  const v = await loadMedia(it); await seek(v, time);
  const subjectPng = await toPng(v, 1024, 1536, frameX(it.name, frame));
  const refs = coverRefs(catKey); const refPngs = [];
  for(const r of refs){ try{ refPngs.push(await toPng(await loadImg((await dBlob(r)).url), 576, 1024)); }catch(e){} }
  const skin = ($('skin').value||'').replace(/_/g,' ').trim();
  const subject = /FREE_TOKEN|STORY_TOKEN|FORTNITE_NEWS/.test(catKey) || (catKey==='MAP_REWARD' && st.reward==='token') ? 'the Fortnite Pirate Shop token in the game' : catKey==='MAP_REWARD' ? 'the secret vault room with gold treasure in the Fortnite map' : (skin ? 'the Fortnite skin '+skin : 'the Fortnite gameplay scene');
  const prompt = `Vertical YouTube Shorts thumbnail, 9:16. Image 1 is the main subject: ${subject} — keep it recognizable and big in the center.
Images 2+ are thumbnails of the channel: copy ONLY their visual style — huge sticker-style headline with thick black outline and a colored 3D drop shadow, slightly tilted; bright saturated colors; light rays and glow behind the subject; a big red curved arrow pointing at the subject; high contrast Fortnite look.
Headline: big, max 2 lines, placed in the top 35% of the image, every letter fully inside the frame with at least 6% margin on both sides (never cut off), and it must not cover the subject's face. Spelled exactly and nothing else: "${(text||'').toUpperCase()}".
Do NOT copy any other text, logos, creator names, map codes, menus, "CLAIM ALL" buttons, admin panels, prices or watermarks from the references. Do not write words like FREE or GRATIS unless they are in the headline.
Keep the bottom 15% simple and without text (a code will be placed there).`;
  const fd = new FormData();
  fd.append('model', S.oaModel || 'gpt-image-2'); fd.append('prompt', prompt); fd.append('size','1024x1536'); fd.append('quality','medium'); fd.append('n','1');
  fd.append('image[]', subjectPng, 'subject.png'); refPngs.forEach((b,k)=>fd.append('image[]', b, 'ref'+k+'.png'));
  const j = await (await oaFetch('/images/edits', {method:'POST', body:fd})).json();
  const b64 = j.data && j.data[0] && j.data[0].b64_json; if(!b64) throw new Error('OpenAI no devolvió imagen');
  const im = await loadImg('data:image/png;base64,'+b64);
  const c = $('cvCover'), g = c.getContext('2d'); const sc = Math.max(W/im.width, H/im.height), dw = im.width*sc, dh = im.height*sc;
  g.drawImage(im, (W-dw)/2, (H-dh)/2, dw, dh);
  // el código lo ponemos nosotros (la IA a veces cambia números)
  g.save(); g.fillStyle='#ffd400'; g.beginPath(); g.roundRect(150, 1690, 780, 150, 75); g.fill(); g.lineWidth=10; g.strokeStyle='#000'; g.stroke();
  g.font='96px "Luckiest Guy", Impact, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#000'; g.fillText(S.code, 540, 1772); g.restore();
  return await new Promise(r=>c.toBlob(r, 'image/jpeg', 0.92));
}
$('btnCoverAI').onclick = async () => {
  const i = $('coverClip').value; if(i==='') return toast('Añade clips al Short primero.');
  const b=$('btnCoverAI'); b.disabled=true; toast('Creando portada con IA… (puede tardar 30-60 s)', 8000);
  try{ st.cover = await makeCoverAI(st.basket[+i].item, +$('coverTime').value||1, st.basket[+i].frame, $('coverText').value, $('cat').value); toast('Portada con IA lista.'); }catch(e){ toast(e.message, 8000); }
  b.disabled=false;
};
$('btnCover').onclick = async () => {
  const i = $('coverClip').value; if(i==='') return toast('Añade clips al Short primero.');
  try{ st.cover = await makeCover(st.basket[+i].item, +$('coverTime').value||1, st.basket[+i].frame, $('coverText').value, $('cat').value); toast('Portada lista.'); }catch(e){ toast(e.message, 6000); }
};
function drawOn(g, fn){ const keep = cxRef.c; cxRef.c = g; try{ fn(); } finally { cxRef.c = keep; } }
$('btnCoverDl').onclick = () => st.cover ? download(st.cover, (st.outName||today()+'_portada').replace(/\.\w+$/,'')+'_PORTADA.jpg') : toast('Haz la portada primero.');
$('btnCoverDrive').onclick = async () => { if(!st.cover) return toast('Haz la portada primero.'); try{ await dUpload(st.cover, (st.outName||today()+'_portada').replace(/\.\w+$/,'')+'_PORTADA.jpg', '08_SHORTS_LISTOS'); toast('Portada guardada en Drive ✓'); }catch(e){ toast(e.message,6000); } };

// ---------------- Textos de publicación ----------------
function pubTexts(langs){
  const skin = ($('skin').value||'').replace(/_/g,' ').trim();
  const cat = $('cat').value;
  const musicCredit = $('libMusic').value && /MUSICA__/.test(($('libMusic').selectedOptions[0]||{}).text||'') ? '\n\nMusic: '+($('libMusic').selectedOptions[0].text.replace(/^MUSICA__/,'').replace(/\.\w+$/,'').replace(/_/g,' '))+' – Kevin MacLeod (incompetech.com), CC BY 4.0' : '';
  return langs.map(l => {
    const P = window.PZ_PUB[l];
    const baseLang = (l==='es') ? 'es' : 'en';
    // Publicación, voz y portada comparten EXACTAMENTE la misma historia.
    const group=st.story?.signature===storySignature() ? st.story.group : storyGroup();
    const index=st.story?.signature===storySignature() ? st.story.index : st.tplIdx;
    const tpls=storyTemplates(baseLang,group,cat);
    const tp=tpls[index % Math.max(1,tpls.length)] || {title:$('screenTitle').value, voice:$('voiceText').value};
    let titleCore = fill(tp.title);
    if(window.PZ_TITLE_TR[l] && window.PZ_TITLE_TR[l][tp.title]) titleCore = fill(window.PZ_TITLE_TR[l][tp.title]);
    if(l==='es' && $('screenTitle').value && $('lang').value==='es') titleCore = $('screenTitle').value;
    let tc = titleCore.charAt(0)+titleCore.slice(1).toLowerCase(); if(skin) tc = tc.replace(new RegExp(skin.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'), skin.toUpperCase()); tc = tc.replace(/\bfortnite\b/gi,'Fortnite').replace(/\blucky 1v1\b/gi,'LUCKY 1V1');
    const title = (tc + (skin && !titleCore.toUpperCase().includes(skin.toUpperCase())? ' · '+skin : '') + ' 😱 #shorts').slice(0,100);
    const sum = (l===$('lang').value) ? $('voiceText').value : fill(tp.voice);
    const golden = group==='golden';
    const note = /TOKEN|VBUCKS|GLITCH|MACHINE_SKIN|MAP_REWARD|NEWS/.test(cat) && P.note ? '\n\n'+(golden ? (P.verifiedNewsNote||P.note) : P.note) : '';
    const desc = sum + note + '\n\n🗺️ '+S.mapFull+'\n🔑 '+(l==='es'||l==='pt'?'Código':'Code')+': '+S.code+'\n'+P.how.replace('{CODE}',S.code)+'\n\n'+P.cta+'\n\n'+P.hash+musicCredit;
    const tags = P.tags.replace('{SKINTAG}', skin? skin.toLowerCase()+' fortnite' : 'fortnite skin').slice(0,500);
    const pin = (l==='es'?'🔑 Código del mapa: ':l==='pt'?'🔑 Código do mapa: ':l==='fr'?'🔑 Code de la map : ':'🔑 Map code: ')+S.code;
    return {l, name:P.name, title, desc, tags, pin};
  });
}
function textsToTxt(list){ return list.map(t=>'===== '+t.name+' =====\n\nTÍTULO:\n'+t.title+'\n\nDESCRIPCIÓN:\n'+t.desc+'\n\nETIQUETAS:\n'+t.tags+'\n\nCOMENTARIO FIJADO:\n'+t.pin+'\n').join('\n'); }
$('btnTextos').onclick = () => {
  try{ ensureStory(); }catch(e){ return toast(e.message,6000); }
  const langs = [...document.querySelectorAll('.pubLang:checked')].map(x=>x.value);
  const f = (lab, val, rows) => '<div class="copyrow"><label>'+lab+(rows? '<textarea rows="'+rows+'">'+esc(val)+'</textarea>' : '<input value="'+esc(val)+'">')+'</label><button class="ghost cp">Copiar</button></div>';
  $('pubOut').innerHTML = pubTexts(langs).map(t => '<div class="pubblock"><h3>'+esc(t.name)+'</h3>'+f('Título ('+t.title.length+'/100)', t.title)+f('Descripción', t.desc, 7)+f('Etiquetas', t.tags)+f('Comentario fijado', t.pin)+'</div>').join('') + '<p class="hint">Idiomas: en YouTube Studio → Idiomas → Añadir idioma, pega el título y la descripción de cada uno. Revisa siempre que el título describe lo que se ve.</p>';
};
$('pubOut').addEventListener('click', async e => { const b=e.target.closest('.cp'); if(!b) return; const f=b.parentElement.querySelector('input,textarea'); try{ await navigator.clipboard.writeText(f.value); b.textContent='Copiado ✓'; setTimeout(()=>b.textContent='Copiar',1500); }catch(err){ f.select(); toast('Pulsa Ctrl+C para copiar.'); } });

// ---------------- Lote automático del día ----------------
// Las 6 ideas del día: 6 formatos DISTINTOS, como mucho uno de la familia «glitch» y uno de la familia «token».
// Un formato sin clips propios adecuados se salta limpiamente (no se inventa ni se rellena con material de otras islas).
// Recompensas solo DENTRO del mapa; nunca objetos o moneda añadidos a la cuenta.
const FAMILY = {FREE_TOKEN:'token', STORY_TOKEN:'token', FORTNITE_GLITCH:'glitch', SKIN_GLITCH:'glitch', TOKEN_GLITCH:'glitch', VBUCKS_GLITCH:'glitch', FREE_VBUCKS:'pavos'};
function loteOrder(){
  // Seis ángulos distintos para motivar visitas; las 17 categorías siguen disponibles en manual.
  const day=Math.floor(Date.now()/864e5);
  const skinAngles=['FREE_SKIN','SKIN_PLAY','BR_SKINS','MACHINE_SKIN'];
  const newsAngles=['FORTNITE_NEWS','FREE_TOKEN','STORY_TOKEN'];
  const gameAngles=['MAP_REWARD','MAP_DISCOVERY','FORTNITE_GLITCH'];
  const socialAngles=['STREAMER_REACTION','TOP_COMPARISON','SKIN_BUNDLE','PICKAXE_ITEM'];
  const rotate=(xs)=>xs.map((_,i)=>xs[(i+day)%xs.length]);
  const glitch=['TOKEN_GLITCH','SKIN_GLITCH','VBUCKS_GLITCH'];
  return [skinAngles[day%skinAngles.length],newsAngles[day%newsAngles.length],gameAngles[day%gameAngles.length],
    socialAngles[day%socialAngles.length], ...rotate(skinAngles), ...rotate(newsAngles), ...rotate(gameAngles),
    ...rotate(glitch), ...rotate(socialAngles), 'FREE_VBUCKS']
    .filter((c,i,all)=>CATS[c] && all.indexOf(c)===i);
}
async function skinPriority(){
  const it = st.lib.filter(x=>/^SKINS_PRIORIDAD.*\.txt$/i.test(x.name)).sort((a,b)=>(b.created||0)-(a.created||0) || (/ACTUAL/.test(b.name)-/ACTUAL/.test(a.name)))[0];   // la lista más reciente
  let list = [];
  if(it){ try{ const t = await (await dBlob(it)).blob.text(); list = [...t.matchAll(/^\s*-\s*([A-Z0-9_]+)/gm)].map(m=>m[1]); }catch(e){} }
  if(!list.length) list = ['SCOTT_PILGRIM','RAMONA_FLOWERS','LOBO_MUERTE','GATO_CON_BOTAS','TRAVIS_SCOTT','RENEGADA','LUFFY','ALASTOR','CHARLIE','FREDDY_FNAF','CRASH','SILVER','SORA','KIRIKO','GOKU_BLACK','ACE'];
  const have = new Set(skinsWith(/^02_SKINS/));
  const rest = shuffle([...have].filter(k=>!list.includes(k) && !/^SKIN_\d|_Y_/.test(k) && !SIN_NOMBRE.test(k)));
  return [...list.filter(k=>have.has(k)), ...rest];
}
const SIN_NOMBRE = /^(SKIN_\d+|MUNECO_AMARILLO|CARA_AMARILLA|DORADA_OREJAS_GATO|DORADAS|STREAMER.*)$/;
function planLote(n, prio, mainSkin){
  const usedSkins = new Set(hist.filter(h=>h.date===today()).map(h=>h.skin)); const out = [];
  const usedFam = new Set(hist.filter(h=>h.date===today() && FAMILY[h.cat]).map(h=>FAMILY[h.cat]));
  const isShared = n => /^MAPA__(gameplay|menu|caja_fuerte|registradora|nodo_xp)/.test(n);   // el gameplay/menú del mapa sí se puede repetir
  const usedClips = new Set();
  const nextSkin = () => { const k = prio.find(x=>!usedSkins.has(x)); return k || prio[0]; };
  for(const cat of loteOrder()){
    if(out.length>=n) break;
    if(hist.some(h=>h.date===today() && h.cat===cat && h.lang===$('lang').value)) continue;
    if(FAMILY[cat] && usedFam.has(FAMILY[cat])) continue;
    let skin = '';
    if(cat==='FREE_SKIN') skin = mainSkin && !usedSkins.has(mainSkin) ? mainSkin : nextSkin();
    if(cat==='SKIN_PLAY'){ const withG = skinsWith(/02_SKINS\/Gameplay_con_la_skin/); skin = [mainSkin, ...prio].find(k=>k && withG.includes(k) && !usedSkins.has(k) && !SIN_NOMBRE.test(k)) || ''; if(!skin) continue; }
    if(cat==='STORY_TOKEN'){ const ok = skinsWith(/02_SKINS/); skin = prio.find(k=>!usedSkins.has(k) && ok.includes(k) && !SIN_NOMBRE.test(k)) || ''; }
    if(cat==='SKIN_GLITCH') skin = nextSkin();
    if(cat==='MAP_REWARD'){ skin = ''; }
    else if(cat==='MACHINE_SKIN'){ skin = [mainSkin,...prio].find(k=>k && !usedSkins.has(k) && (skinInMapClips(k).length || skinClips(k,1,0,0).intro.length) && !SIN_NOMBRE.test(k)) || ''; if(!skin) continue; }
    else if(cat==='PICKAXE_ITEM'){ const pp = vids().filter(x=>/__pico|^PICO_/i.test(x.name) && /^02_SKINS/.test(x.folder)); const p = pp.find(x=>prio.indexOf(skinOf(x.name))>=0 && prio.indexOf(skinOf(x.name))<3) || shuffle(pp)[0]; if(!p) continue; skin = skinOf(p.name); }
    else if(cat==='STREAMER_REACTION'){ const withR = skinsWith(/^03_REACCIONES\/Videos/).filter(k=>!usedSkins.has(k) && !SIN_NOMBRE.test(k)); skin = prio.find(k=>withR.includes(k)) || shuffle(withR)[0]; if(!skin) continue; }
    const r = clipsFor(cat, skin);
    if(!r.clips.length) continue;
    if(cat==='BR_SKINS'){ r.clips = r.clips.filter(c=>!usedClips.has(c.item.id) && !usedSkins.has(skinOf(c.item.name))); if(r.clips.length<3) continue; }   // partidas que no salen en otro Short del día
    if(!r.noMap) r.clips = filler(r.clips,2,topicClips(/TOKEN/.test(cat)?'token':/VBUCKS|PAVOS/.test(cat)?'pavos':'skin',2));
    if(r.clips.length < 2) continue;
    // Clip repetido: prefiero formatos diferentes antes que cancelar todo el lote por una toma compartida.
    const alternatives = r.clips.filter(c=>isShared(c.item.name) || !usedClips.has(c.item.id));
    if(alternatives.length>=2) r.clips=alternatives;
    r.clips.forEach(c=>usedClips.add(c.item.id));
    if(FAMILY[cat]) usedFam.add(FAMILY[cat]);
    if(r.skin && r.skin!=='TOKEN') usedSkins.add(r.skin);
    out.push({cat, skin: r.skin==='TOKEN' ? '' : (r.skin||''), basket:r.clips, reward:r.reward||null, islandLast:!!r.islandLast, noMap:!!r.noMap});
  }
  return out;
}
function loteLog(msg, cls){ const li=document.createElement('li'); li.textContent=msg; if(cls) li.className=cls; $('loteLog').appendChild(li); li.scrollIntoView({block:'nearest'}); return li; }
$('btnLote').onclick = async () => {
  const b=$('btnLote'); b.disabled=true; $('loteLog').innerHTML='';
  try{
    if(!st.lib.length || st.lib.some(x=>x.src==='drive')){ loteLog('Leyendo tu biblioteca de Drive (con lo último que hayas subido)…'); await new Promise(async (res,rej)=>{ try{ const root = await dFindFolder(S.root); if(!root) throw new Error('No encuentro la carpeta "'+S.root+'" en tu Drive.'); st.lib = st.lib.filter(x=>x.src==='local'); st.folderIds={'':root}; await dWalk(root,''); renderLib(); res(); }catch(e){ rej(e); } }); }
    let prio = await skinPriority();
    const fresh = st.lib.filter(x=>isNew(x) && (isVideo(x.name)||isImage(x.name)));
    const cnt = {}; fresh.filter(x=>/^02_SKINS|^03_REACCIONES/.test(x.folder)).forEach(x=>{ const k=skinOf(x.name); if(!SIN_NOMBRE.test(k)) cnt[k]=(cnt[k]||0)+1; });
    const lastUp = {}; fresh.forEach(x=>{ const k=skinOf(x.name); lastUp[k]=Math.max(lastUp[k]||0, x.created||0); });
    const hr = k => Math.floor((lastUp[k]||0)/(6*36e5));   // subidas en la misma tanda (6 h) empatan → gana la que más clips tiene
    const pi = k => { const i = prio.indexOf(k); return i<0 ? 999 : i; };
    const newSkins = Object.keys(cnt).sort((a,b)=>(hr(b)-hr(a)) || (pi(a)-pi(b)) || (cnt[b]-cnt[a]));   // primero la última que has subido
    if(fresh.length) loteLog('Novedades desde el último lote: '+fresh.length+' archivos'+(newSkins.length?' · skins: '+newSkins.slice(0,5).join(', '):'')+'. Van primero.', 'ok');
    prio = [...newSkins, ...prio.filter(k=>!newSkins.includes(k))];
    window.__prio = prio;   // las skins de Battle Royale salen en el orden de SKINS_PRIORIDAD_ACTUAL
    const main = ($('loteSkin').value||'').trim().toUpperCase().replace(/\s+/g,'_') || prio[0];
    const jobs = planLote(+$('loteN').value, prio, main);
    if(!jobs.length) throw new Error('Hoy ya están hechos todos los formatos posibles en este idioma.');
    if(!hasMachineClip() && !xpNodeClips().length) loteLog('Sin interacción propia identificada: usaré clips de apoyo con guion editorial, sin atribuir recompensas a la isla.', 'bad');
    if(!tokenEvidence().ok) loteLog('Token sin revelación propia verificada: los Shorts hablarán del token como noticia o tema, sin presentar una recompensa demostrada.', 'bad');
    loteLog('Plan: '+jobs.map(j=>CATS[j.cat].label+(j.skin?' ('+j.skin+')':'')).join(' · '));
    if(!S.el) loteLog('Sin clave de ElevenLabs: los Shorts saldrán sin voz.', 'bad');
    const done = [];
    for(const [k,j] of jobs.entries()){
      const li = loteLog((k+1)+'/'+jobs.length+' · '+CATS[j.cat].label+(j.skin?' · '+j.skin:'')+' — preparando…');
      try{
        $('cat').value = j.cat; $('skin').value = j.skin; st.basket = j.basket; st.reward = j.reward; st.islandLast = !!j.islandLast; st.noMap = !!j.noMap; renderBasket();
        $('libMusic').value = ''; st.tplIdx = Math.floor(Math.random()*5); st.autoPick = true; makeScript(false); st.autoPick = false; ensureStory();
        st.voice=null; st.words=[];
        if(S.el){ li.textContent = li.textContent.replace(/—.*$/,'— voz…'); const voice = $('lang').value==='en'?S.voiceEn:S.voiceEs; const r = await ttsWithTimestamps($('voiceText').value.trim(), voice); st.voice=r.blob; st.words=r.words; }
        li.textContent = li.textContent.replace(/—.*$/,'— montando (no cambies de pestaña)…');
        const blob = await render();
        const name = st.outName, baseName = name.replace(/\.\w+$/,'');
        li.textContent = li.textContent.replace(/—.*$/,'— portada y textos…');
        const cb=storyCoverClip();
        if(!cb) throw new Error('Falta el clip de portada para el tema de este Short');
        let cover;
        if($('loteAICover').checked && S.oa){ try{ li.textContent = li.textContent.replace(/—.*$/,'— portada con IA…'); cover = await makeCoverAI(cb.item, Math.max(0.2,cb.start||0.5), cb.frame, st.coverText || $('screenTitle').value, j.cat); }catch(e){ loteLog('Portada con IA falló ('+e.message.slice(0,90)+'), uso la rápida.', 'bad'); } }
        if(!cover) cover = await makeCover(cb.item, Math.max(0.2,cb.start||0.5), cb.frame, st.coverText || $('screenTitle').value, j.cat);
        const texts = textsToTxt(pubTexts(['es','en','pt','fr']));
        if($('loteDrive').checked){ li.textContent = li.textContent.replace(/—.*$/,'— subiendo a Drive…');
          await dUpload(blob, name, '08_SHORTS_LISTOS'); await dUpload(cover, baseName+'_PORTADA.jpg', '08_SHORTS_LISTOS'); await dUpload(new Blob([texts],{type:'text/plain'}), baseName+'_TEXTOS.txt', '08_SHORTS_LISTOS'); }
        li.textContent = (k+1)+'/'+jobs.length+' ✓ '+name; li.className='ok';
        [[blob,name,'vídeo'],[cover,baseName+'_PORTADA.jpg','portada'],[new Blob([texts],{type:'text/plain'}),baseName+'_TEXTOS.txt','textos']].forEach(([bl,nm,lab])=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(bl); a.download=nm; a.textContent=lab; li.appendChild(a); });
        const pv = document.createElement('video'); pv.src = URL.createObjectURL(blob); pv.controls = true; pv.className='lotevid'; li.appendChild(pv);
        done.push(name);
      }catch(e){ li.textContent = (k+1)+'/'+jobs.length+' ✗ '+CATS[j.cat].label+': '+e.message; li.className='bad'; }
    }
    if(done.length) save('lastLote', Date.now());
    loteLog('Terminado: '+done.length+' de '+jobs.length+' Shorts'+($('loteDrive').checked?' guardados en 08_SHORTS_LISTOS.':'.'), done.length?'ok':'bad');
  }catch(e){ loteLog(e.message, 'bad'); }
  b.disabled=false;
};

renderBasket(); setStatus(); showMarks();
window.PZ_DEBUG = { snapCuts, hookEndFrom, mapScene, clipCap, st, S, render, plan, planMachine, normalizeLoudness, measureLufs, addToBasket, renderLib, planLote, skinPriority, clipsFor, tokenEvidence, pickRewardPath, loteOrder, makeScript, pubTexts, inferReward, ownMap, hookMedia, tweetMedia, scoreClip, pickRanked, coherentSkinSequence, editorialAllowed };
})();
