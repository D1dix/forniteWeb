// PREMIAZO Studio — app estática (GitHub Pages). Sin servidor: claves en localStorage de este navegador.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const W = 1080, H = 1920, FPS = 30;
const LS = 'premiazo_v1_';
const DEF = {
  el:'', voiceEs:'9iaRiYAiGlZImkI1Ruyh', voiceEn:'TX3LPaxmHKxFdv7VOQHJ',
  gid:'', root:'PREMIAZO_Biblioteca_V2',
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
const APP_VERSION='6.0';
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
    const r = await gfetch(DQ+'?q='+encodeURIComponent(q)+'&fields=nextPageToken,files(id,name,mimeType,size,createdTime,shortcutDetails(targetId,targetMimeType))&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true'+(page?'&pageToken='+page:''));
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
    else {
      // Google Docs y shortcuts no son MP4 binarios aunque se llamen .mp4.
      // Evita el error Drive 403: Only files with binary content can be downloaded.
      const native = /^application\/vnd\.google-apps\./.test(k.mimeType||'');
      const wrongVideoMime = isVideo(k.name) && !!k.mimeType &&
        !/^video\//.test(k.mimeType) && k.mimeType!=='application/octet-stream';
      if(native || wrongVideoMime){
        st.driveSkipped=st.driveSkipped||[];
        st.driveSkipped.push({name:k.name, folder:path, mimeType:k.mimeType, id:k.id});
        continue;
      }
      st.lib.push({id:'d_'+k.id, did:k.id, name:k.name, folder:path||'(raíz)', size:+k.size||0,
        mimeType:k.mimeType||'', created:Date.parse(k.createdTime||'')||0, src:'drive'});
    }
  }
}
// Descarga de Drive con límite de tiempo y mensaje de archivo concreto.
async function dBlob(item){
  if(cache.has(item.id)) return cache.get(item.id);
  let blob;
  if(item.src==='local') blob = item.file;
  else {
    if(/^application\/vnd\.google-apps\./.test(item.mimeType||''))
      throw new Error('El archivo '+item.name+' es un documento/atajo de Google, no un MP4. Vuelve a subir el archivo binario original.');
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
    st.lib = st.lib.filter(x=>x.src==='local'); st.folderIds = {'':root}; st.driveSkipped=[];
    await dWalk(root, '');
    renderLib();
    const skipped=st.driveSkipped.length;
    const numSkins=st.lib.filter(x=>/^02_SKINS\//i.test(x.folder||'')&&(isVideo(x.name)||isImage(x.name))).length;
    const msg='Biblioteca cargada: '+st.lib.length+' archivos binarios · 02_SKINS: '+numSkins+ ' archivos multimedia'+
      (skipped?' · '+skipped+' documento(s) o atajo(s) excluidos para evitar errores 403.':'');
    $('libInfo').textContent=msg; toast(msg,skipped?8000:3500);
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
    const list = st.lib.filter(x=>x.src==='local' && (isVideo(x.name)||isImage(x.name)));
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
  if($('v51MediaCount')) $('v51MediaCount').textContent=String(st.lib.length);
  const skinNames=[...new Set(st.lib.filter(x=>/^02_SKINS\//i.test(x.folder||'') && (isVideo(x.name)||isImage(x.name)))
    .map(x=>skinOf(x.name)).filter(x=>x && !['TOKEN','BUG','MAPA','OTRO','LOBO_Y_GATO','PICO','PAVOS'].includes(x)))];
  if($('v51SkinsCount')) $('v51SkinsCount').textContent=String(skinNames.length);
  $('libGrid').innerHTML = items.slice(0,500).map(x => '<div class="item"><div class="nm">'+(isPreferred(x)?'⭐ ':'')+esc(x.name)+'</div><div class="fd">'+esc(x.folder)+(x.size?' · '+(x.size/1048576).toFixed(1)+' MB':'')+v59OriginTag(x)+'</div><div class="acts">'+((isVideo(x.name)||isImage(x.name))?'<button class="ghost" data-v="'+esc(x.id)+'">'+(isImage(x.name)?'Imagen':'Ver')+'</button><button data-a="'+esc(x.id)+'">＋</button><button class="ghost" data-star="'+esc(x.id)+'" title="'+(isPreferred(x)?'Quitar prioridad':'Marcar clip favorito')+'">'+(isPreferred(x)?'⭐':'☆')+'</button>':'')+'</div></div>').join('');
  const skins = [...new Set(st.lib.filter(x=>x.folder.startsWith('02_SKINS')||x.folder.startsWith('03_')||x.folder.startsWith('10_CLIPS_IMPORTADOS')).map(x=>skinOf(x.name)))].filter(s=>!['TOKEN','BUG','OTRO','NOTICIA','MAPA','LOBO_Y_GATO','PICO','PAVOS'].includes(s)).sort();
  const skinsAll=[...new Set([...skins, ...((window.PZ_V59_DATA&&window.PZ_V59_DATA.skins)||[])])];
  $('skinlist').innerHTML = skinsAll.map(s=>'<option value="'+esc(s)+'">').join('');
  if(typeof v592AudioUI==='function' && $('v592AudioRow')) v592AudioUI();
  if(typeof v54LibraryStatus==='function') v54LibraryStatus();
  const mus = st.lib.filter(x=>isAudio(x.name) && (/^06_MUSICA_Y_SONIDOS\/Musica_libre/.test(x.folder) || /^10_CLIPS_IMPORTADOS/.test(x.folder)) && !/voz_ejemplo|voice_sample|sfx__|efecto|whoosh/i.test(x.name));
  $('libMusic').innerHTML = '<option value="">— ninguna —</option>' + mus.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
}
$('libSearch').oninput = renderLib; $('libFolder').onchange = renderLib;
let previewItem = null;
$('libGrid').addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return;
  const it = st.lib.find(x=>x.id===(b.dataset.v||b.dataset.a||b.dataset.star)); if(!it) return;
  if(b.dataset.star){ togglePreferred(it); return; }
  if(b.dataset.a){ addToBasket(it); return; }
  b.disabled = true; try{ const c = await dBlob(it); previewItem = it; const still=isImage(it.name); $('previewVideo').hidden=still; $('previewStill').hidden=!still; if(still){$('previewVideo').pause();$('previewVideo').removeAttribute('src');$('previewStill').src=c.url;}else{$('previewStill').removeAttribute('src');$('previewVideo').src=c.url;$('previewVideo').play().catch(()=>{});} $('previewName').textContent = it.name; $('previewBox').hidden=false; }catch(err){ toast(err.message); } b.disabled=false;
});
$('btnMarkMachine').onclick = () => {
  if(!previewItem || isImage(previewItem.name)) return toast('Abre primero un vídeo de máquina con «Ver».');
  if(!ownMap(previewItem)) return toast('Para la caja fuerte marca un clip clasificado de nuestra isla en 07_CLIPS_NUESTRO_MAPA.',6000);
  const at = $('previewVideo').currentTime;
  machineMarks.push({id:previewItem.id, name:previewItem.name, t:Math.max(0, +(at-2).toFixed(2))});
  save('machineMarks', machineMarks); showMarks();
  toast('📍 Marcado '+previewItem.name+' a los '+at.toFixed(1)+' s. Ya lo usa el formato «Máquina → sale skin».', 5000);
};
$('btnUndoMark').onclick = () => { if(machineMarks.pop()){ save('machineMarks', machineMarks); showMarks(); toast('Última marca borrada.'); } };
$('btnAddPreview').onclick = () => { if(previewItem) addToBasket(previewItem, isImage(previewItem.name)?0:+$('previewVideo').currentTime.toFixed(1)); };
function addToBasket(it, start=0){ st.basket.push({item:it, start, dur:0, frame:'auto'}); renderBasket(); toast('Añadido: '+it.name); if(!$('skin').value) $('skin').value = skinOf(it.name); }
function renderBasket(){
  $('basket').innerHTML = st.basket.map((b,i)=>'<li'+(st.v53TemplateId?' class="v53-line"':'')+'>'+(st.v53TemplateId?'<div class="v53-current">Escena '+(i+1)+': '+esc(b.v53Slot||'')+'</div>':'')+'<span class="nm">'+(i===0?'🎣 ':i===st.basket.length-1&&i>0?'🏁 ':'')+esc(b.item.name)+'</span><input type="number" step="0.1" min="0" value="'+b.start+'" data-i="'+i+'" title="Segundo de inicio"><select data-f="'+i+'" title="Encuadre">'+[['auto','Auto'],['L','Izquierda'],['C','Centro'],['R','Derecha'],['full','Entero']].map(o=>'<option value="'+o[0]+'"'+(b.frame===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select>'+(st.v53TemplateId?'<input class="v53-length" type="number" step="0.5" min="0.5" max="12" value="'+b.dur+'" data-v53dur="'+i+'" title="Duración en el Short (segundos)">'+v53ChoiceHTML(b,i):'')+'<button class="ghost" data-up="'+i+'">↑</button><button class="ghost" data-del="'+i+'">✕</button></li>').join('') || '<li><span class="nm">Sin clips todavía</span></li>';
}
$('basket').addEventListener('input', e => { const i=e.target.dataset.i; if(i!==undefined) st.basket[i].start = +e.target.value||0; const d=e.target.dataset.v53dur;if(d!==undefined)st.basket[+d].dur=Math.max(.5,Math.min(12,+e.target.value||2)); });
$('basket').addEventListener('change', e => { const f=e.target.dataset.f; if(f!==undefined) st.basket[f].frame = e.target.value; const n=e.target.dataset.v53item;if(n!==undefined){const it=st.lib.find(x=>x.id===e.target.value);if(it){st.basket[+n].item=it;st.basket[+n].start=0;renderBasket();}} });
$('basket').addEventListener('click', e => {
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.del!==undefined){st.basket.splice(+b.dataset.del,1);if(st.v53TemplateId)toast('Escena retirada. La plantilla queda incompleta hasta que la restaures.');}
  if(b.dataset.up!==undefined && +b.dataset.up>0){ const i=+b.dataset.up; [st.basket[i-1],st.basket[i]]=[st.basket[i],st.basket[i-1]]; }
  renderBasket();
});

// Rellena el Short con clips de la skin: presentación (gancho), gameplay con la skin y taquilla (revelación)
// Biblioteca limpia: un solo archivo por nombre (el de la carpeta buena), sin las versiones «con_titulo» si existe la «sin_titulo»,
// y nada que no sea del mapa dentro de 07_CLIPS_NUESTRO_MAPA/Gameplay (copias puestas ahí por error)
function cleanLib(list){
  const names = new Set(list.map(x=>x.name));
  const bad = x => (/_con_titulo/i.test(x.name) && names.has(x.name.replace(/_con_titulo/i,'_sin_titulo'))) || (/07_CLIPS_NUESTRO_MAPA\/Gameplay/.test(x.folder) && !/^MAPA__/.test(x.name));
  const seen = new Set(); return list.filter(x => { if(bad(x)) return false; const k = String(x.did || (x.folder+'|'+x.name)).toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true; });
}
// Los 447 archivos se muestran en Biblioteca; los exports/referencias quedan fuera del montaje automatico.
const editorialAllowed = x => !/^07_CLIPS_NUESTRO_MAPA_(?:RESPALDO|ANTERIOR)/i.test(x.folder||'') && !/^(05_VIDEOS_EJEMPLO|08_SHORTS_LISTOS|09_NUESTROS_SHORTS_HECHOS|13_REFERENCIAS_REPLICA)/i.test(x.folder||'') && !/\/(?:Fuentes_pesadas|Variantes|Archivados_metodos_antiguos)(?:\/|$)/i.test(x.folder||'') && !/^(EJEMPLO|NUESTRO|REF)__/i.test(x.name||'') && !(/07_CLIPS_NUESTRO_MAPA\/Gameplay/i.test(x.folder||'') && !/^MAPA__/.test(x.name||''));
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
  if(/horizontal_original|__recompensa_con_titulo|^MAPA__gameplay_0[1-6]_/i.test(n)) score-=20;
  if(/pantalla_reclamar|aparece_en_partida/i.test(n) && /01_TOKEN/i.test(f)) score-=8;
  if(x.size && x.size>50*1024*1024) score-=18;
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
  const pool=v5Pool(skin).filter(x=>!/victoria|victory.royale/i.test(x.name));
  const used=new Set();
  const intro=pickRanked(pool.filter(x=>/Cuando_sale_inicio_y_final|Imagenes|__inicio|__taquilla|__cuerpo|__estilo/i.test(x.folder+'/'+x.name) && !v56SharedMission(x,skin)),'intro',skin,nIntro,used);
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
const ownMap = x => !!x && /^07_CLIPS_NUESTRO_MAPA(?:\/|$)/.test(x.folder||'') && !/\/Variantes(?:\/|$)/i.test(x.folder||'') && /^MAPA__/.test(x.name) && !NOT_OWN.test(x.name);
const xpNodeClips = () => vids().filter(x=>ownMap(x) && /^MAPA__nodo_xp__/i.test(x.name)); // maquina_xp sin confirmar NO equivale a nodo XP
const vaultClips = () => vids().filter(x=>ownMap(x) && (/^MAPA__caja_fuerte__(?:\d+)/i.test(x.name) || /^MAPA__(registradora|caja_abierta|boton)__/.test(x.name) || /^MAPA__maquina_interaccion_x__/i.test(x.name)));
// Llegada, maquina roja y senales XP no acreditan automaticamente apertura ni entrega.
const approachClips = () => vids().filter(x=>ownMap(x) && /gameplay_(?:07|08|09|11)_|caja_fuerte_01\.|recorrido_corto|caja_acercamiento/i.test(x.name));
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
const ownGameplay = () => vids().filter(x=>ownMap(x) && /^MAPA__(?:gameplay|recorrido)/i.test(x.name));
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
// PREMIAZO v5: estructuras reutilizables para SKIN y REACCION. No mezclan skins ni
// reutilizan metraje de otros Shorts EJEMPLO__; solo sirven de guía de estructura.
const V5_TEMPLATES = Object.freeze({
  skin_crash:     {kind:'skin',label:'Recorrido Crash',  slots:['intro','action','action','reveal'],cat:'FREE_SKIN'},
  skin_fishmummy: {kind:'skin',label:'Fishmummy',       slots:['intro','action','reveal'],cat:'FREE_SKIN'},
  skin_freddy:    {kind:'skin',label:'Freddy actualización',slots:['intro','action','action','reveal'],cat:'FREE_SKIN'},
  react_grefg:    {kind:'reaction',label:'Reacción GREFG',slots:['reaction','intro','action','reveal'],cat:'STREAMER_REACTION'},
  react_speed:    {kind:'reaction',label:'Reacción SPEED',slots:['intro','reaction','action','reveal'],cat:'STREAMER_REACTION'}
});
const v5SavedLayouts=load('v5SavedLayouts', []);
const v5Id=()=>($('v5Template')?.value||'');
const v5Normalize=s=>String(s||'').trim().toUpperCase().replace(/\s+/g,'_');
// Incluye vídeo e imagen de todas las subcarpetas de 02_SKINS.
// LOBO_Y_GATO es material del evento compartido, pero no una skin desbloqueada.
function v56SharedMission(x,subject){
  return /^(LOBO_MUERTE|GATO_CON_BOTAS)$/.test(subject) &&
    /^02_SKINS\/(?:Imagenes|Misiones)(?:\/|$)/i.test(x.folder||'') &&
    /^LOBO_Y_GATO__mision_completada\.(?:mp4|jpe?g|png|webp)$/i.test(x.name||'');
}
function v5Pool(skin){
  const s=v5Normalize(skin);
  return media().filter(x=>/^(02_SKINS\/|10_CLIPS_IMPORTADOS)/i.test(x.folder||'') &&
    (skinOf(x.name)===s || v56SharedMission(x,s)) &&
    !/(?:__pico|^PICO_|PAVOS|pico_hoces|__mochila)/i.test(x.name));
}
function v5ReactionPool(skin){
  const s=v5Normalize(skin);
  return vids().filter(x=>/^(03_REACCIONES\/Videos|10_CLIPS_IMPORTADOS)/.test(x.folder||'') &&
    /^REACCION__/.test(x.name) && x.name.split('__')[1]===s);
}
function v5TemplateClips(id,skin,ignoreKeys=new Set()){
  const t=V5_TEMPLATES[id];if(!t)return {skin,clips:[],error:'Plantilla inexistente'};
  const pool=v5Pool(skin), used=new Set(ignoreKeys);
  // Cada slot consume otro clip; la prioridad de favoritas e historial la da scoreClip.
  const intro=pool.filter(x=>/Cuando_sale_inicio_y_final|__inicio|__taquilla|__cuerpo|__estilo/i.test(x.folder+'/'+x.name));
  // Los pares de reacción (CRASH, CHARLIE, SILVER...) no tienen gameplay BR propio.
  // En ese caso mostrar otra pose/presentación de ESA MISMA SKIN, no bloquearlo ni mezclar otras skins.
  const realAction=pool.filter(x=>/Gameplay_con_la_skin|__gameplay/i.test(x.folder+'/'+x.name));
  const action=realAction.length?realAction:(t.kind==='reaction'?pool.filter(x=>/__final|taquilla|estilo|__inicio/i.test(x.name)):[]);
  const reveal=pool.filter(x=>/Recompensa_completa|__final|__recompensa|mision_completada/i.test(x.folder+'/'+x.name));
  const reaction=v5ReactionPool(skin);
  const chosen=[];
  for(const slot of t.slots){
    const candidates={intro,action,reveal,reaction}[slot];
    // Nunca sustituir una reacción por gameplay ni una recompensa por una imagen de otra skin.
    const picked=pickRanked(candidates,slot==='reaction'?'hook':slot,skin,1,used)[0];
    if(picked) chosen.push({item:picked,start:0.2,dur:0,frame:'auto',v5Slot:slot});
  }
  if(!chosen.some(x=>x.v5Slot==='intro'))return {skin,clips:[],error:'Falta presentación de '+skin};
  if(t.kind==='skin'&&!chosen.some(x=>x.v5Slot==='action'))return {skin,clips:[],error:'Falta gameplay de '+skin};
  if(t.kind==='reaction'&&!chosen.some(x=>x.v5Slot==='reaction'))return {skin,clips:[],error:'No hay reacción etiquetada para '+skin};
  // Si no hay recompensa, se puede previsualizar, pero no se promete desbloqueo.
  return {skin,clips:chosen,islandLast:true,reward:null,templateId:id,
    hasReveal:chosen.some(x=>x.v5Slot==='reveal'),missing:chosen.some(x=>x.v5Slot==='reveal')?'':'Sin clip de recompensa final'};
}
function v5BuildScript(next=false){
  const id=st.v5TemplateId||v5Id();const t=V5_TEMPLATES[id]; if(!t)return false;
  const sk=($('skin').value||'').trim().replace(/_/g,' '), es=$('lang').value==='es';
  const sharedMission=st.basket.some(x=>/^LOBO_Y_GATO__mision_completada/i.test(x.item?.name||''));
  const hasReveal=!sharedMission && st.basket.some(x=>x.v5Slot==='reveal' || (/^02_SKINS/.test(x.item.folder||'') && /recompensa|__final/i.test(x.item.name)));
  const variant=(st.tplIdx+(next?1:0))%3;
  if(next) st.tplIdx++;
  const hookES=t.kind==='reaction'?[
    `¡NO SE ESPERABA LO DE ${sk.toUpperCase()}!`,
    `¡MIRA ESTA REACCIÓN A ${sk.toUpperCase()}!`,
    `¿HAS VISTO LA REACCIÓN A ${sk.toUpperCase()}?`][variant]:[
    hasReveal?`¿CÓMO CONSEGUIR ${sk.toUpperCase()}?`:`¡MIRA ${sk.toUpperCase()} EN PARTIDA!`,
    `¡MIRA LA NUEVA SKIN ${sk.toUpperCase()}!`,
    `¡ESTA SKIN ES UNA LOCURA!`][variant];
  const hookEN=t.kind==='reaction'?`LOOK AT THIS ${sk.toUpperCase()} REACTION!`:(hasReveal?`HOW TO GET ${sk.toUpperCase()}?`:`${sk.toUpperCase()} GAMEPLAY!`);
  const lines=es ? {
    hook:hookES,
    voice:t.kind==='reaction'?[
      `No me esperaba esta reacción a ${sk}. Mira primero su reacción, después la skin en partida${hasReveal?', y al final la pantalla de recompensa':''}. El código de nuestro mapa está en pantalla.`,
      `Espera a ver cómo reacciona al descubrir ${sk}. Te enseño la skin, una partida con ella${hasReveal?' y su recompensa al final':''}. Para explorar nuestro mapa, usa el código de la pantalla.`,
      `La reacción a ${sk} lo dice todo. Fíjate en la skin y en su gameplay${hasReveal?'; al final aparece la pantalla de recompensa':''}. El código de nuestra isla lo tienes aquí.`
    ][variant]:[
      `Mira ${sk}: primero te enseño cómo es, luego gameplay real con la skin${hasReveal?', y al final la pantalla de recompensa':''}. Si quieres explorar las zonas de recompensas de nuestro mapa, tienes el código en pantalla.`,
      `¿Has visto ya ${sk}? Empiezo enseñándote la skin y después cómo queda en Battle Royale${hasReveal?'. Quédate para ver la pantalla final de recompensa':''}. También tienes nuestro código en pantalla.`,
      `No te pierdas el final de ${sk}. Aquí tienes su presentación, los mejores momentos de gameplay${hasReveal?' y la recompensa que aparece en el vídeo':''}. Puedes visitar nuestra isla con el código que ves.`
    ][variant],
    title:t.kind==='reaction'?`REACCIÓN A ${sk.toUpperCase()}`:`${sk.toUpperCase()} · GAMEPLAY${hasReveal?' Y RECOMPENSA':''}`, 
    cover:t.kind==='reaction'?`¡MIRA SU REACCIÓN!`:`${sk.toUpperCase()} · ${hasReveal?'RECOMPENSA':'GAMEPLAY'}`
  } : {
    hook:hookEN,
    voice:t.kind==='reaction'?[
      `Watch this reaction to ${sk}. Then see the outfit in action${hasReveal?' and the reward screen at the end':''}. Our island code is on screen.`,
      `You have to see the response to ${sk}. First the reaction, then gameplay${hasReveal?', followed by the reward reveal':''}. Find our island with the code on screen.`,
      `That reaction to ${sk} is wild. Here's the outfit and how it looks in a match${hasReveal?', including the final reward screen':''}. Use the island code on screen.`
    ][variant]:[
      `Check out ${sk}. First the outfit, then actual gameplay${hasReveal?', and the reward screen at the end':''}. Explore our island using the code on screen.`,
      `Have you seen ${sk} yet? Here's the outfit in Battle Royale${hasReveal?' plus the reward screen at the end':''}. The code to our island is on screen.`,
      `Stay for the end of this ${sk} video. You'll see the outfit, different gameplay moments${hasReveal?' and the reward reveal':''}. Our island code is on screen.`
    ][variant],
    title:t.kind==='reaction'?`${sk.toUpperCase()} REACTION`:`${sk.toUpperCase()} GAMEPLAY${hasReveal?' & REWARD':''}`, 
    cover:t.kind==='reaction'?'REACTION!':`${sk.toUpperCase()} ${hasReveal?'REWARD':'GAMEPLAY'}`
  };
  st.curTpl='v5|'+id+'|'+variant;
  st.story={group:'v5',index:variant,cat:$('cat').value,signature:storySignature()};
  $('hook').value=lines.hook; $('voiceText').value=lines.voice;
  $('screenTitle').value=lines.title; $('coverText').value=lines.cover;st.coverText=lines.cover;
  st.revealText=hasReveal?(es?'RECOMPENSA FINAL':'REWARD REVEAL'):'';
  st.reveal2Text='';st.midText=es?'MIRA EL GAMEPLAY':'WATCH THE GAMEPLAY';
  st.bubble=false;st.teaser=false;st.fixedTitle=false;st.montage=false;
  $('factsNote').textContent=hasReveal?'Plantilla v5: misma skin en presentación, gameplay y recompensa.':'Plantilla v5: no hay escena final de recompensa; no se afirma un desbloqueo.';
  $('factsNote').className='hint ok';
  st.voice=null;st.words=[];st.cover=null;$('voicePlayer').hidden=true;
  return true;
}
function v5Present(id,skin,render=true){
  st.v53TemplateId='';st.v53Plan=null;
  const r=v5TemplateClips(id,v5Normalize(skin));
  if(r.error){$('v5Status').textContent=r.error;return r;}
  st.v5TemplateId=id;st.basket=r.clips;st.reward=null;st.islandLast=true;
  $('cat').value=($('cat').value==='SKIN_PLAY' && V5_TEMPLATES[id].kind==='skin')?'SKIN_PLAY':V5_TEMPLATES[id].cat;$('skin').value=v5Normalize(skin);
  if(render){renderBasket();st.tplIdx=0;v5BuildScript();}
  $('v5Status').textContent='✓ '+r.clips.map(x=>x.v5Slot+': '+x.item.name).join(' → ')+(r.missing?' · '+r.missing:'');
  return r;
}
function v5SelectBatch(n,prio,main){
  const usedSkin=new Set(hist.filter(h=>h.date===today()).map(h=>h.skin));
  const usedKeys=new Set(), jobs=[];const ids=Object.keys(V5_TEMPLATES);
  const candidates=[main,...prio].filter((x,i,a)=>x&&a.indexOf(x)===i);
  const recentTemplate=hist.slice(-12).map(h=>h.templateId).filter(Boolean);
  const ordered=ids.slice().sort((a,b)=>recentTemplate.filter(x=>x===a).length-recentTemplate.filter(x=>x===b).length);
  for(const skin of candidates){
    if(jobs.length>=n)break;
    if(usedSkin.has(skin))continue;
    const options=ordered.map(id=>v5TemplateClips(id,skin,usedKeys)).filter(r=>r.clips.length>1&&!r.error)
      .sort((a,b)=>Number(b.hasReveal)-Number(a.hasReveal));
    if(!options.length)continue;
    const pick=options.find(r=>!jobs.some(j=>j.templateId===r.templateId))||options[0];
    pick.clips.forEach(c=>usedKeys.add(clipKey(c.item)));
    usedSkin.add(skin);
    jobs.push({cat:V5_TEMPLATES[pick.templateId].cat,skin,basket:pick.clips,reward:null,islandLast:true,templateId:pick.templateId});
  }
  return jobs;
}
function v5RefreshSaved(){
  $('v5Saved').innerHTML='<option value="">— Elige un montaje guardado —</option>'+v5SavedLayouts.map((v,i)=>'<option value="'+i+'">'+esc(v.name)+'</option>').join('');
}
$('v5Template').onchange=()=>{st.v5TemplateId=v5Id();st.story=null;save('v5SelectedTemplate',v5Id());$('v5TemplateNote').textContent=v5Id()?'Usa escenas nuevas de la misma skin; el ejemplo solo define el ritmo y el orden.':'Generador clásico';};
$('v5Template').value=load('v5SelectedTemplate',''); $('v5Template').onchange();
$('btnV5Compose').onclick=()=>{if(!v5Id())return toast('Elige primero un estilo de montaje.');const skin=v5Normalize($('skin').value);if(!skin)return toast('Indica la skin protagonista.');v5Present(v5Id(),skin);};
$('btnV5Save').onclick=()=>{if(!st.basket.length)return toast('Primero prepara un montaje con clips.');const name=prompt('Nombre de tu plantilla personalizada:','Mi montaje '+($('skin').value||''));if(!name)return;
  v5SavedLayouts.push({name:name.trim(),skin:v5Normalize($('skin').value),templateId:st.v5TemplateId||v5Id(),clips:st.basket.map(b=>({id:b.item.id,name:b.item.name,folder:b.item.folder,start:b.start,frame:b.frame,v5Slot:b.v5Slot||''}))});
  save('v5SavedLayouts',v5SavedLayouts);v5RefreshSaved();toast('Montaje guardado en este navegador.');};
$('btnV5Sync').onclick=async()=>{
  if(!v5SavedLayouts.length)return toast('Primero guarda una plantilla personalizada.');
  const b=$('btnV5Sync');b.disabled=true;
  try{
    const root=st.folderIds['']||await dFindFolder(S.root);
    if(!root)throw Error('Conecta Google Drive antes de guardar.');
    const folder=await dEnsureFolder('11_PLANTILLAS_V5',root);
    const blob=new Blob([JSON.stringify({schema:1,version:'5.0',saved:v5SavedLayouts},null,2)],{type:'application/json'});
    await dUploadTo(blob,'PLANTILLAS_V5_'+new Date().toISOString().slice(0,10)+'_'+Date.now()+'.json',folder);
    toast('Copia de las plantillas guardada en 11_PLANTILLAS_V5 ✓');
  }catch(e){toast('No se pudo guardar en Drive: '+e.message,8000);}
  finally{b.disabled=false;}
};
$('v5Saved').onchange=()=>{if($('v5Saved').value==='')return;const v=v5SavedLayouts[+$('v5Saved').value];if(!v)return;const basket=v.clips.map(c=>{const it=st.lib.find(x=>x.id===c.id)||st.lib.find(x=>x.name===c.name&&x.folder===c.folder);return it?{item:it,start:c.start,frame:c.frame,dur:0,v5Slot:c.v5Slot}:null}).filter(Boolean);
  if(basket.length<2)return toast('Faltan archivos de esta plantilla. Carga Drive primero.');
  st.v5TemplateId=v.templateId;st.basket=basket;st.islandLast=true;st.reward=null;$('skin').value=v.skin;
  if(V5_TEMPLATES[v.templateId]){$('v5Template').value=v.templateId;$('cat').value=V5_TEMPLATES[v.templateId].cat;}
  renderBasket();st.tplIdx=0;v5BuildScript();toast('Montaje recuperado: '+v.name);};
v5RefreshSaved();

function v51SelectBatch(n,prio,main){
  const nWanted=Math.max(1,Math.min(10,+n||6));
  const day=Math.floor(Date.now()/864e5);
  const ordered=V51_CATEGORIES.map(x=>x.id);
  // Six distinct campaign goals first; a second round for 10 videos.
  const usedSkin=new Set(hist.filter(h=>h.date===today()).map(h=>h.skin).filter(Boolean));
  const usedClips=new Set(), usedTemplates=new Set(), jobs=[];
  const skins=[main,...prio].map(v5Normalize).filter((x,i,a)=>x && a.indexOf(x)===i);
  for(let turn=0;turn<Math.max(1,Math.ceil(nWanted/6));turn++){
    const cats=turn?ordered.slice((day+turn)%ordered.length).concat(ordered.slice(0,(day+turn)%ordered.length)):ordered;
    for(const cat of cats){
      if(jobs.length>=nWanted)break;
      if(cat==='FREE_SKIN'||cat==='SKIN_PLAY'||cat==='STREAMER_REACTION'){
        let picked=null;
        for(const skin of skins.filter(x=>!usedSkin.has(x))){
          const styles=Object.entries(V5_TEMPLATES).filter(([,t])=>t.kind===(cat==='STREAMER_REACTION'?'reaction':'skin')).sort(([a],[b])=>Number(usedTemplates.has(a))-Number(usedTemplates.has(b)));
          for(const [id] of styles){
            const r=v5TemplateClips(id,skin,usedClips);
            if(!r.error && r.clips.length>=2){picked={cat,skin,basket:r.clips,reward:null,islandLast:true,templateId:id};break;}
          }
          if(picked)break;
          if(cat==='SKIN_PLAY'){const r=clipsFor('SKIN_PLAY',skin);if(r.clips.length>=2){picked={cat,skin,basket:r.clips,reward:r.reward||null,islandLast:!!r.islandLast,templateId:''};break;}}
        }
        if(!picked)continue;
        jobs.push(picked);usedSkin.add(picked.skin);if(picked.templateId)usedTemplates.add(picked.templateId);picked.basket.forEach(x=>usedClips.add(clipKey(x.item)));
      }else{
        const r=clipsFor(cat,'');
        if(r.clips.length<2)continue;
        const fresh=r.clips.filter(x=>!usedClips.has(clipKey(x.item)));
        const basket=fresh.length>=2?fresh:r.clips;
        if(basket.length<2)continue;
        jobs.push({cat,skin:'',basket,reward:r.reward||null,islandLast:!!r.islandLast,templateId:''});
        basket.forEach(x=>usedClips.add(clipKey(x.item)));
      }
    }
  }
  return jobs;
}

$('btnPreviewV5').onclick=async()=>{const b=$('btnPreviewV5');b.disabled=true;$('loteLog').innerHTML='';try{
  if(!st.lib.length)throw Error('Carga primero la biblioteca de Drive.');
  const skins=await skinPriority(),main=v5Normalize($('loteSkin').value)||skins[0];
  const jobs=v51SelectBatch(+$('loteN').value,skins,main);
  if(!jobs.length)throw Error('No hay suficientes clips compatibles para crear estos Shorts. Importa más material o carga Drive.');
  jobs.forEach((j,i)=>loteLog((i+1)+'. '+(V51_CATEGORIES.find(c=>c.id===j.cat)?.name||j.cat)+(j.skin?' · '+j.skin:'')+(j.templateId?' · '+V5_TEMPLATES[j.templateId].label:'')+' · '+j.basket.map(x=>x.item.name).join(' → '),'ok'));
  loteLog('Plan previo: '+jobs.length+' vídeos. No se ha gastado ningún crédito de API.');
}catch(e){loteLog(e.message,'bad');}finally{b.disabled=false;}};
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
    return {skin:'TOKEN', clips:filler(clips,2,topicClips('token',2)), islandLast:!vault};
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
    return {skin:'', clips:filler([{item:news[0], start:0, dur:0, frame:isImage(news[0].name)?'C':'auto'}, ...(g?[B(g)]:[])],2), islandLast:true};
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
    const g=ownGameplay(), used=new Set();
    const first=pickRanked(g.filter(x=>/cuenta_atras|entrada|gameplay_07_/i.test(x.name)),'intro','',1,used);
    const next=pickRanked(g.filter(x=>/pasillo|camino|gameplay_08_|gameplay_11_/i.test(x.name)),'action','',1,used);
    const approach=pickRanked(g.filter(x=>/hacia_la_caja|gameplay_09_/i.test(x.name)),'action','',1,used);
    const opening=pickRanked([...vaultClips(),...g.filter(x=>/gameplay_10_|tesoro/i.test(x.name))],'reveal','',1,used);
    const clips=[...first,...next,...approach,...opening].map((item,i)=>({item,start:i===0?0.1:0.3,dur:0,frame:'auto'}));
    return {skin:'', clips:filler(clips,2,g), reward:'sala'};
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
  if(cat==='MAP_DISCOVERY'){
    const originals=pickRanked(vids().filter(x=>/^OTRO__(gameplay|caja_fuerte|recompensa)/i.test(x.name)),'action','',3);
    const g=[...originals,...pickRanked(ownGameplay().filter(x=>!originals.includes(x)),'map','',Math.max(0,3-originals.length))];
    return {skin:'', clips:g.map(B),islandLast:true};
  }
  if(cat==='STREAMER_REACTION'){
    const withR = [...new Set(vids().filter(x=>/^(03_REACCIONES\/Videos|10_CLIPS_IMPORTADOS)/.test(x.folder||'') && /^REACCION__/.test(x.name)).map(x=>skinOf(x.name)))];
    const rs = withR.includes(skin) ? skin : shuffle(withR)[0];
    const reac = vids().filter(x=>/^REACCION__/.test(x.name) && x.name.split('__')[1]===rs);
    const ini = pickRanked(reac.filter(x=>/inicio|sale/.test(x.name)),'intro',rs,1)[0] || pickRanked(reac,'intro',rs,1)[0], fin = pickRanked(reac.filter(x=>/final/.test(x.name) && x!==ini),'reveal',rs,1)[0];
    const sc = skinClips(rs, 1, 1, 0);
    return {skin:rs, clips:[...sc.intro, ini, ...sc.game, fin].filter(Boolean).map(B)};
  }
  if(cat==='FORTNITE_GLITCH'){
    // Bugs de Battle Royale (coche volando, etc.) → al final buscador + mapa + código
    const g=pickRanked(vids().filter(x=>/bug|glitch|^TOKEN__br_|^BR__|^BUG__/i.test(x.name)),'action','',3);
    const hook=pickRanked(hookMedia('any').filter(x=>/bug|glitch|fallo|error/i.test(x.name)),'hook','',1);
    return {skin:'', clips:filler([...hook,...g].map(B),2,g), islandLast:true};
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
    return {skin: topic==='skin' ? skin : '', clips:[...hook.map(x=>({item:x, start:0, dur:0, frame: isImage(x.name)?'C':'auto'})), ...extra.map(B), ...(g?[B(g)]:[])], islandLast:true};
  }
  if(cat==='FREE_VBUCKS'){
    // Pavos: pantalla de pavos + reacción del streamer → gameplay propio + código (nunca se promete pavos reales)
    const pv = vids().filter(x=>/pavos|v.bucks|vbucks/i.test(x.folder+'/'+x.name));
    const ini = shuffle(pv.filter(x=>/inicio|sale|pantalla/i.test(x.name))).slice(0,2), fin = shuffle(pv.filter(x=>/final|reaccion/i.test(x.name) && !ini.includes(x)))[0];
    const clips = [...ini,fin].filter(Boolean);
    return {skin:'PAVOS', clips:filler(clips.map(B),2,pv), islandLast:true};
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
    return {skin:'', clips:out.map(B)};
  }
  const sc = skinClips(skin); // FREE_SKIN y el resto
  return {skin, clips:[...sc.intro, ...sc.game, ...sc.reveal].map(B)};
}
$('btnAutoClips').onclick = () => {
  st.v53TemplateId='';st.v53Plan=null;
  const skin = ($('skin').value||'').trim().toUpperCase().replace(/\s+/g,'_');
  if(!st.lib.length) return toast('Carga primero la Biblioteca.');
  const r = v5Id() ? v5TemplateClips(v5Id(),skin) : clipsFor($('cat').value, skin);
  if(!r.clips.length && $('cat').value==='MACHINE_SKIN') return toast('No hay clips de esa skin ni del mapa. Importa vídeos a Biblioteca.', 6000);
  if(!r.clips.length && /TOKEN/.test($('cat').value)) return toast('No encuentro clips sobre el token en la biblioteca.',6000);
  if(!r.clips.length) return toast(r.error||'No encuentro clips para esto en la biblioteca.');
  st.v5TemplateId=v5Id(); if(v5Id()) $('cat').value=V5_TEMPLATES[v5Id()].cat;
  st.basket = filler(r.clips,2); st.reward = r.reward || null; st.islandLast = !!r.islandLast; if(r.skin && r.skin!=='TOKEN') $('skin').value = r.skin; renderBasket(); makeScript(false);
  toast(r.clips.length+' clips añadidos.');
};

// ---------------- Categorías y guion ----------------
const CATS = window.PZ_CATS;
const V51_CATEGORIES = Object.freeze([
  {id:'FREE_SKIN',icon:'🎁',name:'Skin gratis',help:'Presentación → gameplay de la skin → recompensa final.'},
  {id:'FREE_TOKEN',icon:'🏴‍☠️',name:'Token pirata',help:'Noticia del evento activo, token, cofre, BR o acceso en su isla de origen, y tu mapa como escena aparte.'},
  {id:'FORTNITE_GLITCH',icon:'⚡',name:'Bugs y secretos',help:'Gancho → clip del bug o noticia → gameplay relacionado.'},
  {id:'SKIN_PLAY',icon:'🎮',name:'Skin nueva / gameplay',help:'Enseña una skin nueva con tomas de Battle Royale.'},
  {id:'STREAMER_REACTION',icon:'😱',name:'Reacción a skin',help:'Reacción del streamer → skin de la reacción → gameplay → remate.'},
  {id:'MAP_DISCOVERY',icon:'✨',name:'Mapa / gameplay de islas',help:'Recorridos de Lucky 1V1 y, si lo permites, de otras islas (siempre rotuladas como otra isla).'}
]);
$('cat').innerHTML=V51_CATEGORIES.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('');
const hist = load('hist', []);
function checkCat(){ const used = hist.filter(h=>h.date===today() && h.lang===$('lang').value).map(h=>h.cat); $('catWarn').textContent = used.includes($('cat').value) ? '⚠️ Ya hiciste hoy un Short de esta categoría en este idioma.' : (used.length? 'Ya creados hoy: '+used.length+' Shorts':''); }
$('cat').onchange = ()=>{if(st.v5TemplateId && V5_TEMPLATES[st.v5TemplateId] && V5_TEMPLATES[st.v5TemplateId].kind!==($('cat').value==='STREAMER_REACTION'?'reaction':'skin')){st.v5TemplateId='';$('v5Template').value='';save('v5SelectedTemplate','');}checkCat();}; $('lang').onchange = checkCat; checkCat();

// ---------------- PREMIAZO v5.1 · seis tipos de Shorts, importación contextual ----------------
// Las categorías internas históricas siguen existiendo para que los proyectos guardados
// continúen siendo válidos, pero la interfaz ofrece seis entradas claras.
const V51_ROLES={
  FREE_SKIN:[['intro','Presentación / taquilla'],['gameplay','Gameplay Battle Royale'],['recompensa','Pantalla de recompensa'],['reaccion','Reacción a la skin']],
  FREE_TOKEN:[['tweet','Tweet / noticia del token'],['gameplay','Gameplay relacionado'],['caja','Caja fuerte / registradora'],['recompensa','Aparición / recompensa del token']],
  FORTNITE_GLITCH:[['bug','Bug / glitch grabado'],['tweet','Tweet o captura'],['gameplay','Gameplay del bug']],
  SKIN_PLAY:[['gameplay','Gameplay con la skin'],['intro','Presentación de la skin'],['recompensa','Pantalla final de recompensa']],
  STREAMER_REACTION:[['reaccion','Reacción del streamer'],['intro','Skin que se presenta'],['gameplay','Gameplay de esa skin'],['recompensa','Pantalla final']],
  MAP_DISCOVERY:[['gameplay','Gameplay de tu mapa'],['caja','Sala secreta / caja'],['tweet','Noticia / gancho'],['recompensa','Recompensa mostrada']]
};
const V51_SKIN_TYPES=new Set(['FREE_SKIN','SKIN_PLAY','STREAMER_REACTION']);
const v51ImportedIds=[];
function v51NormalizeName(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9_]+/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'').slice(0,55)}
function v51UpdateUI(){
  const cat=$('cat').value;
  $('v51CategoryTiles').innerHTML=V51_CATEGORIES.map(c=>'<button type="button" data-v51-cat="'+c.id+'" class="category-tile'+(cat===c.id?' on':'')+'" aria-pressed="'+(cat===c.id)+'"><span class="category-icon">'+c.icon+'</span><span>'+esc(c.name)+'</span></button>').join('');
  $('v51CategoryInfo').textContent=(V51_CATEGORIES.find(c=>c.id===cat)||V51_CATEGORIES[0]).help;
  $('v51SkinRow').hidden=!V51_SKIN_TYPES.has(cat);
  $('v51ClipRole').innerHTML=(V51_ROLES[cat]||V51_ROLES.MAP_DISCOVERY).map(([v,n])=>'<option value="'+v+'">'+esc(n)+'</option>').join('');
  $('v51RoleHint').textContent=V51_SKIN_TYPES.has(cat)?'El nombre de la skin de arriba se usará para etiquetar lo que subas.':'Estos archivos se guardan como material de '+(V51_CATEGORIES.find(c=>c.id===cat)||{}).name+'.';
  const old=$('v5Template').value;
  const usable=cat==='STREAMER_REACTION'?'reaction':(cat==='FREE_SKIN'||cat==='SKIN_PLAY')?'skin':'none';
  $('v5Template').innerHTML='<option value="">— Montaje libre (automático) —</option>'+Object.entries(V5_TEMPLATES).filter(([k,v])=>v.kind===usable).map(([k,v])=>'<option value="'+k+'">'+esc(v.label)+'</option>').join('');
  if(Object.keys(V5_TEMPLATES).some(k=>k===old && V5_TEMPLATES[k].kind===usable))$('v5Template').value=old;
  else{st.v5TemplateId=''; save('v5SelectedTemplate','');}
  $('btnV5Compose').disabled=usable==='none';
  $('v5TemplateNote').textContent=usable==='none'?'Aquí puedes usar los clips relacionados con el tema y guardar tu montaje.':usable==='reaction'?'Solo reacciones que correspondan a la skin protagonista.':'Reutiliza el ritmo del ejemplo, con tus escenas de la skin seleccionada.';
  if(!$('v51ClipRole').value)$('v51ClipRole').selectedIndex=0;
}
$('v51CategoryTiles').addEventListener('click',e=>{
  const b=e.target.closest('button[data-v51-cat]');if(!b)return;
  $('cat').value=b.dataset.v51Cat; $('cat').dispatchEvent(new Event('change')); v51UpdateUI();
});
// No se cambia el origen del vídeo: solo el nombre lógico para seleccionarlo por skin y función.
// La subida a Drive crea una copia bajo 10_CLIPS_IMPORTADOS, nunca borra el original.
function v51TaggedName(file,cat,role,skin){
  const ext=(file.name.match(/\.[^.]+$/)||['.mp4'])[0].toLowerCase();
  const stem=v51NormalizeName(file.name.replace(/\.[^.]+$/,''))||'VIDEO';
  const subject=V51_SKIN_TYPES.has(cat)?v51NormalizeName(skin):cat==='FREE_TOKEN'?'TOKEN':cat==='FORTNITE_GLITCH'?'BUG':'OTRO';
  const r={intro:'inicio',gameplay:'gameplay',recompensa:'recompensa',reaccion:'reaccion',tweet:'tweet',caja:'caja_fuerte',bug:'bug'}[role]||role;
  if(role==='reaccion' && V51_SKIN_TYPES.has(cat))return 'REACCION__'+subject+'__IMPORTADO__inicio__'+stem+ext;
  // El nombre original se conserva como sufijo para rastrear el origen.
  return subject+'__'+r+'__'+stem+ext;
}
function v51RefreshQueue(){
  const xs=v51ImportedIds.map(id=>st.lib.find(x=>x.id===id)).filter(Boolean);
  $('v51UploadQueue').innerHTML=xs.length?'<strong>'+xs.length+' archivo(s) importado(s)</strong>'+xs.slice(-8).map(x=>'<div class="queue-item"><span class="queue-dot"></span><span>'+esc(x.name)+'</span><span class="queue-tag">'+(x.did?'EN DRIVE':'LOCAL')+'</span></div>').join(''):'Los archivos que elijas aparecerán aquí.';
}
async function v51SendToDrive(items){
  if(!items.length)return;
  const b=$('v51UploadButton');b.disabled=true;
  $('v51UploadInfo').textContent='Guardando '+items.length+' archivo(s) en 10_CLIPS_IMPORTADOS…';
  let done=0, failed=[];
  for(const x of items){
    try{await uploadImported(x);done++;}catch(e){failed.push(x.name+': '+e.message);}
    $('v51UploadInfo').textContent='Guardando en Drive: '+done+' de '+items.length+(failed.length?' · '+failed.length+' errores':'');
    v51RefreshQueue();
  }
  $('v51UploadInfo').textContent=failed.length?'✓ '+done+' guardados; '+failed.length+' con error. '+failed[0]:'✓ '+done+' archivo(s) disponibles en Drive. El original del ordenador no se ha modificado.';
  b.disabled=false;
  if(done)toast(done+' archivo(s) guardados en Drive.');
}
async function v51TakeFiles(files){
  const list=Array.from(files||[]).filter(f=>f.type.startsWith('video/')||f.type.startsWith('image/')||/\.(mp4|mov|webm|m4v|png|jpe?g|webp)$/i.test(f.name));
  if(!list.length){toast('Selecciona vídeos o imágenes compatibles.');return;}
  const cat=$('cat').value, role=$('v51ClipRole').value, skin=($('skin').value||'').trim();
  if(V51_SKIN_TYPES.has(cat) && !skin){toast('Escribe la skin protagonista antes de añadir sus vídeos.',6500);$('skin').focus();return;}
  let added=0, first=null;
  for(const file of list){
    const name=v51TaggedName(file,cat,role,skin);
    if(st.lib.some(x=>x.src==='local' && x.name===name && x.size===file.size))continue;
    const id='l_v51_'+Date.now().toString(36)+'_'+(v51ImportedIds.length+1)+'_'+Math.round(Math.random()*1e6);
    const item={id,name,originalName:file.name,folder:'10_CLIPS_IMPORTADOS',size:file.size,src:'local',file,created:Date.now(),v51Role:role};
    st.lib.push(item);v51ImportedIds.push(id);first??=item;added++;
  }
  renderLib();v51RefreshQueue();
  $('v51UploadInfo').textContent=added+' nuevo(s) archivo(s) disponibles para el montaje. Puedes guardarlos en Drive para usarlos otro día.';
  if(first)toast('Importados '+added+' archivo(s) · Tipo: '+role,5000);
  if($('v51UploadDirect').checked)await v51SendToDrive(v51ImportedIds.map(id=>st.lib.find(x=>x.id===id)).filter(x=>x && !x.did));
}
$('v51Picker').addEventListener('change',e=>{v51TakeFiles(e.target.files);e.target.value='';});
const v51Drop=$('v51DropZone');
v51Drop.addEventListener('click',()=>{$('v51Picker').click();});
v51Drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('v51Picker').click();}});
['dragenter','dragover'].forEach(evt=>v51Drop.addEventListener(evt,e=>{e.preventDefault();v51Drop.classList.add('is-dragging');}));
['dragleave','drop'].forEach(evt=>v51Drop.addEventListener(evt,e=>{e.preventDefault();v51Drop.classList.remove('is-dragging');}));
v51Drop.addEventListener('drop',e=>{v51TakeFiles(e.dataTransfer?.files);});
$('v51UploadButton').onclick=()=>v51SendToDrive(v51ImportedIds.map(id=>st.lib.find(x=>x.id===id)).filter(x=>x && !x.did));
const v51PrevCat=$('cat').onchange;
$('cat').onchange=e=>{v51PrevCat?.(e);v51UpdateUI();};
v51UpdateUI();v51RefreshQueue();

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
  return JSON.stringify([$('cat').value,$('lang').value,$('skin').value,st.reward,st.v5TemplateId||'',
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
  if(st.v5TemplateId){ const r=st.basket.find(x=>x.v5Slot==='reveal')||st.basket.find(x=>x.v5Slot==='intro');if(r)return r;}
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
  // Modo sin voz: una voz vacía es deliberada y NO debe regenerar el guion largo.
  if(st.v55NoNarration && st.story && st.story.signature===storySignature())return;
  if(!st.story || st.story.signature!==storySignature() || !$('voiceText').value.trim()){
    st.voice=null; st.words=[];
    st.tplIdx=0; makeScript(false);
    if(!st.story || st.story.signature!==storySignature()) throw new Error('No hay guion coherente para estos clips.');
  }
}
function makeScript(next){
  if(st.v53TemplateId){v53BuildScript();return;}
  if(st.v5TemplateId && V5_TEMPLATES[st.v5TemplateId]) {v5BuildScript(next);return;}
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
function txt(t, x, y, size, fill, opts={}){
  const cx = cxRef.c;
  cx.save(); cx.font = size+'px "Luckiest Guy", Impact, sans-serif'; cx.textAlign='center'; cx.textBaseline='middle';
  let s=size; while(cx.measureText(t).width > (opts.maxW||1000) && s>30){ s-=4; cx.font = s+'px "Luckiest Guy", Impact, sans-serif'; }
  if(opts.rot) { cx.translate(x,y); cx.rotate(opts.rot); x=0; y=0; }
  cx.lineJoin='round'; cx.lineWidth = Math.max(8, s*0.16); cx.strokeStyle='rgba(0,0,0,.5)'; cx.strokeText(t, x, y+Math.round(s*0.07));
  cx.strokeStyle='#000'; cx.strokeText(t, x, y); cx.fillStyle=fill; cx.fillText(t, x, y); cx.restore();
}
function captionGroups(words){ // grupos de máx. 3 palabras, cortando en pausas > 0,2 s o puntuación fuerte
  if(st.v59Viral) return words.map(w=>[w]);   // v5.9.1 modo viral: palabra a palabra, como las referencias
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
    sala:[/recorrido_corto__hacia_boveda|gameplay_09_|hacia_la_caja/i,/recorrido_corto__pasillo|gameplay_08_|pasillo_rosa/i,/recorrido_medio|recorrido_largo/i,/sala_secreta/i],
    machine:[/maquina_interaccion_x|caja_fuerte|registradora|hacia_la_caja/i,/tesoro_boveda|recorrido_corto/i,/recorrido_medio|recorrido_largo|gameplay_02|gameplay_05/i],
    any:[/recorrido_corto|hacia_la_caja|sala_secreta/i,/recorrido_medio|gameplay_05|gameplay_02/i,/recorrido_largo|gameplay_03|gameplay_06/i]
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
function plan(total, menuItem, mapItems){
  const segs=[]; const b = st.basket; const closing = 3.3;
  let t = 0;
  // montaje: gancho = clip del token en nuestro mapa más largo; revelación = animación «You found» en el mapa
  const mHook = st.montage ? (b.find(x=>/NOTICIA__|mapa_gold|mapa_pirate|maquinas/.test(x.item.name)) || b[0]) : null;
  const mRev = st.montage ? (b.find(x=>/animacion_you_found_en_mapa|you_found/.test(x.item.name) && x!==mHook) || null) : null;
  const pre = st.islandLast ? b.slice() : st.montage ? [mHook] : (b.length>1 ? b.slice(0,-1) : b.slice());           // gancho + desarrollo
  const last = st.islandLast ? null : st.montage ? (mRev || (b.length>1 ? b[b.length-1] : null)) : (b.length>1 ? b[b.length-1] : null);               // revelación
  const per = st.islandLast ? 2.6 : st.montage ? 3.0 : st.fmt ? Math.min(3.2, Math.max(1.2, st.fmt.cut)) : 2.2; const preDur = Math.min(st.islandLast ? 14 : 12, Math.max(4, pre.length*per*1.3));
  if(st.teaser && last){ segs.push({item:last.item, start:last.start+0.6, dur:1.6, frame:last.frame, reveal:true}); t+=1.6; }   // variante: enseña primero la recompensa
  pre.forEach(x=>{ const d = preDur/pre.length; segs.push({item:x.item, start:x.start, dur:d, frame:x.frame}); t+=d; });
  const cuts = menuSpan();
  if(menuItem && cuts.length){ cuts.forEach(([s,d])=>{ segs.push({item:menuItem, start:s, dur:d, menu:true}); t+=d; }); }
  const revDur = last ? 2.0 : 0;
  const tailMap = (last && mapItems.length && !isOwnMapItem(last.item)) ? 2.0 : 0;   // acabar SIEMPRE con gameplay de nuestro mapa + código
  let left = total - t - revDur - closing - tailMap;
  if(mapItems.length && left>0.5){ const unusedMap=mapItems.filter(x=>!b.some(c=>clipKey(c.item)===clipKey(x))); const it = pickMapClip(unusedMap.length?unusedMap:mapItems); const md = last ? Math.min(left, Math.max(4.5, left-1.2)) : left;   // el mapa, como mucho 4,5 s; lo que sobre va a la revelación
    segs.push({item:it, start:999, dur:md, map:true}); t+=md; left-=md; }   // un solo clip, terminando en su mejor momento
  if(last){ segs.push({item:last.item, start:last.start, dur:revDur+Math.max(0,left), frame:last.frame, reveal:true}); t+=revDur+Math.max(0,left); }
  if(tailMap){ const used = new Set([...segs.map(s=>clipKey(s.item)),...b.map(c=>clipKey(c.item))]); const it2 = pickMapClip(mapItems.filter(x=>!used.has(clipKey(x)))) || pickMapClip(mapItems); if(it2){ segs.push({item:it2, start:999, dur:tailMap, map:true}); t+=tailMap; } }
  pushClosing(segs, menuItem, cuts, closing);
  return segs;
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
  if(left > 0.3 && mapItems.length){ const n = Math.max(1, Math.min(mapItems.length, Math.round(left/2.4))); const seed = [...today()].reduce((a,c)=>a+c.charCodeAt(0),0);
    for(let i=0;i<n;i++){ const it = mapItems[(seed+i)%mapItems.length]; segs.push({item:it, start:2+((seed*7+i*13)%8), dur:left/n, map:true}); } t+=left; left=0; }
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
  if(!st.v58ReplicaPlan?.length)ensureStory();
  await document.fonts.load('96px "Luckiest Guy"');
  const prog = $('renderProg'); prog.textContent='Preparando clips…';
  st.menuNew = $('useMenu').checked ? st.lib.find(x=>/MAPA__menu_codigo_y_isla/i.test(x.name)) : null;
  st.endFollow = $('useMenu').checked ? st.lib.find(x=>/MAPA__menu_seguir_creador/i.test(x.name)) : null;
  st.endLike = $('useMenu').checked ? st.lib.find(x=>/MAPA__menu_favorito_y_me_gusta/i.test(x.name)) : null;
  const menuItem = $('useMenu').checked ? (st.menuNew || st.lib.find(x=>/MAPA__menu_buscar_codigo/i.test(x.name))) : null;
  const mapItems = $('useMap').checked ? st.lib.filter(x=>ownMap(x) && /^MAPA__gameplay/i.test(x.name)) : [];
  const ctx = new (window.AudioContext||window.webkitAudioContext)();
  let voiceBuf=null, words=st.words;
  if(st.voice){ voiceBuf = await decode(ctx, st.voice); }
  const voiceDur = voiceBuf ? voiceBuf.duration : 11;
  const isMach = $('cat').value==='MACHINE_SKIN' && !!st.reward && ['caja','nodo_xp'].includes(st.reward);
  const nPre = Math.max(1, st.basket.length-1);
  const needed = isMach
    ? MACH_T + SKIN_T.slice(0, Math.max(0, st.basket.length-1)).reduce((a,b)=>a+b,0) + (menuItem?2.9:0) + (mapItems.length?5:0) + 2.2
    : Math.min(9, Math.max(3, nPre*2.2)) + (menuItem?2.9:0) + (mapItems.length?3:0) + (st.basket.length>1?2:0) + 2.2 + (st.teaser?1.6:0);
  let total = Math.round(Math.min(32, Math.max(24, voiceDur + 0.25 + 0.6 + 2.5, needed, st.fmt ? Math.min(28, st.fmt.dur) : 0))*100)/100;
  // v5.3: los tiempos proceden de cada escena, no se reparte la cesta al azar.
  const storyboard=st.v58ReplicaPlan?.length ? v58ReplicaStoryboard() : (st.v53TemplateId ? v53ValidateAndPlan() : null);
  if(st.v53TemplateId){
    if(!storyboard || storyboard.error)throw new Error('Plantilla v5.3: '+(storyboard?.error||'incompleta'));
    total=storyboard.total;
  }
  { const tq = V53_TEMPLATES[st.v53TemplateId]; st.v595 = !!(tq && tq.lucky_replica); }
  if(st.v592Audio) words = st.v592Words.slice();   // v5.9.2: subtítulos = palabras de la voz original, con sus tiempos
  else if(!voiceBuf) words = fakeWords(st.v55NoNarration? $('hook').value : $('voiceText').value, 0.4, Math.max(1,total-0.8));
  else words = words.map(w=>({w:w.w, s:w.s+0.25, e:w.e+0.25}));
  const segs = storyboard ? storyboard.segs : (isMach ? planMachine(total, menuItem, mapItems) : plan(total, menuItem, mapItems));
  // música y efectos
  const cat = CATS[$('cat').value];
  let musicBuf=null, sfxBuf=null, dingBuf=null; const musicVar = hist.filter(h=>h.cat===$('cat').value).length % 3;
  try{
    if($('libMusic').value){ const it = st.lib.find(x=>x.id===$('libMusic').value); musicBuf = await decode(ctx, (await dBlob(it)).blob); }
    else if($('useMusic').checked && S.el){ prog.textContent='Componiendo música (ElevenLabs)…'; musicBuf = await decode(ctx, await elAudio('/v1/music?output_format=mp3_44100_128', {prompt:cat.music+', short form video background, no vocals'+['',', variation with punchy drums',', variation with bright synth lead'][musicVar], music_length_ms:Math.ceil(total*1000)+1000, model_id:'music_v1'}, 'music|'+cat.music+'|'+Math.ceil(total)+'|v'+musicVar)); }
    if($('useSfx').checked && S.el){ prog.textContent='Creando efecto de transición…'; sfxBuf = await decode(ctx, await elAudio('/v1/sound-generation', {text:'quick punchy whoosh transition for gaming video', duration_seconds:0.8, prompt_influence:0.6}, 'sfx|whoosh1'));
      if(segs.some(x=>x.reveal)) dingBuf = await decode(ctx, await elAudio('/v1/sound-generation', {text:'bright magical reward chime tada, video game item unlocked', duration_seconds:1.2, prompt_influence:0.6}, 'sfx|ding1')); }
  }catch(e){ toast('Audio extra no disponible: '+e.message, 6000); }
  let origBufs=null;
  if(st.v592Audio){ musicBuf=null; sfxBuf=null; dingBuf=null; voiceBuf=null; prog.textContent='Cargando audio original…';
    origBufs=[]; for(const p of st.v592Audio.parts){ const it=st.lib.find(x=>x.id===p.itemId); if(!it) throw new Error('Falta el audio original '+p.file); origBufs.push({buf:await decode(ctx,(await dBlob(it)).blob), at:p.at, from:p.from||0, to:p.to||null}); }
    // v5.9.5: tras cortar la voz, música de la biblioteca (y, si hay ElevenLabs, una frase propia de Lucky 1V1) para que el cierre no quede en silencio.
    if(st.v592Audio.musicAfter){ try{ const mi = v595PickMusic(); if(mi){ musicBuf = await decode(ctx, (await dBlob(mi)).blob); st.v592Audio.musicLabel = mi.name; } }catch(e){ musicBuf = null; }
      if(S.el && (S.voiceEs||S.voiceEn) && $('v595Tts') && $('v595Tts').checked){ try{ prog.textContent='Narración del cierre (ElevenLabs)…'; const es=$('lang').value==='es';
        const r = await ttsWithTimestamps(es?'¡Pruébalo en Lucky uno contra uno!':'Try it in Lucky one versus one!', es?(S.voiceEs||S.voiceEn):(S.voiceEn||S.voiceEs)); voiceBuf = await decode(ctx, r.blob); st.v592Audio.ttsLabel = 'ElevenLabs'; }catch(e){ voiceBuf = null; toast('Narración del cierre no disponible: '+e.message, 6000); } } } }
  // vídeos
  // Un reproductor por trozo, ya colocado en su segundo de inicio antes de grabar: los cortes son instantáneos (sin tirones al buscar)
  const segV = [];
  for(const [k,s] of segs.entries()){
    prog.textContent='Preparando clip '+(k+1)+'/'+segs.length+': '+s.item.name+'…';
    let v;
    try {
      v = await loadMedia(s.item);
      const d = v.duration;
      // v5.9: si la escena dura más que el clip, se congela el último fotograma (no se repite en bucle).
      v.loop = !(isFinite(d) && d>0 && s.dur > d-0.05);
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
    if(voiceBuf && !origBufs){ const s=ac.createBufferSource(); s.buffer=voiceBuf; s.connect(master); s.start(t0+0.25); }
    if(musicBuf && !origBufs){ const s=ac.createBufferSource(); s.buffer=musicBuf; s.loop=musicBuf.duration<total; const g=ac.createGain(); g.gain.value = voiceBuf?0.16:0.45; if(voiceBuf){ g.gain.setValueAtTime(0.16,t0); g.gain.setValueAtTime(0.16,t0+total-2.3); g.gain.linearRampToValueAtTime(0.4,t0+total-2.0);} s.connect(g); g.connect(master); s.start(t0, 0, total); }
    if(origBufs){ const A5 = st.v592Audio || {}, cut = A5.cut || null;
      origBufs.forEach(o=>{ const s=ac.createBufferSource(); s.buffer=o.buf; const g=ac.createGain(); g.gain.setValueAtTime(1, t0);
        // v5.9.5: tramos silenciados («L M») con rampas cortas y fundido justo antes del corte
        (A5.mute||[]).forEach(([a,b]) => { g.gain.setValueAtTime(1, t0+Math.max(0,a-0.03)); g.gain.linearRampToValueAtTime(0.06, t0+a); g.gain.setValueAtTime(0.06, t0+b); g.gain.linearRampToValueAtTime(1, t0+b+0.04); });
        if(cut){ g.gain.setValueAtTime(1, t0+Math.max(0,cut-0.16)); g.gain.linearRampToValueAtTime(0, t0+cut); }
        s.connect(g); g.connect(master); const d=(o.to||o.buf.duration)-o.from; s.start(t0+o.at, o.from, Math.max(0.01, Math.min(d, total-o.at))); });
      if(cut && musicBuf){ const s=ac.createBufferSource(); s.buffer=musicBuf; const g=ac.createGain(), lv = voiceBuf ? 0.2 : 0.5; g.gain.setValueAtTime(0, t0+cut); g.gain.linearRampToValueAtTime(lv, t0+cut+0.12); s.connect(g); g.connect(master);
        const off = Math.min(8, Math.max(0, musicBuf.duration-(total-cut)-0.1)); s.start(t0+cut, off, Math.max(0.1, total-cut)); }
      if(cut && voiceBuf){ const s=ac.createBufferSource(); s.buffer=voiceBuf; s.connect(master); s.start(t0+cut+0.1); }
      return; }
    if(st.v59Viral && v55AudioMode()==='viral_sfx') v59ViralSfx(ac, master, segs, t0);
    let tt=0, dinged=false; segs.forEach((s,i)=>{
      const flashCut = isMach ? (s.reveal && segs[i-1] && segs[i-1].machine) : (i>0 && i%2===1 && !s.menu);
      if(flashCut && sfxBuf){ const x=ac.createBufferSource(); x.buffer=sfxBuf; const g=ac.createGain(); g.gain.value=0.4; x.connect(g); g.connect(master); x.start(Math.max(0, t0+tt-0.15)); }
      if(s.reveal && !dinged && dingBuf){ dinged=true; const x=ac.createBufferSource(); x.buffer=dingBuf; const g=ac.createGain(); g.gain.value=0.5; x.connect(g); g.connect(master); x.start(t0+tt+0.05); }
      tt+=s.dur; });
  }
  const enc = mode==='mr' ? null : await pickEncoder(mode==='wc-sw' ? 'prefer-software' : 'no-preference');
  if(enc && enc.aMux==='opus') toast('Este navegador no codifica AAC: el audio del MP4 saldrá en Opus. Para AAC usa Chrome o Edge en Windows/Mac.', 7000);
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
    let dt = (p-lastP)/1000*RATE; lastP = p; const cv0 = idx>=0 ? segV[idx] : null; if(cv0 && !cv0.isStill && !cv0.ended && cv0.readyState < 3) dt = 0; vt += Math.min(dt, 0.05); return vt; };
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
        idx=i; segStart=starts[i]; try{ v.playbackRate = RATE; v.play().catch(()=>{}); }catch(e){} if(!st.v53TemplateId && (isMach ? (segs[i].reveal && segs[i-1] && segs[i-1].machine) : (i>0 && i%2===1 && !segs[i].menu))) flash=1; }
      const v = segV[idx];
      cx.fillStyle='#000'; cx.fillRect(0,0,W,H);
      const seg = segs[idx];
      const u = t-segStart, zoomOn = !seg.menu && !seg.closing && idx%3!==2;
      const spring = 1 - Math.exp(-5*u)*Math.cos(7*u);              // entra con un pequeño rebote y se queda quieto
      // v5.9: máscaras (pixelado, desenfoque, recorte) aplicadas al fotograma REAL antes de componer: salen en el MP4.
      if(st.v595 && u < 0.16 && idx>0){ const kz = 1 + 0.06*(1-u/0.16); cx.save(); cx.translate(W/2,H/2); cx.scale(kz,kz); cx.translate(-W/2,-H/2); v593DrawSmart(v, seg); cx.restore(); }   // v5.9.5: transición «punch» corta en cada corte
      else if(st.v59Viral || st.v594Job || st.v595) v593DrawSmart(v, seg);   // v5.9.3 (+ v5.9.4 producción): encuadre vertical inteligente, sin franjas desenfocadas en el gameplay
      else drawVideo(v59RenderMask(v, seg.item), v59FrameX(seg.item, seg.frame), seg.frame==='full', zoomOn ? 1 + 0.07*Math.min(1.15, spring) : 1);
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
        // X REAL: el aviso de interacción ya aparece grabado dentro del clip. No dibujar una X artificial.
        if(seg.reveal && st.revealText && revCat){ const k=Math.min(1,(t-segStart)/0.3); txt(st.revealText, 540, 400, Math.round(120*(0.6+0.4*k)), accent, {maxW:1020, rot:-0.04}); if(st.reveal2Text && isMach){ const k2=Math.max(0,Math.min(1,(t-segStart-0.25)/0.3)); if(k2>0) txt(st.reveal2Text, 540, 540, Math.round(104*(0.6+0.4*k2)), '#ffffff', {maxW:1000, rot:-0.04}); } }
        else if(seg.menu && isMach && t >= 2.1){ txt('CÓDIGO', 540, 330, 96, '#ffffff', {rot:-0.03}); txt(S.code, 540, 450, 112, '#ffd400', {maxW:1020, rot:-0.03}); }
        else if(seg.map && st.midText && revCat){ txt(st.midText, 540, 400, 104, '#ffffff', {maxW:1000, rot:-0.03}); }
        if(st.bubble && t < 3){ drawBubble(hookRaw); }
        else if(st.v592Replica){ v592DrawHookOnScreen(t); }
        else if(t < 2.1 && !st.fixedTitle){ const k=Math.min(1,t/0.25), sz=Math.round(110*(0.8+0.2*k)); const hw=hook.split(/\s+/);
          if(hook.length>16 && hw.length>2){ const h=Math.ceil(hw.length/2); txt(hw.slice(0,h).join(' '), 540, 330, sz, '#ffffff', {maxW:1000, rot:-0.03}); txt(hw.slice(h).join(' '), 540, 450, sz, accent, {maxW:1000, rot:-0.03}); }
          else txt(hook, 540, 380, sz, '#ffffff', {maxW:1000, rot:-0.03}); }
        else if(seg.v59Text && u < 1.8 && idx>0){ const k=Math.min(1,u/0.25); txt(seg.v59Text, 540, 400, Math.round(100*(0.8+0.2*k)), accent, {maxW:1000, rot:-0.03}); }
        else if(!st.v59Viral && !st.v594Job && !st.v595 && PZ59.classify(seg.item).origin!=='otra_isla') drawBanner(title, accent);   // v5.9.2: nunca el código de Lucky sobre otra isla; sin cartel en modos virales
        if(st.v595 && !st.v592Audio && !voiceBuf){ /* réplica sin voz: no se repite el gancho como subtítulo */ }
        else if(st.v592Replica || st.v59Viral || st.v595) v592DrawCaption(groups, t); else if(!(st.v594Job && st.v55NoNarration)) drawCaption(groups, t, accent);   // v5.9.4: sin voz no se repite el gancho como subtítulo
        if(st.v592Replica || st.v595) v592DrawOverlays(t);
        if(st.v595){ if(seg.v595End) v595DrawEnd(u); else if(!PZ59.isOtherIsland(seg.item)) v595DrawBanner(); }   // el código de Lucky nunca encima de otra isla   // v5.9.5: cartel PREMIAZO compacto y cierre con LUCKY 1V1
        { const nl = v59DrawOverlays(seg, u, t); v594DrawPromo(t, total, nl, seg); }   // v5.9.4: rótulo publicitario de Lucky 1V1 (configurable)
        // v5.9: la procedencia se rotula siempre que el clip sea de otra isla (lo decide el clasificador, no la plantilla).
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
    const ab = st.v592Audio ? await mixPromise : await normalizeLoudness(await mixPromise, -14, -1.5);   // v5.9.3: el audio original se exporta a su nivel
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
  hist.push({templateId:st.v53TemplateId||st.v5TemplateId||'',date:today(), cat:$('cat').value, skin:$('skin').value, lang:$('lang').value, clips:st.basket.map(b=>b.item.name), clipKeys:st.basket.map(b=>clipKey(b.item)), groupKeys:[...new Set(st.basket.flatMap(b=>PZ59.conflictKeys(b.item)))], dur:total, tpl:st.curTpl||''});
  v59AfterRender(total); save('hist', hist.slice(-500)); checkCat();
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
  const v0 = await loadMedia(it); await seek(v0, time);
  const v = v59CoverMask(v0, it, time);   // v5.9: la portada respeta las máscaras guardadas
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
  if(vw/vh>ar){ sh=vh; sw=vh*ar; sxx=Math.max(0,Math.min(vw-sw, vw*v59FrameX(it, frame)-sw/2)); syy=0; } else { sw=vw; sh=vw/ar; sxx=0; syy=(vh-sh)/2; }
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
  const musicSelected=($('libMusic').selectedOptions[0]||{}).text||'';
  const kevinNames=/Fluffing_a_Duck|Investigations|Monkeys_Spinning_Monkeys|Pixel_Peeker_Polka|Run_Amok|Scheming_Weasel|Sneaky_Snitch|Wallpaper/i;
  const musicCredit=musicSelected&&kevinNames.test(musicSelected)?'\n\nMusic: '+musicSelected.replace(/^MUSICA__/,'').replace(/\.\w+$/,'').replace(/_/g,' ')+' – Kevin MacLeod (incompetech.com), CC BY 4.0':'';
  return langs.map(l => {
    const P = window.PZ_PUB[l];
    const baseLang = (l==='es') ? 'es' : 'en';
    // Publicación, voz y portada comparten EXACTAMENTE la misma historia.
    const group=st.story?.signature===storySignature() ? st.story.group : storyGroup();
    const index=st.story?.signature===storySignature() ? st.story.index : st.tplIdx;
    const tpls=storyTemplates(baseLang,group,cat);
    const tp=tpls[index % Math.max(1,tpls.length)] || {title:$('screenTitle').value, voice:$('voiceText').value};
    let titleCore = st.v5TemplateId ? ($('lang').value==='es'&&l==='es' ? $('screenTitle').value : (l==='es' ? (V5_TEMPLATES[st.v5TemplateId]?.kind==='reaction'?'REACCIÓN A ':'SKIN Y RECOMPENSA · '):'SKIN REWARD · ')+($('skin').value||'').replace(/_/g,' ')) : fill(tp.title);
    if(window.PZ_TITLE_TR[l] && window.PZ_TITLE_TR[l][tp.title]) titleCore = fill(window.PZ_TITLE_TR[l][tp.title]);
    if(l==='es' && $('screenTitle').value && $('lang').value==='es') titleCore = $('screenTitle').value;
    let tc = titleCore.charAt(0)+titleCore.slice(1).toLowerCase(); if(skin) tc = tc.replace(new RegExp(skin.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'), skin.toUpperCase()); tc = tc.replace(/\bfortnite\b/gi,'Fortnite').replace(/\blucky 1v1\b/gi,'LUCKY 1V1');
    const title = (tc + (skin && !titleCore.toUpperCase().includes(skin.toUpperCase())? ' · '+skin : '') + ' 😱 #shorts').slice(0,100);
    const v5PubVoice=st.v5TemplateId?(
      l==='es'?'Mira esta skin, su gameplay y el montaje de recompensa. El código de la isla está en pantalla.':
      l==='pt'?'Veja a skin, o gameplay e a cena de recompensa. O código da ilha está na tela.':
      l==='fr'?'Découvre le skin, son gameplay et la scène de récompense. Le code de l’île est à l’écran.':
      'See the outfit, its gameplay and the reward scene. Island code on screen.') : null;
    const sum = l===$('lang').value ? $('voiceText').value : (v5PubVoice || fill(tp.voice));
    const golden = group==='golden';
    const note = /TOKEN|VBUCKS|GLITCH|MACHINE_SKIN|MAP_REWARD|NEWS/.test(cat) && P.note ? '\n\n'+(golden ? (P.verifiedNewsNote||P.note) : P.note) : '';
    const O = v593Origins(), es_ = l==='es';
    const luckyBlock = '\n\n🗺️ '+S.mapFull+'\n🔑 '+(l==='es'||l==='pt'?'Código':'Code')+': '+S.code+'\n'+P.how.replace('{CODE}',S.code);
    const otherBlock = O.other.length ? '\n\n'+(es_?'ℹ️ Isla mostrada: ':'ℹ️ Island shown: ')+O.other.join(', ')+(es_?' (de otro creador). Lo que aparece en ella no pertenece a Lucky 1V1.':' (another creator). What you see there is not part of Lucky 1V1.') : '';
    const promoBlock = O.lucky ? '' : '\n\n🎮 '+(es_?'Prueba nuestro mapa LUCKY 1V1 · Código: ':'Try our map LUCKY 1V1 · Code: ')+S.code+(es_?' (independiente de las recompensas que se ven en el vídeo).':' (not related to the rewards shown in the video).');
    const brNote = st.basket.some(b=>b.item && /^11_GAMEPLAY_BR\//i.test(b.item.folder||'')) ? (es_?'\n🎬 Algunas escenas son de Battle Royale (Fortnite), no de nuestro mapa.':'\n🎬 Some scenes are from Fortnite Battle Royale, not from our map.') : '';
    const desc = (sum + note + (O.lucky ? luckyBlock : '') + otherBlock + brNote + promoBlock + '\n\n'+v592Pick('cta', es_?'es':'en', P.cta)+'\n\n'+P.hash+musicCredit).replace(/^\s+/,'');
    const tags = P.tags.replace('{SKINTAG}', skin? skin.toLowerCase()+' fortnite' : 'fortnite skin').slice(0,500);
    const pin = O.lucky ? (l==='es'?'🔑 Código del mapa: ':l==='pt'?'🔑 Código do mapa: ':l==='fr'?'🔑 Code de la map : ':'🔑 Map code: ')+S.code
      : ((es_?'🎮 Prueba LUCKY 1V1 · Código: ':'🎮 Try LUCKY 1V1 · Code: ')+S.code+(O.other.some(x=>/LMPLAY/.test(x)) ? (es_?'\n🔎 Isla del vídeo: busca al creador LMPLAY en Descubrir':'\n🔎 Island in the video: search for the creator LMPLAY in Discover') : ''));
    const social = title.replace(/ ?#shorts/i,'')+'\n'+(es_?'🎮 LUCKY 1V1 · ':'🎮 LUCKY 1V1 · ')+S.code+'\n#fortnite #fortniteclips '+(skin?'#'+skin.replace(/\s+/g,'').toLowerCase()+' ':'')+(es_?'#fortniteespañol':'#fortnitetips');
    return {l, name:P.name, title, desc, tags, pin, social};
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
  const skinAngles=['FREE_SKIN','SKIN_PLAY','MACHINE_SKIN'];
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
  const have = new Set(skinsWith(/^(02_SKINS|10_CLIPS_IMPORTADOS)/));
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
    r.clips = filler(r.clips,2,topicClips(/TOKEN/.test(cat)?'token':/VBUCKS|PAVOS/.test(cat)?'pavos':'skin',2));
    if(r.clips.length < 2) continue;
    // Clip repetido: prefiero formatos diferentes antes que cancelar todo el lote por una toma compartida.
    const alternatives = r.clips.filter(c=>isShared(c.item.name) || !usedClips.has(c.item.id));
    if(alternatives.length>=2) r.clips=alternatives;
    r.clips.forEach(c=>usedClips.add(c.item.id));
    if(FAMILY[cat]) usedFam.add(FAMILY[cat]);
    if(r.skin && r.skin!=='TOKEN') usedSkins.add(r.skin);
    out.push({cat, skin: r.skin==='TOKEN' ? '' : (r.skin||''), basket:r.clips, reward:r.reward||null, islandLast:!!r.islandLast});
  }
  return out;
}
function loteLog(msg, cls){ const li=document.createElement('li'); li.textContent=msg; if(cls) li.className=cls; $('loteLog').appendChild(li); li.scrollIntoView({block:'nearest'}); return li; }
$('btnLote').onclick = async () => {
  const b=$('btnLote'); b.disabled=true; $('loteLog').innerHTML='';
  try{
    if(!st.lib.length || st.lib.some(x=>x.src==='drive')){ loteLog('Leyendo tu biblioteca de Drive (con lo último que hayas subido)…'); await new Promise(async (res,rej)=>{ try{ const root = await dFindFolder(S.root); if(!root) throw new Error('No encuentro la carpeta "'+S.root+'" en tu Drive.'); st.lib = st.lib.filter(x=>x.src==='local'); st.folderIds={'':root}; st.driveSkipped=[]; await dWalk(root,''); renderLib(); res(); }catch(e){ rej(e); } }); }
    let prio = await skinPriority();
    const fresh = st.lib.filter(x=>isNew(x) && (isVideo(x.name)||isImage(x.name)));
    const cnt = {}; fresh.filter(x=>/^02_SKINS|^03_REACCIONES/.test(x.folder)).forEach(x=>{ const k=skinOf(x.name); if(!SIN_NOMBRE.test(k)) cnt[k]=(cnt[k]||0)+1; });
    const lastUp = {}; fresh.forEach(x=>{ const k=skinOf(x.name); lastUp[k]=Math.max(lastUp[k]||0, x.created||0); });
    const hr = k => Math.floor((lastUp[k]||0)/(6*36e5));   // subidas en la misma tanda (6 h) empatan → gana la que más clips tiene
    const pi = k => { const i = prio.indexOf(k); return i<0 ? 999 : i; };
    const newSkins = Object.keys(cnt).sort((a,b)=>(hr(b)-hr(a)) || (pi(a)-pi(b)) || (cnt[b]-cnt[a]));   // primero la última que has subido
    if(fresh.length) loteLog('Novedades desde el último lote: '+fresh.length+' archivos'+(newSkins.length?' · skins: '+newSkins.slice(0,5).join(', '):'')+'. Van primero.', 'ok');
    prio = [...newSkins, ...prio.filter(k=>!newSkins.includes(k))];
    const main = ($('loteSkin').value||'').trim().toUpperCase().replace(/\s+/g,'_') || prio[0];
    const jobs = $('batchTemplates').checked ? v59PlanBatch(+$('loteN').value,prio,main) : planLote(+$('loteN').value, prio, main).filter(j=>V51_CATEGORIES.some(c=>c.id===j.cat));
    if(!jobs.length) throw new Error('Hoy ya están hechos todos los formatos posibles en este idioma.');
    if(!hasMachineClip() && !xpNodeClips().length) loteLog('Sin interacción propia identificada: usaré clips de apoyo con guion editorial, sin atribuir recompensas a la isla.', 'bad');
    if(!tokenEvidence().ok) loteLog('Token sin revelación propia verificada: los Shorts hablarán del token como noticia o tema, sin presentar una recompensa demostrada.', 'bad');
    loteLog('Plan: '+jobs.map(j=>CATS[j.cat].label+(j.skin?' ('+j.skin+')':'')+(j.templateId&&V53_TEMPLATES[j.templateId]?' · '+V53_TEMPLATES[j.templateId].name:'')).join(' · '));
    if(!S.el) loteLog('Sin clave de ElevenLabs: los Shorts saldrán sin voz.', 'bad');
    const done = [];
    for(const [k,j] of jobs.entries()){
      const li = loteLog((k+1)+'/'+jobs.length+' · '+CATS[j.cat].label+(j.skin?' · '+j.skin:'')+' — preparando…');
      try{
        if(j.v59){ $('skin').value = j.skin||''; v59PrepareAuto(j.cat, j.skin); }
        else {
        st.v53TemplateId='';st.v53Plan=null; st.v5TemplateId=j.templateId||''; $('cat').value = j.cat; $('skin').value = j.skin; st.basket = j.basket; st.reward = j.reward; st.islandLast = !!j.islandLast; renderBasket();
        $('libMusic').value = ''; st.tplIdx = Math.floor(Math.random()*5); st.autoPick = true; makeScript(false); st.autoPick = false; ensureStory();
        st.voice=null; st.words=[];
        }
        if(S.el && (!j.v59 || v55AudioMode()==='short')){ li.textContent = li.textContent.replace(/—.*$/,'— voz…'); const voice = $('lang').value==='en'?S.voiceEn:S.voiceEs; const r = await ttsWithTimestamps($('voiceText').value.trim(), voice); st.voice=r.blob; st.words=r.words; }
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


// ---------------- PREMIAZO v5.3 · Storyboards V2.1 ----------------
// Importante: reacciones post-render y 30 s quedan expresamente pendientes.
const V53_ALL=(window.PZ_TEMPLATES_V21?.templates||[]);
const V53_SUPPORTED=V53_ALL.filter(t=>!/^REACCION_POST_/.test(t.id) && t.duration_s<=24);
const V53_TEMPLATES=Object.fromEntries(V53_SUPPORTED.map(t=>[t.id,t]));

// v5.8: la última escena de skin debe ser una PANTALLA DE RECOMPENSA del personaje,
// no una victoria, un lobby o un gameplay. La escena inmediatamente anterior usa la X REAL.
for(const t of V53_SUPPORTED){
  if(t.category!=='skin')continue;
  const scenes=t.scenes;
  const last=scenes[scenes.length-1];
  last.id='recompensa_final';last.roles=['skin_recompensa'];last.text='PANTALLA FINAL';
  const prior=scenes[scenes.length-2];
  prior.id='maquina_x_real';prior.roles=['isla_maquina_interaccion'];prior.text='X REAL EN FORTNITE';
  // La plantilla 18 antes colocaba un premio antes del final; mejor una escena de apoyo.
  for(const z of scenes.slice(0,-2))if(z.roles?.includes('skin_recompensa'))z.roles=z.roles.filter(r=>r!=='skin_recompensa');
  t.name=t.name.replace(/·.*$/,'· X real + recompensa');
}
v59RegisterTemplates();
v592RegisterReplica();
function v58RewardScreen(x,subject){
  const n=x.name||'', f=x.folder||'';
  if(v56SharedMission(x,subject))return true;
  if(!v59SubjectMatch(x,subject))return false;
  // v5.9: el índice maestro identifica pantallas de recompensa y misiones (p. ej. LOBO_Y_GATO__pagina_recompensas). Una taquilla nunca lo es.
  const ix=PZ59.indexEntry(x); if(ix && /^SKIN_(RECOMPENSA|MISION)/.test(ix.cat||'') && !/__taquilla|__lobby|__inicio/i.test(n))return true;
  const inRewardFolder=/^02_SKINS\/Recompensa_completa(?:\/|$)/i.test(f);
  const inImages=/^02_SKINS\/(Imagenes|Misiones)(?:\/|$)/i.test(f);
  const explicit=/recompensa|adquirid|objetos|claim|mision_completada|pantalla_premio/i.test(n);
  // Freddy: __final y __final_2 muestran la pantalla real con recuadros (verificación visual de MP4).
  const freddyFinal=subject==='FREDDY_FNAF' && /^02_SKINS\/Cuando_sale_inicio_y_final(?:\/|$)/i.test(f) && /^FREDDY_FNAF__final(?:_2)?\.mp4$/i.test(n);
  return freddyFinal || (inRewardFolder||inImages) && explicit ||
    /^10_CLIPS_IMPORTADOS(?:\/|$)/i.test(f) && /__recompensa|__objetos_adquiridos|__claim/i.test(n);
}

const V53_MAP_ROLE={
  skin_taquilla:/__taquilla|__cuerpo|__inicio|__estilo|Cuando_sale_inicio_y_final/i,
  skin_lobby:/__lobby|\blobby\b/i,
  skin_gameplay_br:/__gameplay|Gameplay_con_la_skin|__victoria/i,
  skin_recompensa:/__recompensa|__final|objetos|Recompensa_completa|__mision_completada/i,
  token_br_gameplay:/^TOKEN__br_|^BR__|Battle.Royale|11_GAMEPLAY_BR/i,
  token_br_aparicion:/^TOKEN__br_|__aparicion_br|__obtencion_br/i,
  token_br_obtencion_verificada:/__obtencion_verificada/i,
  token_pantalla_recompensa:/pantalla_reclamar|recompensa|objeto|You.found|pirate.shop|token_.*adquirid/i,
  token_aparicion:/token.*(sale|aparece|salida|animacion|logo|you_found)|pirate.shop|tokens?.*caja/i,
  token_resultado_visual:/token.*(resultado|recompensa|reclamar|adquirid|aparece|salida|logo|you_found|pantalla)|pirate.shop|YOU_FOUND_PIRATE/i,
  token_maquina:/token.*(maquina|registradora|caja_fuerte|tienda_pirata)|maquina.*token|pirate.*shop.*maquina/i,
  token_caja:/token.*(caja|cofre)|cofre.*token/i,
  isla_busqueda_codigo:/^MAPA__menu_(buscar_codigo|codigo_y_isla)|__codigo_isla|__buscar_codigo/i,
  isla_recorrido:/gameplay|recorrido|pasillo|sala|isla|caja|tesoro/i,
  isla_gameplay:/gameplay|recorrido|pasillo|isla/i,
  isla_pasillo:/pasillo|recorrido|gameplay/i,
  isla_sala_secreta:/sala_secreta|pasillo|gameplay/i,
  isla_caja_recompensa:/caja|tesoro|cofre|gameplay/i,
  isla_maquina:/maquina|gameplay/i,
  isla_maquina_interaccion:/^MAPA__(maquina|caja_fuerte__|registradora|boton)|__boton_x|__interaccion/i,
  noticia_x:/tweet|twitter|hypex|\bx\b/i,
  noticia_tiktok:/tiktok/i,
  noticia_web:/noticia|web|filtracion|news/i,
  noticia_oficial:/oficial|epic|fortnite/i
};
function v53RoleMatch(it,role,category){
  const f=it.folder||'', n=it.name||'', all=f+'/'+n;
  if(!isVideo(n)&&!isImage(n))return false;
  if(role.startsWith('lmplay_'))return PZ59.roleMatch(it,role,v59Ctx(category))===true;
  if(!editorialAllowed(it))return false;
  const r59=PZ59.roleMatch(it,role,v59Ctx(category)); if(r59!==null)return r59;
  if(role.startsWith('skin_') && /victoria|victory.royale|victory_royale/i.test(n))return false;
  if(role==='isla_busqueda_codigo')return /^(07_CLIPS_NUESTRO_MAPA\/Menu_con_el_codigo|10_CLIPS_IMPORTADOS)/i.test(f) && V53_MAP_ROLE[role].test(n);
  if(role.startsWith('isla_')){
    const looksLikeIsland=/^07_CLIPS_NUESTRO_MAPA\/Gameplay/i.test(f) && /^MAPA__/.test(n) ||
      /^(10_CLIPS_IMPORTADOS|12_ISLAS|ISLAS|07_CLIPS_NUESTRO_MAPA)/i.test(f) && /^(MAPA|ISLA|OTRA_ISLA)__|__isla|__mapa/i.test(n);
    // Gameplay de otras islas identificado en la biblioteca V2: recursos externos del token.
    const externalTokenIsland=category==='token' && /^01_TOKEN\/Recursos_externos/i.test(f) && /^TOKEN__mapa_/i.test(n);
    if(!looksLikeIsland && !externalTokenIsland)return false;
    if(v59IslandMode()==='lucky' && !(/^07_CLIPS_NUESTRO_MAPA\//i.test(f)&&/^MAPA__/.test(n)))return false;
    if(externalTokenIsland)return role==='isla_recorrido'||role==='isla_gameplay';
    // Los clips de caja/token no entran en escenas de skin aunque estén bajo el mapa.
    if(category==='skin' && /token|pirat|logo/i.test(n))return false;
    if(category==='skin' && role!=='isla_maquina_interaccion' && /maquina|registradora|caja_fuerte|tesoro/i.test(n))return false;
    // En el paquete 07 nuevo, SOLO estos clips tienen X de Fortnite verificada dentro de la grabación.
    if(role==='isla_maquina_interaccion' && /^MAPA__maquina_interaccion_x__/i.test(n))return true;
    if(role==='isla_maquina_interaccion' && (/maquina_xp|xp_visual|gameplay_0[1-9]/i.test(n)))return false;
    if(role==='isla_maquina_interaccion' && /^(MAPA__recorrido|MAPA__tesoro|MAPA__caja_acercamiento)/i.test(n))return false;
    if(role==='isla_recorrido'||role==='isla_gameplay'||role==='isla_pasillo'){
      if(/^MAPA__(?:maquina_interaccion_x|xp_visual|caja_acercamiento|tesoro_boveda)/i.test(n))return false;
    }
    return V53_MAP_ROLE[role].test(n);
  }
  if(role.startsWith('skin_')){
    const subject=v5Normalize($('skin').value);
    // LOBO_Y_GATO es un recurso COMPARTIDO del evento (también válido para el Short de Lobo).
    // Solo sirve para mostrar 'misión completada'; NO acredita desbloqueo de la skin.
    const sharedMission=role==='skin_recompensa' && v56SharedMission(it,subject);
    if(!subject || !/^(02_SKINS\/|10_CLIPS_IMPORTADOS)/i.test(f) || (!v59SubjectMatch(it,subject)&&!sharedMission) || /pico|^PAVOS|^REGALO__/.test(n))return false;
    if(sharedMission)return true;
    if(role==='skin_lobby')return V53_MAP_ROLE.skin_lobby.test(all) || V53_MAP_ROLE.skin_taquilla.test(all);
    if(role==='skin_gameplay_br')return V53_MAP_ROLE.skin_gameplay_br.test(all) || V53_MAP_ROLE.skin_lobby.test(all) || V53_MAP_ROLE.skin_taquilla.test(all);
    if(role==='skin_recompensa')return v58RewardScreen(it,subject);
    return V53_MAP_ROLE[role]?.test(all) || false;
  }
  if(role.startsWith('token_')){
    if(!/^(01_TOKEN|10_CLIPS_IMPORTADOS|11_GAMEPLAY_BR)/i.test(f)&&!/^TOKEN__|^BR__/i.test(n))return false;
    // Nunca se etiqueta una obtención como verificada solo por un clip de cofres.
    if(role==='token_br_obtencion_verificada')return /__obtencion_verificada/i.test(n);
    return V53_MAP_ROLE[role]?.test(all)||false;
  }
  if(role.startsWith('noticia_')){
    if(!/^(01_TOKEN|10_CLIPS_IMPORTADOS|04_PORTADAS)/i.test(f)&&!/^NOTICIA__|^TOKEN__tweet/i.test(n))return false;
    return V53_MAP_ROLE[role]?.test(all)||false;
  }
  return false;
}
function v53Candidates(scene,category){
  const roles=scene.roles||[];
  v59CurrentScene=scene;
  const base=roles.some(r=>r.startsWith('lmplay_'))?st.lib.filter(x=>isVideo(x.name||'')):media();   // v5.9.2: la interfaz LMPLAY vive en 13_ (solo para la réplica)
  const pool=v59DropShadowed(base.filter(x=>roles.some(r=>v53RoleMatch(x,r,category))));
  v59CurrentScene=null;
  const sctx=v59ScoreCtx();
  return pool.map(x=>{
    const first=Math.max(0,roles.findIndex(r=>v53RoleMatch(x,r,category)));
    const f=x.folder||'',n=x.name||'', isIsland=roles[first]?.startsWith('isla_');
    const plannedSeconds=+scene.duration_s||3;
    const isLong=/^MAPA__recorrido_largo__/i.test(n),isMedium=/^MAPA__recorrido_medio__/i.test(n),isShort=/^MAPA__recorrido_corto__/i.test(n);
    // Los clips largos son útiles para recorridos largos. No descartarlos por peso: alternar según tiempo y uso.
    const durationPreference=isIsland ? (isLong?(plannedSeconds>=5?60:-35):isMedium?(plannedSeconds>=4?40:5):isShort?(plannedSeconds<=6?48:20):0):0;
    const interactionPreference=scene.roles?.includes('isla_maquina_interaccion') && /^MAPA__maquina_interaccion_x__/i.test(n)?220:0;
    const codePreference=scene.roles?.includes('isla_busqueda_codigo')?( /menu_codigo_y_isla/i.test(n)?150:/menu_buscar_codigo/i.test(n)?-30:0 ):0;
    const shortPreferred=durationPreference+interactionPreference+codePreference;
    const preferred=(x.src==='local'?80:0)+(isPreferred(x)?30:0)+(Math.max(0,roles.length-first)*4)+shortPreferred;
    const k=clipKey(x),recent=hist.slice(-12),last4=recent.slice(-4);
    const in4=last4.reduce((a,h)=>a+(h.clipKeys?.includes(k)||h.clips?.includes(n)?1:0),0);
    const in12=recent.reduce((a,h)=>a+(h.clipKeys?.includes(k)||h.clips?.includes(n)?1:0),0);
    const repeatedIntro=/hacia_la_caja|caja_fuerte_01|gameplay_09/i.test(n)?-18:0;
    const variantBias=/07_VARIANTES_APROVECHABLES/.test(f)?-8:0;
    // Prioriza una pantalla final real; después, la misión compartida con Lobo y Gato.
    // Las imágenes de 02_SKINS/Imagenes también están disponibles como escenas fijas.
    const sharedMission=/^LOBO_Y_GATO__mision_completada\./i.test(n);
    const explicitReward=scene.roles?.includes('skin_recompensa') ?
      (/(recompensa|adquirid|claim|__final)/i.test(f+'/'+n)?140:
       sharedMission?110:-100) : 0;
    // Preferencia exacta: el premio de GATO_CON_BOTAS debe ganar a LOBO_Y_GATO.
    // Para LOBO_MUERTE, la misión compartida sí es su mejor remate conocido.
    const subject=v5Normalize($('skin').value);
    const trueReward=scene.roles?.includes('skin_recompensa') && v58RewardScreen(x,subject) && !sharedMission;
    const sharedMissionBoost=sharedMission&&scene.roles?.includes('skin_recompensa')?
      (subject==='LOBO_MUERTE'?(isVideo(n)?320:250):5):0;
    const exactSubjectRewardBoost=trueReward?440:0;
    const exactAction=scene.roles?.includes('skin_gameplay_br')? (/Gameplay_con_la_skin|__gameplay/i.test(f+'/'+n)?150:-70):0;
    // Intro: primero la taquilla o plano principal del personaje; no un pico/mochila.
    const introPriority=category==='skin' && (scene.roles?.includes('skin_taquilla') || scene.roles?.includes('skin_lobby')) ?
      (/__taquilla/i.test(n)?125:/__cuerpo|__inicio/i.test(n)?80:/__estilo/i.test(n)?30:0) : 0;
    const exactLobby=scene.roles?.includes('skin_lobby')? (/__lobby|lobby/i.test(n)?45:0):0;
    const tokenBR=scene.roles?.some(r=>r.startsWith('token_br_')) ? (/^TOKEN__br_/i.test(n)?145:/^BR__/i.test(n)?-95:0):0;
    const v59=PZ59.scoreAdjust(x,scene,sctx)+(subject && /_Y_/.test(skinOf(n)) && skinOf(n)!==subject ? -40 : 0);
    return {x,score:preferred+scoreClip(x,roles[first]?.startsWith('isla_')||roles[first]?.startsWith('otra_isla_')?'map':'',category==='skin'?v5Normalize($('skin').value):'',1)-usageCount(x)*4-in4*180-in12*24+repeatedIntro+variantBias+explicitReward+sharedMissionBoost+exactSubjectRewardBoost+exactAction+exactLobby+introPriority+tokenBR+v59};
  }).sort((a,b)=>b.score-a.score).slice(0,60).map(y=>y.x);
}
function v53ChoiceHTML(b,i){
  const t=V53_TEMPLATES[st.v53TemplateId],scene=(t?.v59&&st.v59ActiveScenes?st.v59ActiveScenes:t?.scenes||[])[i];if(!scene)return '';
  const xs=v53Candidates(scene,t.category);
  return '<select class="v53-choices" data-v53item="'+i+'" aria-label="Cambiar vídeo de escena '+(i+1)+'">'+xs.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===b.item.id?' selected':'')+'>'+esc(x.name)+' · '+esc(x.folder)+'</option>').join('')+'</select>';
}
function v53ValidateAndPlan(){
  const t=V53_TEMPLATES[st.v53TemplateId];
  if(!t)return {error:'plantilla no disponible'};
  const scenes=(t.v59 && st.v59ActiveScenes) ? st.v59ActiveScenes : t.scenes;
  if(st.basket.length!==scenes.length)return {error:'faltan escenas, vuelve a pulsar «Montar escenas de plantilla»'};
  const segs=[];
  for(let i=0;i<scenes.length;i++){
    const b=st.basket[i],s=scenes[i];
    if(!b?.item || b.v53Slot!==s.id)return {error:'escena '+(i+1)+' fuera de orden; restaura la plantilla'};
    if(!v53Candidates(s,t.category).some(x=>x.id===b.item.id) && !(s.variants && b.item.name.startsWith(v5Normalize($('skin').value)+'_')))return {error:'clip no válido para '+s.id+': '+b.item.name};
    if(!t.v59&&t.category==='skin'&&i===t.scenes.length-1&&!v58RewardScreen(b.item,v5Normalize($('skin').value)))return {error:'El final debe ser una pantalla de recompensa de esta skin (02_SKINS), no gameplay o taquilla'};
    const d=Math.min(12,Math.max(t.exact?.1:.5,+b.dur||s.duration_s));
    const seg={sid:s.id,v595End:!!s.v595_end,item:b.item,start:Math.max(0,+b.start||0),dur:d,frame:b.frame||'auto',machine:false,reveal:/recompensa|salida|premio|token_out|cierre/.test(s.id),v53:true,roles:s.roles||[],v59Text:(PZ59.isOtherIsland(b.item)&&/CODIGO|2678/i.test(s.text||''))?'':($('lang').value!=='es'&&s.text_en?v59FillText(s.text_en,true):v59FillText(s.text))};
    const tr=PZ59.transition(segs[segs.length-1],seg);
    if(tr&&tr.block)return {error:'escena '+(i+1)+': '+tr.label};
    if(tr){seg.v59Label=tr.label;seg.v59Sub=tr.sub||'';}
    segs.push(seg);
  }
  const total=segs.reduce((a,x)=>a+x.dur,0);
  if(total>32)return {error:'duración '+total+'s supera 32 s; reduce los tiempos'};
  return {segs,total:Math.round(total*100)/100};
}
function v53BuildScript(){
  const t=V53_TEMPLATES[st.v53TemplateId];if(!t)return;
  const isEs=$('lang').value==='es',skin=($('skin').value||'').replace(/_/g,' '),topic=($('v53Topic').value||'Pirate Token').trim();
  const headline=v592Hook(v592HookKind(t), $('skin').value, isEs?'es':'en');
  const sharedMissionFinal=t.category==='skin' && st.basket.some(b=>/^LOBO_Y_GATO__mision_completada\./i.test(b.item?.name||''));
  const verifiedRewardVisual=t.category==='skin' && st.basket.some(b=>/^(02_SKINS\/Recompensa_completa)/i.test(b.item?.folder||'') && /recompensa|__final/i.test(b.item?.name||''));
  let narr=t.category==='skin'?(sharedMissionFinal?
    (isEs?`Mira a ${skin} y el final de la misión del evento.`:`Look at ${skin} and the event quest completion screen.`):
    (isEs?`Mira a ${skin}. Accede a esta isla y mira la escena final.`:`Here is ${skin}, with a closer look, gameplay and island footage. Check the clips and the island shown on screen.`)):
    t.category==='token'?(isEs?`Mira el ${topic}. Fíjate en estas máquinas y en el token.`:`A closer look at ${topic}: Fortnite gameplay, item footage and island scenes. These clips don't necessarily prove an unlock.`):
    (isEs?'Esta es la noticia que se está comentando. Mira la captura y las escenas relacionadas. Comprueba la fuente antes de darla por oficial.':'Here is the update people are discussing. Check the source before treating it as official.');
  if(t.replica){ const S1=v592ShortName($('skin').value, isEs?'es':'en'), ver=v592SkinsVerificadas().includes(v5Normalize($('skin').value));
    narr = isEs ? `${S1} y la isla LMPLAY GIFT MAP: búsqueda del creador LMPLAY, regalo gigante y sala secreta.`+(ver?' Obtención comprobada en el mapa.':' Según el vídeo original del canal, en la sala secreta se desbloquea la skin; no lo hemos comprobado.')
                : `${S1} and the LMPLAY GIFT MAP island: creator search, giant gift and secret room.`+(ver?' Unlock checked in the map.':' According to the original channel video the skin unlocks in the secret room; not verified by us.'); }
  st.story={group:'v53',index:0,cat:$('cat').value,signature:storySignature()};
  st.cover=null;st.coverText=headline;st.revealText='';st.reveal2Text='';st.midText='';st.montage=false;st.teaser=false;st.fixedTitle=false;st.bubble=false;
  $('hook').value=headline;$('screenTitle').value=headline;$('voiceText').value=narr;$('coverText').value=headline;
  $('factsNote').textContent=sharedMissionFinal ?
    'Pantalla del evento Lobo y Gato: muestra una misión completada y artículos/gesto, no prueba que se haya desbloqueado la skin Lobo Muerte.' :
    verifiedRewardVisual ? 'Escenas de recompensa encontradas en 02_SKINS. Comprueba qué objeto se ve antes de atribuir un desbloqueo.' :
    'Escenas existentes de 02_SKINS. Una taquilla o lobby no demuestra por sí solo el desbloqueo de una skin.';
  $('factsNote').className='hint ok';
  st.voice=null;st.words=[];$('voicePlayer').hidden=true;
}
function v53Populate(){
  const prev=$('v53Template').value;
  const select=$('v53Template');
  const cat=$('cat').value;
  const allowed=t=>cat==='FREE_SKIN'||cat==='SKIN_PLAY'?t.category==='skin':
    cat==='FREE_TOKEN'?t.category==='token':cat==='STREAMER_REACTION'?t.category==='reaccion':cat==='MAP_DISCOVERY'?t.category==='mapa':t.category==='noticia'||t.category==='token';
  select.innerHTML='<option value="">— Elige un formato —</option>'+V53_ALL.filter(allowed).map(t=>{
    const supported=!!V53_TEMPLATES[t.id];
    return '<option value="'+esc(t.id)+'"'+(supported?'':' disabled')+'>'+esc(t.name)+(t.v59?' · '+(t.duration_s||'')+' s'+(t.imported?' · importada':''):'')+(supported?'':' (pendiente de motor)')+'</option>';
  }).join('');
  if(V53_TEMPLATES[prev] && allowed(V53_TEMPLATES[prev])) select.value=prev;
  if(!select.value) $('v53Status').textContent='Elige una plantilla. Las reacciones sobre un vídeo terminado aún necesitan un compositor adicional.';
}
// __D2p6s => 2.6 s. Hace posible terminar EXACTAMENTE donde aparece la X real.
function v57KnownDuration(name){ const m=String(name||'').match(/__D(\d+)p(\d+)s(?:__|\.)/i);return m?Number(m[1]+'.'+m[2]):null; }
// Verificados por fotogramas de los vídeos originales: nunca arrancar la misión por 'Victory Royale'.
function v58RewardStart(item){
  if(/^LOBO_Y_GATO__mision_completada\.mp4$/i.test(item.name||''))return 2.55;
  return 0;
}
function v58RewardDuration(item){
  if(/^FREDDY_FNAF__final(?:_2)?\.mp4$/i.test(item.name||''))return 1.9;
  if(/^LOBO_Y_GATO__mision_completada\.mp4$/i.test(item.name||''))return 4.2;
  return v57KnownDuration(item.name);
}

function v53Compose(){
  const t=v595Effective(V53_TEMPLATES[$('v53Template').value]);   // v5.9.5: réplica Lucky → escenas de nuestra isla cuando toca
  if(!t){toast('Selecciona una plantilla compatible. Las reacciones post-render y 30 s no están activadas.');return false;}
  if(!st.lib.length){toast('Carga primero tu biblioteca de Drive.');return false;}
  if(t.category==='skin'&&!v5Normalize($('skin').value)){toast('Escribe primero el nombre de la skin.');return false;}
  const used=new Set(),usedG=new Set(),basket=[],notes=[],active=[];
  // v5.9.2: en las réplicas exactas, las escenas «merge_prev» se eligen al final para no quitar clips al cierre.
  const pre=new Map();
  if(t.exact){ const ord=[...t.scenes.entries()].filter(([i,s])=>!s.merge_prev && !s.reuse).sort((a,b)=>((b[1].pick||0)-(a[1].pick||0))||(b[1].duration_s-a[1].duration_s));   // v5.9.5: «pick» = prioridad al elegir clips
    for(const [i,s] of ord){ let xs=v53Candidates(s,t.category); if(s.only){ const ro=new RegExp(s.only,'i'); xs=xs.filter(x=>ro.test(x.name));
      if(!xs.length && s.variants){ const sk=$('skin').value; for(const suf of ['_DORADA','_DORADO']){ $('skin').value=sk+suf; xs=v53Candidates(s,t.category).filter(x=>ro.test(x.name)); $('skin').value=sk; if(xs.length) break; } } }   // v5.9.5: gameplay de la variante (p. ej. Hope dorada) if(s.prefer){ const re=new RegExp(s.prefer,'i'); xs=xs.filter(x=>re.test(x.name)).concat(xs.filter(x=>!re.test(x.name))); }
      const okx=x=>!used.has(clipKey(x))&&!PZ59.conflictKeys(x).some(k=>usedG.has(k)), hg=s.hint?PZ59.groupKey(PZ59.splitPath(s.hint.path)):null;
      // Escena larga → clip que la cubra sin congelar la imagen (entre los mejor puntuados).
      const re5=s.prefer?new RegExp(s.prefer,'i'):null, pf=re5?xs.find(x=>okx(x)&&re5.test(x.name)):null;   // v5.9.5: el clip preferido manda
      const top=xs.filter(okx).slice(0,4), fit=pf||top.find(x=>(v59KnownDur(x)||0)>=s.duration_s-0.1)||top.slice().sort((a,b)=>(v59KnownDur(b)||0)-(v59KnownDur(a)||0))[0];
      const f=(hg&&xs.find(x=>okx(x)&&PZ59.groupKey(x)===hg))||fit; if(f){ pre.set(i,f); used.add(clipKey(f)); PZ59.conflictKeys(f).forEach(k=>usedG.add(k)); } } }
  for(const [i,s] of t.scenes.entries()){
    if(t.exact && !s.merge_prev){ let best=pre.get(i);
      if(!best && s.reuse){ let xs=v53Candidates(s,t.category); const fr=xs.filter(x=>!used.has(clipKey(x))); if(fr.length) xs=fr.concat(xs.filter(x=>used.has(clipKey(x)))); if(s.prefer){ const re=new RegExp(s.prefer,'i'); xs=xs.filter(x=>re.test(x.name)).concat(xs.filter(x=>!re.test(x.name))); } best=xs[0]; }   // v5.9.5: el cierre puede repetir el plano de la skin
      if(!best){ if(s.optional)continue; notes.push('Escena '+(i+1)+' ('+s.id+'): no hay clip con el rol requerido');continue; }
      active.push(s); const h=s.hint&&PZ59.groupKey(PZ59.splitPath(s.hint.path))===PZ59.groupKey(best);
      basket.push({item:best,start:h?(+s.hint.in||0):0,dur:s.duration_s,frame:'auto',v53Slot:s.id}); continue; }
    const xs=v53Candidates(s,t.category);
    const free=xs.filter(x=>!used.has(clipKey(x)) && !(t.v59 && PZ59.conflictKeys(x).some(k=>usedG.has(k))));
    const best=free[0]||(t.v59?null:xs[0]);
    if(!best && t.exact && s.merge_prev && basket.length){ basket[basket.length-1].dur=Math.round((basket[basket.length-1].dur+s.duration_s)*100)/100; continue; }
    if(!best){ if(s.optional)continue; notes.push('Escena '+(i+1)+' ('+s.id+'): no hay clip con el rol requerido'+(xs.length?' (todos ya usados en este Short)':''));continue;}
    used.add(clipKey(best)); PZ59.conflictKeys(best).forEach(k=>usedG.add(k)); active.push(s);
    const isReward=(t.category==='skin'||t.v59)&&s.roles?.includes('skin_recompensa');
    const p=t.exact?{start:(s.hint&&PZ59.groupKey(PZ59.splitPath(s.hint.path))===PZ59.groupKey(best))?(+s.hint.in||0):0,dur:s.duration_s}:v59PlanScene(s,best,isReward);
    basket.push({item:best,start:p.start,dur:p.dur,frame:'auto',v53Slot:s.id});
  }
  if(notes.length){
    $('v53Status').textContent='No he montado la plantilla porque faltan clips: '+notes.join(' · ')+'. Puedes subirlos y etiquetarlos desde Crear Short.';
    $('v53Scenes').innerHTML='';return false;
  }
  st.v53TemplateId=t.id;st.v53Plan=null;st.v5TemplateId='';st.reward=null;st.islandLast=false;st.v59ActiveScenes=active;
  $('v5Template').value='';$('useMenu').checked=false;$('useMap').checked=false;
  $('cat').value=t.category==='skin'?($('cat').value==='SKIN_PLAY'?'SKIN_PLAY':'FREE_SKIN'):t.category==='token'?'FREE_TOKEN':'MAP_DISCOVERY';
  v51UpdateUI();
  if(t.replica){ st.basket=basket; const err=v592Attach(t); if(err){ $('v53Status').textContent='⚠ '+err; st.v592Audio=null; st.v592Replica=false; return false; } }
  else { st.v592Audio=null; st.v592Replica=false; st.v592Words=null; st.v592Overlays=null; }
  st.basket=basket;renderBasket();v53BuildScript();
  const total=basket.reduce((a,b)=>a+b.dur,0);
  $('v53Status').textContent='✓ '+t.name+' · '+total+' s · '+basket.length+' escenas. Puedes cambiar cada clip, inicio, encuadre y duración abajo.';
  $('v53Scenes').innerHTML=basket.map((b,i)=>'<div class="v53-scene"><b>'+b.dur+'s</b><div><strong>'+esc(active[i].id.replace(/_/g,' '))+'</strong><span>'+esc(b.item.name)+v59OriginTag(b.item)+'</span></div></div>').join('');
  return true;
}
$('v53Template').addEventListener('change',()=>{
  const t=V53_TEMPLATES[$('v53Template').value];
  $('v53Status').textContent=t?t.name+' · '+t.duration_s+' segundos, '+t.scenes.length+' escenas. Pulsa «Montar escenas de plantilla».':'Elige una plantilla compatible.';
});
$('btnV53Compose').addEventListener('click',v53Compose);
$('btnV53Clear').addEventListener('click',()=>{
  st.v53TemplateId='';st.v53Plan=null;st.basket=[];renderBasket();$('v53Scenes').innerHTML='';
  $('v53Status').textContent='Modo libre activado. Elige otra plantilla o añade clips desde la Biblioteca.';toast('Modo libre activado.');
});
$('cat').addEventListener('change',v53Populate);
v53Populate();


// ---------------- PREMIAZO v5.4 · un único flujo automático ----------------
// La biblioteca, los editores y el montaje clásico siguen disponibles, pero plegados.
const V54_DEFAULT_TEMPLATES={
  FREE_SKIN:['V59_V1_SKIN_RECOMPENSA','V59_SKIN_A_17','V59_SKIN_B_15','V59_SKIN_C_22','V59_SKIN_D_26','SKIN_22_MAQUINA_PREMIO','SKIN_21_ISLA_RECOMPENSA','SKIN_20_TAQUILLA_LOBBY','SKIN_24_GAMEPLAY','SKIN_18_SCOTT','SKIN_15_GANCHO'],
  SKIN_PLAY:['V59_SKIN_A_17','V59_SKIN_D_26','V59_SKIN_B_15','V59_V1_SKIN_RECOMPENSA','SKIN_21_ISLA_RECOMPENSA','SKIN_24_GAMEPLAY','SKIN_22_MAQUINA_PREMIO','SKIN_20_TAQUILLA_LOBBY','SKIN_18_SCOTT','SKIN_15_GANCHO'],
  FREE_TOKEN:['V59_HORAS_TESORO','V59_V4_NOTICIA_TOKEN','V59_V5_TOKEN_BR','V59_TOKEN_NOTICIA_COFRE_20','V59_TOKEN_INFO_EVENTO_11','V59_TOKEN_ACCESO_OTRA_ISLA_24','V59_TOKEN_NOTICIAS_BR_PROMO_26','TOKEN_22_MAQUINAS_LOGO','TOKEN_20_BR_ISLA','TOKEN_24_MAQUINA','TOKEN_18_NOTICIA','TOKEN_15_APARICION','TOKEN_20_RED_SOCIAL'],
  MAP_DISCOVERY:['V59_MAPA_LUCKY_15','V59_V3_RECORRIDO_COMPLETO','V59_V2_REGALO_Y_MAQUINAS','V59_ISLAS_GAMEPLAY_18','V59_ISLAS_COMPARATIVA_30']
};
v59ExtendDefaults(V54_DEFAULT_TEMPLATES);
function v54LibraryStatus(){
  const n=st.lib.filter(x=>isVideo(x.name)||isImage(x.name)).length;
  const drive=st.lib.some(x=>x.src==='drive');
  const title=$('simpleDriveTitle'),desc=$('simpleDriveDesc'),btn=$('btnSimpleLoad');
  if(!title)return;
  title.textContent=n?(n+' archivos multimedia listos'+(drive?' de Drive':'')):'Biblioteca aún sin cargar';
  const skinRows=st.lib.filter(x=>/^02_SKINS(?:\/|$)/i.test(x.folder||'') && (isVideo(x.name)||isImage(x.name)));
  const skinFolders=new Set(skinRows.map(x=>x.folder.replace(/^02_SKINS\/?/i,''))).size;
  const mediaVideo=skinRows.filter(x=>isVideo(x.name)).length, mediaImg=skinRows.filter(x=>isImage(x.name)).length;
  desc.textContent= n ? (skinRows.length?
    '02_SKINS: '+skinRows.length+' recursos ('+mediaVideo+' vídeos, '+mediaImg+' imágenes), '+skinFolders+' subcarpetas. Actualiza si has subido nuevos archivos.' :
    '⚠ No encuentro archivos dentro de 02_SKINS. Revisa Ajustes → carpeta raíz: '+S.root) :
    'Conecta tu Google Drive para usar tu biblioteca de vídeos.';
  btn.textContent=n?'↻ Actualizar clips de Drive':'☁ Cargar mi biblioteca';
  $('simpleDriveBox').classList.toggle('loaded',n>0);
}
function v54TopicUI(){
  const cat=$('cat').value;
  $('simpleTopicRow').hidden=V51_SKIN_TYPES.has(cat);
  $('v51SkinRow').hidden=!V51_SKIN_TYPES.has(cat);
  const lbl=$('simpleTopicRow').querySelector('label');
  // El campo token/evento también sirve a las categorías bug y gameplay de islas.
  lbl.firstChild.textContent=cat==='FREE_TOKEN'?'Token o evento':cat==='FORTNITE_GLITCH'?'Bug o tema':'Tema o evento';
  const topic=$('v53Topic');
  if(cat==='FREE_TOKEN'&&!topic.value.trim())topic.value='Pirate Token';
  else if(cat!=='FREE_TOKEN'&&topic.value==='Pirate Token')topic.value='';
  const msg=cat==='STREAMER_REACTION'?'Reacción: si no existe un vídeo de la skin elegida, se usará otra skin con reacción real y se avisará. La superposición aún no está disponible.':'';
  $('simpleProgress').textContent=msg||'PREMIAZO buscará los clips y montará la estructura adecuada automáticamente.';
  $('simpleProgress').className='simple-progress';
}
function v54ReadyTemplate(cat){
  const order=V54_DEFAULT_TEMPLATES[cat]||[];
  // Si el usuario escoge una estructura avanzada compatible, respetarla.
  // Nunca fijar accidentalmente el formato del último Short como una elección manual.
  const selected=st.v55ManualTemplate?$('v53Template').value:'';
  const preferred=order.includes(selected)?[selected,...order.filter(x=>x!==selected)]:order;
  const workable=preferred.map(id=>V53_TEMPLATES[id]).filter(t=>t&&v59TemplateWorkable(t));
  if(!workable.length)return null;
  // Por defecto alterna estructuras entre distintos Shorts, no durante un mismo Short.
  const recent=hist.filter(h=>h.cat===cat).slice(-12);
  if(selected&&workable[0]?.id===selected)return workable[0];
  // Menor repetición real: rotar entre plantillas disponibles (15/18/20/21/22/24 s).
  return [...workable].sort((a,b)=>{
    const penalty=id=>recent.reduce((sum,h,i)=>sum+(h.templateId===id?(i>=recent.length-3?20:1):0),0)+v59DurationPenalty(V53_TEMPLATES[id]);
    return penalty(a.id)-penalty(b.id)||order.indexOf(a.id)-order.indexOf(b.id);
  })[0];
}
function v54PickSkin(cat){
  let current=v5Normalize($('skin').value);
  if(current)return current;
  const pool=[...new Set(st.lib.filter(x=>/^(02_SKINS\/|10_CLIPS_IMPORTADOS)/i.test(x.folder||'')&&(isVideo(x.name)||isImage(x.name)))
    .map(x=>skinOf(x.name)).filter(x=>x&&!/^(TOKEN|BUG|PAVOS|PICO|NOTICIA|MAPA|OTRO|SKIN|REACCION|EJEMPLO)$/.test(x)))];
  const priorities=['SCOTT_PILGRIM','RAMONA_FLOWERS','GATO_CON_BOTAS','LOBO_MUERTE','CRASH','FISHMUMMY','FREDDY_FNAF'];
  const ordered=[...priorities.filter(x=>pool.includes(x)),...pool.filter(x=>!priorities.includes(x)).sort()];
  for(const name of ordered){
    $('skin').value=name;
    if(cat==='STREAMER_REACTION'){
      if(v5TemplateClips('react_grefg',name).clips?.length||v5TemplateClips('react_speed',name).clips?.length)return name;
    }else if(v54ReadyTemplate(cat))return name;
  }
  $('skin').value='';
  return '';
}
function v54OtherClips(cat){
  if(cat==='MAP_DISCOVERY'){
    const candidates=media().filter(x=>v53RoleMatch(x,'isla_recorrido','token')&&!/token|pirat|maquina|registradora|caja_fuerte|logo/i.test(x.name||''));
    const picked=shuffle(candidates).slice(0,4);
    if(!picked.length)throw new Error('No encuentro gameplay de islas bien etiquetado. Revisa la biblioteca.');
    st.basket=picked.map(item=>({item,start:0,dur:0,frame:'auto'}));
  }else if(cat==='STREAMER_REACTION'){
    const skin=v5Normalize($('skin').value);
    let r=null,id='';
    for(const tryId of ['react_grefg','react_speed']){
      const test=v5TemplateClips(tryId,skin);
      if(test.clips?.length){r=test;id=tryId;break;}
    }
    if(!r){
      // No presentamos una reacción de otra skin como si fuera de LOBO_MUERTE.
      // Si existe un tema con material compatible, usarlo de forma EXPLÍCITA y avisar.
      const available=[...new Set(vids().filter(x=>/^(03_REACCIONES\/Videos|10_CLIPS_IMPORTADOS)/.test(x.folder||'')&&/^REACCION__/.test(x.name)).map(x=>v5Normalize(x.name.split('__')[1])))];
      for(const alt of available){
        if(alt===skin)continue;
        for(const tryId of ['react_grefg','react_speed']){
          const test=v5TemplateClips(tryId,alt);
          if(test.clips?.length){r=test;id=tryId;$('skin').value=alt;
            st.v55ReactionNotice='No hay reacción de '+skin+'. Para no fingir una reacción a esa skin, se ha utilizado una reacción REAL a '+alt+'.';
            break;}
        }
        if(r)break;
      }
    }
    if(!r)throw new Error('No hay reacción compatible con ninguna skin de tu biblioteca. Importa una reacción etiquetada y una presentación/gameplay de la misma skin.');
    st.v5TemplateId=id;st.basket=r.clips;st.reward=r.reward||null;st.islandLast=!!r.islandLast;
  }else{
    const r=clipsFor(cat,v5Normalize($('skin').value));
    if(!r.clips?.length)throw new Error('No encuentro clips para el tema. Prueba otra categoría o importa vídeos.');
    st.basket=r.clips;st.reward=r.reward||null;st.islandLast=!!r.islandLast;
  }
  if(cat!=='STREAMER_REACTION')st.v5TemplateId='';
  st.v53TemplateId='';st.v53Plan=null;
  $('useMenu').checked=true;$('useMap').checked=true;
  renderBasket();makeScript(false);
}
// PREMIAZO v5.5: 3 modos de sonido; no leer códigos en voz. Música de biblioteca si existe.
function v55AudioMode(){return $('v55AudioMode')?.value||'music';}
function v55PrepareAudio(cat){
  const mode=v55AudioMode(),es=$('lang').value==='es',skin=($('skin').value||'').trim().replace(/_/g,' '),topic=($('v53Topic').value||'token pirata').trim();
  st.v55NoNarration=mode!=='short'; st.voice=null;st.words=[]; st.v59Viral=mode==='viral'||mode==='viral_sfx';
  const short=cat==='FREE_SKIN'||cat==='SKIN_PLAY'?(es?'Mira esta skin: '+skin+'. Entra a esta isla.':'Look at '+skin+'. Check out this island.'):
    cat==='FREE_TOKEN'?(es?'Mira este token. Fíjate en las máquinas.':'Look at this token and these machines.'):
    cat==='STREAMER_REACTION'?(es?'¡Mira esta reacción!':'Look at this reaction!'):(es?'¡Dios mío, mira esto!':'Look at this!');
  $('voiceText').value=mode==='short'?short:'';
  // Selección musical reproducible, pero alternando entre Shorts. Nunca seleccionar muestras de voz.
  const all=st.lib.filter(x=>isAudio(x.name)&&/^(06_MUSICA_Y_SONIDOS|10_CLIPS_IMPORTADOS)/i.test(x.folder||'')&&!/VOZ__|voz_|voice|sample|demo/i.test(x.name)&&!/RECOMPENSA_VIRAL/i.test(x.folder||'')&&!/^AUDIO__/i.test(x.name));
  const ranked=all.map(x=>({x,p:(/mixkit|infected|agresi|aggress|phonk|drum|bass|trap|epic|hype|energi|intens|meme|electro/i.test(x.name)?65:/run_amok|music[a_]+0[1-9]/i.test(x.name)?28:0)+(/music|musica/i.test(x.folder)?15:0)+(/efecto|sfx|whoosh|transition/i.test(x.name)?-30:0)})).sort((a,b)=>b.p-a.p||a.x.name.localeCompare(b.x.name));
  if(ranked.length && st.v594Job){ // v5.9.4 producción: música según el tono de la temática y rotando dentro del lote
    const j=st.v594Job, mood=/meme/.test(j.family)?/monkeys|duck|sneaky|snitch/i:/secreto|regalo/.test(j.family)?/investigation|weasel|sneaky/i:/token/.test(j.family)?/run_amok|weasel|mixkit|infected/i:/mixkit|infected|run_amok|weasel/i;
    const pool=all.filter(x=>!/RECOMPENSA_VIRAL|^AUDIO__/i.test((x.folder||'')+'|'+x.name)), pick=pool.filter(x=>mood.test(x.name)), arr=(pick.length?pick:pool).sort((a,b)=>a.name.localeCompare(b.name));
    const pk=v595MusicPick(arr); $('libMusic').value=pk?pk.id:'';   // v5.9.5.2: historial persistente
  }else if(ranked.length){const top=ranked.filter(x=>x.p>=ranked[0].p-20); const ix=hist.filter(h=>h.cat===cat).length%top.length;
    $('libMusic').value=top[ix].x.id;
  }else {$('libMusic').value='';$('v55AudioInfo').textContent='No hay música local compatible. Puedes añadir una pista de audio autorizada a Drive/06_MUSICA_Y_SONIDOS.';}
  // No consumir créditos por defecto si faltan pistas. ElevenLabs solo con la voz corta elegida.
  $('useMusic').checked=mode==='meme' && !ranked.length && !!S.el;
  $('useSfx').checked=false;
  if(mode==='viral'){ $('libMusic').value=''; $('useMusic').checked=false; $('v55AudioInfo').textContent=st.v592Audio?('Audio original: '+st.v592Audio.label+'. Sin música añadida ni efectos generados.'):'RECOMPENSA / VIRAL usa el audio original de las referencias; si no hay uno compatible se indica qué falta.'; }
  else if(mode==='viral_sfx'){ $('v55AudioInfo').textContent=ranked.length?'Recompensa / viral: '+$('libMusic').selectedOptions[0]?.textContent+' + efectos de corte, interacción y recompensa generados por la app. El audio de los clips no se usa.':'Recompensa / viral: no hay música en 06_MUSICA_Y_SONIDOS; se usarán solo los efectos generados.'; }
  if(mode==='meme'&&ranked.length){ $('v55AudioInfo').textContent='Audio de tu biblioteca: '+ranked[hist.filter(h=>h.cat===cat).length%ranked.length].x.name+'. Comprueba que tienes derechos de uso.';}
}
$('v55AudioMode').value=load('v55AudioMode','music');
$('v55AudioMode').addEventListener('change',()=>save('v55AudioMode',v55AudioMode()));
// Marcar solamente una elección del usuario; la selección automática no dispara change.
$('v53Template').addEventListener('change',()=>{st.v55ManualTemplate=!!$('v53Template').value;});
async function v54LoadLibrary(){
  const b=$('btnSimpleLoad');b.disabled=true;const original=b.textContent;
  try{
    $('simpleProgress').textContent='Conectando y leyendo tu carpeta '+S.root+'…';
    // La autorización de Google se inicia al pulsar este botón, no automáticamente sin permiso.
    await loadDrive();v54LibraryStatus();
    $('simpleProgress').textContent='✓ Biblioteca lista. Elige un tipo y pulsa Crear Short.';
    $('simpleProgress').className='simple-progress success';
  }catch(e){
    $('simpleProgress').textContent='No he podido cargar Drive: '+e.message+' · Comprueba Ajustes → Google Drive.';
    $('simpleProgress').className='simple-progress error';
  }finally{b.disabled=false;v54LibraryStatus();}
}
$('btnSimpleLoad').addEventListener('click',v54LoadLibrary);
$('cat').addEventListener('change',v54TopicUI);
v54LibraryStatus();v54TopicUI();
$('btnSimpleCreate').addEventListener('click',async()=>{
  const b=$('btnSimpleCreate'),status=$('simpleProgress');
  b.disabled=true; b.textContent='⏳ Preparando Short…';
  status.className='simple-progress';
  try{
    // Si aún no se ha conectado Drive, el mismo botón intenta cargar la biblioteca.
    if(!st.lib.some(x=>isVideo(x.name)||isImage(x.name))){
      status.textContent='Cargando tu biblioteca de Drive…';
      await loadDrive();v54LibraryStatus();
    }
    if(!st.lib.some(x=>isVideo(x.name)||isImage(x.name)))throw new Error('No hay vídeos en la biblioteca. Conecta Drive o importa clips.');
    st.v58ReplicaPlan=null;
    const cat=$('cat').value;st.v55ReactionNotice='';
    if(V51_SKIN_TYPES.has(cat)&&!v54PickSkin(cat))throw new Error('No encuentro una skin con clips suficientes para este formato. Escribe una skin disponible o importa sus grabaciones.');
    status.textContent='Seleccionando clips compatibles con '+(V51_SKIN_TYPES.has(cat)?$('skin').value:$('v53Topic').value)+'…';
    v59PrepareAuto(cat, V51_SKIN_TYPES.has(cat)?$('skin').value:'');
    const mode=v55AudioMode();
    status.textContent='✓ '+st.basket.length+' escenas · '+(mode==='short'?'voz breve':mode==='meme'?'música intensa / meme':'música y texto')+'. '+(st.v55ReactionNotice||'');
    if(mode==='short'&&S.el){await $('btnVoz').onclick();if(!st.voice)status.textContent+=' Voz no disponible: usaré solo música y texto.';}
    else if(mode==='short'&&!S.el)status.textContent+=' Sin ElevenLabs: usaré texto y música.';
    // Si se quiere guardar al final, obtenemos permiso de Drive antes del render.
    if($('simpleSaveDrive').checked && (!st.token||Date.now()>st.tokenExp))await login();
    st.out=null;st.cover=null;
    status.textContent='Montando el vídeo y su portada… No cierres esta pestaña.';
    await $('btnRender').onclick();
    if(!st.out)throw new Error($('renderProg').textContent||'No se ha podido montar el vídeo.');
    if($('simpleSaveDrive').checked){
      status.textContent='Short listo. Guardándolo en 08_SHORTS_LISTOS…';
      await dUpload(st.out,st.outName,'08_SHORTS_LISTOS');
      if(st.cover)await dUpload(st.cover,st.outName.replace(/\.[^.]+$/,'')+'_PORTADA.jpg','08_SHORTS_LISTOS');
      status.textContent='✓ Short terminado y guardado en Drive. Puedes verlo y descargarlo a la derecha. '+(st.v55ReactionNotice||'');
    }else status.textContent='✓ Short terminado. Puedes verlo y descargarlo a la derecha. '+(st.v55ReactionNotice||'');
    status.className='simple-progress success';
  }catch(e){
    status.textContent='No se ha podido completar: '+e.message;
    status.className='simple-progress error';
    toast(e.message,8500);
  }finally{b.disabled=false;b.textContent='🎬 Crear Short automáticamente';}
});

// ================== PREMIAZO v5.8 · REPLICAR SHORT ==================
// No se añaden los originales de ejemplo a la selección automática.
const V58_ROLES=[
 ['skin_intro','Presentación de skin / taquilla'],['skin_gameplay','Gameplay de la skin'],
 ['island_code','Búsqueda del código'],['island_gameplay','Gameplay / recorrido de isla'],
 ['machine_x','Máquina: X real de interacción'],['skin_reward','Pantalla final de recompensa'],
 ['token','Token / logo / salida'],['token_br','Token en Battle Royale'],
 ['news','X / TikTok / noticia'],['reaction','Reacción'],['skin_gift','Animación de regalo'],['token_chest','Cofre del token'],
 ['other_island','Gameplay de OTRA isla'],['other_island_access','Máquina / acceso de OTRA isla'],['closing','Cierre con código'],['other','Otro / transición']
];
st.v58References=[];st.v58RefIndex=-1;st.v58Shots=[];st.v58ReplicaPlan=null;
const v58RoleOpts=sel=>V58_ROLES.map(([id,label])=>'<option value="'+id+'"'+(id===sel?' selected':'')+'>'+label+'</option>').join('');
function v58Current(){return st.v58References[st.v58RefIndex]||null;}
function v58Say(msg,bad=false){$('v58Status').textContent=msg;$('v58Status').className='hint'+(bad?' bad':' ok');}
function v58SelectRef(i){
  st.v58RefIndex=i;
  const r=v58Current();if(!r)return;
  $('v58Selected').value=String(i);
  $('v58Player').src=r.url;
  $('v58Player').load();
  $('v58Title').textContent=r.file.name+' · '+(r.duration?r.duration.toFixed(1)+' s':'pendiente');
  v58PaintCuts();v58Say('Referencia elegida. Detecta los cortes o ajusta los segundos manualmente.');
}
function v58SetRefs(files){
  const incoming=Array.from(files||[]).filter(f=>/\.(mp4|mov|webm|m4v)$/i.test(f.name));
  if(!incoming.length)return v58Say('Selecciona vídeos MP4, MOV o WEBM.',true);
  const space=6-st.v58References.length;
  if(space<1)return v58Say('Máximo 6 referencias por sesión. Recarga para empezar otra.',true);
  for(const f of incoming.slice(0,space)){
    const r={file:f,url:URL.createObjectURL(f),cuts:[],duration:0};st.v58References.push(r);
  }
  $('v58Selected').innerHTML=st.v58References.map((r,i)=>'<option value="'+i+'">'+esc(r.file.name)+'</option>').join('');
  v58SelectRef(st.v58References.length-incoming.slice(0,space).length);
  v58Say(st.v58References.length+' referencia(s) cargadas solo en esta sesión; tus archivos originales no se modifican.');
}
$('v58PickFiles').addEventListener('change',e=>v58SetRefs(e.target.files));
$('v58Selected').addEventListener('change',e=>v58SelectRef(+e.target.value));
const v58Drop=$('v58Drop');
v58Drop.addEventListener('click',()=>{$('v58PickFiles').click();});
v58Drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('v58PickFiles').click();}});
for(const ev of ['dragenter','dragover'])v58Drop.addEventListener(ev,e=>{e.preventDefault();v58Drop.classList.add('v58-hover');});
for(const ev of ['dragleave','drop'])v58Drop.addEventListener(ev,e=>{e.preventDefault();v58Drop.classList.remove('v58-hover');if(ev==='drop')v58SetRefs(e.dataTransfer?.files);});
async function v58Duration(r){
  const v=await loadVideo(r.url);r.duration=v.duration;v.pause();v.removeAttribute('src');v.load();
  if(!Number.isFinite(r.duration)||r.duration<=0)throw new Error('No he podido medir la duración.');
  if(r.duration>90)throw new Error('Referencias de máximo 90 segundos; recorta este vídeo primero.');
  return r.duration;
}
function v58DefaultRole(idx,length){
  if(idx===0)return 'skin_intro';if(idx===length-1)return 'skin_reward';
  if(idx===length-2)return 'machine_x';if(idx===1)return 'skin_gameplay';
  if(idx===2)return 'island_code';return 'island_gameplay';
}
// Mide diferencias de fotogramas muestreados, NO reconoce por IA qué personaje sale.
// Los cortes sugeridos se pueden editar. No interpreta texto ni códigos incrustados.
async function v58FindCuts(r){
  const duration=await v58Duration(r);const v=await loadVideo(r.url);
  const canvas=document.createElement('canvas');canvas.width=48;canvas.height=72;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  const sample=Math.max(.4,Math.min(.85,duration/45));
  const observations=[];let before=null;
  for(let t=0;t<duration-.09;t+=sample){
    await seek(v,t);c.drawImage(v,0,0,canvas.width,canvas.height);
    const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
    const vals=new Uint8Array(48*72*3);
    for(let i=0,j=0;i<pixels.length;i+=4){vals[j++]=pixels[i];vals[j++]=pixels[i+1];vals[j++]=pixels[i+2];}
    if(before){let d=0;for(let i=0;i<vals.length;i+=3){d+=Math.abs(vals[i]-before[i])+Math.abs(vals[i+1]-before[i+1])+Math.abs(vals[i+2]-before[i+2]);}
      observations.push({t,d:d/(vals.length*255)});
    }
    before=vals;
  }
  v.pause();v.removeAttribute('src');v.load();
  let changes=observations.filter((x,i,arr)=>x.d>0.22&&x.d>=(arr[i-1]?.d||0)&&x.d>=(arr[i+1]?.d||0)).sort((a,b)=>b.d-a.d);
  const times=[0];for(const x of changes){if(times.length>=11)break;if(x.t<.8||duration-x.t<.8)continue;if(times.every(q=>Math.abs(q-x.t)>1.0))times.push(x.t);}
  times.sort((a,b)=>a-b);times.push(duration);
  // Sin cortes claros, intervalos útiles editables; no pretende reconocer escenas.
  if(times.length<4){const n=Math.min(6,Math.max(3,Math.floor(duration/3.5)));times.length=0;for(let i=0;i<=n;i++)times.push(duration*i/n);}
  r.cuts=times.slice(0,-1).map((st,i)=>({start:+st.toFixed(2),end:+times[i+1].toFixed(2),role:v58DefaultRole(i,times.length-1),use:'library',src:'visual'}));
  return r.cuts;
}
$('v58Analyze').addEventListener('click',async()=>{
  const r=v58Current();if(!r)return v58Say('Primero sube un MP4 de referencia.',true);
  const b=$('v58Analyze');b.disabled=true;v58Say('Analizando cambios de imagen del MP4. Puedes corregir los cortes después…');
  try{await v58FindCuts(r);$('v58Title').textContent=r.file.name+' · '+r.duration.toFixed(1)+' s';v58PaintCuts();v58Say('✓ '+r.cuts.length+' escenas sugeridas. Los roles son aproximados: comprueba y modifica antes de generar.');}
  catch(e){v58Say(e.message,true);}finally{b.disabled=false;}
});
function v58PaintCuts(){
  const r=v58Current();const parent=$('v58Cuts');if(!r||!r.cuts.length){parent.innerHTML='<p class="hint">Sube un vídeo y pulsa «Detectar cortes». Podrás ajustar cada escena aquí.</p>';return;}
  parent.innerHTML=r.cuts.map((z,i)=>`<div class="v58-scene" data-ridx="${i}"><b>${i+1}</b><span class="v59-src v59-src-${z.src||'manual'}" title="Origen de la clasificación">${({visual:'detección visual',ia:'análisis IA',manual:'manual'})[z.src||'manual']}</span><label>Inicio<input type="number" min="0" step="0.1" data-field="start" value="${z.start}"></label><label>Final<input type="number" min="0" step="0.1" data-field="end" value="${z.end}"></label><label>Qué muestra<select data-field="role">${v58RoleOpts(z.role)}</select></label><label>Vídeo que usar<select data-field="use"><option value="library" ${z.use==='library'?'selected':''}>Sustituir por mi biblioteca</option><option value="original" ${z.use==='original'?'selected':''}>Conservar este fragmento</option></select></label><button type="button" class="ghost v59-cutmask" data-cutmask="${i}" title="Pixelar o recortar zonas de este fragmento conservado">🎭 Máscaras</button></div>`).join('');
}
$('v58Cuts').addEventListener('change',e=>{
  const el=e.target;if(!el.dataset.field)return;
  const idx=+(el.closest('[data-ridx]')?.dataset.ridx||0),r=v58Current();if(!r||!r.cuts[idx])return;
  r.cuts[idx][el.dataset.field]=el.dataset.field==='start'||el.dataset.field==='end'?+el.value:el.value;
  r.cuts[idx].src='manual';v58PaintCuts();
});
function v58AssetRole(role){
  if(PZ59.V58_TO_ROLES[role])return PZ59.V58_TO_ROLES[role].slice();
  return {skin_intro:['skin_taquilla','skin_lobby'],skin_gameplay:['skin_gameplay_br','skin_lobby','skin_taquilla'],
    island_code:['isla_busqueda_codigo'],island_gameplay:['isla_recorrido','isla_gameplay','isla_pasillo'],
    machine_x:['isla_maquina_interaccion'],skin_reward:['skin_recompensa'],
    token:['token_resultado_visual','token_aparicion'],token_br:['token_br_gameplay','token_br_aparicion'],
    news:['noticia_x','noticia_tiktok','noticia_web'] }[role]||[];
}
function v58ReplicaStoryboard(){
  if(!st.v58ReplicaPlan?.length)return {error:'No hay escenas de réplica'};
  const segs=st.v58ReplicaPlan.map(x=>({...x}));const total=segs.reduce((a,x)=>a+x.dur,0);
  if(total>32.05)return {error:'El reproductor actual admite máximo 32 s de Short; reduce los tiempos.'};
  if(segs.some(x=>x.dur<.45))return {error:'Hay escenas de menos de 0,45 segundos'};
  return {segs,total:Math.round(total*100)/100};
}
function v58CreatePlan(){
  const r=v58Current();if(!r||!r.cuts?.length)throw new Error('Sube y analiza un Short antes.');
  const skin=v5Normalize($('v58Subject').value),category=$('v58Category').value;
  if(category==='skin'&&!skin)throw new Error('Escribe la skin protagonista de la nueva versión.');
  if(!st.lib.length&&r.cuts.some(x=>x.use==='library'))throw new Error('Carga tu biblioteca de Drive desde «Crear Short» antes de sustituir escenas.');
  const used=new Set(),basket=[],out=[],old=$('skin').value;
  $('skin').value=skin;
  try{
    const origin=v59RefItem(r);
    for(let i=0;i<r.cuts.length;i++){
      const x=r.cuts[i],start=Math.max(0,+x.start||0),end=Math.min(r.duration,+x.end||0),duration=+(end-start).toFixed(2);
      if(duration<.45)throw new Error('Escena '+(i+1)+': segundo final debe ser mayor que inicio.');
      let item=origin,clipStart=start,sceneDur=duration;
      if(x.use==='library'){
        const roles=v58AssetRole(x.role);
        if(!roles.length)throw new Error('Escena '+(i+1)+': el tipo «'+x.role+'» no tiene sustitución automática. Usa Conservar o cambia el rol.');
        const scene={roles,duration_s:duration};const mediaCat=roles[0].startsWith('token')||roles[0].startsWith('noticia')?'token':category==='token'?'token':roles[0].startsWith('isla_')||roles[0].startsWith('otra_isla')?'mapa':'skin';
        const pool=v53Candidates(scene,mediaCat);item=pool.find(x=>!used.has(clipKey(x))&&!PZ59.conflictKeys(x).some(k=>used.has('g:'+k)))||pool.find(x=>!used.has(clipKey(x)))||pool[0];
        if(!item)throw new Error('Escena '+(i+1)+': no hay clip para «'+x.role+'» y '+(skin||category)+'.');
        if(x.role==='skin_reward'&&!v58RewardScreen(item,skin))throw new Error('Falta pantalla de recompensa de '+skin+'.');
        clipStart=x.role==='skin_reward'?v58RewardStart(item):0;
        const mediaDuration=x.role==='skin_reward'?v58RewardDuration(item):v57KnownDuration(item.name);
        if(mediaDuration)sceneDur=Math.min(sceneDur,Math.max(.5,mediaDuration-(mediaDuration>3?.12:0)));
        used.add(clipKey(item));PZ59.conflictKeys(item).forEach(k=>used.add('g:'+k));
      }
      basket.push({item,start:clipStart,dur:sceneDur,frame:'auto',v58Role:x.role});
      const seg={item,start:clipStart,dur:sceneDur,frame:'auto',reveal:x.role==='skin_reward'||x.role==='token',machine:x.role==='machine_x',roles:v58AssetRole(x.role)};
      const tr=PZ59.transition(out[out.length-1],seg);
      if(tr&&tr.block)throw new Error('Escena '+(i+1)+': '+tr.label+'. Cambia el orden o el tipo de esa escena.');
      if(tr){seg.v59Label=tr.label;seg.v59Sub=tr.sub||'';}
      out.push(seg);
    }
    const total=out.reduce((sum,z)=>sum+z.dur,0);
    if(total>32.05)throw new Error('Las escenas suman '+total.toFixed(1)+' s; el motor admite máximo 32 s. Ajusta los recortes.');
    st.v58ReplicaPlan=out;st.v53TemplateId='';st.v5TemplateId='';st.islandLast=false;st.reward=null;
    st.basket=basket;$('cat').value=category==='token'?'FREE_TOKEN':'FREE_SKIN';
    $('skin').value=skin;v51UpdateUI();renderBasket();
    $('hook').value=category==='skin'?'MIRA ESTA SKIN: '+skin.replace(/_/g,' '):'MIRA ESTE TOKEN';
    $('screenTitle').value=$('hook').value;$('coverText').value=$('hook').value;
    $('voiceText').value='';st.voice=null;st.words=[];st.v55NoNarration=true;
    $('useMusic').checked=true;$('useSfx').checked=false;$('useMenu').checked=false;$('useMap').checked=false;
    st.story={group:'replica',cat:$('cat').value,signature:storySignature()};
    return {total,count:out.length};
  }catch(e){$('skin').value=old;throw e;}
}
$('v58Compose').addEventListener('click',async()=>{
  const b=$('v58Compose');b.disabled=true;
  try{
    const p=v58CreatePlan();v58Say('✓ '+p.count+' escenas preparadas ('+p.total.toFixed(1)+' s). Montando copia con sustituciones…');
    // Motor original: mismos segundos de referencia, cambia escenas marcadas.
    await $('btnRender').onclick();
    if(!st.out)throw new Error('La exportación no ha terminado: '+$('renderProg').textContent);
    $('v58Result').src=URL.createObjectURL(st.out);$('v58Result').hidden=false;
    $('v58SaveOutput').hidden=false;
    v58Say('✓ Copia creada. Revisa las escenas y comprueba códigos/nombres incrustados en los originales.');
  }catch(e){v58Say('Error: '+e.message,true);}finally{b.disabled=false;}
});
$('v58SaveOutput').addEventListener('click',async()=>{
  try{if(!st.out)throw new Error('Primero monta el vídeo');await dUpload(st.out,st.outName,'08_SHORTS_LISTOS');v58Say('Vídeo exportado a 08_SHORTS_LISTOS ✓');}
  catch(e){v58Say('No se pudo guardar en Drive: '+e.message,true);}
});
// Metadatos de seis referencias para revisión con Claude. No copia los MP4 en el JSON.
function v58Manifest(){
 return {version:'PREMIAZO.5.8',generated:new Date().toISOString(),island_code:S.code,
  note:'Los cortes son sugerencias visuales, los roles y permisos deben revisarse. No se deben atribuir escenas de otras islas a esta.',
  references:st.v58References.map(r=>({name:r.file.name,size:r.file.size,duration_s:r.duration,
    scenes:r.cuts.map(z=>({...z,review_required:true,origin_island:'sin_verificar',usage_permission:'pendiente'}))}))};
}
$('v58Manifest').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(v58Manifest(),null,2)],{type:'application/json'});
  download(blob,'PREMIAZO_REFERENCIAS_PARA_CLAUDE.json');
});
$('v58StoreRefs').addEventListener('click',async()=>{
  const b=$('v58StoreRefs');b.disabled=true;try{
    if(!st.v58References.length)throw new Error('No hay vídeos de referencia');
    const root=st.folderIds['']||await dFindFolder(S.root);if(!root)throw new Error('No está conectada la carpeta '+S.root);
    const dir=await dEnsureFolder('13_REFERENCIAS_REPLICA',root);
    const existing=await dList("'"+dir+"' in parents and trashed=false");const taken=new Set(existing.map(x=>x.name));
    let added=0;
    for(const r of st.v58References){
      if(existing.some(x=>x.name===r.file.name && +x.size===r.file.size))continue;
      const name=freeName(r.file.name,taken);taken.add(name);await dUploadTo(r.file,name,dir);added++;
    }
    await dUploadTo(new Blob([JSON.stringify(v58Manifest(),null,2)],{type:'application/json'}),'PLAN_CORTES_'+Date.now()+'.json',dir);
    v58Say('✓ '+added+' vídeos de referencia y plan JSON copiados en 13_REFERENCIAS_REPLICA. No se usan como clips automáticos.');
  }catch(e){v58Say('Error Drive: '+e.message,true);}finally{b.disabled=false;}
});

// ====================== PREMIAZO v5.9 · GENERADOR INTELIGENTE ======================
// Todo lo que sigue vive dentro del mismo cierre que app.js (usa st, S, hist, $, render…).
// Estado con «var» para que las funciones llamadas antes de llegar aquí (registro de plantillas) no fallen.
var V59 = { metaDur: null, v916: null, v916N: -1, saveMetaT: 0, masks: null, edit: null, react: null };
var v59CurrentScene = null;
var V59C = null;

function v59Data(){ return window.PZ_V59_DATA || {index:[],templates:[],events:[],masks:{},role_labels:{}}; }
function v59Events(){ const e = load('v59Events', null); return Array.isArray(e) ? e : (v59Data().events || []); }
function v59AllowExpired(){ return !!load('v59AllowExpired', false); }
function v59IslandMode(){ const m = ($('v59IslandMode') && $('v59IslandMode').value) || ($('v53IslandScope') && $('v53IslandScope').value) || 'auto'; return m==='all' ? 'auto' : m; }
function v59Ctx(category){
  return {islandMode:v59IslandMode(), category, subject:v5Normalize($('skin').value), events:v59Events(), now:new Date(),
    allowExpired:v59AllowExpired(), v59Template:!!(v59CurrentScene && v59CurrentScene.v59)};
}
// Scott y Ramona se eligen por separado; Lobo y Gato comparten recursos. Un clip conjunto vale para cada protagonista.
function v59SubjectMatch(x, subject){
  if(!subject) return false;
  const k = skinOf(x.name||''); if(k===subject) return true;
  if(!/_Y_/.test(k)) return false;
  const SHARED = {LOBO_Y_GATO:['LOBO_MUERTE','GATO_CON_BOTAS'], SCOTT_PILGRIM_Y_RAMONA:['SCOTT_PILGRIM','RAMONA_FLOWERS']};
  if(SHARED[k]) return SHARED[k].includes(subject);
  return k.split('_Y_').some(p => p && (subject===p || subject.startsWith(p+'_')));
}

// ---------- plantillas ----------
function v59RegisterTemplates(){
  const base = (window.PZ_V59_DATA && window.PZ_V59_DATA.templates) || [];
  const imp = load('v59Templates', []);
  for(const t of [...base, ...(Array.isArray(imp)?imp:[])]){
    if(!t || !t.id || !Array.isArray(t.scenes) || !t.scenes.length) continue;
    t.v59 = true; t.scenes.forEach(s => { s.v59 = true; s.roles = Array.isArray(s.roles) ? s.roles : []; });
    if(!t.duration_s) t.duration_s = Math.round(t.scenes.filter(s=>!s.optional).reduce((a,s)=>a+(+s.duration_s||0),0)*10)/10;
    V53_TEMPLATES[t.id] = t;
    const i = V53_ALL.findIndex(x=>x.id===t.id); if(i>=0) V53_ALL[i] = t; else V53_ALL.push(t);
  }
}
function v59CatsFor(t){ return t.category==='skin' ? ['FREE_SKIN','SKIN_PLAY'] : t.category==='token' ? ['FREE_TOKEN'] : t.category==='mapa' ? ['MAP_DISCOVERY'] : []; }
function v59ExtendDefaults(obj){
  const dl = (window.PZ_V59_DATA && window.PZ_V59_DATA.default_lists) || {};
  for(const [c, ids] of Object.entries(dl)){ obj[c] = obj[c] || []; ids.forEach(id => { if(!obj[c].includes(id)) obj[c].unshift(id); }); }
  for(const t of load('v59Templates', [])){ if(!t || !t.id) continue;
    v59CatsFor(t).forEach(c => { obj[c] = obj[c] || []; if(!obj[c].includes(t.id)) obj[c].push(t.id); }); }
}
function v59UsesOther(t){ return !!t.needs_other_islands || t.scenes.some(s=>!s.optional && (s.roles||[]).some(r=>r.startsWith('otra_isla_')||r==='token_acceso_otra_isla')); }
function v59HasCandidate(s, cat){
  v59CurrentScene = s;
  try{ const base = (s.roles||[]).some(r=>r.startsWith('lmplay_')) ? st.lib.filter(x=>isVideo(x.name||'')) : media(); return base.some(x => (s.roles||[]).some(r => v53RoleMatch(x, r, cat))); }
  finally{ v59CurrentScene = null; }
}
function v59TemplateWorkable(t){
  if(t.v59){
    if(v59UsesOther(t) && v59IslandMode()==='lucky') return false;
    if(t.event){ const ev = v59Events().find(e=>e.id===t.event); if(ev && PZ59.eventStatus(ev)==='caducado' && !v59AllowExpired()) return false; }
    if(t.expires && Date.parse(t.expires) < Date.now() && !v59AllowExpired()) return false;
  }
  return t.scenes.every(s => (t.v59 && s.optional) || v59HasCandidate(s, t.category));
}
function v59DurationPenalty(t){
  if(!t) return 0;
  let p = 0; const d = +t.duration_s || 0, last = hist.slice(-3).map(h=>+h.dur||0);
  last.forEach((x,i) => { if(Math.abs(x-d) < 1.5) p += (i===last.length-1 ? 6 : 3); });
  const other = v59UsesOther(t), mode = v59IslandMode();
  if(mode==='otras' && !other) p += 8;
  if(mode==='auto' && other) p += 2;
  if(st.v59Viral && !t.viral) p += 12; else if(!st.v59Viral && t.viral) p += 4;
  return p;
}
function v59OrderedTemplates(cat){
  const order = V54_DEFAULT_TEMPLATES[cat] || [];
  const selected = st.v55ManualTemplate ? $('v53Template').value : '';
  const ids = order.includes(selected) ? [selected, ...order.filter(x=>x!==selected)] : order;
  const recent = hist.filter(h=>h.cat===cat).slice(-12);
  const pen = id => recent.reduce((s,h,i)=>s+(h.templateId===id ? (i>=recent.length-3?20:1) : 0), 0) + v59DurationPenalty(V53_TEMPLATES[id]);
  const list = ids.map(id=>V53_TEMPLATES[id]).filter(t=>t && v59TemplateWorkable(t));
  const sorted = (selected && list[0] && list[0].id===selected) ? [list[0]] : [];
  return sorted.concat(list.filter(t=>!sorted.includes(t)).sort((a,b)=>pen(a.id)-pen(b.id) || ids.indexOf(a.id)-ids.indexOf(b.id)));
}
function v59FillText(t, own){   // own: texto ya escrito en el idioma del Short (text_en)
  if(!t) return '';
  if(!own && $('lang').value!=='es' && !/\{\{/.test(t)) return '';
  const skin = ($('skin').value||'').replace(/_/g,' ').trim();
  return String(t).replace(/\{\{\s*SKIN\s*\}\}/gi, skin||'ESTA SKIN').replace(/\{\{\s*(CODIGO|CODE)\s*\}\}/gi, S.code)
    .replace(/\{\{\s*MAPA\s*\}\}/gi, S.map||'LUCKY 1V1').toUpperCase()
    .replace(/^(.*)$/, m => $('lang').value==='es' ? m : m.replace(/C[ÓO]DIGO/g,'CODE').replace(/^BUSCA /,'SEARCH ').replace(/^¿QUIERES (.*)\?$/,'WANT $1?').replace(/ESTA SKIN/g,'THIS SKIN'));   // v5.9.4: textos con datos también en inglés
}

// ---------- duración real de cada clip ----------
function v59Meta(){ if(!V59.metaDur) V59.metaDur = load('v59Meta', {}); return V59.metaDur; }
function v59KnownDur(it){ const e = PZ59.indexEntry(it); return v57KnownDuration(it.name) || (e && e.dur) || v59Meta()[PZ59.fileKey(it)] || null; }
function v59NoteDuration(item, v){
  if(!item || !v || v.isStill || !isFinite(v.duration) || !(v.duration>0)) return;
  const m = v59Meta(), k = PZ59.fileKey(item); if(m[k]) return;
  m[k] = Math.round(v.duration*100)/100;
  clearTimeout(V59.saveMetaT); V59.saveMetaT = setTimeout(()=>{ const keys = Object.keys(m); if(keys.length>3000) keys.slice(0,keys.length-3000).forEach(x=>delete m[x]); save('v59Meta', m); }, 1500);
}
// Ajusta la escena al clip real: si es más corto, la escena se acorta; la X real termina donde termina su clip.
function v59PlanScene(s, item, isReward){
  let start = isReward ? v58RewardStart(item) : 0;
  let avail = isReward ? (v58RewardDuration(item) || v59KnownDur(item)) : v59KnownDur(item);
  const h = s.hint; let hinted = false;
  if(h && h.path){
    const hp = PZ59.splitPath(h.path);
    if(PZ59.groupKey(hp)===PZ59.groupKey(item)){
      hinted = true; start = +h.in || 0;
      const end = h.out!=null ? +h.out : avail;
      if(end && end>start) avail = end-start; else if(avail) avail = Math.max(0.5, avail-start);
    }
  }
  let planned = avail ? Math.min(+s.duration_s||2.5, Math.max(0.5, avail-(isReward&&avail>3?0.12:0))) : (+s.duration_s||2.5);
  if(st.v59Viral) planned = Math.min(planned, isReward ? 3 : 2.2);   // ritmo «Recompensa / viral»: cortes de 1–2 s
  if(!hinted && (s.roles||[]).includes('isla_maquina_interaccion') && avail && avail>planned) start = Math.max(0, avail-planned-0.05);
  return {start:Math.round(start*100)/100, dur:Math.round(planned*100)/100};
}
// Si existe la versión vertical (__V916) de un mismo archivo, la horizontal no se ofrece: nunca original + V916 como dos escenas.
function v59DropShadowed(pool){
  if(V59.v916xN!==st.lib.length){ V59.v916x=new Set(st.lib.filter(x=>/__V916\./i.test(x.name||'')).map(x=>(x.name||'').replace(/__V916(?=\.)/i,'').toLowerCase())); V59.v916xN=st.lib.length; }
  return pool.filter(x=>/__V916\./i.test(x.name||'') || !isVideo(x.name||'') || !V59.v916x.has((x.name||'').toLowerCase()));
}
function v59ScoreCtx(){
  if(V59.v916N!==st.lib.length){ V59.v916 = new Set(st.lib.filter(x=>/__V916\./i.test(x.name||'')).map(x=>PZ59.groupKey(x))); V59.v916N = st.lib.length; }
  return {v916Groups:V59.v916, recentGroups:hist.slice(-12).map(h=>h.groupKeys || (h.clips||[]).map(n=>PZ59.groupKey({name:n}))),
    lastLengths:load('v59Lengths', []), events:v59Events(), now:new Date()};
}

// ---------- flujo automático (botón principal y lotes) ----------
function v59PrepareAuto(cat, skin){
  st.v59Viral = ['viral','viral_sfx'].includes(v55AudioMode());
  st.v58ReplicaPlan = null; st.v53TemplateId = ''; st.v53Plan = null; st.v5TemplateId = ''; st.v59ActiveScenes = null; st.v55ReactionNotice = st.v55ReactionNotice || '';
  $('cat').value = cat;
  if(V51_SKIN_TYPES.has(cat)){
    if(skin) $('skin').value = skin;
    if(cat!=='STREAMER_REACTION' && !v5Normalize($('skin').value) && !v54PickSkin(cat)) throw new Error('No encuentro una skin con clips suficientes para este formato.');
  }
  v53Populate();
  st.v592Audio = null; st.v592Replica = false; st.v592Words = null; st.v592Overlays = null;
  if(v55AudioMode()==='viral'){ v592PrepareReplica(cat, skin); v55PrepareAudio(cat); return; }
  if(V54_DEFAULT_TEMPLATES[cat]){
    const list = v59OrderedTemplates(cat);
    if(!list.length) throw new Error('No encuentro una estructura completa con los clips disponibles'+(v59IslandMode()==='lucky'?' usando solo Lucky 1V1':'')+'. Revisa que haya presentación, gameplay, código de isla y final de este tema.');
    let ok = false, why = '';
    for(const t of list){
      $('v53Template').value = t.id; if($('v53Template').value!==t.id) continue;
      if(v53Compose()!==true){ why = $('v53Status').textContent; continue; }
      const chk = v53ValidateAndPlan();
      if(chk.error){ why = t.name+': '+chk.error; continue; }
      ok = true; break;
    }
    if(!ok) throw new Error(why || 'No se ha podido rellenar el montaje.');
  } else v54OtherClips(cat);
  if(!st.basket.length) throw new Error('No se han seleccionado escenas.');
  v55PrepareAudio(cat);
}
function v59SkinPool(){
  return [...new Set(st.lib.filter(x=>/^(02_SKINS\/|10_CLIPS_IMPORTADOS)/i.test(x.folder||'') && (isVideo(x.name)||isImage(x.name)))
    .map(x=>skinOf(x.name)).filter(x=>x && !/_Y_/.test(x) && !/^(TOKEN|BUG|PAVOS|PICO|NOTICIA|MAPA|OTRO|SKIN|REACCION|EJEMPLO|REGALO)$/.test(x)))];
}
function v59PlanBatch(n, prio, main){
  const order = ['FREE_SKIN','FREE_TOKEN','MAP_DISCOVERY','SKIN_PLAY'];
  const pool = v59SkinPool(), skins = [...(prio||[]).filter(s=>pool.includes(s)), ...pool.filter(s=>!(prio||[]).includes(s)).sort()];
  if(main && pool.includes(main)) skins.splice(skins.indexOf(main),1), skins.unshift(main);
  // Solo se planifican Shorts que tienen una estructura completa con la biblioteca actual.
  const can = (cat, skin) => { const old = $('skin').value; try{ $('skin').value = skin||''; return !V54_DEFAULT_TEMPLATES[cat] || v59OrderedTemplates(cat).length>0; } finally{ $('skin').value = old; } };
  const used = new Set(), jobs = [], okCat = {};
  for(let k=0; jobs.length<n && k<n*4; k++){
    const cat = order[k%order.length]; let skin = '';
    if(V51_SKIN_TYPES.has(cat)){ skin = skins.find(s=>!used.has(s) && can(cat, s)) || ''; if(!skin) continue; used.add(skin); }
    else { if(okCat[cat]===undefined) okCat[cat] = can(cat, ''); if(!okCat[cat]) continue; }
    jobs.push({cat, skin, v59:true});
  }
  return jobs;
}
function v59AfterRender(){
  const lens = load('v59Lengths', []);
  st.basket.forEach(b => { const c = PZ59.classify(b.item); if(c.length && (c.origin==='lucky'||c.origin==='otra_isla')) lens.push(c.length); });
  save('v59Lengths', lens.slice(-30));
  if(st.out) st.v59LastShort = {blob:st.out, name:st.outName, skin:$('skin').value, cat:$('cat').value};
  if(typeof v59ReactRefresh==='function') v59ReactRefresh();
}

// ---------- etiquetas de procedencia ----------
function v59OriginTag(x){
  if(!x || !x.name) return '';
  const c = PZ59.classify(x), tags = [];
  if(c.origin==='otra_isla') tags.push('<span class="v59-tag otra" title="Material de otra isla: se rotula siempre como tal">OTRA ISLA'+(c.island?' '+esc(c.island):'')+'</span>');
  else if(c.origin==='br') tags.push('<span class="v59-tag br">BR</span>');
  else if(c.origin==='lucky') tags.push('<span class="v59-tag lucky">LUCKY 1V1</span>');
  if(PZ59.isNews(x)){ const s = PZ59.newsState(x, v59Events()); if(s==='expired') tags.push('<span class="v59-tag cad">CADUCADA</span>'); else if(s==='active') tags.push('<span class="v59-tag act">EVENTO ACTIVO</span>'); }
  if(c.isV916) tags.push('<span class="v59-tag">9:16</span>');
  if(c.edited) tags.push('<span class="v59-tag ed" title="Ya pixelado/recortado en el paquete">EDITADO</span>');
  if(v59MaskCfg(x)) tags.push('<span class="v59-tag mask" title="Tiene máscaras o encuadre guardados">🎭</span>');
  return tags.length ? ' '+tags.join('') : '';
}

// ---------- máscaras ----------
function v59UserMasks(){ if(!V59.masks) V59.masks = load('v59Masks', {}); return V59.masks; }
function v59SaveMasks(all){ V59.masks = all; save('v59Masks', all); }
// Las sugerencias del paquete solo se aplican a archivos que NO vienen ya editados (no se pixela dos veces).
function v59MaskCfg(it){
  const k = PZ59.fileKey(it), u = v59UserMasks()[k];
  if(u) return u.disabled ? null : u;
  const d = (v59Data().masks||{})[k], e = PZ59.indexEntry(it);
  return d && !(e && e.edited) ? d : null;
}
function v59Pool(){ return {a:document.createElement('canvas'), b:document.createElement('canvas'), t:document.createElement('canvas')}; }
function v59ApplyMasks(v, ms, pool){
  const vw = v.videoWidth, vh = v.videoHeight, sc = Math.min(1, 1280/Math.max(vw,vh));
  const W0 = Math.max(2, Math.round(vw*sc)), H0 = Math.max(2, Math.round(vh*sc));
  const a = pool.a; if(a.width!==W0 || a.height!==H0){ a.width = W0; a.height = H0; }
  const g = a.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(v, 0, 0, W0, H0);
  const tc = pool.t, tg = tc.getContext('2d');
  let crop = null;
  for(const m of ms){
    const r = PZ59.clampRect(m), x = Math.round(r.x*W0), y = Math.round(r.y*H0), w = Math.max(2, Math.round(r.w*W0)), h = Math.max(2, Math.round(r.h*H0));
    if(m.type==='crop'){ crop = {x, y, w:Math.min(w, W0-x), h:Math.min(h, H0-y)}; continue; }
    if(m.type==='fill'){ g.fillStyle = m.color || '#000'; g.fillRect(x, y, w, h); continue; }
    if(m.type==='blur' && typeof g.filter==='string'){
      const pad = 24; tc.width = w+pad*2; tc.height = h+pad*2; tg.drawImage(a, x-pad, y-pad, w+pad*2, h+pad*2, 0, 0, w+pad*2, h+pad*2);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.filter = 'blur('+Math.max(4, (+m.strength||14)*W0/1080*1.6)+'px)';
      g.drawImage(tc, x-pad, y-pad); g.drawImage(tc, x-pad, y-pad); g.restore(); g.filter = 'none'; continue;
    }
    // pixelado (también es el respaldo del desenfoque en navegadores sin ctx.filter)
    const block = Math.max(4, Math.round((+m.strength||14)*W0/1080*1.6));
    const w2 = Math.max(1, Math.ceil(w/block)), h2 = Math.max(1, Math.ceil(h/block));
    tc.width = w2; tc.height = h2; tg.imageSmoothingEnabled = true; tg.drawImage(a, x, y, w, h, 0, 0, w2, h2);
    g.imageSmoothingEnabled = false; g.drawImage(tc, 0, 0, w2, h2, x, y, w, h); g.imageSmoothingEnabled = true;
  }
  if(crop && crop.w>4 && crop.h>4){
    const b = pool.b; if(b.width!==crop.w || b.height!==crop.h){ b.width = crop.w; b.height = crop.h; }
    b.getContext('2d').drawImage(a, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
    b.videoWidth = crop.w; b.videoHeight = crop.h; return b;
  }
  a.videoWidth = W0; a.videoHeight = H0; return a;
}
function v59RenderMask(v, item, cfgOverride, pool){
  if(!item || !v || !v.videoWidth) return v;
  v59NoteDuration(item, v);
  const cfg = cfgOverride || v59MaskCfg(item); if(!cfg) return v;
  const ms = PZ59.activeMasks(cfg, v.isStill ? 0 : (v.currentTime||0)); if(!ms.length) return v;
  if(!pool){ if(!V59C) V59C = v59Pool(); pool = V59C; }
  return v59ApplyMasks(v, ms, pool);
}
function v59FrameX(item, frame){
  const cfg = item ? v59MaskCfg(item) : null;
  if((!frame || frame==='auto') && cfg && cfg.focusX!=null && isFinite(cfg.focusX)) return +cfg.focusX;
  return frameX(item ? item.name||'' : '', frame);
}
function v59CoverMask(v, it){ return v59RenderMask(v, it); }

// ---------- rótulos durante el render ----------
// v5.9.1: rótulos informativos discretos (26 px) en la esquina inferior izquierda, por encima de la zona
// que tapan el título y el canal en YouTube Shorts y lejos de los botones de la derecha. Sin franjas ni pausas.
function v59Tag(text, y, color){
  cx.save(); cx.font = '600 26px Inter, "Segoe UI", Arial, sans-serif'; cx.textBaseline = 'middle';
  const w = Math.min(760, cx.measureText(text).width + 28);
  cx.fillStyle = 'rgba(0,0,0,.55)'; cx.beginPath(); cx.roundRect(40, y-20, w, 40, 10); cx.fill();
  cx.fillStyle = color || '#ffffff'; cx.fillText(text, 54, y+1, 740); cx.restore();
}
function v59DrawOverlays(seg, u){
  if(!seg || !seg.item) return;
  const lines = [];
  const credit = PZ59.classify(seg.item).credit;
  if(credit){ const m = credit.match(/@[\w.]+/) || credit.match(/JORGE_MOST|HYPEX/i);
    lines.push(['Fuente: '+(m ? (m[0][0]==='@' ? m[0] : '@'+(/jorge/i.test(m[0])?'Jorge_Most':'HYPEX')) : credit.slice(0,40)), '#ffffff']); }
  const badge = PZ59.originBadge(seg.item); if(badge) lines.push([badge, '#ffffff']);
  else if(st.v59Viral && PZ59.classify(seg.item).origin==='lucky' && /Menu_con_el_codigo|maquina_interaccion/i.test((seg.item.folder||'')+(seg.item.name||''))) lines.push(['Lucky 1V1 · '+S.code, '#ffd400']);   // código discreto solo en escenas de nuestro mapa
  if(seg.v59Label && u < 2.2) lines.push([seg.v59Label, '#ffd400']);
  let y = 1440; for(const [t,c] of lines){ v59Tag(t, y, c); y -= 48; }
  return lines.length;
}
// v5.9.1 «Recompensa / viral»: efectos generados por la app (sin derechos de terceros), sincronizados con los cortes.
function v59Noise(ac, dur){ const b = ac.createBuffer(1, Math.ceil(ac.sampleRate*dur), ac.sampleRate), d = b.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2-1; return b; }
function v59Tone(ac, out, at, f0, f1, dur, vol, type){
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type||'sine';
  o.frequency.setValueAtTime(f0, at); if(f1!==f0) o.frequency.exponentialRampToValueAtTime(f1, at+dur);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at+0.012); g.gain.exponentialRampToValueAtTime(0.0001, at+dur);
  o.connect(g); g.connect(out); o.start(at); o.stop(at+dur+0.02);
}
function v59ViralSfx(ac, out, segs, t0){
  const noise = v59Noise(ac, 0.6); let tt = 0, revealed = false;
  segs.forEach((s,i) => {
    const at = t0 + tt, roles = s.roles || [], n = (s.item && s.item.name) || '';
    if(i>0){ // whoosh de corte
      const st0 = Math.max(0, at-0.22), src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(500, st0); f.frequency.exponentialRampToValueAtTime(5200, at+0.04);
      g.gain.setValueAtTime(0.0001, st0); g.gain.exponentialRampToValueAtTime(0.32, at-0.02); g.gain.exponentialRampToValueAtTime(0.0001, at+0.14);
      src.connect(f); f.connect(g); g.connect(out); src.start(st0); src.stop(at+0.2);
      v59Tone(ac, out, at, 120, 45, 0.18, 0.35);   // golpe grave en el corte
    }
    if(roles.includes('isla_maquina_interaccion') || /interaccion|ready|regalo_gigante/i.test(n)){ const c = at+Math.min(0.6, s.dur*0.5); v59Tone(ac, out, c, 1900, 1400, 0.05, 0.22, 'square'); v59Tone(ac, out, c+0.06, 2400, 2400, 0.04, 0.12, 'square'); }
    const reward = s.reveal || roles.some(r => PZ59.REWARDISH.has(r)) || /regalo|recompensa|claim/i.test(n);
    if(reward && !revealed){ revealed = true; const r0 = at+0.05;
      v59Tone(ac, out, r0, 220, 70, 0.16, 0.4);                                     // «pop» de apertura
      [1046.5, 1318.5, 1568, 2093].forEach((f,k) => v59Tone(ac, out, r0+0.08+k*0.08, f, f, 0.35, 0.16, 'triangle'));   // brillo de recompensa
    }
    tt += s.dur;
  });
}

// ====================== PREMIAZO v5.9.2 · AUDIO ORIGINAL Y RÉPLICA EXACTA ======================
function v592D(){ return window.PZ_V59_DATA || {}; }
function v592RegisterReplica(){
  for(const t of (v592D().replica592||[])){
    t.v59 = true; t.scenes.forEach(s => { s.v59 = true; s.roles = s.roles||[]; });
    V53_TEMPLATES[t.id] = t; const i = V53_ALL.findIndex(x=>x.id===t.id); if(i>=0) V53_ALL[i] = t; else V53_ALL.push(t);
  }
}
// Dos listas distintas: skins que SALEN en las referencias de LMPLAY y recompensas cuya obtención está COMPROBADA.
function v592SkinsMostradas(){ const v = load('v592SkinsLMPLAY', null); return Array.isArray(v) ? v : (v592D().skins_lmplay||[]); }
function v592SkinsVerificadas(){ const v = load('v593SkinsVerificadas', null); return Array.isArray(v) ? v : (v592D().skins_lmplay_verificadas||[]); }
function v592SkinsLMPLAY(){ return [...new Set([...v592SkinsMostradas(), ...v592SkinsVerificadas()])]; }
function v592ShortName(skin, lang){
  const k = v5Normalize(skin||''); const m = (v592D().short_names||{})[k];
  return m ? (m[lang]||m.es) : (k||'').replace(/_/g,' ');
}
// --- ganchos, CTA: bancos con historial para no repetir frases en Shorts consecutivos ---
const V592_HOOKS = {
  es:{ obtencion:['¿QUIERES A {S}?','CÓMO CONSEGUIR A {S}','¿SABES CÓMO CONSEGUIRLA?','¡MIRA ESTE REGALO SECRETO!','¿YA TIENES A {S}?','CÓMO DESBLOQUEAR A {S}'],
       recompensa:['NUEVA RECOMPENSA EN FORTNITE','¿YA TIENES A {S}?','¡MIRA ESTA RECOMPENSA DE {S}!','¿QUIERES ESTA SKIN?','{S}: ASÍ ES SU RECOMPENSA'],
       presentacion:['¿HAS VISTO A {S}?','¿YA TIENES ESTA SKIN?','¡{S} EN ACCIÓN!','ASÍ SE VE {S} EN PARTIDA','¿TE GUSTA {S}?','¿CONOCÍAS A {S}?'],
       token:['¿HAS VISTO ESTE TOKEN?','¿CONOCÍAS ESTE TOKEN?','¡MIRA ESTE TOKEN PIRATA!','¿YA TIENES EL TOKEN?'],
       isla:['¿CONOCÍAS ESTA ISLA?','¡ESTE SECRETO ESTÁ INCREÍBLE!','¡MIRA ESTE REGALO SECRETO!','¿HAS PROBADO ESTE MAPA?','¡ESTA ISLA ESCONDE ALGO!'],
       noticia:['NUEVA NOVEDAD EN FORTNITE','¿TE HAS ENTERADO?','¡ATENTO A ESTA NOTICIA!'],
       lmplay:['¿HAS VISTO A {S}?','¡MIRA ESTE REGALO SECRETO!','¿CONOCÍAS ESTA SALA SECRETA?','{S} Y UN REGALO GIGANTE','¿QUÉ HAY EN ESTA SALA SECRETA?'] },
  en:{ obtencion:['WANT {S}?','HOW TO UNLOCK {S}!','CHECK OUT THIS SECRET GIFT!','DO YOU HAVE {S}?','HOW TO GET {S}!'],
       recompensa:['NEW FORTNITE REWARD!','DO YOU HAVE {S}?','CHECK OUT THIS {S} REWARD!','WANT THIS SKIN?'],
       presentacion:['HAVE YOU SEEN {S}?','DO YOU HAVE THIS SKIN?','{S} IN ACTION!','DO YOU LIKE {S}?'],
       token:['HAVE YOU FOUND THIS TOKEN?','HAVE YOU SEEN THIS TOKEN?','CHECK OUT THIS PIRATE TOKEN!'],
       isla:['DID YOU KNOW ABOUT THIS ISLAND?','THIS SECRET IS INSANE!','CHECK OUT THIS SECRET GIFT!','HAVE YOU TRIED THIS MAP?'],
       noticia:['NEW FORTNITE UPDATE!','DID YOU HEAR ABOUT THIS?'],
       lmplay:['HAVE YOU SEEN {S}?','CHECK OUT THIS SECRET GIFT!','DID YOU KNOW THIS SECRET ROOM?','WHAT IS IN THIS SECRET ROOM?'] } };
const V592_CTA = { es:['Entra, prueba el mapa y deja tu like si te ha servido.','¿Lo has probado? Cuéntamelo en comentarios.','Sígueme para más secretos de Fortnite.','Guárdalo para no perderlo y compártelo con tu dúo.'],
                   en:['Try the map and leave a like if it helped.','Have you tried it? Tell me in the comments.','Follow for more Fortnite secrets.','Save it and share it with your duo.'] };
function v592Pick(kind, lang, fallback){
  const bank = kind==='cta' ? (V592_CTA[lang]||V592_CTA.es) : null; if(!bank) return fallback||'';
  const used = load('v592Used_'+kind+'_'+lang, []); const free = bank.filter(x=>!used.slice(-2).includes(x)); const pick = (free.length?free:bank)[hist.length % (free.length||bank.length)];
  save('v592Used_'+kind+'_'+lang, [...used, pick].slice(-8)); return pick;
}
function v592HookKind(t){ const k = v592HookKind0(t);
  // v5.9.4: con una skin protagonista no verificada, nunca ganchos de regalo/obtención/isla (sugerirían que se consigue en el mapa).
  if($('skin').value && !t?.replica && /^(obtencion|regalo|isla)$/.test(k) && !v592SkinsVerificadas().includes(v5Normalize($('skin').value))) return 'presentacion';
  return k; }
function v592HookKind0(t){
  if(!t) return 'presentacion';
  if(t.lucky_replica) return 'presentacion';   // v5.9.5: sin «regalo gigante» ni «sala secreta» de otra isla en el gancho
  if(t.hook_kind && !t.replica){ const k=t.hook_kind; if(k==='presentacion'||k==='pregunta') return st.basket.some(b=>/^02_SKINS\/Recompensa_completa/i.test(b.item?.folder||'') && v59SubjectMatch(b.item, v5Normalize($('skin').value))) ? 'recompensa' : k; return k; }
  if(t.replica) return v592SkinsVerificadas().includes(v5Normalize($('skin').value)) ? 'obtencion' : 'lmplay';   // sin verificar: no se promete la obtención en títulos ni ganchos
  if(t.category==='token') return 'token';
  if(t.category==='mapa') return 'isla';
  if(t.category==='noticia') return 'noticia';
  // Recompensa real de esa skin en el montaje (02_SKINS/Recompensa_completa); si no, presentación (no se promete obtención).
  return st.basket.some(b=>/^02_SKINS\/Recompensa_completa/i.test(b.item?.folder||'') && v59SubjectMatch(b.item, v5Normalize($('skin').value))) ? 'recompensa' : 'presentacion';
}
function v592Hook(kind, skin, lang){
  const bank = (V592_HOOKS[lang]||V592_HOOKS.es)[kind] || V592_HOOKS.es.presentacion;
  const S0 = v592ShortName(skin, lang), opts = bank.filter(h => S0 || !/\{S\}/.test(h)).map(h => h.replace(/\{S\}/g, S0));
  const used = load('v592Hooks', []); const fresh = opts.filter(h=>!used.slice(-6).includes(h));
  const pool = fresh.length ? fresh : opts; const pick = pool[(hist.length + used.length) % pool.length];
  save('v592Hooks', [...used, pick].slice(-20)); return pick;
}
// --- subtítulos virales palabra a palabra (contorno grueso, colores, aparición con rebote) ---
const V592_COLORS = ['#ffe600','#ff4fd8','#3cf0ff','#ffffff','#b46bff','#7dff5a'];
function v592DrawCaption(groups, t){
  const g = groups.find(gr => t>=gr[0].s-0.03 && t<=gr[gr.length-1].e+0.05); if(!g) return;
  const w = g[0], k = Math.min(1, (t-w.s)/0.12), sc = k<1 ? 0.6+0.55*k : 1.15-0.15*Math.min(1,(t-w.s-0.12)/0.1);
  const idx = groups.indexOf(g), color = V592_COLORS[idx % V592_COLORS.length];
  const c = cxRef.c; c.save(); const size = Math.round(104*Math.max(0.6, sc));
  c.font = size+'px "Luckiest Guy", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const word = w.w.toUpperCase(), mw = c.measureText(word).width, f = Math.min(1, 980/mw); c.translate(540, st.v595Split ? 1250 : 1555); c.scale(f, f);
  c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = '#000'; c.strokeText(word, 0, 0);
  c.fillStyle = color; c.fillText(word, 0, 0); c.restore();
}
// Gancho en pantalla solo en las plantillas sin intro hablada (la voz original no nombra a esa skin).
function v592DrawHookOnScreen(t){
  const tm = V53_TEMPLATES[st.v53TemplateId]; if(!tm || !tm.hook_on_screen || t > 0.95) return;
  const k = Math.min(1, t/0.15), hook = $('hook').value || '';
  txt(hook, 540, st.v595Split ? 760 : 420, Math.round(112*(0.7+0.3*k)), '#ffffff', {maxW:1000, rot:-0.03});
}
function v592DrawOverlays(t){
  for(const o of (st.v592Overlays||[])){
    if(t < o.t0 || t > o.t1) continue; const u = t-o.t0;
    if(o.type==='flecha_roja'){ const bob = Math.sin(u*10)*14, c = cxRef.c; c.save(); c.translate(o.x+bob*Math.cos(o.rot||0), o.y+bob*Math.sin(o.rot||0)); c.rotate((o.rot||0)+Math.PI*0.75);
      c.fillStyle = '#ff1a1a'; c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath();
      c.moveTo(0,-95); c.lineTo(70,-15); c.lineTo(26,-15); c.lineTo(26,95); c.lineTo(-26,95); c.lineTo(-26,-15); c.lineTo(-70,-15); c.closePath(); c.stroke(); c.fill(); c.restore(); }
    else if(o.type==='billetes'){ const c = cxRef.c; for(let i=0;i<18;i++){ const sx = (i*137)%1080, sp = 900+(i%5)*160, y = ((u*sp + i*211) % 2100) - 120, r = u*3+i;
      c.save(); c.translate(sx + Math.sin(r)*40, y); c.rotate(Math.sin(r*0.7)*0.8); c.fillStyle = '#2fbf4a'; c.strokeStyle = '#0d5f22'; c.lineWidth = 4;
      c.fillRect(-55,-28,110,56); c.strokeRect(-55,-28,110,56); c.fillStyle = '#bff5c8'; c.font = 'bold 34px Arial'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('$',0,2); c.restore(); } }
  }
}
// --- audio original: qué hay, qué falta y si es coherente con la skin, el idioma y las imágenes ---
function v592AudioItem(a){ return st.lib.find(x => x.name===a.file && isAudio(x.name)) || st.lib.find(x => x.name===a.file); }
function v592Audios(){ return v592D().audios592||[]; }
function v592Attach(t){
  if(t.lucky_replica && v595AudioMode()!=='original'){   // v5.9.5.2: música / ElevenLabs / efectos → no se exigen los audios de LMPLAY
    st.v592Audio = null; st.v592Replica = false; st.v592Words = null; st.v592Overlays = (t.overlays||[]).slice(); return ''; }
  const lang = $('lang').value, skin = v5Normalize($('skin').value), A = v592Audios(), byId = id => A.find(a=>a.id===id);
  const req = t.requisitos||{};
  if(req.idioma && lang!==req.idioma) return 'Falta audio original en '+(lang==='en'?'inglés':lang)+' para «'+t.name+'»: la voz original está en español. No se sustituye por otro audio.';
  if(v59IslandMode()==='lucky' && !t.lucky_replica) return 'Esta réplica necesita las imágenes de LMPLAY GIFT MAP (otra isla). Cambia «Islas en el montaje» a Automático.';
  const manual = $('v592AudioSel') ? $('v592AudioSel').value : 'auto';
  let parts;
  if(t.audio && t.audio.por_skin){
    const ids = (manual!=='auto' ? [manual] : (t.audio.por_skin[skin]||[]));
    const a = ids.map(byId).find(x => x && (x.skin===skin || x.reutilizable_otra_skin));
    if(!a) return 'Falta audio original con la intro de '+v592ShortName(skin,'es')+': las voces disponibles nombran a '+Object.keys(t.audio.por_skin).join(' y ')+'.';
    parts = [{id:a.id, at:0}];
  } else parts = (t.audio && t.audio.partes) || [];
  if(t.claims_obtention && !v592SkinsLMPLAY().includes(skin))
    return 'Falta audio compatible para '+v592ShortName(skin,'es')+': la voz original dice «podrás desbloquear tu skin gratis» en LMPLAY GIFT MAP y esta skin no está en la lista de skins de ese mapa (Herramientas → Audio original).';
  const out = [], words = [];
  for(const p of parts){ const a = byId(p.id); if(!a) return 'Plantilla sin audio definido: '+p.id;
    const it = v592AudioItem(a); if(!it) return 'Falta el archivo de audio '+a.file+' en '+a.folder+'. Cárgalo en la biblioteca.';
    if(a.skin && a.skin!==skin && !a.reutilizable_otra_skin) return 'El audio '+a.file+' nombra a '+a.skin+': no se usa con '+skin+'.';
    out.push({itemId:it.id, file:a.file, at:p.at||0, to:p.to||null}); (a.words||[]).forEach(w => { if(p.to!=null && w.s >= p.to) return; words.push({w:w.w, s:w.s+(p.at||0), e:w.e+(p.at||0)}); }); }
  // v5.9.5 · réplica para Lucky 1V1: se corta la promesa final, se silencia «L M» y en los subtítulos sale PREMIAZO.
  let W2 = words; const AU = t.audio||{};
  if(t.lucky_replica){ const cut = AU.cut||1e9, rep = AU.replace||{};
    out.forEach(o => { if(o.at < cut){ const lim = cut - o.at; o.to = o.to==null ? lim : Math.min(o.to, lim); } });
    W2 = []; for(const w of words){ if(w.s >= cut) continue; const k = w.w.replace(/[¿?¡!.,]/g,''); if(k in rep){ if(rep[k]) W2.push({w:rep[k], s:w.s, e:w.e}); else if(W2.length && W2[W2.length-1].w===rep.L) W2[W2.length-1].e = w.e; continue; } W2.push(w); } }
  st.v592Audio = {parts:out, label:out.map(x=>x.file).join(' + '), cut:t.lucky_replica?AU.cut:null, mute:t.lucky_replica?(AU.mute||[]):[], musicAfter:!!(t.lucky_replica&&AU.music_after)}; st.v592Words = W2; st.v592Replica = true; st.v595 = !!t.lucky_replica;
  st.v592Overlays = (t.overlays||[]).slice(); st.v59Viral = true; $('libMusic').value = ''; $('useMusic').checked = false; $('useSfx').checked = false;
  return '';
}
function v592Precheck(t, skin){
  if(t.lucky_replica && v595AudioMode()!=='original') return '';   // v5.9.5.2: plantilla visual independiente del audio (español o inglés)
  const req = t.requisitos||{}, lang = $('lang').value;
  if(req.idioma && lang!==req.idioma) return 'Falta audio original en '+(lang==='en'?'inglés':lang)+' para «'+t.name+'»: la voz original está en español. No se sustituye por otro audio.';
  if(v59IslandMode()==='lucky' && !t.lucky_replica) return 'Esta réplica necesita las imágenes de LMPLAY GIFT MAP (otra isla). Cambia «Islas en el montaje» a Automático.';
  if(t.lucky_replica && t.audio && t.audio.por_skin && v595AudioMode()==='original' && !v592SkinsVerificadas().includes(skin)) return 'La intro original de '+v592ShortName(skin,'es')+' dice «reclamar/obtener» la skin y su obtención no está verificada: se usa la réplica sin intro.';
  if(t.claims_obtention && !v592SkinsLMPLAY().includes(skin)) return 'Falta audio compatible para '+v592ShortName(skin,'es')+': la voz original dice «podrás desbloquear tu skin gratis» en LMPLAY GIFT MAP y esta skin no está en la lista de skins de ese mapa (Herramientas → Audio original).';
  return '';
}
function v592PrepareReplica(cat, skin){
  st.v592Audio = null; st.v592Replica = false;
  if(!V51_SKIN_TYPES.has(cat) || cat==='STREAMER_REACTION') throw new Error('RECOMPENSA / VIRAL: aún no hay audio original para '+(CATS[cat]?.label||cat)+'. Falta una referencia con audio de ese formato; elige otro modo de audio.');
  if(skin) $('skin').value = skin;
  const s0 = v5Normalize($('skin').value); if(!s0) throw new Error('Escribe la skin protagonista para la réplica.');
  // v5.9.5: solo se promociona LUCKY 1V1 → se usan las réplicas adaptadas (las de LMPLAY quedan para elegirlas a mano).
  v595ResolveAudio();   // v5.9.5.2: el audio de cada réplica se decide aquí (la plantilla visual no depende de él)
  const R = Object.values(V53_TEMPLATES).filter(t => t && t.replica && t.lucky_replica);   // v5.9.5: incluye estructuras importadas
  const full = R.filter(t => t.audio && t.audio.por_skin && t.audio.por_skin[s0]);
  const variants = R.filter(t => t.audio && t.audio.partes);
  const recent = hist.slice(-4).map(h=>h.templateId);
  const order = full.concat(variants.filter(t=>!full.includes(t)).sort((a,b)=>recent.filter(x=>x===a.id).length - recent.filter(x=>x===b.id).length));   // v5.9.5: si la intro con nombre no vale, la réplica sin intro
  let why = '';
  for(const t of order){ const pre = v592Precheck(t, s0); if(pre){ why = pre; continue; }
    v53Populate(); $('v53Template').value = t.id; if($('v53Template').value!==t.id){ why = 'plantilla no disponible'; continue; }
    if(v53Compose()===true){ const chk = v53ValidateAndPlan(); if(!chk.error) return t; why = chk.error; } else why = $('v53Status').textContent.replace(/^⚠ /,''); }
  throw new Error(why || 'No hay plantilla de réplica compatible.');
}

// ====================== PREMIAZO v5.9.3 · encuadre vertical inteligente y procedencia en textos ======================
var V593 = {panel:{}};
function v593Origins(){
  const items = st.basket.map(b=>b.item).filter(Boolean), other = new Set(); let lucky = false;
  items.forEach(it => { const c = PZ59.classify(it); if(c.origin==='lucky') lucky = true;
    else if(c.origin==='otra_isla') other.add(/LMPLAY/i.test(it.name||'') ? 'LMPLAY GIFT MAP' : (c.island ? 'isla '+c.island : (($('lang').value==='es')?'otra isla':'another island'))); });
  // Sin clips de islas (p. ej. solo skin y BR) se mantiene la promoción habitual del mapa.
  if(!lucky && !other.size) lucky = true;
  return {lucky, other:[...other]};
}
// Panel útil de un clip que ya trae franjas desenfocadas grabadas (metadato del paquete o detección en el primer fotograma).
function v593Panel(item, v){
  const meta = (v592D().panels||{})[item.name]; if(meta) return meta;
  const k = PZ59.fileKey(item); if(k in V593.panel) return V593.panel[k];
  let res = null;
  try{ if(v && v.videoWidth){ const c = document.createElement('canvas'); c.width = 72; c.height = 128; const g = c.getContext('2d'); g.drawImage(v, 0, 0, 72, 128);
    const d = g.getImageData(0, 0, 72, 128).data, e = [];
    for(let y=0;y<128;y++){ let s=0; for(let x=1;x<72;x++){ const i=(y*72+x)*4, j=i-4; s += Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2]); } e.push(s/71); }
    const sorted = e.slice().sort((a,b)=>a-b), med = sorted[64]||1, low = y => e[y] < Math.max(2, med*0.18);
    let top=0; while(top<64 && low(top)) top++; let bot=127; while(bot>64 && low(bot)) bot--;
    if(top>=10 && 127-bot>=10 && (bot-top)>40) res = {y0:+(top/128).toFixed(4), y1:+((bot+1)/128).toFixed(4)}; } }catch(e){}
  V593.panel[k] = res; return res;
}
function v593IsUi(seg){
  const n = seg.item.name||'', f = seg.item.folder||'', r = (seg.roles||[]).join(' ');
  return /isla_busqueda_codigo|isla_cierre_codigo|lmplay_|skin_taquilla|skin_lobby|noticia_|token_pantalla/.test(r) || /^REF_LMPLAY__|^MAPA__menu|^NOTICIA__|__taquilla|__tienda|__lobby/i.test(n) || /Menu_con_el_codigo|Tweets_y_noticias/i.test(f);
}
// Gameplay: ocupa toda la pantalla 9:16 siguiendo el encuadre guardado o automático.
// Interfaces, taquillas y noticias: zoom moderado que deja ver al menos el 82 % del ancho (no se cortan textos importantes).
function v593DrawSmart(v0, seg){
  const v = v59RenderMask(v0, seg.item), vw = v.videoWidth, vh = v.videoHeight; if(!vw) return;
  const pn = (v===v0 || Math.abs(v.videoWidth/v.videoHeight - v0.videoWidth/v0.videoHeight) < 0.01) ? v593Panel(seg.item, v0) : null; let px = 0, py = 0, pw = vw, ph = vh;
  if(pn){ py = Math.round(pn.y0*vh); ph = Math.max(8, Math.round((pn.y1-pn.y0)*vh)); }
  const ui = v593IsUi(seg), fx = v59FrameX(seg.item, seg.frame);
  let sc = Math.max(W/pw, H/ph); if(ui) sc = Math.min(sc, W/(pw*0.82));
  const dw = pw*sc, dh = ph*sc;
  if(dh < H-2 || dw < W-2){ sx.drawImage(v, px, py, pw, ph, 0, 0, 54, 96); cx.imageSmoothingEnabled = true; cx.drawImage(small, 0, 0, W, H); cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(0,0,W,H); }
  const visW = Math.min(pw, W/sc), visH = Math.min(ph, H/sc);
  const sxx = px + Math.max(0, Math.min(pw-visW, (pn ? 0.5 : fx)*pw - visW/2)), syy = py + (ph-visH)/2;
  const ow = visW*sc, oh = visH*sc; cx.drawImage(v, sxx, syy, visW, visH, (W-ow)/2, (H-oh)/2, ow, oh);
}
// ---------- Réplica: referencia como clip de sesión ----------
function v59RefItem(r){
  if(!r.item){ const i = st.v58References.indexOf(r);
    r.item = {id:'v58_'+i+'_'+r.file.name, name:r.file.name, folder:'13_REFERENCIAS_REPLICA/SESION', size:r.file.size, src:'local', file:r.file}; }
  return r.item;
}

// ---------------- v5.9 · interfaz ----------------
function v59GoTab(name){ const b = document.querySelector('#tabs button[data-tab="'+name+'"]'); if(b) b.click(); }
function v59Say(id, msg, bad){ const el = $(id); if(!el) return; el.textContent = msg; el.className = 'hint'+(bad?' bad':' ok'); }
const v59Num = (v, d=2) => Math.round((+v||0)*Math.pow(10,d))/Math.pow(10,d);

// Modo de islas: selector principal y avanzado sincronizados.
(function(){
  const a = $('v59IslandMode'), b = $('v53IslandScope'); const saved = load('v59IslandMode', 'auto');
  [a,b].forEach(el => { if(el) el.value = saved; });
  [a,b].forEach(el => el && el.addEventListener('change', () => { const v = el.value; [a,b].forEach(x => { if(x && x!==el) x.value = v; }); save('v59IslandMode', v); }));
})();

// ================= MÁSCARAS =================
V59.edit = {item:null, cfg:null, sel:-1, media:null, pool:v59Pool(), drag:null, src:new Map(), local:[]};
function v59MaskSources(){
  const q = ($('v59MaskSearch').value||'').toLowerCase().trim(), map = V59.edit.src; map.clear();
  const refs = (st.v58References||[]).map(r => v59RefItem(r));
  const all = [...V59.edit.local, ...refs, ...st.lib.filter(x => isVideo(x.name) || isImage(x.name))];
  const rows = all.filter(x => !q || (x.folder+'/'+x.name).toLowerCase().includes(q)).slice(0, 400);
  rows.forEach(x => map.set(x.id, x));
  const cur = V59.edit.item ? V59.edit.item.id : '';
  $('v59MaskSrc').innerHTML = '<option value="">'+(all.length ? '— Elige un clip ('+rows.length+(rows.length<all.length?' de '+all.length:'')+') —' : '— Carga la biblioteca o elige un archivo del PC —')+'</option>'+
    rows.map(x => '<option value="'+esc(x.id)+'"'+(x.id===cur?' selected':'')+'>'+(v59UserMasks()[PZ59.fileKey(x)]?'🎭 ':'')+esc(x.name)+' · '+esc(x.folder)+'</option>').join('');
}
function v59CloneCfg(c){ return c ? JSON.parse(JSON.stringify({masks:c.masks||[], focusX:c.focusX==null?null:c.focusX})) : {masks:[], focusX:null}; }
async function v59MaskOpen(item, opts={}){
  const E = V59.edit; E.item = item; E.sel = -1;
  const own = v59UserMasks()[PZ59.fileKey(item)], sug = (v59Data().masks||{})[PZ59.fileKey(item)], ix = PZ59.indexEntry(item);
  E.cfg = v59CloneCfg(own || (sug && !(ix && ix.edited) ? sug : null));
  $('v59MaskDisable').checked = !!(own && own.disabled);
  const c = PZ59.classify(item);
  $('v59MaskInfo').innerHTML = esc(item.name)+' · '+esc(item.folder)+v59OriginTag(item)+'<br>'+
    (ix && ix.edited ? '✔ Este archivo ya viene pixelado/recortado en el paquete: no lo vuelvas a pixelar salvo que veas algo sin tapar. ' : '')+
    (!own && sug && !(ix && ix.edited) ? '⚠ Máscaras SUGERIDAS por el análisis: revísalas fotograma a fotograma antes de guardar. ' : '')+
    (c.origin==='otra_isla' ? 'Material de otra isla: el código de esa isla no se sustituye por el tuyo; se rotula como otra isla. ' : '')+
    (c.credit ? 'Conserva la autoría visible ('+esc(c.credit)+'). ' : '');
  $('v59MaskStatus').textContent = 'Descargando el clip para editarlo…';
  try{
    const url = (await dBlob(item)).url, vid = $('v59MaskVideo'), img = $('v59MaskImg');
    if(isImage(item.name)){
      vid.hidden = true; vid.removeAttribute('src'); img.hidden = false;
      await new Promise((res,rej) => { img.onload = res; img.onerror = () => rej(new Error('No se pudo abrir la imagen')); img.src = url; });
      img.isStill = true; img.videoWidth = img.naturalWidth; img.videoHeight = img.naturalHeight; img.currentTime = 0; E.media = img;
      $('v59TimeRow').hidden = true;
    } else {
      img.hidden = true; vid.hidden = false; vid.src = url;
      await new Promise((res,rej) => { vid.onloadeddata = res; vid.onerror = () => rej(new Error('No se pudo decodificar el vídeo')); });
      E.media = vid; $('v59TimeRow').hidden = false; $('v59Time').max = String(vid.duration||0);
      if(opts.at!=null) await seek(vid, opts.at);
    }
    const vw = E.media.videoWidth, vh = E.media.videoHeight;
    v59StageFit();
    const o = $('v59MaskOverlay'); o.width = 720; o.height = Math.round(720*vh/vw);
    if(opts.t0!=null) E.defaultRange = {t0:opts.t0, t1:opts.t1}; else E.defaultRange = null;
    $('v59MaskStatus').textContent = 'Listo. Arrastra sobre la imagen para marcar una zona.';
  }catch(e){ $('v59MaskStatus').textContent = 'No se pudo abrir: '+e.message; E.media = null; }
  v59FocusUI(); v59MaskListRender(); v59MaskDraw();
}
// El área de dibujo conserva la proporción real del clip y cabe en pantalla (las coordenadas se guardan normalizadas 0–1).
function v59StageFit(){
  const m = V59.edit.media, st0 = $('v59Stage'); if(!m || !m.videoWidth) return;
  const avail = st0.parentElement.clientWidth || 640, ar = m.videoWidth/m.videoHeight;
  const h = Math.min(window.innerHeight*0.62, avail/ar); st0.style.height = Math.round(h)+'px'; st0.style.width = Math.round(h*ar)+'px';
}
window.addEventListener('resize', v59StageFit);
function v59Now(){ const m = V59.edit.media; return m && !m.isStill ? (m.currentTime||0) : 0; }
function v59Dur(){ const m = V59.edit.media; return m && !m.isStill && isFinite(m.duration) ? m.duration : 999; }
function v59MaskDraw(){
  const E = V59.edit, o = $('v59MaskOverlay'), g = o.getContext('2d'); g.clearRect(0,0,o.width,o.height);
  if(E.media && E.cfg){
    const t = v59Now();
    E.cfg.masks.forEach((m,i) => {
      const on = m.enabled!==false && t >= (+m.t0||0) && t <= (m.t1==null?1e9:+m.t1);
      const r = PZ59.maskRectAt(m, t);
      g.save(); g.lineWidth = i===E.sel ? 5 : 3; g.setLineDash(on ? [] : [10,8]);
      g.strokeStyle = m.type==='crop' ? '#3fd0ff' : m.type==='fill' ? '#ff5a5a' : m.type==='blur' ? '#b48cff' : '#ffd400';
      g.globalAlpha = on ? 1 : 0.45; g.strokeRect(r.x*o.width, r.y*o.height, r.w*o.width, r.h*o.height);
      g.fillStyle = g.strokeStyle; g.font = '22px Inter, sans-serif'; g.fillText((i+1)+' '+({pixel:'pixel',blur:'blur',fill:'tapar',crop:'recorte'})[m.type||'pixel'], r.x*o.width+6, r.y*o.height+24); g.restore();
    });
    if(E.drag && E.drag.r){ const r = E.drag.r; g.save(); g.strokeStyle = '#fff'; g.setLineDash([6,6]); g.lineWidth = 3; g.strokeRect(r.x*o.width, r.y*o.height, r.w*o.width, r.h*o.height); g.restore(); }
  }
  v59MaskPreview();
  if(E.media && !E.media.isStill){ $('v59Time').value = String(v59Now()); $('v59TimeLbl').textContent = v59Now().toFixed(2)+' / '+v59Dur().toFixed(2)+' s'; }
}
// Vista previa: mismo recorte y encuadre que el render final (panel 3:4 en un lienzo 9:16).
function v59MaskPreview(){
  const c = $('v59MaskPreview'), g = c.getContext('2d'), E = V59.edit; g.fillStyle = '#000'; g.fillRect(0,0,c.width,c.height);
  if(!E.media || !E.item) return;
  const cfg = $('v59MaskDisable').checked ? null : Object.assign({}, E.cfg);
  const v = cfg ? v59RenderMask(E.media, E.item, cfg, E.pool) : E.media; const vw = v.videoWidth, vh = v.videoHeight; if(!vw) return;
  const PW = c.width, PH = Math.round(c.width*4/3), PY = Math.round((c.height-PH)/2), ar = PW/PH;
  const fx = E.cfg.focusX!=null ? E.cfg.focusX : frameX(E.item.name, 'auto');
  let sw, sh, sxx, syy;
  if(vw/vh > ar){ sh = vh; sw = vh*ar; sxx = Math.max(0, Math.min(vw-sw, vw*fx-sw/2)); syy = 0; } else { sw = vw; sh = vw/ar; sxx = 0; syy = (vh-sh)/2; }
  g.globalAlpha = 0.35; g.drawImage(v, 0, 0, c.width, c.height); g.globalAlpha = 1;
  g.drawImage(v, sxx, syy, sw, sh, 0, PY, PW, PH);
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.strokeRect(0.5, PY+0.5, PW-1, PH-1);
}
function v59FocusUI(){
  const f = V59.edit.cfg ? V59.edit.cfg.focusX : null;
  $('v59FocusAuto').checked = f==null; $('v59FocusX').disabled = f==null;
  $('v59FocusX').value = String(f==null ? (V59.edit.item ? frameX(V59.edit.item.name,'auto') : 0.5) : f);
  $('v59FocusVal').textContent = f==null ? 'automático' : Math.round(f*100)+' %';
}
function v59MaskListRender(){
  const E = V59.edit, box = $('v59MaskList');
  if(!E.cfg || !E.cfg.masks.length){ box.innerHTML = '<p class="hint">Sin zonas. Arrastra sobre la imagen para crear una.</p>'; return; }
  box.innerHTML = '<table class="v59-table"><thead><tr><th></th><th>Tipo</th><th>Nota</th><th>Desde (s)</th><th>Hasta (s)</th><th>Intensidad</th><th>Posiciones</th><th>Activa</th><th></th></tr></thead><tbody>'+
    E.cfg.masks.map((m,i) => '<tr data-mi="'+i+'"'+(i===E.sel?' class="sel"':'')+'><td><input type="radio" name="v59sel" data-k="sel"'+(i===E.sel?' checked':'')+'></td>'+
      '<td><select data-k="type">'+[['pixel','Pixelar'],['blur','Desenfocar'],['fill','Tapar'],['crop','Recortar']].map(([v,l])=>'<option value="'+v+'"'+(m.type===v?' selected':'')+'>'+l+'</option>').join('')+'</select></td>'+
      '<td><input data-k="label" value="'+esc(m.label||'')+'" placeholder="p. ej. nombre jugador"></td>'+
      '<td><input type="number" step="0.05" min="0" data-k="t0" value="'+v59Num(m.t0)+'"><button type="button" class="ghost mini" data-act="t0" title="Usar el segundo actual">⤓</button></td>'+
      '<td><input type="number" step="0.05" min="0" data-k="t1" value="'+(m.t1==null||m.t1>=999?'':v59Num(m.t1))+'" placeholder="final"><button type="button" class="ghost mini" data-act="t1" title="Usar el segundo actual">⤓</button></td>'+
      '<td><input type="range" min="4" max="40" step="1" data-k="strength" value="'+(+m.strength||14)+'"'+(m.type==='crop'||m.type==='fill'?' disabled':'')+'></td>'+
      '<td>'+((m.keys||[]).length ? (m.keys.length+' <button type="button" class="ghost mini" data-act="nokeys">quitar</button>') : 'fija')+'</td>'+
      '<td><input type="checkbox" data-k="enabled"'+(m.enabled!==false?' checked':'')+'></td>'+
      '<td><button type="button" class="ghost mini" data-act="del">✕</button></td></tr>').join('')+'</tbody></table>';
}
$('v59MaskList').addEventListener('input', e => {
  const tr = e.target.closest('[data-mi]'); if(!tr) return; const m = V59.edit.cfg.masks[+tr.dataset.mi], k = e.target.dataset.k; if(!m || !k) return;
  if(k==='sel'){ V59.edit.sel = +tr.dataset.mi; v59MaskListRender(); }
  else if(k==='enabled') m.enabled = e.target.checked;
  else if(k==='t0') m.t0 = Math.max(0, +e.target.value||0);
  else if(k==='t1') m.t1 = e.target.value==='' ? 999 : Math.max(0, +e.target.value);
  else if(k==='strength') m.strength = +e.target.value;
  else if(k==='type'){ if(e.target.value==='crop') V59.edit.cfg.masks.forEach(x => { if(x!==m && x.type==='crop') x.enabled = false; }); m.type = e.target.value; v59MaskListRender(); }
  else m[k] = e.target.value;
  v59MaskDraw();
});
$('v59MaskList').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if(!b) return; const tr = b.closest('[data-mi]'), i = +tr.dataset.mi, m = V59.edit.cfg.masks[i];
  if(b.dataset.act==='del'){ V59.edit.cfg.masks.splice(i,1); V59.edit.sel = -1; }
  else if(b.dataset.act==='t0') m.t0 = v59Num(v59Now());
  else if(b.dataset.act==='t1') m.t1 = v59Num(v59Now());
  else if(b.dataset.act==='nokeys') delete m.keys;
  v59MaskListRender(); v59MaskDraw();
});
(function(){
  const o = $('v59MaskOverlay');
  const pos = e => { const r = o.getBoundingClientRect(); return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)), y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}; };
  o.addEventListener('pointerdown', e => { if(!V59.edit.media) return; o.setPointerCapture(e.pointerId); const p = pos(e); V59.edit.drag = {p, r:null}; });
  o.addEventListener('pointermove', e => { const d = V59.edit.drag; if(!d) return; const p = pos(e);
    d.r = {x:Math.min(p.x,d.p.x), y:Math.min(p.y,d.p.y), w:Math.abs(p.x-d.p.x), h:Math.abs(p.y-d.p.y)}; v59MaskDraw(); });
  o.addEventListener('pointerup', () => {
    const E = V59.edit, d = E.drag; E.drag = null; if(!d || !d.r || d.r.w < 0.01 || d.r.h < 0.01){ v59MaskDraw(); return; }
    const r = {x:v59Num(d.r.x,4), y:v59Num(d.r.y,4), w:v59Num(d.r.w,4), h:v59Num(d.r.h,4)}, t = v59Num(v59Now());
    if($('v59DrawMode').value==='key' && E.sel>=0){
      const m = E.cfg.masks[E.sel];
      if(!m.keys || !m.keys.length) m.keys = [{t:v59Num(m.t0||0), x:m.x, y:m.y, w:m.w, h:m.h}];
      m.keys = m.keys.filter(k => Math.abs(k.t-t) > 0.02); m.keys.push(Object.assign({t}, r)); m.keys.sort((a,b)=>a.t-b.t);
    } else {
      const type = $('v59MaskType').value;
      if(type==='crop') E.cfg.masks.forEach(x => { if(x.type==='crop') x.enabled = false; });
      const dr = E.defaultRange;
      E.cfg.masks.push(Object.assign({id:'m'+Date.now().toString(36), type, t0:dr?dr.t0:t, t1:dr?dr.t1:999, strength:14, label:''}, r));
      E.sel = E.cfg.masks.length-1;
    }
    v59MaskListRender(); v59MaskDraw();
  });
})();
$('v59MaskSrc').addEventListener('change', e => { const it = V59.edit.src.get(e.target.value); if(it) v59MaskOpen(it); });
$('v59MaskSearch').addEventListener('input', v59MaskSources);
$('v59MaskFile').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if(!f) return;
  const it = {id:'v59local_'+Date.now()+'_'+f.name, name:f.name, folder:'LOCAL', size:f.size, src:'local', file:f};
  V59.edit.local.unshift(it); v59MaskSources(); $('v59MaskSrc').value = it.id; v59MaskOpen(it); });
$('v59MaskVideo').addEventListener('seeked', v59MaskDraw);
$('v59MaskVideo').addEventListener('timeupdate', v59MaskDraw);
$('v59Play').addEventListener('click', () => { const v = $('v59MaskVideo'); if(v.paused){ v.play().catch(()=>{}); (function loop(){ v59MaskDraw(); if(!v.paused) requestAnimationFrame(loop); })(); } else v.pause(); });
$('v59Time').addEventListener('input', e => { const v = $('v59MaskVideo'); v.pause(); v.currentTime = +e.target.value; });
$('v59Back').addEventListener('click', () => { const v = $('v59MaskVideo'); v.pause(); v.currentTime = Math.max(0, v.currentTime-1/30); });
$('v59Fwd').addEventListener('click', () => { const v = $('v59MaskVideo'); v.pause(); v.currentTime = Math.min(v.duration||0, v.currentTime+1/30); });
$('v59FocusAuto').addEventListener('change', e => { if(!V59.edit.cfg) return; V59.edit.cfg.focusX = e.target.checked ? null : +$('v59FocusX').value; v59FocusUI(); v59MaskDraw(); });
$('v59FocusX').addEventListener('input', e => { if(!V59.edit.cfg) return; V59.edit.cfg.focusX = +e.target.value; v59FocusUI(); v59MaskDraw(); });
$('v59MaskDisable').addEventListener('change', v59MaskDraw);
$('v59MaskSave').addEventListener('click', () => {
  const E = V59.edit; if(!E.item || !E.cfg) return v59Say('v59MaskStatus', 'Elige primero un clip.', true);
  const all = Object.assign({}, v59UserMasks()), k = PZ59.fileKey(E.item);
  all[k] = {masks:E.cfg.masks.map(m => Object.assign({}, m, PZ59.clampRect(m))), focusX:E.cfg.focusX, disabled:$('v59MaskDisable').checked, name:E.item.name, folder:E.item.folder, updated:new Date().toISOString()};
  v59SaveMasks(all); v59MaskSources(); renderLib();
  v59Say('v59MaskStatus', '✓ Guardado en este navegador. Se aplicará automáticamente cada vez que este clip entre en un Short o en una portada.');
});
$('v59MaskReset').addEventListener('click', () => {
  const E = V59.edit; if(!E.item) return; const all = Object.assign({}, v59UserMasks()); delete all[PZ59.fileKey(E.item)]; v59SaveMasks(all);
  v59MaskOpen(E.item); renderLib(); v59Say('v59MaskStatus', 'Configuración propia eliminada para este clip.');
});
$('v59MaskExport').addEventListener('click', () => download(new Blob([JSON.stringify({schema:'premiazo.masks.v59', exported:new Date().toISOString(), masks:v59UserMasks()}, null, 2)], {type:'application/json'}), 'PREMIAZO_MASCARAS_v59.json'));
$('v59MaskImport').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if(!f) return;
  try{ const j = JSON.parse(await f.text()), m = j.masks || j; if(!m || typeof m!=='object' || Array.isArray(m)) throw new Error('formato no reconocido');
    let n = 0; const all = Object.assign({}, v59UserMasks());
    for(const [k,v] of Object.entries(m)){ if(v && Array.isArray(v.masks)){ all[k.toLowerCase()] = v; n++; } }
    v59SaveMasks(all); v59MaskSources(); renderLib(); v59Say('v59MaskStatus', '✓ '+n+' configuraciones importadas.');
  }catch(err){ v59Say('v59MaskStatus', 'No se pudo importar: '+err.message, true); } e.target.value = '';
});
// Detección de texto: solo si el navegador trae TextDetector. Son sugerencias que hay que revisar.
if('TextDetector' in window){
  $('v59OcrBtn').hidden = false;
  $('v59OcrBtn').addEventListener('click', async () => {
    const E = V59.edit; if(!E.media) return;
    try{ const c = document.createElement('canvas'); c.width = E.media.videoWidth; c.height = E.media.videoHeight; c.getContext('2d').drawImage(E.media, 0, 0);
      const found = await new window.TextDetector().detect(c), t = v59Now();
      found.forEach(f => { const b = f.boundingBox; E.cfg.masks.push({id:'ocr'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), type:'pixel', label:'texto detectado (revisar)', suggested:true,
        x:v59Num(Math.max(0,b.x/c.width-0.01),4), y:v59Num(Math.max(0,b.y/c.height-0.01),4), w:v59Num(b.width/c.width+0.02,4), h:v59Num(b.height/c.height+0.02,4), t0:v59Num(Math.max(0,t-0.5)), t1:v59Num(t+2), strength:14}); });
      v59MaskListRender(); v59MaskDraw(); v59Say('v59MaskStatus', found.length+' zonas de texto sugeridas en este fotograma. Revisa una a una: la detección no es completa.');
    }catch(err){ v59Say('v59MaskStatus', 'La detección de texto ha fallado: '+err.message, true); }
  });
} else $('v59OcrHint').hidden = false;

// ================= PLANTILLAS =================
V59.importing = null;
function v59CountCandidates(scene, cat){
  const s = Object.assign({}, scene, {v59:true}); v59CurrentScene = s;
  try{ return media().filter(x => (s.roles||[]).some(r => v53RoleMatch(x, r, cat))).length; } finally{ v59CurrentScene = null; }
}
function v59TplOrigin(t){ return t.imported ? 'importada' : t.v59 ? 'v5.9' : 'v5.3'; }
function v59TplListRender(){
  const list = V53_ALL.filter(t => V53_TEMPLATES[t.id]);
  $('v59TplList').innerHTML = '<table class="v59-table"><thead><tr><th>Plantilla</th><th>Tipo</th><th>Duración</th><th>Escenas</th><th>Origen</th><th></th></tr></thead><tbody>'+
    list.map(t => '<tr data-tid="'+esc(t.id)+'"><td><b>'+esc(t.name)+'</b><br><small>'+esc(t.description||t.source||'')+'</small><div class="v59-tplcheck"></div></td><td>'+esc(t.category)+'</td><td>'+(t.duration_s||'')+' s</td><td>'+t.scenes.length+(t.scenes.some(s=>s.optional)?' ('+t.scenes.filter(s=>s.optional).length+' opc.)':'')+'</td><td>'+v59TplOrigin(t)+'</td>'+
      '<td class="v59-acts"><button type="button" class="ghost mini" data-tact="test">Probar</button><button type="button" class="ghost mini" data-tact="use">Usar</button>'+
      (t.v59 ? '<button type="button" class="ghost mini" data-tact="export">JSON</button>' : '')+(t.imported ? '<button type="button" class="ghost mini" data-tact="del">Eliminar</button>' : '')+'</td></tr>').join('')+'</tbody></table>';
}
$('v59TplList').addEventListener('click', e => {
  const b = e.target.closest('[data-tact]'); if(!b) return; const tr = b.closest('[data-tid]'), t = V53_TEMPLATES[tr.dataset.tid]; if(!t) return;
  const act = b.dataset.tact, out = tr.querySelector('.v59-tplcheck');
  if(act==='test'){
    if(!st.lib.length){ out.textContent = 'Carga primero la biblioteca para comprobar qué escenas tienen clips.'; return; }
    if(t.category==='skin' && !v5Normalize($('skin').value)){ out.textContent = 'Escribe la skin en «Crear Short» para comprobar las escenas de skin.'; return; }
    const res = t.scenes.map(s => ({s, n:v59CountCandidates(s, t.category)}));
    const miss = res.filter(r => !r.n && !r.s.optional);
    out.innerHTML = res.map(r => '<span class="v59-tag '+(r.n?'act':r.s.optional?'':'cad')+'">'+esc(r.s.id)+': '+r.n+'</span>').join(' ')+
      '<br>'+(miss.length ? '⚠ Faltan clips para: '+esc(miss.map(r=>r.s.id).join(', ')) : '✓ Todas las escenas obligatorias tienen clips.');
  } else if(act==='use'){
    $('cat').value = t.category==='skin' ? (V51_SKIN_TYPES.has($('cat').value) && $('cat').value!=='STREAMER_REACTION' ? $('cat').value : 'FREE_SKIN') : t.category==='token' ? 'FREE_TOKEN' : 'MAP_DISCOVERY';
    v51UpdateUI(); v54TopicUI(); v53Populate(); $('v53Template').value = t.id; st.v55ManualTemplate = true;
    $('v53Status').textContent = t.name+' elegida. Pulsa «Aplicar estructura» o «Crear Short automáticamente».';
    v59GoTab('crear'); $('simpleAdvanced').open = true;
  } else if(act==='export'){
    download(new Blob([JSON.stringify(PZ59.exportTemplates([t]), null, 2)], {type:'application/json'}), 'PLANTILLA_'+t.id+'.json');
  } else if(act==='del'){
    v59TplDelete(t.id); v59TplListRender(); v53Populate();
  }
});
function v59TplDelete(id){
  save('v59Templates', load('v59Templates', []).filter(x => x.id!==id));
  delete V53_TEMPLATES[id]; const i = V53_ALL.findIndex(x => x.id===id); if(i>=0) V53_ALL.splice(i,1);
  Object.values(V54_DEFAULT_TEMPLATES).forEach(arr => { const k = arr.indexOf(id); if(k>=0) arr.splice(k,1); });
}
function v59TplStore(templates){
  const cur = load('v59Templates', []), ids = new Set(templates.map(t => t.id));
  save('v59Templates', [...cur.filter(t => !ids.has(t.id)), ...templates.map(t => JSON.parse(JSON.stringify(t)))]);
  templates.forEach(t => { if(!V53_TEMPLATES[t.id]) return; v59CatsFor(t).forEach(c => { const arr = V54_DEFAULT_TEMPLATES[c]; const k = arr ? arr.indexOf(t.id) : -1; if(k>=0) arr.splice(k,1); }); });
  v59RegisterTemplates();
  templates.forEach(t => { if(t.auto!==false) v59CatsFor(t).forEach(c => { V54_DEFAULT_TEMPLATES[c] = V54_DEFAULT_TEMPLATES[c] || []; if(!V54_DEFAULT_TEMPLATES[c].includes(t.id)) V54_DEFAULT_TEMPLATES[c].push(t.id); }); });
  v53Populate(); v59TplListRender();
}
function v59TplImport(json, sourceLabel){
  const res = PZ59.importTemplates(json, st.lib, st.lib.length ? (scene, cat) => v59CountCandidates(scene, cat) : null);
  V59.importing = res;
  const box = $('v59TplReport');
  if(!res.templates.length){ box.innerHTML = '<p class="hint bad">'+esc(res.errors.join(' ') || 'No se ha encontrado ninguna plantilla.')+'</p>'; return; }
  const stLbl = {ok:'clip exacto encontrado', sustituto:'sustituto compatible', pendiente:'PENDIENTE', por_rol:'por función (carga la biblioteca para comprobar)', sin_comprobar:'sin comprobar (carga la biblioteca)'};
  box.innerHTML = (res.errors.length ? '<p class="hint bad">'+esc(res.errors.join(' '))+'</p>' : '')+
    '<p class="hint">'+esc(sourceLabel||'')+' · Revisa funciones y segundos. Las escenas sin función reconocida quedan como opcionales y no se usarán hasta que les asignes roles.</p>'+
    res.templates.map((t, ti) => { const rep = res.report[ti];
      return '<div class="card v59-imp" data-ti="'+ti+'"><label>Nombre<input data-f="name" value="'+esc(t.name)+'"></label>'+
        '<div class="row"><span class="v59-tag">'+esc(t.id)+'</span><span class="v59-tag">'+esc(t.category)+'</span><span class="v59-tag" data-total>'+t.duration_s+' s</span>'+
        '<label class="chk"><input type="checkbox" data-f="auto" checked> Incluir en «Crear Short automáticamente»</label></div>'+
        (rep.warnings.length ? '<ul class="hint">'+rep.warnings.map(w => '<li>'+esc(w)+'</li>').join('')+'</ul>' : '')+
        '<table class="v59-table"><thead><tr><th>Escena</th><th>Funciones (roles)</th><th>Segundos</th><th>Estado</th><th>Clip de la plantilla</th></tr></thead><tbody>'+
        t.scenes.map((s, si) => { const r = rep.scenes[si];
          return '<tr data-si="'+si+'"><td>'+esc(s.id)+(s.optional?' <small>(opcional)</small>':'')+'</td><td><input data-f="roles" value="'+esc(s.roles.join(', '))+'" placeholder="p. ej. isla_recorrido"></td>'+
            '<td><input type="number" min="0.4" max="15" step="0.05" data-f="dur" value="'+s.duration_s+'"></td><td><span class="v59-tag '+(r.status==='ok'||r.status==='sustituto'?'act':r.status==='pendiente'?'cad':'')+'">'+esc(stLbl[r.status]||r.status)+(r.candidates!=null?' · '+r.candidates+' clips':'')+'</span></td><td><small>'+esc(r.hint||'—')+(r.hint&&r.hintFound===false?' (no está en tu biblioteca cargada)':'')+'</small></td></tr>'; }).join('')+
        '</tbody></table></div>'; }).join('')+
    '<div class="row"><button type="button" id="v59TplSave">💾 Guardar '+res.templates.length+' plantilla(s)</button><button type="button" class="ghost" id="v59TplCancel">Descartar</button></div>';
  box.querySelectorAll('.v59-imp').forEach(card => card.addEventListener('input', () => { const t = res.templates[+card.dataset.ti];
    const total = [...card.querySelectorAll('tr[data-si]')].reduce((a, tr) => a + (+tr.querySelector('[data-f="dur"]').value||0), 0);
    card.querySelector('[data-total]').textContent = total.toFixed(1)+' s'+(total>32?' ⚠ máx. 32':''); }));
  $('v59TplCancel').onclick = () => { V59.importing = null; box.innerHTML = ''; };
  $('v59TplSave').onclick = () => {
    const known = new Set([...Object.keys(v59Data().role_labels||{}), 'isla_sala_secreta','isla_caja_recompensa','isla_maquina','token_maquina','token_caja','token_br_obtencion_verificada']);
    const bad = [];
    box.querySelectorAll('.v59-imp').forEach(card => { const t = res.templates[+card.dataset.ti];
      t.name = card.querySelector('[data-f="name"]').value.trim() || t.name; t.auto = card.querySelector('[data-f="auto"]').checked;
      card.querySelectorAll('tr[data-si]').forEach(tr => { const s = t.scenes[+tr.dataset.si];
        const roles = tr.querySelector('[data-f="roles"]').value.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
        const unknown = roles.filter(r => !known.has(r)); if(unknown.length) bad.push(s.id+': '+unknown.join(', '));
        s.roles = roles.filter(r => known.has(r)); s.duration_s = Math.min(15, Math.max(0.4, +tr.querySelector('[data-f="dur"]').value || s.duration_s));
        if(s.roles.length && !/^FALTA/i.test(s.estado||'')) delete s.optional; if(!s.roles.length) s.optional = true; });
      t.duration_s = Math.round(t.scenes.filter(s => !s.optional).reduce((a,s) => a+s.duration_s, 0)*10)/10; });
    const over = res.templates.filter(t => t.duration_s > 32);
    if(over.length){ toast('Reduce los segundos: '+over.map(t=>t.name).join(', ')+' supera 32 s.', 7000); return; }
    v59TplStore(res.templates); V59.importing = null;
    box.innerHTML = '<p class="hint ok">✓ Guardadas en este navegador'+(bad.length?' (roles desconocidos ignorados: '+esc(bad.join(' · '))+')':'')+'. Aparecen en «Otra estructura de montaje» y en la rotación automática si lo has marcado.</p>';
  };
}
$('v59TplFile').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; if(!f) return;
  try{ v59TplImport(JSON.parse(await f.text()), f.name); }catch(err){ $('v59TplReport').innerHTML = '<p class="hint bad">JSON no válido: '+esc(err.message)+'</p>'; } e.target.value = ''; });
$('v59TplValidate').addEventListener('click', () => { const txtv = $('v59TplPaste').value.trim(); if(!txtv) return toast('Pega primero el JSON.');
  try{ v59TplImport(JSON.parse(txtv), 'Texto pegado'); }catch(err){ $('v59TplReport').innerHTML = '<p class="hint bad">JSON no válido: '+esc(err.message)+'</p>'; } });
$('v59TplExport').addEventListener('click', () => download(new Blob([JSON.stringify(PZ59.exportTemplates(V53_ALL.filter(t => t.v59 && V53_TEMPLATES[t.id])), null, 2)], {type:'application/json'}), 'PREMIAZO_PLANTILLAS_v59.json'));

// ================= EVENTOS =================
V59.evSel = '';
function v59LocalInput(iso){ const d = new Date(iso); if(!iso || isNaN(d)) return ''; const p = n => String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes()); }
function v59EvRender(){
  const evs = v59Events(), lbl = {activo:'ACTIVO', proximo:'PRÓXIMO', caducado:'CADUCADO'};
  $('v59AllowExpired').checked = v59AllowExpired();
  $('v59EvList').innerHTML = '<table class="v59-table"><thead><tr><th>Evento</th><th>Inicio</th><th>Caduca</th><th>Estado</th><th>Fuente · verificación</th><th>Recursos en biblioteca</th></tr></thead><tbody>'+
    evs.map(ev => { const s = PZ59.eventStatus(ev), n = st.lib.filter(x => PZ59.eventsFor(x, [ev]).length).length;
      return '<tr data-eid="'+esc(ev.id)+'"'+(ev.id===V59.evSel?' class="sel"':'')+'><td><b>'+esc(ev.name||ev.id)+'</b><br><small>'+esc(ev.schedule||'')+'</small></td><td>'+esc(ev.start?new Date(ev.start).toLocaleString():'—')+'</td><td>'+esc(ev.end?new Date(ev.end).toLocaleString():'—')+'</td>'+
        '<td><span class="v59-tag '+(s==='activo'?'act':s==='caducado'?'cad':'')+'">'+lbl[s]+'</span></td><td>'+esc(ev.source||'')+' · '+esc(ev.verification||'')+'</td><td>'+(st.lib.length?n:'carga la biblioteca')+'</td></tr>'; }).join('')+'</tbody></table>';
}
function v59EvFill(ev){
  ev = ev || {}; V59.evSel = ev.id || '';
  $('v59EvId').value = ev.id||''; $('v59EvName').value = ev.name||''; $('v59EvStart').value = v59LocalInput(ev.start); $('v59EvEnd').value = v59LocalInput(ev.end);
  $('v59EvSchedule').value = ev.schedule||''; $('v59EvSource').value = ev.source||''; $('v59EvVerif').value = ev.verification||'sin_verificar';
  $('v59EvRes').value = (ev.resources||[]).join('\n'); $('v59EvNotes').value = ev.notes||''; v59EvRender();
}
$('v59EvList').addEventListener('click', e => { const tr = e.target.closest('[data-eid]'); if(tr) v59EvFill(v59Events().find(x => x.id===tr.dataset.eid)); });
$('v59EvNew').addEventListener('click', () => v59EvFill(null));
$('v59EvSave').addEventListener('click', () => {
  const name = $('v59EvName').value.trim(); let id = $('v59EvId').value.trim() || PZ59.norm(name).toLowerCase();
  if(!id) return v59Say('v59EvStatus', 'Pon al menos un nombre.', true);
  const toIso = v => v ? new Date(v).toISOString() : '';
  const ev = {id, name:name||id, start:toIso($('v59EvStart').value), end:toIso($('v59EvEnd').value), schedule:$('v59EvSchedule').value.trim(), source:$('v59EvSource').value.trim(),
    verification:$('v59EvVerif').value, resources:$('v59EvRes').value.split(/\n+/).map(x => x.trim()).filter(Boolean), notes:$('v59EvNotes').value.trim()};
  if(ev.start && ev.end && Date.parse(ev.end) < Date.parse(ev.start)) return v59Say('v59EvStatus', 'La fecha de caducidad es anterior al inicio.', true);
  const evs = v59Events().filter(x => x.id!==V59.evSel && x.id!==id); evs.push(ev); save('v59Events', evs); V59.evSel = id;
  v59EvRender(); renderLib(); v59Say('v59EvStatus', '✓ Evento guardado. '+(PZ59.eventStatus(ev)==='caducado'?'Está caducado: sus noticias no se elegirán automáticamente.':''));
});
$('v59EvDelete').addEventListener('click', () => { if(!V59.evSel) return; save('v59Events', v59Events().filter(x => x.id!==V59.evSel)); v59EvFill(null); renderLib(); v59Say('v59EvStatus', 'Evento eliminado de la lista (los archivos no se tocan).'); });
$('v59EvRestore').addEventListener('click', () => { localStorage.removeItem(LS+'v59Events'); v59EvFill(null); renderLib(); v59Say('v59EvStatus', 'Eventos del paquete restaurados.'); });
$('v59AllowExpired').addEventListener('change', e => { save('v59AllowExpired', e.target.checked); renderLib(); });

// ================= REACCIÓN SOBRE UN SHORT =================
V59.react = {baseFile:null, reFile:null, out:null, outName:''};
function v59ReactRefresh(){
  const last = st.v59LastShort, skin = v5Normalize((last && last.skin) || $('skin').value);
  const items = st.lib.filter(x => isVideo(x.name) && /^(03_REACCIONES|10_CLIPS_IMPORTADOS)/i.test(x.folder||'') && /^REACCION__/i.test(x.name));
  const same = items.filter(x => skin && v5Normalize(x.name.split('__')[1])===skin), other = items.filter(x => !same.includes(x));
  const cur = $('v59ReactSrc').value;
  $('v59ReactSrc').innerHTML = (V59.react.reFile ? '<option value="file">Archivo del PC: '+esc(V59.react.reFile.name)+'</option>' : '')+
    (same.length ? '<optgroup label="Reacciones a '+esc(skin)+'">'+same.map(x => '<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</optgroup>' : '')+
    (other.length ? '<optgroup label="Reacciones a otras skins (no se rotularán como reacción a '+esc(skin||'esta skin')+')">'+other.map(x => '<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</optgroup>' : '')+
    (!items.length && !V59.react.reFile ? '<option value="">— Sin reacciones: carga la biblioteca o elige un archivo —</option>' : '');
  if(cur && [...$('v59ReactSrc').options].some(o => o.value===cur)) $('v59ReactSrc').value = cur;
  $('v59ReactInfo').textContent = (last ? 'Short base: '+last.name+'. ' : 'Aún no has creado un Short en esta sesión: elige «Archivo del PC». ')+
    'La reacción se muestra tal cual, con el nombre del streamer, sin texto que invente por qué reacciona.';
}
$('v59ReactBase').addEventListener('change', e => { if(e.target.value==='file') $('v59ReactBaseFile').click(); });
$('v59ReactBaseFile').addEventListener('change', e => { V59.react.baseFile = (e.target.files && e.target.files[0]) || null; if(!V59.react.baseFile) $('v59ReactBase').value = 'last'; });
$('v59ReactFile').addEventListener('change', e => { V59.react.reFile = (e.target.files && e.target.files[0]) || null; v59ReactRefresh(); if(V59.react.reFile) $('v59ReactSrc').value = 'file'; });
function v59Cover(g, v, x, y, w, h){ const vw = v.videoWidth, vh = v.videoHeight; if(!vw) return; const s = Math.max(w/vw, h/vh), sw = w/s, sh = h/s; g.drawImage(v, (vw-sw)/2, (vh-sh)/2, sw, sh, x, y, w, h); }
function v59Contain(g, v, x, y, w, h){ const vw = v.videoWidth, vh = v.videoHeight; if(!vw) return; const s = Math.min(w/vw, h/vh), dw = vw*s, dh = vh*s; g.drawImage(v, x+(w-dw)/2, y+(h-dh)/2, dw, dh); }
async function v59ReactCompose(){
  const R = V59.react, prog = $('v59ReactInfo');
  const baseBlob = $('v59ReactBase').value==='file' ? R.baseFile : (st.v59LastShort && st.v59LastShort.blob) || st.out;
  if(!baseBlob) throw new Error('No hay Short base: crea uno o elige un archivo del PC.');
  const sel = $('v59ReactSrc').value; let reBlob = null, reName = '';
  if(sel==='file' && R.reFile){ reBlob = R.reFile; reName = R.reFile.name; }
  else { const it = st.lib.find(x => x.id===sel); if(!it) throw new Error('Elige una reacción.'); prog.textContent = 'Descargando la reacción…'; reBlob = (await dBlob(it)).blob; reName = it.name; }
  const enc = await pickEncoder('no-preference') || await pickEncoder('prefer-software');
  if(!enc) throw new Error('Este navegador no permite exportar MP4 con WebCodecs (usa Chrome o Edge actualizados).');
  const parts = reName.replace(/\.[^.]+$/,'').split('__'), streamer = parts[0]==='REACCION' && parts[2] ? parts[2].replace(/_/g,' ') : '';
  const baseSkin = v5Normalize((st.v59LastShort && st.v59LastShort.skin) || ''), reSkin = parts[0]==='REACCION' ? v5Normalize(parts[1]||'') : '';
  const bURL = URL.createObjectURL(baseBlob), rURL = URL.createObjectURL(reBlob);
  const bv = await loadVideo(bURL), rv = await loadVideo(rURL);
  const layout = $('v59ReactLayout').value, maxD = Math.max(1, +$('v59ReactMax').value || 4), vol = +$('v59ReactVol').value;
  const bDur = bv.duration, rDur = Math.min(maxD, rv.duration || maxD);
  let bStart = 0, rStart = 0, total;
  if(layout==='start'){ rStart = 0; bStart = rDur; total = rDur + bDur; }
  else if(layout==='end'){ bStart = 0; rStart = bDur; total = bDur + rDur; }
  else { rStart = Math.max(0, Math.min(+$('v59ReactAt').value || 0, bDur - 0.5)); total = bDur; }
  const rEnd = Math.min(total, rStart + rDur);
  if(total > 60) throw new Error('El resultado superaría 60 s.');
  // audio
  prog.textContent = 'Mezclando audio…';
  const ac = new (window.AudioContext||window.webkitAudioContext)();
  const dec = async b => { try{ return await ac.decodeAudioData(await b.arrayBuffer()); }catch(e){ return null; } };
  const ba = await dec(baseBlob), ra = await dec(reBlob); ac.close();
  const oc = new OfflineAudioContext(2, Math.ceil(SR*total), SR);
  if(ba){ const s = oc.createBufferSource(); s.buffer = ba; const g = oc.createGain(); g.gain.value = 1;
    if(layout!=='start' && layout!=='end'){ g.gain.setValueAtTime(1, Math.max(0, rStart-0.15)); g.gain.linearRampToValueAtTime(0.4, rStart+0.05); g.gain.setValueAtTime(0.4, Math.max(rStart+0.05, rEnd-0.1)); g.gain.linearRampToValueAtTime(1, rEnd+0.15); }
    s.connect(g); g.connect(oc.destination); s.start(bStart, 0, Math.min(ba.duration, bDur)); }
  if(ra){ const s = oc.createBufferSource(); s.buffer = ra; const g = oc.createGain(); g.gain.value = vol; s.connect(g); g.connect(oc.destination); s.start(rStart, 0, rEnd-rStart); }
  const ab = await normalizeLoudness(await oc.startRendering(), -14, -1.5);
  // vídeo: fotograma a fotograma (exacto, más lento que tiempo real)
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const muxer = new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(), video:{codec:'avc', width:W, height:H, frameRate:FPS}, audio:{codec:enc.aMux, numberOfChannels:2, sampleRate:SR}, fastStart:'in-memory', firstTimestampBehavior:'offset'});
  let encErr = null, vCount = 0;
  const venc = new VideoEncoder({output:(ch,m) => { vCount++; muxer.addVideoChunk(ch,m); }, error:e => encErr = e}); venc.configure(enc.vcfg);
  const nF = Math.round(total*FPS), label = 'REACCIÓN'+(streamer?' · '+streamer.toUpperCase():'');
  for(let fi=0; fi<nF; fi++){
    const t = fi/FPS, showR = t >= rStart && t < rEnd, showB = t >= bStart && t < bStart + bDur;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if(showB){ await seek(bv, Math.min(bDur-0.04, t-bStart)); }
    if(showR){ await seek(rv, Math.min(rv.duration-0.04, t-rStart)); }
    if(layout==='split'){
      if(showB) v59Cover(g, bv, 0, 960, W, 960);
      if(showR) v59Cover(g, rv, 0, 0, W, 960); else if(showB) v59Cover(g, bv, 0, 0, W, 960);
      if(showR){ g.fillStyle = '#ffd400'; g.fillRect(0, 954, W, 12); }
    } else if(layout==='start' || layout==='end'){
      const v = showR ? rv : bv;
      if(showR){ g.save(); g.filter = 'blur(30px)'; v59Cover(g, rv, 0, 0, W, H); g.restore(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H); v59Contain(g, rv, 0, 0, W, H); }
      else if(showB) v59Contain(g, v, 0, 0, W, H);
    } else {
      if(showB) v59Contain(g, bv, 0, 0, W, H);
      if(showR){
        const box = layout==='top' ? {x:0, y:0, w:W, h:640} : {x:600, y:250, w:440, h:560};
        g.save(); if(layout==='corner'){ g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, 36); g.clip(); }
        v59Cover(g, rv, box.x, box.y, box.w, box.h); g.restore();
        g.lineWidth = 10; g.strokeStyle = '#ffd400'; if(layout==='corner'){ g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, 36); g.stroke(); } else { g.beginPath(); g.moveTo(0, box.h); g.lineTo(W, box.h); g.stroke(); }
      }
    }
    if(showR){ const prev = cxRef.c; cxRef.c = g; try{ const y = layout==='corner' ? 860 : layout==='top' ? 700 : layout==='split' ? 900 : 200; txt(label, layout==='corner'?820:540, y, layout==='corner'?40:56, '#ffd400', {maxW:layout==='corner'?440:1000}); } finally{ cxRef.c = prev; } }
    const vf = new VideoFrame(c, {timestamp:Math.round(fi*1e6/FPS), duration:Math.round(1e6/FPS)}); venc.encode(vf, {keyFrame:fi%60===0}); vf.close();
    if(venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 10));
    if(fi%15===0) prog.textContent = 'Componiendo… '+t.toFixed(1)+' / '+total.toFixed(1)+' s';
  }
  const aenc = new AudioEncoder({output:(ch,m) => muxer.addAudioChunk(ch,m), error:e => encErr = e}); aenc.configure(enc.acfg);
  const L0 = ab.getChannelData(0), L1 = ab.numberOfChannels>1 ? ab.getChannelData(1) : L0, step = 4800;
  for(let off=0; off<ab.length; off+=step){ const n = Math.min(step, ab.length-off), d = new Float32Array(n*2); d.set(L0.subarray(off,off+n),0); d.set(L1.subarray(off,off+n),n);
    const ad = new AudioData({format:'f32-planar', sampleRate:SR, numberOfFrames:n, numberOfChannels:2, timestamp:Math.round(off/SR*1e6), data:d}); aenc.encode(ad); ad.close(); }
  await venc.flush(); await aenc.flush(); venc.close(); aenc.close();
  if(encErr) throw new Error('Error al codificar: '+encErr.message);
  if(!vCount) throw new Error('El codificador no devolvió imágenes.');
  muxer.finalize();
  [bv, rv].forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); URL.revokeObjectURL(bURL); URL.revokeObjectURL(rURL);
  const blob = new Blob([muxer.target.buffer], {type:'video/mp4'});
  const baseName = (($('v59ReactBase').value==='file' && R.baseFile ? R.baseFile.name : (st.v59LastShort && st.v59LastShort.name) || 'SHORT')).replace(/\.[^.]+$/,'');
  R.out = blob; R.outName = baseName+'_REACCION_'+layout.toUpperCase()+'.mp4';
  $('v59ReactOut').src = URL.createObjectURL(blob); $('v59ReactOut').hidden = false; $('v59ReactActions').hidden = false;
  prog.textContent = '✓ Listo: '+R.outName+' ('+(blob.size/1048576).toFixed(1)+' MB, '+total.toFixed(1)+' s)'+(reSkin && baseSkin && reSkin!==baseSkin ? ' · Aviso: la reacción es a '+reSkin+', no a '+baseSkin+'.' : '');
}
$('v59ReactGo').addEventListener('click', async () => { const b = $('v59ReactGo'); b.disabled = true;
  try{ await v59ReactCompose(); }catch(e){ $('v59ReactInfo').textContent = 'No se pudo componer: '+e.message; toast(e.message, 7000); } finally{ b.disabled = false; } });
$('v59ReactDl').addEventListener('click', () => { if(V59.react.out) download(V59.react.out, V59.react.outName); });
$('v59ReactDrive').addEventListener('click', async () => { try{ if(!V59.react.out) throw new Error('Primero compón la reacción.'); await dUpload(V59.react.out, V59.react.outName, '08_SHORTS_LISTOS'); toast('Guardado en 08_SHORTS_LISTOS ✓'); }catch(e){ toast('No se pudo guardar: '+e.message, 7000); } });

// ================= REPLICAR: análisis IA, máscaras por fragmento, guardar como plantilla =================
function v59RoleToV58(role, cat){
  if(V58_ROLES.some(([id]) => id===role)) return role;
  const roles = PZ59.rolesFromText(role, cat);
  for(const [id, rs] of Object.entries(PZ59.V58_TO_ROLES)) if(rs.some(r => roles.includes(r))) return id;
  return 'other';
}
$('v59ImportAnalysis').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if(!f) return; e.target.value = '';
  try{
    const r = v58Current(); if(!r) throw new Error('Primero sube el vídeo de referencia al que corresponde el análisis.');
    const j = JSON.parse(await f.text()), cat = $('v58Category').value;
    let scenes = Array.isArray(j.scenes) ? j.scenes : Array.isArray(j.escenas) ? j.escenas : null;
    if(!scenes && Array.isArray(j.references)) scenes = (j.references.find(x => x.name===r.file.name) || j.references[0] || {}).scenes;
    if(!scenes && Array.isArray(j.plantillas)) scenes = (j.plantillas.find(p => (p.referencia||'').includes(r.file.name)) || j.plantillas[0] || {}).escenas;
    if(!Array.isArray(scenes) || !scenes.length) throw new Error('No encuentro escenas con inicio y fin en el JSON.');
    if(!r.duration) await v58Duration(r);
    r.cuts = scenes.map(z => { const start = +(z.start ?? z.inicio ?? z.ref_inicio_s ?? 0), end = +(z.end ?? z.fin ?? z.ref_fin_s ?? 0);
      return {start:v59Num(start), end:v59Num(Math.min(r.duration||end, end)), role:v59RoleToV58(z.role || z.rol || '', cat), use:(z.use==='original'||z.keep===true)?'original':'library', src:'ia', note:z.notas||z.notes||''}; })
      .filter(z => z.end - z.start >= 0.3);
    v58PaintCuts(); v58Say('✓ '+r.cuts.length+' escenas importadas del análisis (marcadas «análisis IA»). Revisa funciones y segundos; puedes cambiarlas una a una.');
  }catch(err){ v58Say('No se pudo importar el análisis: '+err.message, true); }
});
$('v58Cuts').addEventListener('click', e => {
  const b = e.target.closest('[data-cutmask]'); if(!b) return; const r = v58Current(); if(!r) return; const z = r.cuts[+b.dataset.cutmask];
  if(z.use!=='original') toast('Este fragmento se sustituye por tu biblioteca; las máscaras solo hacen falta si lo conservas.', 5000);
  const it = v59RefItem(r); v59GoTab('herramientas'); $('v59MaskFold').open = true; v59MaskSources(); $('v59MaskSrc').value = it.id;
  v59MaskOpen(it, {at:z.start, t0:z.start, t1:z.end});
});
$('v59SaveAsTemplate').addEventListener('click', () => {
  const r = v58Current(); if(!r || !r.cuts || !r.cuts.length) return v58Say('Primero detecta o importa los cortes.', true);
  const cat = $('v58Category').value, name = 'Réplica · '+r.file.name.replace(/\.[^.]+$/,'');
  const json = {templates:[{id:'REPLICA_'+PZ59.norm(name), name, category:cat, referencia:r.file.name,
    scenes:r.cuts.map((z,i) => ({id:z.role+'_'+(i+1), roles:v58AssetRole(z.role), duration_s:v59Num(z.end-z.start), ref_start:z.start, ref_end:z.end,
      notes:(z.use==='original'?'En la referencia se conservaba el fragmento original; en la plantilla se sustituye por un clip con esta función. ':'')+(z.note||'')}))}]};
  v59GoTab('herramientas'); $('v59TplFold').open = true; v59TplImport(json, 'Desde Replicar: '+r.file.name);
  $('v59TplReport').scrollIntoView({behavior:'smooth', block:'start'});
});

// Al abrir Herramientas se refrescan listas (la biblioteca puede haber cambiado).
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if(b && b.dataset.tab==='herramientas'){ v59MaskSources(); v59TplListRender(); v59EvRender(); v59ReactRefresh(); } });


// ---------------- v5.9.2 · interfaz de audio original ----------------
function v592AudioUI(){
  const sel = $('v592AudioSel'); if(!sel) return; const cur = sel.value;
  sel.innerHTML = '<option value="auto">Automático según la skin</option>' + v592Audios().filter(a=>a.tipo==='completo').map(a=>'<option value="'+esc(a.id)+'">'+esc(a.file)+(v592AudioItem(a)?'':' (no está en la biblioteca)')+'</option>').join('');
  if([...sel.options].some(o=>o.value===cur)) sel.value = cur;
  $('v592AudioRow').hidden = v55AudioMode()!=='viral';
}
function v592AudList(){
  $('v592Skins').value = v592SkinsMostradas().join('\n'); $('v593Verif').value = v592SkinsVerificadas().join('\n');
  $('v592AudList').innerHTML = '<table class="v59-table"><thead><tr><th>Archivo</th><th>Tipo</th><th>Duración</th><th>Skin que nombra</th><th>Reutilizable con otra skin</th><th>En biblioteca</th><th>Transcripción (subtítulos originales)</th></tr></thead><tbody>'+
    v592Audios().map(a=>'<tr><td>'+esc(a.file)+'<br><small>'+esc(a.folder)+'</small></td><td>'+esc(a.tipo)+'</td><td>'+a.dur+' s</td><td>'+esc(a.skin||'—')+'</td><td>'+(a.reutilizable_otra_skin?'sí'+(a.requisito?' · '+esc(a.requisito):''):'no')+'</td><td>'+(v592AudioItem(a)?'✓':'<span class="v59-tag cad">FALTA</span>')+'</td><td><small>'+esc((a.words||[]).map(w=>w.w).join(' '))+'</small></td></tr>').join('')+'</tbody></table>';
}
$('v55AudioMode').addEventListener('change', v592AudioUI);
$('v592SkinsSave').addEventListener('click', () => { const rd = id => $(id).value.split(/\n+/).map(x=>v5Normalize(x.trim())).filter(Boolean); const a = rd('v592Skins'), b = rd('v593Verif'); save('v592SkinsLMPLAY', a); save('v593SkinsVerificadas', b); v59Say('v592AudStatus', '✓ Listas guardadas: '+a.length+' mostradas en referencias, '+b.length+' con obtención comprobada.'); });
$('v592SkinsReset').addEventListener('click', () => { localStorage.removeItem(LS+'v592SkinsLMPLAY'); localStorage.removeItem(LS+'v593SkinsVerificadas'); v592AudList(); v59Say('v592AudStatus', 'Lista del paquete restaurada.'); });
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if(b && b.dataset.tab==='herramientas') v592AudList(); if(b && b.dataset.tab==='crear') v592AudioUI(); });
v592AudioUI();

// ====================== PREMIAZO v5.9.4 · PRODUCCIÓN AUTOMÁTICA ======================
// Promoción de Lucky 1V1 (rótulo publicitario, distinto de los rótulos informativos de procedencia).
const V594_PROMO_DEF = {on:true, pos:'inf-izq', when:'auto', dur:3, every:8};
function v594Promo(){ return Object.assign({}, V594_PROMO_DEF, load('v594Promo', {})); }
function v594PromoActive(t, total){
  const P = v594Promo(); if(!P.on || !(total>0)) return false;
  const D = Math.max(1.5, +P.dur||3), endW = t >= total - D - 0.2;
  if(P.when==='siempre') return true;
  if(P.when==='inicio') return t >= 0.6 && t < 0.6 + D;
  if(P.when==='final') return endW;
  if(P.when==='intervalo'){ const e = Math.max(D+2, +P.every||8); return (t % e) < D; }
  // automático: al final siempre; también al principio salvo en réplicas (la voz original nombra otra isla).
  return endW || (!st.v592Replica && t >= 0.8 && t < 0.8 + D);
}
function v594DrawPromo(t, total, infoLines, seg){
  if(!v594PromoActive(t, total)) return;
  // Nunca sobre escenas de otra isla ni en réplicas con voz original de otro mapa (se promociona en descripción y comentario fijado),
  // ni duplicado cuando la propia escena ya rotula «PRUEBA LUCKY 1V1» en grande.
  if(st.v592Replica || (st.v595 && v595BannerCfg().on) || (seg && seg.item && PZ59.isOtherIsland(seg.item)) || (seg && /LUCKY 1V1/i.test(seg.v59Text||''))) return;
  const P = v594Promo(), en = $('lang').value!=='es', l1 = en ? 'TRY LUCKY 1V1' : 'PRUEBA LUCKY 1V1', l2 = S.code;
  const c = cxRef.c; c.save(); c.textBaseline = 'middle';
  c.font = '800 30px Inter, "Segoe UI", Arial, sans-serif'; const w1 = c.measureText(l1).width;
  c.font = '700 28px Inter, "Segoe UI", Arial, sans-serif'; const w2 = c.measureText(l2).width;
  const bw = Math.max(w1, w2) + 36, bh = 84;
  let x = 40, y;
  if(P.pos==='sup-izq'){ y = 260; } else if(P.pos==='sup-der'){ y = 260; x = W - 150 - bw; }   // a la derecha se deja hueco a los botones de YouTube
  else { y = 1440 - (infoLines||0)*48 - bh - 14; }
  c.globalAlpha = 0.95; c.fillStyle = '#ffd400'; c.beginPath(); c.roundRect(x, y, bw, bh, 14); c.fill();
  c.globalAlpha = 1; c.fillStyle = '#111';
  c.font = '800 30px Inter, "Segoe UI", Arial, sans-serif'; c.fillText(l1, x+18, y+24);
  c.font = '700 28px Inter, "Segoe UI", Arial, sans-serif'; c.fillText(l2, x+18, y+60); c.restore();
}

// Ganchos adicionales por tipo de contenido (se suman a los bancos de la 5.9.2).
(function(){
  const add = (lang, kind, xs) => { V592_HOOKS[lang][kind] = (V592_HOOKS[lang][kind]||[]).concat(xs.filter(x=>!(V592_HOOKS[lang][kind]||[]).includes(x))); };
  add('es','presentacion',['¡MIRA A {S}!','¿QUIERES ESTA SKIN?']);
  add('en','presentacion',['CHECK OUT {S}!','WANT THIS SKIN?']);
  add('es','pregunta',['¿YA TIENES A {S}?','¿QUIERES ESTA SKIN?','¿TE GUSTA {S}?']); add('en','pregunta',['DO YOU HAVE {S}?','WANT THIS SKIN?','DO YOU LIKE {S}?']);
  add('es','comparacion',['¿QUÉ SKIN PREFIERES?','¿NORMAL O DORADA?','¿CUÁL ELEGIRÍAS?']); add('en','comparacion',['WHICH SKIN DO YOU PREFER?','NORMAL OR GOLDEN?','WHICH ONE WOULD YOU PICK?']);
  add('es','secreto',['¡NO SABÍAS ESTE SECRETO!','¡MIRA LO QUE ESCONDE ESTA ISLA!','¿SABÍAS QUE ESTO EXISTÍA?']); add('en','secreto',["YOU DIDN'T KNOW THIS SECRET!",'LOOK WHAT THIS ISLAND HIDES!','DID YOU KNOW THIS EXISTED?']);
  add('es','regalo',['¡MIRA LO QUE ESCONDE ESTE REGALO!','¡ESTE REGALO ES GIGANTE!','¿QUÉ HAY DENTRO DEL REGALO?']); add('en','regalo',['LOOK WHAT THIS GIFT HIDES!','THIS GIFT IS HUGE!',"WHAT'S INSIDE THE GIFT?"]);
  add('es','meme',['¡ESTO ES INCREÍBLE!','¿SABÍAS QUE PODÍAS HACER ESTO?','NO ME ESPERABA ESTO']); add('en','meme',['THIS IS INSANE!','DID YOU KNOW YOU COULD DO THIS?',"I DIDN'T EXPECT THIS"]);
  add('es','promo',['¿HAS PROBADO ESTA ISLA?','¿TE ATREVES CON ESTE 1V1?','EL MAPA 1V1 QUE BUSCABAS','PRUEBA ESTE MAPA 1V1']); add('en','promo',['HAVE YOU TRIED THIS ISLAND?','CAN YOU WIN THIS 1V1?','THE 1V1 MAP YOU NEED','TRY THIS 1V1 MAP']);
  add('es','reaccion',['¡MIRA SU REACCIÓN!','¿QUÉ OPINAS DE {S}?']); add('en','reaccion',['LOOK AT THIS REACTION!','WHAT DO YOU THINK OF {S}?']);
})();

// ---------- ZIP sin compresión (los MP4 ya van comprimidos) ----------
const V594_CRC = (() => { const t = new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
function v594Crc(u8){ let c = 0xFFFFFFFF; for(let i=0;i<u8.length;i++) c = V594_CRC[(c^u8[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
async function v594Zip(files){ // files: [{path, data:Blob|string}]
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  const le = (n, b) => { const a = new Uint8Array(b); for(let i=0;i<b;i++) a[i] = (n>>>(8*i))&255; return a; };
  for(const f of files){
    const data = typeof f.data==='string' ? enc.encode(f.data) : new Uint8Array(await f.data.arrayBuffer());
    const name = enc.encode(f.path), crc = v594Crc(data);
    const head = [le(0x04034b50,4),le(20,2),le(0x0800,2),le(0,2),le(0,2),le(0,2),le(crc,4),le(data.length,4),le(data.length,4),le(name.length,2),le(0,2),name];
    const hl = head.reduce((a,b)=>a+b.length,0); parts.push(...head, data);
    central.push([le(0x02014b50,4),le(20,2),le(20,2),le(0x0800,2),le(0,2),le(0,2),le(0,2),le(crc,4),le(data.length,4),le(data.length,4),le(name.length,2),le(0,2),le(0,2),le(0,2),le(0,2),le(0,4),le(off,4),name]);
    off += hl + data.length;
  }
  const cflat = central.flat(), clen = cflat.reduce((a,b)=>a+b.length,0);
  const end = [le(0x06054b50,4),le(0,2),le(0,2),le(files.length,2),le(files.length,2),le(clen,4),le(off,4),le(0,2)];
  return new Blob([...parts, ...cflat, ...end], {type:'application/zip'});
}

// ---------- Planificador de producción ----------
// Familias de formato → categoría de la app + plantillas candidatas. La disponibilidad real la decide la biblioteca.
const V594_FAMILIES = [
  {id:'skin_replica', label:'Skin · réplica Lucky 1V1 (estilo LMPLAY)', cat:'FREE_SKIN', audio:'viral', tpls:null, skin:true},
  {id:'skin_planos', label:'Skin · planos distintos', cat:'FREE_SKIN', tpls:['V594_SKIN_PLANOS'], skin:true},
  {id:'skin_pregunta', label:'Skin · pregunta', cat:'FREE_SKIN', tpls:['V594_SKIN_PREGUNTA'], skin:true},
  {id:'skin_viral', label:'Skin · viral + mapa', cat:'FREE_SKIN', tpls:['V591_VIRAL_SKIN_GAMEPLAY','V591_VIRAL_SKIN_REGALO'], skin:true},
  {id:'skin_comparacion', label:'Skin · comparación de variantes', cat:'FREE_SKIN', tpls:['V594_COMPARACION_VARIANTES'], skin:true},
  {id:'skin_recompensa', label:'Skin · recompensa real', cat:'FREE_SKIN', tpls:['V594_RECOMPENSA_APARTE','V59_SKIN_B_15','V59_SKIN_A_17'], skin:true},
  {id:'reaccion', label:'Reacción', cat:'FREE_SKIN', tpls:['V594_REACCION_SKIN'], skin:true},
  {id:'regalos', label:'Regalos y salas secretas', cat:'MAP_DISCOVERY', tpls:['V594_REGALO_GIGANTE','V591_VIRAL_ISLAS_REGALOS']},
  {id:'secretos', label:'Secretos de otras islas', cat:'MAP_DISCOVERY', tpls:['V594_SECRETO_ISLA','V59_ISLAS_GAMEPLAY_18']},
  {id:'token', label:'Tokens y recompensas', cat:'FREE_TOKEN', tpls:['V594_TOKEN_NOTICIA_BR','V59_V5_TOKEN_BR','V59_TOKEN_NOTICIA_COFRE_20','V591_VIRAL_TOKEN']},
  {id:'meme', label:'Momentos y memes', cat:'MAP_DISCOVERY', tpls:['V594_MEME_BR']},
  {id:'promo', label:'Promoción Lucky 1V1', cat:'MAP_DISCOVERY', tpls:['V594_LUCKY_PROMO_A','V594_LUCKY_PROMO_B','V59_MAPA_LUCKY_15']},
];
function v594Skins(){
  const all = [...new Set(st.lib.filter(x=>/^02_SKINS\//i.test(x.folder||'') && isVideo(x.name)).map(x=>skinOf(x.name)))]
    .filter(s => s && !/_Y_/.test(s) && !/^(REGALO|PAVOS|PICO|LOBO_Y_GATO|DORADAS|TOKEN|SKIN|MAPA)$/.test(s) && !/^PICO_|^PAVOS_/.test(s));
  return all.sort();
}
// Comprueba si un trabajo se puede montar con la biblioteca actual (sin renderizar).
function v594Feasible(job){
  const oldSkin = $('skin').value, oldLang = $('lang').value, oldMode = $('v55AudioMode').value;
  try{
    $('skin').value = job.skin||''; $('lang').value = job.lang; $('v55AudioMode').value = job.audio||'music';
    if(job.audio==='viral'){ const R = Object.values(V53_TEMPLATES).filter(t => t && t.replica && t.lucky_replica);
      return R.some(t => !v592Precheck(t, v5Normalize(job.skin||'')) && t.scenes.every(s=>s.merge_prev||s.optional||v59HasCandidate(s,'skin')) && (t.audio.partes || (t.audio.por_skin||{})[v5Normalize(job.skin||'')])); }
    // Además de existir clips para cada función, tiene que haber suficientes clips DISTINTOS (sin variantes del mismo grupo).
    return (job.tpls||[]).some(id => { const t = V53_TEMPLATES[id]; if(!t || !v59TemplateWorkable(t)) return false;
      const req = t.scenes.filter(s=>!s.optional && !s.merge_prev), groups = new Set();
      req.forEach(s => { v59CurrentScene = s; try{ media().forEach(x => { if((s.roles||[]).some(r=>v53RoleMatch(x,r,t.category))) groups.add(PZ59.groupKey(x)); }); } finally { v59CurrentScene = null; } });
      return groups.size >= req.length; });
  } finally { $('skin').value = oldSkin; $('lang').value = oldLang; $('v55AudioMode').value = oldMode; }
}
function v594Plan(opts){
  const prevForce = st.v595Force; st.v595Force = V595_BATCH_AUDIO[opts.audio||'auto'] || 'auto';
  try{ return v594Plan0(opts); } finally { st.v595Force = prevForce; }
}
function v594Plan0(opts){
  st.v595Resolved = null;
  const n = Math.max(1, +opts.count||10), langs = opts.lang==='ambos' ? ['es','en'] : [opts.lang||'es'];
  const fams = V594_FAMILIES.filter(f => !opts.themes || !opts.themes.length || opts.themes.includes(f.id));
  const skins = opts.skins && opts.skins.length ? opts.skins : v594Skins();
  const pool = [];
  for(const f of fams){
    const subjects = f.skin ? skins : [''];
    for(const s of subjects) for(const lang of langs){
      const job = {family:f.id, label:f.label, cat:f.cat, skin:s, lang, tpls:f.tpls, audio:f.audio || ((opts.audio==='auto'||opts.audio==='original') ? 'music' : (opts.audio||'music'))};
      if(f.audio==='viral' && lang!=='es' && V595_BATCH_AUDIO[opts.audio||'auto']==='original') continue;   // v5.9.5.2: réplicas en inglés con música o narración propia
      if(opts.maxDur && f.tpls && !f.tpls.some(id => V53_TEMPLATES[id] && (+V53_TEMPLATES[id].duration_s||0) <= opts.maxDur)) continue;
      if(v594Feasible(job)) pool.push(job); }
  }
  // Reparto con variedad: se alternan familias, skins e idiomas; nunca dos trabajos con la misma familia, skin e idioma.
  const out = [], seen = new Set(), famCount = {}, skinCount = {};
  const key = j => j.family+'|'+j.skin+'|'+j.lang;
  while(out.length < n && pool.length){
    pool.sort((a,b) => (famCount[a.family]||0)-(famCount[b.family]||0) || (skinCount[a.skin]||0)-(skinCount[b.skin]||0) || (a.lang===langs[out.length%langs.length]?-1:1));
    const j = pool.shift(); if(seen.has(key(j))) continue; seen.add(key(j));
    famCount[j.family] = (famCount[j.family]||0)+1; if(j.skin) skinCount[j.skin] = (skinCount[j.skin]||0)+1; out.push(j);
  }
  return out;
}
// Prepara un trabajo concreto: intenta sus plantillas en orden y, si fallan, usa la selección automática de la categoría.
function v594PrepareJob(job){
  st.v594Job = job;
  $('lang').value = job.lang; $('v55AudioMode').value = job.audio || 'music'; save('v55AudioMode', $('v55AudioMode').value);
  $('v59IslandMode').value = 'auto'; $('v53IslandScope').value = 'auto';
  const notes = [];
  if(job.audio==='viral'){ job.reactItem = v595ReactItem(job.skin); st.v595Split = !!job.reactItem; }   // v5.9.5: reacción de esa skin arriba, si existe
  if(job.audio==='viral' || !job.tpls){ v59PrepareAuto(job.cat, job.skin); return notes; }
  st.v58ReplicaPlan = null; st.v592Audio = null; st.v592Replica = false; st.v59Viral = false;
  $('cat').value = job.cat; if(job.skin) $('skin').value = job.skin; else if(!V51_SKIN_TYPES.has(job.cat)) $('skin').value = '';
  v53Populate();
  const recent = hist.slice(-6).map(h=>h.templateId);
  const order = job.tpls.slice().sort((a,b)=>recent.filter(x=>x===a).length - recent.filter(x=>x===b).length);
  for(const id of order){
    const t = V53_TEMPLATES[id]; if(!t){ notes.push(id+': no existe'); continue; }
    $('v53Template').value = id; if($('v53Template').value!==id){ notes.push(id+': no disponible en esta categoría'); continue; }
    if(v53Compose()!==true){ notes.push(t.name+': '+$('v53Status').textContent.slice(0,160)); continue; }
    const chk = v53ValidateAndPlan(); if(chk.error){ notes.push(t.name+': '+chk.error); continue; }
    v55PrepareAudio(job.cat); return notes;
  }
  notes.push('Se usa otra estructura compatible de la categoría.');
  v59PrepareAuto(job.cat, job.skin); return notes;
}
// v5.9.4: el título sale del gancho que realmente aparece en pantalla (nunca promete cómo conseguir una skin no verificada).
function v594Title(hook, skin, lang){
  const name = skin ? v592ShortName(skin, lang) : '';
  let h = String(hook||'').trim().toLowerCase().replace(/^([¿¡]?)(\p{L})/u, (m,a,b)=>a+b.toUpperCase());
  if(name){ const re = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'); h = re.test(h) ? h.replace(re, name.toUpperCase()) : h+' · '+name.toUpperCase(); }
  h = h.replace(/\bfortnite\b/gi,'Fortnite').replace(/\blucky 1v1\b/gi,'LUCKY 1V1').replace(/\b1v1\b/gi,'1V1');
  return (h+' 😱 #shorts').slice(0,100);
}
// Portada: clip propio con acción (gameplay o skin), nunca de otra isla (la portada lleva el código) y, si se puede, no la pantalla del buscador.
function v594CoverClip(){ const vids = st.basket.filter(b=>b.item && /\.(mp4|mov|webm)$/i.test(b.item.name) && !PZ59.isOtherIsland(b.item));
  return vids.find(b=>!/menu|busqueda|buscar|codigo/i.test(b.item.name)) || vids[0] || null; }
function v594Slug(s){ return PZ59.norm(s).toLowerCase().slice(0,60); }
async function v594Run(opts, jobs){
  st.v595Force = V595_BATCH_AUDIO[(opts&&opts.audio)||'auto'] || 'auto';   // v5.9.5.2: el selector de audio del lote también manda en las réplicas
  try{ return await v594Run0(opts, jobs); } finally { st.v595Force = null; st.v595Resolved = null; }
}
async function v594Run0(opts, jobs){
  const log = m => { const li = document.createElement('li'); li.textContent = m; $('v594Log').appendChild(li); li.scrollIntoView({block:'nearest'}); return li; };
  $('v594Log').innerHTML = ''; jobs = jobs || v594Plan(opts);
  if(!jobs.length){ log('No hay formatos que se puedan montar con la biblioteca actual. Carga la biblioteca o elige otras temáticas.'); return null; }
  log('Plan: '+jobs.length+' Shorts · '+jobs.map(j=>j.label+(j.skin?' ('+v592ShortName(j.skin,j.lang)+')':'')+' ['+j.lang+']').join(' · '));
  const files = [], rows = [], P = 'PREMIAZO_PRODUCCION/';
  for(const [i,j] of jobs.entries()){
    const nn = String(i+1).padStart(2,'0'), li = log(nn+' · '+j.label+(j.skin?' · '+j.skin:'')+' · '+j.lang.toUpperCase()+' …');
    try{
      const notes = v594PrepareJob(j);
      if(j.audio==='viral'){ await v595ApplyAudio(j.skin); if(st.v595AudioNote) notes.push(st.v595AudioNote); }
      try{ await render(); } finally { if(!j.reactItem) st.v595Split = false; }
      if(!st.out) throw new Error($('renderProg').textContent || 'render sin resultado');
      if(j.reactItem){ try{ await v595ComposeReaction(j.reactItem); notes.push('reacción arriba: '+j.reactItem.name); } finally { st.v595Split = false; } }
      const t = V53_TEMPLATES[st.v53TemplateId] || {}, cb = v594CoverClip();   // v5.9.4: la portada lleva el código de Lucky → nunca sobre otra isla
      let cover = null; if(opts.covers!==false && !cb) notes.push('portada: no hay clip propio para la portada'); if(opts.covers!==false && cb){ try{ cover = await makeCover(cb.item, Math.max(0.2, cb.start||0.5), cb.frame, $('hook').value, $('cat').value); }catch(e){ notes.push('portada: '+e.message); } }
      const txts = opts.texts!==false ? pubTexts([j.lang==='es'?'es':'en'])[0] : null;
      if(txts){ const old = txts.title, nt = v594Title($('hook').value, j.skin, j.lang); txts.title = nt;
        if(j.skin && (!st.v592Audio || st.v595)){ const nm = v592ShortName(j.skin, j.lang).toUpperCase(); txts.desc = (j.lang==='es' ? 'ℹ️ '+nm+' se muestra como skin de Fortnite; no se consigue en LUCKY 1V1.\n\n' : 'ℹ️ '+nm+' is shown as a Fortnite skin; it is not obtained in LUCKY 1V1.\n\n') + txts.desc; }
        txts.social = txts.social.replace(old.replace(/ ?#shorts/i,''), nt.replace(/ ?#shorts/i,'')); }
      const slug = nn+'_'+j.lang.toUpperCase()+'_'+v594Slug(j.family+'_'+(j.skin||t.id||''));
      const folder = j.lang==='es' ? '01_ESPANOL/' : '02_INGLES/';
      files.push({path:P+folder+slug+'.mp4', data:st.out});
      if(cover) files.push({path:P+'03_PORTADAS/'+slug+'.jpg', data:cover});
      const audio = st.v592Audio ? 'Original: '+st.v592Audio.label+(st.v592Audio.musicLabel?' + música: '+st.v592Audio.musicLabel:'')+(st.v592Audio.ttsLabel?' + cierre ElevenLabs':'') : ($('libMusic').selectedOptions[0]?.textContent || ($('v55AudioMode').value==='viral_sfx'?'Efectos generados':'(sin pista)'));
      if(txts) files.push({path:P+'04_TITULOS_Y_DESCRIPCIONES/'+slug+'.txt', data:'TÍTULO:\n'+txts.title+'\n\nDESCRIPCIÓN:\n'+txts.desc+'\n\nHASHTAGS / ETIQUETAS:\n'+txts.tags+'\n\nCOMENTARIO FIJADO:\n'+txts.pin+'\n\nTIKTOK / INSTAGRAM:\n'+txts.social+'\n\nIdioma: '+j.lang+' · Temática: '+j.label+' · Plantilla: '+(t.name||t.id||'')+' · Audio: '+audio+'\n'});
      rows.push({n:nn, archivo:folder+slug+'.mp4', idioma:j.lang, tematica:j.label, skin:j.skin||'', plantilla:t.id||'', audio, gancho:$('hook').value, titulo:txts?txts.title:'', escenas:st.basket.map(b=>b.item.name).join(' > '), portada:cb?cb.item.name:'', notas:notes.join(' | ')});
      li.textContent = nn+' ✓ '+slug+' · '+(t.name||t.id||'')+' · '+audio+(notes.length?' · '+notes.length+' plantillas descartadas (ver informe)':'');
      if(opts.drive){ try{ await dUpload(st.out, slug+'.mp4', '08_SHORTS_LISTOS'); }catch(e){ li.textContent += ' · Drive: '+e.message; } }
    }catch(e){ li.textContent = nn+' ✗ '+j.label+(j.skin?' · '+j.skin:'')+': '+e.message; rows.push({n:nn, archivo:'', idioma:j.lang, tematica:j.label, skin:j.skin||'', plantilla:'', audio:'', duracion:0, gancho:'', titulo:'', notas:'ERROR: '+e.message}); }
  }
  const csv = ['n;archivo;idioma;tematica;skin;plantilla;audio;gancho;titulo;escenas;notas'].concat(rows.map(r=>[r.n,r.archivo,r.idioma,r.tematica,r.skin,r.plantilla,r.audio,r.gancho,r.titulo,r.escenas||'',r.notas].map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(';'))).join('\n');
  files.push({path:P+'05_INFORME_DE_GENERACION/INDICE.csv', data:'\ufeff'+csv});
  files.push({path:P+'05_INFORME_DE_GENERACION/informe.json', data:JSON.stringify({version:APP_VERSION, fecha:new Date().toISOString(), opciones:opts, trabajos:rows}, null, 2)});
  st.v594Job = null;
  st.v594Files = files; log('Empaquetando ZIP…'); const zip = await v594Zip(files);
  st.v594Zip = zip; st.v594Rows = rows; $('v594Dl').hidden = false;
  log('✓ Terminado: '+rows.filter(r=>r.archivo).length+' de '+jobs.length+' Shorts. Pulsa «Descargar lote (ZIP)».');
  return {zip, rows};
}
function v594Opts(){
  const v = id => $(id).value; let count = v('v594Count')==='custom' ? +v('v594Custom') : +v('v594Count');
  const themes = [...document.querySelectorAll('.v594Theme:checked')].map(x=>x.value);
  save('v594Promo', {on:$('v594PromoOn').checked, pos:v('v594PromoPos'), when:v('v594PromoWhen'), dur:+v('v594PromoDur')||3, every:+v('v594PromoEvery')||8});
  return {count, lang:v('v594Lang'), themes:$('v594ThemeAuto').checked ? [] : themes, maxDur: v('v594Dur')==='corta' ? 10 : v('v594Dur')==='media' ? 18 : 0,
    audio:v('v594Audio'), covers:$('v594Covers').checked, texts:$('v594Texts').checked, drive:$('v594Drive').checked, recursos:v('v594Res')};
}
(function(){
  if(!$('v594Go')) return;
  const P = v594Promo(); $('v594PromoOn').checked = P.on; $('v594PromoPos').value = P.pos; $('v594PromoWhen').value = P.when; $('v594PromoDur').value = P.dur; $('v594PromoEvery').value = P.every;
  $('v594Themes').innerHTML = V594_FAMILIES.map(f=>'<label class="chk"><input type="checkbox" class="v594Theme" value="'+f.id+'" checked> '+esc(f.label)+'</label>').join('');
  $('v594Count').addEventListener('change', () => { $('v594Custom').hidden = $('v594Count').value!=='custom'; });
  $('v594ThemeAuto').addEventListener('change', () => { $('v594Themes').hidden = $('v594ThemeAuto').checked; });
  $('v594Go').addEventListener('click', async () => { const b = $('v594Go'); b.disabled = true;
    try{ if(!st.lib.length || st.lib.some(x=>x.src==='drive') && !st.token) await loadDrive(); await v594Run(v594Opts()); }
    catch(e){ toast(e.message, 7000); } finally{ b.disabled = false; } });
  $('v594Plan').addEventListener('click', () => { try{ const j = v594Plan(v594Opts()); $('v594Log').innerHTML = '<li>Plan ('+j.length+'): '+esc(j.map(x=>x.label+(x.skin?' ('+x.skin+')':'')+' ['+x.lang+']').join(' · '))+'</li>'; }catch(e){ toast(e.message); } });
  $('v594Dl').addEventListener('click', () => { if(st.v594Zip) download(st.v594Zip, 'PREMIAZO_PRODUCCION_'+today()+'.zip'); });
})();

// ====================== PREMIAZO v5.9.4 · ANALIZADOR DE VÍDEOS LARGOS ======================
// 1) Muestrea 2 fotogramas/s (miniaturas), detecta cortes, descarta negro, pantallas estáticas de carga y duplicados.
// 2) Clasifica cada fragmento: con IA (OpenAI, solo fotogramas seleccionados en miniatura) o, sin clave, con reglas visuales (marcado como «dudoso»).
// 3) Recorta los fragmentos elegidos a MP4 1080×1920 sin audio, con nombre y carpeta de la biblioteca, y los añade a la biblioteca.
const V594_ACAT = {
  skin_taquilla:{label:'Skin en taquilla / tienda', folder:'02_SKINS/Cuando_sale_inicio_y_final', name:'taquilla'},
  skin_gameplay:{label:'Gameplay con la skin', folder:'02_SKINS/Gameplay_con_la_skin', name:'gameplay'},
  recompensa:{label:'Pantalla de recompensa', folder:'02_SKINS/Recompensa_completa', name:'recompensa'},
  emote:{label:'Emote / baile', folder:'02_SKINS/Gameplay_con_la_skin', name:'emote'},
  busqueda_mapa:{label:'Búsqueda de mapa', folder:'13_REFERENCIAS_REPLICA/AUTO', name:'busqueda_mapa'},
  perfil_creador:{label:'Perfil de creador', folder:'13_REFERENCIAS_REPLICA/AUTO', name:'perfil_creador'},
  isla_recorrido:{label:'Entrada / recorrido por una isla', folder:'12_GAMEPLAY_OTRAS_ISLAS/AUTO', name:'recorrido'},
  regalo:{label:'Regalo', folder:'12_GAMEPLAY_OTRAS_ISLAS/AUTO', name:'regalo'},
  sala_secreta:{label:'Sala secreta', folder:'12_GAMEPLAY_OTRAS_ISLAS/AUTO', name:'sala_secreta'},
  maquina:{label:'Máquina / interacción', folder:'12_GAMEPLAY_OTRAS_ISLAS/AUTO', name:'maquina'},
  token:{label:'Token', folder:'01_TOKEN/Recursos_externos', name:'token'},
  br_gameplay:{label:'Gameplay Battle Royale', folder:'11_GAMEPLAY_BR/Eventos', name:'gameplay'},
  gracioso:{label:'Momento gracioso', folder:'11_GAMEPLAY_BR/Eventos', name:'momento_gracioso'},
  reaccion:{label:'Reacción (cámara)', folder:'03_REACCIONES/Videos', name:'reaccion'},
  gameplay:{label:'Gameplay (sin clasificar)', folder:'10_CLIPS_IMPORTADOS/REVISAR', name:'gameplay'},
};
V594_ACAT.gameplay.doubtful = true;
const V594A = {items:[], frags:[]};
async function v594EnsurePath(path){ // crea solo las subcarpetas que falten bajo la raíz de la biblioteca (nunca borra ni sobrescribe)
  if(st.folderIds[path]) return st.folderIds[path];
  let parent = st.folderIds[''] || await dFindFolder(S.root); if(!parent) throw new Error('No encuentro la carpeta '+S.root+' en tu Drive.');
  for(const seg of path.split('/')) parent = await dEnsureFolder(seg, parent);
  st.folderIds[path] = parent; return parent;
}
function v594Thumb(v, w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h); return c; }
function v594Hash(c){ const g = document.createElement('canvas'); g.width = 9; g.height = 8; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 9, 8);
  const d = x.getImageData(0,0,9,8).data, l = i => d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11; let bits = '';
  for(let y=0;y<8;y++) for(let k=0;k<8;k++) bits += l(y*9+k) > l(y*9+k+1) ? '1' : '0'; return bits; }
const v594Ham = (a,b) => { let n=0; for(let i=0;i<a.length;i++) if(a[i]!==b[i]) n++; return n; };
async function v594Scan(file, onProgress){
  const url = URL.createObjectURL(file), v = await loadVideo(url), dur = v.duration, step = 0.5, samples = [];
  for(let t=0.05; t<dur-0.05; t+=step){
    await seek(v, t); const c = v594Thumb(v, 64, 36), d = c.getContext('2d').getImageData(0,0,64,36).data;
    let s=0, s2=0; for(let i=0;i<d.length;i+=4){ const l = d[i]*0.3+d[i+1]*0.59+d[i+2]*0.11; s+=l; s2+=l*l; }
    const n = d.length/4, mean = s/n, sd = Math.sqrt(Math.max(0, s2/n-mean*mean));
    samples.push({t, d:new Uint8ClampedArray(d), mean, sd}); if(onProgress) onProgress(t/dur);
  }
  const diff = (a,b) => { let s=0; for(let i=0;i<a.d.length;i+=16) s += Math.abs(a.d[i]-b.d[i]); return s/(a.d.length/16); };
  for(let i=1;i<samples.length;i++) samples[i].diff = diff(samples[i-1], samples[i]);
  // Cortes: salto fuerte de imagen. Tramos largos se dividen en ventanas de ≤6 s.
  const cuts = [0]; for(let i=1;i<samples.length;i++) if(samples[i].diff > 38) cuts.push(samples[i].t - step/2); cuts.push(dur);
  const frags = [];
  for(let k=0;k<cuts.length-1;k++){
    let a = cuts[k], b = cuts[k+1];
    while(b - a > 1.4){ const e = Math.min(b, a + 6); frags.push({a, b:e}); a = e; if(b - a < 1.4) break; }
  }
  const out = [];
  for(const f of frags){
    const ss = samples.filter(x => x.t >= f.a && x.t <= f.b); if(!ss.length) continue;
    const mean = ss.reduce((p,x)=>p+x.mean,0)/ss.length, sd = ss.reduce((p,x)=>p+x.sd,0)/ss.length, motion = ss.slice(1).reduce((p,x)=>p+(x.diff||0),0)/Math.max(1,ss.length-1);
    const mid = (f.a+f.b)/2; await seek(v, mid); const thumb = v594Thumb(v, v.videoWidth>v.videoHeight?320:180, v.videoWidth>v.videoHeight?180:320);
    const fr = {file, url, src:file.name, a:+f.a.toFixed(2), b:+f.b.toFixed(2), mean, sd, motion, thumb, hash:v594Hash(thumb), vw:v.videoWidth, vh:v.videoHeight};
    fr.discard = mean < 14 ? 'negro' : (sd < 10 && motion < 2.5) ? 'pantalla estática / carga' : motion < 1.2 ? 'sin movimiento' : '';
    out.push(fr);
  }
  v.pause();
  return out;
}
function v594Heuristic(fr){
  // Sin IA no se puede saber qué skin o isla aparece: la clasificación es orientativa y queda como dudosa.
  if(fr.vw < fr.vh) return {cat:'gameplay', skin:'', conf:'dudosa', why:'vertical, sin IA'};
  return {cat: fr.motion > 9 ? 'br_gameplay' : 'gameplay', skin:'', conf:'dudosa', why:'reglas visuales (sin IA)'};
}
async function v594Classify(frs, useAI, knownSkins){
  if(!useAI || !S.oa){ frs.forEach(f => Object.assign(f, v594Heuristic(f))); return 'reglas'; }
  const cats = Object.keys(V594_ACAT).join(', ');
  for(let i=0;i<frs.length;i+=8){
    const batch = frs.slice(i, i+8), content = [{type:'text', text:
      'Eres un clasificador de clips de Fortnite para una biblioteca de YouTube Shorts. Para cada imagen (en orden) devuelve SOLO JSON: '+
      '{"items":[{"n":1,"categoria":"<una de: '+cats+'>","skin":"<nombre de la skin protagonista en MAYÚSCULAS_CON_GUIONES o vacío>","confianza":"alta|media|baja","isla":"<lucky|otra|br|menu|desconocida>","uso":"<frase corta>"}]}. '+
      'No inventes nombres: si no estás seguro de la skin deja "". Skins conocidas: '+knownSkins.slice(0,60).join(', ')}];
    batch.forEach((f,k) => content.push({type:'text', text:'Imagen '+(k+1)}, {type:'image_url', image_url:{url:f.thumb.toDataURL('image/jpeg', 0.7), detail:'low'}}));
    try{
      const r = await oaFetch('/chat/completions', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({model:S.oaVision||'gpt-4o-mini', response_format:{type:'json_object'}, messages:[{role:'user', content}]})});
      const j = JSON.parse((await r.json()).choices[0].message.content || '{}');
      (j.items||[]).forEach(it => { const f = batch[(+it.n||0)-1]; if(!f) return;
        f.cat = V594_ACAT[it.categoria] ? it.categoria : 'gameplay'; f.skin = v5Normalize(it.skin||''); f.island = it.isla||'';
        f.conf = it.confianza==='alta' ? 'confirmada' : 'dudosa'; f.why = 'IA: '+(it.uso||''); });
    }catch(e){ batch.forEach(f => Object.assign(f, v594Heuristic(f), {why:'IA no disponible: '+e.message.slice(0,80)})); }
  }
  frs.forEach(f => { if(!f.cat) Object.assign(f, v594Heuristic(f)); });
  return 'ia';
}
function v594DedupeAgainstLibrary(frs){
  // Duplicados dentro del análisis (mismo plano repetido) y frente a miniaturas de clips ya recortados en esta sesión.
  const keep = [];
  for(const f of frs){ if(f.discard) continue; const dup = keep.find(k => v594Ham(k.hash, f.hash) <= 4); if(dup){ f.discard = 'duplicado de '+dup.src+' '+dup.a+'s'; continue; }
    const libDup = (V594A.libHashes||[]).find(h => v594Ham(h, f.hash) <= 4); if(libDup){ f.discard = 'ya está en la biblioteca'; continue; } keep.push(f); }
}
function v594RenderTable(){
  const frs = V594A.frags;
  $('v594ATable').innerHTML = frs.length ? '<table class="v59-table"><thead><tr><th></th><th>Fragmento</th><th>Tiempo</th><th>Clasificación</th><th>Skin</th><th>Estado</th></tr></thead><tbody>'+
    frs.map((f,i) => '<tr data-fi="'+i+'"><td><input type="checkbox" data-fk="keep"'+(f.keep?' checked':'')+(f.discard?' disabled':'')+'></td><td><img src="'+f.thumb.toDataURL('image/jpeg',0.6)+'" style="height:64px;border-radius:6px"></td>'+
      '<td>'+esc(f.src)+'<br>'+f.a.toFixed(1)+'–'+f.b.toFixed(1)+' s</td><td><select data-fk="cat">'+Object.entries(V594_ACAT).map(([k,c])=>'<option value="'+k+'"'+(f.cat===k?' selected':'')+'>'+esc(c.label)+'</option>').join('')+'</select><br><small>'+esc(f.why||'')+'</small></td>'+
      '<td><input data-fk="skin" value="'+esc(f.skin||'')+'" placeholder="SKIN"></td><td>'+(f.discard?'<span class="v59-tag cad">'+esc(f.discard)+'</span>':'<span class="v59-tag '+(f.conf==='confirmada'?'act':'')+'">'+(f.conf||'')+'</span>')+'</td></tr>').join('')+'</tbody></table>' : '';
}
async function v594ExportFrag(f, nn){
  const enc = await pickEncoder('no-preference') || await pickEncoder('prefer-software'); if(!enc) throw new Error('Este navegador no permite exportar MP4 (WebCodecs).');
  const v = await loadVideo(f.url), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const muxer = new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(), video:{codec:'avc', width:W, height:H, frameRate:FPS}, fastStart:'in-memory', firstTimestampBehavior:'offset'});
  let err = null; const venc = new VideoEncoder({output:(ch,m)=>muxer.addVideoChunk(ch,m), error:e=>err=e}); venc.configure(enc.vcfg);
  const nF = Math.round((f.b-f.a)*FPS), vw = v.videoWidth, vh = v.videoHeight;
  for(let i=0;i<nF;i++){
    await seek(v, f.a + i/FPS);
    // 9:16 a pantalla completa centrado (en horizontales, recorte central; se puede afinar después con Máscaras y encuadre).
    const sc = Math.max(W/vw, H/vh), sw = W/sc, sh = H/sc; g.drawImage(v, (vw-sw)/2, (vh-sh)/2, sw, sh, 0, 0, W, H);
    const vf = new VideoFrame(c, {timestamp:Math.round(i*1e6/FPS), duration:Math.round(1e6/FPS)}); venc.encode(vf, {keyFrame:i%60===0}); vf.close();
    if(venc.encodeQueueSize > 6) await new Promise(r=>setTimeout(r,8));
  }
  await venc.flush(); venc.close(); if(err) throw err; muxer.finalize(); v.pause();
  const C = V594_ACAT[f.cat]||V594_ACAT.gameplay, doubtful = f.conf!=='confirmada';
  const subj = v5Normalize(f.skin||'') || (f.cat==='br_gameplay'||f.cat==='gracioso' ? 'BR' : f.cat==='token' ? 'TOKEN' : /recorrido|regalo|sala|maquina/.test(f.cat) ? 'OTRA_ISLA' : f.cat==='busqueda_mapa'||f.cat==='perfil_creador' ? 'REF' : f.cat==='reaccion' ? 'REACCION__'+(v5Normalize(f.skin||'')||'SKIN') : 'CLIP');
  const base = v594Slug(f.src.replace(/\.[^.]+$/,'')).slice(0,24);
  const name = subj+'__'+C.name+'__AUTO_'+base+'_'+String(nn).padStart(2,'0')+'__V916.mp4';
  const folder = doubtful ? '10_CLIPS_IMPORTADOS/REVISAR' : C.folder;
  return {blob:new Blob([muxer.target.buffer], {type:'video/mp4'}), name, folder};
}
(function(){
  if(!$('v594AGo')) return;
  $('v594AGo').addEventListener('click', async () => {
    const files = [...($('v594AFiles').files||[])]; if(!files.length) return toast('Elige uno o varios vídeos.');
    const b = $('v594AGo'); b.disabled = true; V594A.frags = [];
    try{
      for(const [k,f] of files.entries()){ const frs = await v594Scan(f, p => $('v594AStatus').textContent = 'Analizando '+(k+1)+'/'+files.length+' · '+f.name+' · '+Math.round(p*100)+'%'); V594A.frags.push(...frs); }
      v594DedupeAgainstLibrary(V594A.frags);
      const live = V594A.frags.filter(f=>!f.discard);
      $('v594AStatus').textContent = 'Clasificando '+live.length+' fragmentos…';
      const mode = await v594Classify(live, $('v594AAI').checked, v594Skins());
      live.forEach(f => f.keep = f.motion > 3);
      v594RenderTable();
      $('v594AStatus').textContent = '✓ '+V594A.frags.length+' fragmentos · '+live.length+' útiles · '+(V594A.frags.length-live.length)+' descartados (negro, carga, sin movimiento o duplicados) · clasificación: '+(mode==='ia'?'IA sobre miniaturas':'reglas visuales, revisa las categorías');
      $('v594AExport').hidden = false;
    }catch(e){ $('v594AStatus').textContent = 'Error: '+e.message; } finally{ b.disabled = false; }
  });
  $('v594ATable').addEventListener('input', e => { const tr = e.target.closest('[data-fi]'); if(!tr) return; const f = V594A.frags[+tr.dataset.fi], k = e.target.dataset.fk;
    if(k==='keep') f.keep = e.target.checked; else if(k==='cat'){ f.cat = e.target.value; f.conf = 'confirmada'; f.why = 'manual'; } else if(k==='skin'){ f.skin = e.target.value; f.conf = 'confirmada'; } });
  $('v594AExport').addEventListener('click', async () => {
    const sel = V594A.frags.filter(f=>f.keep && !f.discard); if(!sel.length) return toast('Marca algún fragmento.');
    const b = $('v594AExport'); b.disabled = true; V594A.items = [];
    try{ for(const [i,f] of sel.entries()){ $('v594AStatus').textContent = 'Recortando '+(i+1)+'/'+sel.length+'…';
        const r = await v594ExportFrag(f, i+1); const it = {id:'auto_'+Date.now()+'_'+i, name:r.name, folder:r.folder, size:r.blob.size, src:'local', file:new File([r.blob], r.name, {type:'video/mp4'}), created:Date.now()};
        st.lib.push(it); V594A.items.push(it); (V594A.libHashes = V594A.libHashes||[]).push(f.hash); }
      renderLib(); $('v594ADrive').hidden = false;
      $('v594AStatus').textContent = '✓ '+V594A.items.length+' clips añadidos a la biblioteca de esta sesión (los dudosos van a 10_CLIPS_IMPORTADOS/REVISAR). Ya se pueden usar en la producción.';
    }catch(e){ $('v594AStatus').textContent = 'Error al recortar: '+e.message; } finally{ b.disabled = false; }
  });
  $('v594ADrive').addEventListener('click', async () => {
    if(!V594A.items.length) return; const b = $('v594ADrive'); b.disabled = true; let ok = 0;
    try{ for(const it of V594A.items){ $('v594AStatus').textContent = 'Subiendo '+it.name+'…'; await dUploadTo(it.file, it.name, await v594EnsurePath(it.folder)); ok++; }
      $('v594AStatus').textContent = '✓ '+ok+' clips guardados en sus carpetas de Drive.'; }
    catch(e){ $('v594AStatus').textContent = 'Drive: '+e.message+' ('+ok+' subidos)'; } finally{ b.disabled = false; }
  });
})();

// ====================== PREMIAZO v5.9.5 · RÉPLICA AUTOMÁTICA PARA LUCKY 1V1 ======================
// La estructura de los Shorts de LMPLAY (V7–V11) se monta con NUESTRO buscador, la portada de Lucky 1V1 y el código 2678-6238-9804.
// La voz original se corta antes de «podrás desbloquear tu skin gratis» y se silencia «L M»; en su lugar suena música de la biblioteca.
// v5.9.5.2: historial de canciones en localStorage → sin repetir la misma pista en Shorts seguidos, aunque se cierre la app.
function v595MusicPool(){ return st.lib.filter(x => isAudio(x.name) && /^06_MUSICA_Y_SONIDOS/i.test(x.folder||'') && !/RECOMPENSA_VIRAL/i.test(x.folder||'') && !/^AUDIO__|VOZ__|voz_|voice/i.test(x.name)); }
function v595MusicPick(cands){
  const arr = (cands||[]).slice().sort((a,b)=>a.name.localeCompare(b.name)); if(!arr.length) return null;
  const H = load('v595MusicHist', []), last = H[H.length-1], age = n => { const i = H.lastIndexOf(n); return i<0 ? -1 : i; };
  const pick = arr.filter(x => x.name!==last || arr.length===1).sort((a,b)=>age(a.name)-age(b.name))[0];
  H.push(pick.name); save('v595MusicHist', H.slice(-30)); return pick;
}
function v595PickMusic(){ return v595MusicPick(v595MusicPool()); }
function v595Txt(c, t, x, y, size, fill, maxW, align){
  c.font = size+'px "Luckiest Guy", Impact, sans-serif'; let s = size; while(c.measureText(t).width > maxW && s > 20){ s -= 2; c.font = s+'px "Luckiest Guy", Impact, sans-serif'; }
  c.textAlign = align||'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(6, s*0.17); c.strokeStyle = '#000'; c.strokeText(t, x, y); c.fillStyle = fill; c.fillText(t, x, y); return c.measureText(t).width;
}
// Cartel PREMIAZO compacto (el de los Shorts del canal, a menor tamaño): «<SKIN> YA ESTÁ AQUÍ» + código.
function v595BannerCfg(){ return Object.assign({on:false, text:'{SKIN} YA ESTÁ AQUÍ', pos:'arriba', code:true}, load('v595Banner', {})); }
function v595DrawBanner(){
  const B = v595BannerCfg(); if(!B.on) return;
  const c = cxRef.c, es = $('lang').value==='es', name = v592ShortName($('skin').value, es?'es':'en').toUpperCase();
  const l1 = (B.text||'').replace(/\{SKIN\}/gi, name||'LUCKY 1V1').replace(/\{CODIGO\}/gi, S.code).replace(/\s+/g,' ').trim().toUpperCase(), l2 = B.code ? S.code : '';
  if(!l1 && !l2) return;
  const y0 = st.v595Split ? 520 : B.pos==='centro' ? 740 : B.pos==='abajo' ? 1300 : 44;
  c.save(); c.font = '50px "Luckiest Guy", Impact, sans-serif'; const w1 = Math.min(860, c.measureText(l1).width); c.font = '46px "Luckiest Guy", Impact, sans-serif';
  const bw = Math.max(w1, l2 ? c.measureText(l2).width : 0) + 70, bh = l1 && l2 ? 128 : 76, x0 = (W - bw)/2;
  c.fillStyle = 'rgba(8,10,28,.74)'; c.beginPath(); c.roundRect(x0, y0, bw, bh, 22); c.fill(); c.lineWidth = 4; c.strokeStyle = '#ffd400'; c.stroke();
  c.fillStyle = '#ffd400'; c.beginPath(); c.roundRect(x0+26, y0-16, 150, 32, 16); c.fill();
  c.font = '20px "Luckiest Guy", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#111'; c.fillText('PREMIAZO', x0+101, y0+1);
  if(l1 && l2){ v595Txt(c, l1, W/2, y0+44, 50, '#ffffff', 900); v595Txt(c, l2, W/2, y0+96, 46, '#ffd400', 900); }
  else v595Txt(c, l1 || l2, W/2, y0+40, 50, l1 ? '#ffffff' : '#ffd400', 900);
  c.restore();
}
// Cierre: la skin (o el mapa) de fondo, LUCKY 1V1 + código y «¡SUSCRÍBETE Y SÍGUEME!».
function v595DrawEnd(u){
  const c = cxRef.c, es = $('lang').value==='es', k = Math.min(1, u/0.18), sp = st.v595Split, y = sp ? 860 : 760;
  c.save(); c.fillStyle = 'rgba(0,0,0,'+(0.38*k)+')'; c.fillRect(0, 0, W, H);
  c.globalAlpha = k; v595Txt(c, 'LUCKY 1V1', W/2, y, 96, '#ffffff', 980); v595Txt(c, S.code, W/2, y+120, Math.round(104*(0.85+0.15*k)), '#ffd400', 1000);
  const a = es ? '¡SUSCRÍBETE Y ' : 'SUBSCRIBE & ', b = es ? 'SÍGUEME!' : 'FOLLOW!'; c.font = '70px "Luckiest Guy", Impact, sans-serif';
  const wa = c.measureText(a).width, wb = c.measureText(b).width, x0 = W/2 - (wa+wb)/2, yy = sp ? 1330 : 1600;
  v595Txt(c, a, x0, yy, 70, '#ffffff', 2000, 'left'); v595Txt(c, b, x0+wa, yy, 70, '#ffd400', 2000, 'left'); c.restore();
}
// Reacción de un streamer a esa skin (si existe en la biblioteca): se monta arriba, en pantalla dividida, sin su voz.
function v595ReactItem(skin){ const k = v5Normalize(skin||''); if(!k) return null;
  return st.lib.find(x => isVideo(x.name) && /^REACCION__/i.test(x.name) && v5Normalize(x.name.split('__')[1]||'')===k) || null; }
async function v595ComposeReaction(item){
  st.v59LastShort = {blob:st.out, name:st.outName, skin:$('skin').value, cat:$('cat').value};
  $('v59ReactBase').value = 'last'; v59ReactRefresh(); $('v59ReactSrc').value = item.id;
  if($('v59ReactSrc').value!==item.id) throw new Error('No encuentro la reacción '+item.name);
  const old = {lay:$('v59ReactLayout').value, max:$('v59ReactMax').value, vol:$('v59ReactVol').value};
  $('v59ReactLayout').value = 'split'; $('v59ReactMax').value = '60'; $('v59ReactVol').value = '0';
  try{ await v59ReactCompose(); } finally { $('v59ReactLayout').value = old.lay; $('v59ReactMax').value = old.max; $('v59ReactVol').value = old.vol; }
  st.out = V59.react.out; st.outName = st.outName.replace(/\.mp4$/i,'')+'_REACCION.mp4';
}
// Prepara y renderiza una réplica Lucky 1V1 de la skin indicada (usa todo el motor de plantillas, audio y encuadre).
async function v595RenderReplica(skin, opts){
  opts = opts || {};
  $('lang').value = opts.lang || 'es'; $('v55AudioMode').value = 'viral'; $('cat').value = 'FREE_SKIN'; $('skin').value = skin; $('v59IslandMode').value = 'auto';
  const react = opts.react!==false ? v595ReactItem(skin) : null; st.v595Split = !!react;
  try{
    v592PrepareReplica('FREE_SKIN', skin); await v595ApplyAudio(skin);
    await render(); if(!st.out) throw new Error($('renderProg').textContent || 'render sin resultado');
    if(react) await v595ComposeReaction(react);
  } finally { st.v595Split = false; }
  return {blob:st.out, name:st.outName, template:st.v53TemplateId, react:react?react.name:''};
}
// ---- Desde una referencia: detectar la skin (nombre del archivo o parecido visual con la taquilla de la biblioteca) y aprovechar su plano de la skin ----
V59.v595 = {desc:{}};
// Descriptor de color de la franja central (donde está la skin en la taquilla), tolerante a pequeños recortes y zooms.
function v595Desc(v, rg){ rg = rg || [0.27, 0.46]; const c = document.createElement('canvas'); c.width = 12; c.height = 8; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const vw = v.videoWidth, vh = v.videoHeight; g.drawImage(v, vw*0.08, vh*rg[0], vw*0.84, vh*rg[1], 0, 0, 12, 8); return Array.from(g.getImageData(0,0,12,8).data).filter((x,i)=>i%4!==3); }
const v595Dist = (a,b) => { let s=0; for(let i=0;i<a.length;i++) s += Math.abs(a[i]-b[i]); return s/a.length; };
async function v595DescAt(v, times, rg){ const out = []; for(const t of times){ await seek(v, Math.min(t, Math.max(0,(v.duration||1)-0.05))); out.push(v595Desc(v, rg)); } return out; }
async function v595LibSkinDescs(){
  const items = st.lib.filter(x => isVideo(x.name) && /^02_SKINS\//i.test(x.folder||'') && /taquilla|tienda|lobby/i.test(x.name));
  for(const it of items){ if(V59.v595.desc[it.id]) continue;
    try{ const b = (await dBlob(it)).blob, u = URL.createObjectURL(b), v = await loadVideo(u); V59.v595.desc[it.id] = {skin:skinOf(it.name), d:await v595DescAt(v, [0.2, 0.8])}; v.pause(); URL.revokeObjectURL(u); }catch(e){} }
  return Object.values(V59.v595.desc);
}
async function v595VisualSkin(file){
  const u = URL.createObjectURL(file), v = await loadVideo(u), dv = v.duration||10;
  const S0 = await v595DescAt(v, [0.3, 0.8, 1.3]), S1 = await v595DescAt(v, [dv-1.4, dv-0.8, dv-0.3]), S2 = await v595DescAt(v, [0.3, 0.8, 1.3, dv-0.8], [0.58, 0.34]);   // S2: pantalla dividida (reacción arriba, skin abajo) v.pause(); URL.revokeObjectURL(u);
  const L = await v595LibSkinDescs();
  // Primero el arranque (la skin protagonista); el final solo si el arranque no es concluyente (algunas referencias cierran con otra skin).
  for(const [pi, R] of [S0, S1, S2].entries()){ const best = {}, lim = pi===2 ? 45 : 30;
    for(const x of L) for(const a of x.d) for(const r of R){ const d = v595Dist(a, r); if(!(x.skin in best) || d < best[x.skin]) best[x.skin] = d; }
    const ranked = Object.entries(best).sort((a,b)=>a[1]-b[1]); V59.v595.lastRank = ranked.slice(0,4);
    if(ranked.length && ranked[0][1] < lim && (ranked.length < 2 || ranked[0][1] < ranked[1][1]*0.8)) return {skin:ranked[0][0], d:ranked[0][1], split:pi===2}; }
  return null;
}
function v595SkinFromName(name){
  const n = v5Normalize(String(name||'').replace(/\.[^.]+$/,'')), known = [...new Set([...v594Skins(), ...Object.keys(v592D().short_names||{}), ...(v592D().skins_lmplay||[])])].sort((a,b)=>b.length-a.length);
  return known.find(k => k && n.includes(k)) || '';
}
async function v595DetectSkin(file, frags){
  let d0split = false, skin = v595SkinFromName(file.name), how = skin ? 'nombre del archivo' : '';
  const first = frags.find(f => !f.discard && f.a < 1.5);
  if(!skin){ const m = await v595VisualSkin(file); if(m){ skin = m.skin; how = 'parecido con la taquilla de '+m.skin+' en la biblioteca'; d0split = !!m.split; } }
  if(!skin && first && S.oa){ try{ await v594Classify([first], true, v594Skins()); if(first.skin){ skin = first.skin; how = 'IA (miniatura)'; } }catch(e){} }
  if(!skin && $('v595Skin').value.trim()){ skin = v5Normalize($('v595Skin').value); how = 'escrita a mano'; }
  return {skin, how, first, split:d0split};
}
async function v595FromReference(file, log){
  log('Analizando '+file.name+'…');
  const frags = await v594Scan(file); v594DedupeAgainstLibrary(frags);
  const d = await v595DetectSkin(file, frags);
  if(!d.skin) throw new Error(file.name+': no reconozco la skin. Escríbela en «Skin» y vuelve a pulsar.');
  log(file.name+': skin '+d.skin+' ('+d.how+').');
  await v595HarvestRef(file, frags, d.skin, d.split, log);   // plano de la skin (si es nueva) + gameplay de apoyo de la referencia
  const langs = $('v595Lang') ? ($('v595Lang').value==='ambos' ? ['es','en'] : [$('v595Lang').value]) : ['es'], outs = [];
  for(const lg of langs){ const r = await v595RenderReplica(d.skin, {lang:lg}); outs.push(Object.assign({}, r, {skin:d.skin, how:d.how, lang:lg, audio:v595AudioMode(), music:($('libMusic').selectedOptions[0]||{}).textContent||''})); }
  return outs;
}
(function(){
  if(!$('v595Go')) return;
  const out = [];
  $('v595Go').addEventListener('click', async () => {
    const b = $('v595Go'); b.disabled = true; $('v595Log').innerHTML = ''; out.length = 0;
    const log = m => { const li = document.createElement('li'); li.textContent = m; $('v595Log').appendChild(li); return li; };
    try{
      if(!st.lib.length || st.lib.some(x=>x.src==='drive') && !st.token) await loadDrive();
      const refs = $('v595All').checked ? st.v58References.map(r=>r.file) : [v58Current() && v58Current().file].filter(Boolean);
      if(!refs.length) throw new Error('Sube primero una o varias referencias (arriba).');
      for(const f of refs){ try{ const rs = await v595FromReference(f, log); for(const r of rs){ out.push(r);
          const li = log('✓ '+r.name+' · '+r.template+' · '+r.lang.toUpperCase()+' · audio: '+r.audio+(r.music?' ('+r.music+')':'')+(r.react?' · reacción: '+r.react:'')+' '); const a = document.createElement('a'); a.href = URL.createObjectURL(r.blob); a.download = r.name; a.textContent = '⬇ Descargar'; li.appendChild(a); } }
        catch(e){ log('✗ '+f.name+': '+e.message); } }
      V59.v595.out = out.slice();
      if(out.length > 1){ const zip = await v594Zip(out.map(r=>({path:'PREMIAZO_REPLICAS_LUCKY/'+r.name, data:r.blob}))); const li = log('Todas en un ZIP: '); const a = document.createElement('a'); a.href = URL.createObjectURL(zip); a.download = 'PREMIAZO_REPLICAS_LUCKY_'+today()+'.zip'; a.textContent = '⬇ ZIP'; li.appendChild(a); }
    }catch(e){ log('✗ '+e.message); } finally{ b.disabled = false; }
  });
})();
// ---- Flujo completo: subir vídeos → analizar → añadir a la biblioteca → generar el lote ----
(function(){
  if(!$('v595Auto')) return;
  $('v595Auto').addEventListener('click', async () => {
    const files = [...($('v594AFiles').files||[])]; if(!files.length) return toast('Elige uno o varios vídeos.');
    const b = $('v595Auto'); b.disabled = true;
    try{
      $('v594AGo').click(); await new Promise(r => { const iv = setInterval(() => { if(!$('v594AGo').disabled){ clearInterval(iv); r(); } }, 300); });
      if(V594A.frags.some(f=>f.keep && !f.discard)){ $('v594AExport').click(); await new Promise(r => { const iv = setInterval(() => { if(!$('v594AExport').disabled){ clearInterval(iv); r(); } }, 300); }); }
      $('v594Res').value = 'todos'; v59GoTab('crear'); $('v594Fold').open = true;
      await v594Run(v594Opts());
    }catch(e){ toast(e.message, 7000); } finally{ b.disabled = false; }
  });
})();
// ---- v5.9.5 · ajustes: audio de la réplica, escenas solo de nuestra isla, fragmentos de las referencias y estructuras importadas ----
function v595AudioSetting(){ return st.v595Force || load('v595Audio', 'auto'); }
// AUTOMÁTICO VARIADO: alterna música, narración propia (ElevenLabs, si hay clave) y música + efectos; el turno se guarda en el navegador.
function v595ResolveAudio(){
  let m = v595AudioSetting();
  if(m==='auto'){ const order = ['musica','elevenlabs','efectos'].filter(x => x!=='elevenlabs' || S.el), k = load('v595AutoTurn', 0); m = order[k % order.length]; save('v595AutoTurn', k+1); }
  st.v595Resolved = m; return m;
}
function v595AudioMode(){ const s0 = v595AudioSetting(); return st.v595Resolved || (s0==='auto' ? 'musica' : s0); }
const V595_BATCH_AUDIO = {auto:'auto', music:'musica', short:'elevenlabs', viral_sfx:'efectos', original:'original'};
// Con la voz original («vendrás hacia este regalo…») o con «solo nuestra isla», las escenas narradas usan clips de Lucky 1V1:
// así la voz y los subtítulos no atribuyen a Lucky regalos o salas de otras islas. Con música/efectos se puede usar apoyo de otras islas (rotulado).
function v595LuckyOnly(){ return v59IslandMode()==='lucky' || v595AudioMode()==='original'; }
function v595Effective(t){
  if(!t || !t.lucky_replica || !v595LuckyOnly() || !t.scenes.some(s => s.lucky_alt)) return t;
  if(!t._lucky) t._lucky = Object.assign({}, t, {scenes:t.scenes.map(s => s.lucky_alt ? Object.assign({}, s, s.lucky_alt, {v59:true}) : s)});
  return t._lucky;
}
async function v595ApplyAudio(skin){
  const m = v595AudioMode(); st.v595AudioNote = '';
  if(m==='original') return;
  // Sin voz original: música de la biblioteca, efectos generados o narración propia con ElevenLabs (sin LMPLAY ni promesas).
  st.v592Audio = null; st.v592Replica = false; st.v592Words = null; st.voice = null; st.words = [];
  const mi = v595PickMusic(); $('libMusic').value = mi ? mi.id : ''; $('useSfx').checked = false;
  if(m==='efectos'){ $('v55AudioMode').value = 'viral_sfx'; st.v59Viral = true; st.v55NoNarration = true; return; }
  $('v55AudioMode').value = 'music'; st.v59Viral = false; st.v55NoNarration = true;
  if(m==='elevenlabs'){
    if(!S.el){ st.v595AudioNote = 'Sin clave de ElevenLabs: se usa música.'; return; }
    const es = $('lang').value==='es', n = v592ShortName(skin, es?'es':'en'), code = S.code.split('-').join(' ');
    // Guiones solo de Lucky 1V1 (sin LMPLAY ni promesas), de largo a corto: se usa el que cabe en el Short.
    const scripts = es ? ['¿Has visto a '+n+'? Busca en la lupa el código '+code+', entra en Lucky uno contra uno y dale a favorito. ¡Prueba suerte en la caja fuerte!',
                          '¿Has visto a '+n+'? Busca el código '+code+' y entra en Lucky uno contra uno.', 'Prueba Lucky uno contra uno: código '+code+'.']
                       : ['Have you seen '+n+'? Search the code '+code+', join Lucky one versus one and add it to favorites. Try your luck at the vault!',
                          'Have you seen '+n+'? Search '+code+' and join Lucky one versus one.', 'Try Lucky one versus one: code '+code+'.'];
    const plan0 = v53ValidateAndPlan(), total = plan0 && plan0.total || 10; let r = null, text = '';
    for(const sc of scripts){ text = sc; r = await ttsWithTimestamps(sc, es ? S.voiceEs : S.voiceEn); const end = (r.words.length ? r.words[r.words.length-1].e : 0) + 0.25; if(end + 0.5 <= total) break; }
    // Si aun así no cabe, se alarga el cierre (no se corta la narración).
    const end = (r.words.length ? r.words[r.words.length-1].e : 0) + 0.25, need = end + 0.6 - total;
    if(need > 0 && st.basket.length){ const b = st.basket[st.basket.length-1]; b.dur = Math.round(Math.min(12, (+b.dur||1.8) + need)*100)/100; st.v595AudioNote = 'Cierre alargado '+need.toFixed(1)+' s para que la narración no se corte.'; }
    st.voice = r.blob; st.words = r.words; st.v55NoNarration = false; $('voiceText').value = text; $('v55AudioMode').value = 'short';
  }
}
// Fragmentos útiles de una referencia nueva (además del plano de la skin): gameplay de apoyo de la otra isla y plano final de la skin.
// La interfaz del buscador/perfil del otro creador no se guarda.
async function v595HarvestRef(file, frags, skin, split, log){
  if(split) return 0; const u = URL.createObjectURL(file), v = await loadVideo(u), dur = v.duration||12, vw = v.videoWidth, vh = v.videoHeight; v.pause();
  const hasShot = st.lib.some(x => isVideo(x.name) && /^02_SKINS\//i.test(x.folder||'') && skinOf(x.name)===skin && /taquilla|tienda|lobby/i.test(x.name));
  const libHashes = (V594A.libHashes = V594A.libHashes || []); let n = 0;
  const jobs = [];
  if(!hasShot) jobs.push({a:0.1, b:2.35, cat:'skin_taquilla', skin});
  frags.filter(f => !f.discard && f.a >= dur*0.5 && f.b <= dur-1.9 && f.motion > 3).slice(0, 3).forEach(f => jobs.push({a:f.a, b:Math.min(f.b, f.a+2.5), cat:/regalo|gift/i.test(f.cat||'') ? 'regalo' : 'isla_recorrido', skin:'', hash:f.hash}));
  for(const [k,j] of jobs.entries()){
    if(j.hash && libHashes.some(h => v594Ham(h, j.hash) <= 4)) continue;
    try{ const r = await v594ExportFrag({url:u, src:file.name, a:j.a, b:j.b, cat:j.cat, skin:j.skin, conf:'confirmada', vw, vh}, k+1);
      const nm = j.cat==='skin_taquilla' ? r.name.replace(/__AUTO_/,'__taquilla_ref_') : r.name.replace(/^OTRA_ISLA__/,'OTRA_ISLA_REF__');
      if(st.lib.some(x => x.name===nm)) continue;
      st.lib.push({id:'v595_'+Date.now()+'_'+k, name:nm, folder:j.cat==='skin_taquilla' ? '02_SKINS/Cuando_sale_inicio_y_final' : '12_GAMEPLAY_OTRAS_ISLAS/REFERENCIAS', size:r.blob.size, src:'local', file:new File([r.blob], nm, {type:'video/mp4'}), created:Date.now()});
      if(j.hash) libHashes.push(j.hash); n++; log('Fragmento aprovechado: '+nm); }catch(e){ log('No se pudo recortar un fragmento: '+e.message); } }
  URL.revokeObjectURL(u); return n;
}
// Nuevas estructuras de réplica (JSON con «replica595»: [...]) sin tocar las dos plantillas actuales.
function v595RegisterExtra(list){
  const ok = [], bad = [];
  for(const t of (list||[])){
    if(!t || !t.id || !Array.isArray(t.scenes) || !t.scenes.length || !t.audio){ bad.push((t&&t.id)||'?'); continue; }
    if(t.scenes.some(s => !s.id || !Array.isArray(s.roles) || !s.roles.length || !(+s.duration_s>0))){ bad.push(t.id); continue; }
    Object.assign(t, {replica:true, lucky_replica:true, exact:true, viral:true, v59:true, category:t.category||'skin', claims_obtention:false}); t.scenes.forEach(s => { s.v59 = true; });
    V53_TEMPLATES[t.id] = t; const i = V53_ALL.findIndex(x=>x.id===t.id); if(i>=0) V53_ALL[i] = t; else V53_ALL.push(t); ok.push(t.id);
  }
  return {ok, bad};
}
(function(){
  try{ v595RegisterExtra(load('v595Extra', [])); }catch(e){}
  if(!$('v595Audio')) return;
  const B = v595BannerCfg();
  $('v595Audio').value = v595AudioMode(); $('v595BannerOn').checked = B.on; $('v595BannerText').value = B.text; $('v595BannerPos').value = B.pos; $('v595BannerCode').checked = B.code;
  $('v595Audio').addEventListener('change', e => save('v595Audio', e.target.value));
  const sb = () => save('v595Banner', {on:$('v595BannerOn').checked, text:$('v595BannerText').value, pos:$('v595BannerPos').value, code:$('v595BannerCode').checked});
  ['v595BannerOn','v595BannerText','v595BannerPos','v595BannerCode'].forEach(id => $(id).addEventListener('change', sb));
  $('v595Import').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; if(!f) return;
    try{ const j = JSON.parse(await f.text()), list = j.replica595 || (Array.isArray(j) ? j : [j]); const r = v595RegisterExtra(list);
      const keep = load('v595Extra', []).filter(x => !r.ok.includes(x.id)).concat(list.filter(x => r.ok.includes(x.id))); save('v595Extra', keep);
      v53Populate(); toast('Estructuras añadidas: '+(r.ok.join(', ')||'ninguna')+(r.bad.length?' · no válidas: '+r.bad.join(', '):''), 7000); }
    catch(err){ toast('JSON no válido: '+err.message, 7000); } e.target.value = ''; });
})();

// ====================== PREMIAZO v5.9.6 · RÉPLICA DIRECTA ======================
// Formato aprobado (6-dic): se conserva el vídeo de referencia tal cual (cámara del streamer, skin, gameplay y audio) y SOLO se cambia
// la búsqueda / portada / perfil de la otra isla por nuestro buscador con 2678-6238-9804 y la portada de LUCKY 1V1, y el código fijo
// de la otra isla por el nuestro. También se sacan los clips sueltos de la referencia, portada y textos con el aviso de procedencia.
V59.v596 = {refs:[], audios:[], out:[]};
const v596Esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function v596Lum(d, i){ return 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]; }
// Análisis automático: franja de división (cámara arriba / juego abajo), cortes, tramo del buscador y código fijo de la otra isla.
async function v596Analyze(file){
  const u = URL.createObjectURL(file), v = await loadVideo(u), dur = v.duration, vw = v.videoWidth, vh = v.videoHeight;
  const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently:true});
  // 1) división: fila con un salto horizontal fuerte y estable en varios fotogramas
  c.width = 90; c.height = vh; const acc = new Float32Array(vh);
  for(const k of [0.15, 0.35, 0.55, 0.75, 0.9]){ await seek(v, dur*k); g.drawImage(v, 0, 0, vw, vh, 0, 0, 90, vh); const d = g.getImageData(0, 0, 90, vh).data;
    for(let y=0; y<vh-1; y++){ let s = 0; for(let x=0; x<90; x++){ const i = (y*90+x)*4, j = ((y+1)*90+x)*4; s += Math.abs(v596Lum(d,i)-v596Lum(d,j)); } acc[y] += s/90; } }
  let split = 0, best = 0; const lo = Math.round(vh*0.18), hi = Math.round(vh*0.6), med = [...acc.slice(lo,hi)].sort((a,b)=>a-b)[Math.round((hi-lo)/2)] || 1;
  for(let y=lo; y<hi; y++) if(acc[y] > best){ best = acc[y]; split = y+1; }
  if(best < med*6 || best < 60) split = 0;   // sin pantalla dividida
  // 2) muestreo a 10 fps de la parte de juego: cortes y pantallas del buscador (azul marino de la interfaz de Fortnite)
  c.width = 48; c.height = 64; const y0 = split, hh = vh - split, S = [];
  for(let t=0.05; t<dur-0.05; t+=0.1){ await seek(v, t); g.drawImage(v, 0, y0, vw, hh, 0, 0, 48, 64); const d = g.getImageData(0, 0, 48, 64).data;
    let navy = 0; const px = []; for(let i=0; i<d.length; i+=4){ const r=d[i], gg=d[i+1], b=d[i+2]; px.push(r,gg,b); if(b>r+15 && b>gg+8 && b<150 && v596Lum(d,i)<58) navy++; /* azul marino oscuro de la interfaz, no la taquilla azul */ }
    S.push({t, nf:navy/(48*64), ui:navy/(48*64) > 0.5, px}); }
  const cuts = []; for(let i=1; i<S.length; i++){ let s = 0; const a = S[i-1].px, b = S[i].px; for(let k=0; k<a.length; k++) s += Math.abs(a[k]-b[k]); if(s/a.length > 55) cuts.push(+(S[i].t-0.05).toFixed(2)); }
  // tramo más largo de pantallas de interfaz (huecos de hasta 0,3 s)
  let runs = [], cur = null; for(const s of S){ if(s.ui){ if(cur && s.t - cur[1] <= 0.35) cur[1] = s.t; else { cur = [s.t, s.t]; runs.push(cur); } } }
  const run = runs.sort((a,b) => (b[1]-b[0]) - (a[1]-a[0]))[0];
  let a0 = 0, a1 = 0;
  if(run && run[1]-run[0] >= 0.4){ const t0 = run[0], t1 = run[1];
    const cb = cuts.filter(x => x <= t0+0.05 && x >= t0-0.5).pop(), ca = cuts.find(x => x >= t1 && x <= t1+1.3);
    a0 = cb!=null ? cb : Math.max(0, t0-0.05); a1 = ca!=null ? ca : Math.min(dur, t1+0.15);
    // el plano anterior/siguiente también es menú (inicio de Epic, portada de la isla) si tiene bastante azul marino de interfaz
    const segNav = (x0, x1) => { const f = S.filter(s => s.t > x0+0.05 && s.t < x1-0.05); return f.length ? f.reduce((q,s)=>q+s.nf,0)/f.length : 0; };
    const segMot = (x0, x1) => { const f = S.filter(s => s.t > x0+0.05 && s.t < x1-0.05); let m = 0; for(let i=1; i<f.length; i++){ let q = 0; for(let k=0; k<f[i].px.length; k++) q += Math.abs(f[i].px[k]-f[i-1].px[k]); m += q/f[i].px.length; } return f.length>1 ? m/(f.length-1) : 99; };
    const nb = cuts.find(x => x > a1+0.1); if(nb!=null && nb-a1 <= 1.5 && (segNav(a1, nb) >= 0.3 || (segNav(a1, nb) >= 0.05 && segMot(a1, nb) < 8))) a1 = nb;   /* portada de la isla: casi estática */
    const pb = cuts.filter(x => x < a0-0.1).pop(); if(pb!=null && a0-pb <= 1.5 && segNav(pb, a0) >= 0.3) a0 = pb; }
  // 3) código fijo de la otra isla: texto blanco con borde negro justo debajo de la división
  let code = false;
  if(split){ c.width = 240; c.height = 48; let hits = 0;
    for(const k of [0.1, 0.3, 0.5, 0.7, 0.85]){ await seek(v, dur*k); g.drawImage(v, vw*0.28, split+vh*0.003, vw*0.44, vh*0.036, 0, 0, 240, 48); const d = g.getImageData(0, 0, 240, 48).data;
      let w = 0; for(let y=3; y<45; y++) for(let x=0; x<240; x++){ const i = (y*240+x)*4; if(d[i]>205 && d[i+1]>205 && d[i+2]>205){ const up = ((y-3)*240+x)*4, dn = ((y+3)*240+x)*4; if(v596Lum(d,up)<70 || v596Lum(d,dn)<70) w++; } }
      if(w/(240*48) > 0.02) hits++; }   /* texto blanco con contorno negro (no fondos claros) */
    code = hits >= 2; }
  v.pause(); URL.revokeObjectURL(u);
  return {dur, vw, vh, split, cuts, a0:+a0.toFixed(2), a1:+a1.toFixed(2), code};
}
function v596Arrow(g, x, y){ g.save(); g.fillStyle = '#ff1f1f'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath();
  g.moveTo(x, y+150); g.lineTo(x-55, y+60); g.lineTo(x-20, y+60); g.lineTo(x-20, y-40); g.lineTo(x+20, y-40); g.lineTo(x+20, y+60); g.lineTo(x+55, y+60); g.closePath(); g.fill(); g.stroke(); g.restore(); }
// Codificador común (fotograma a fotograma, como el compositor de reacciones)
async function v596Encode(total, draw, ab, prog){
  const enc = await pickEncoder('no-preference') || await pickEncoder('prefer-software');
  if(!enc) throw new Error('Este navegador no permite exportar MP4 con WebCodecs (usa Chrome o Edge actualizados).');
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const muxer = new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(), video:{codec:'avc', width:W, height:H, frameRate:FPS}, ...(ab ? {audio:{codec:enc.aMux, numberOfChannels:2, sampleRate:SR}} : {}), fastStart:'in-memory', firstTimestampBehavior:'offset'});
  let err = null, n = 0; const venc = new VideoEncoder({output:(ch,m) => { n++; muxer.addVideoChunk(ch,m); }, error:e => err = e}); venc.configure(enc.vcfg);
  const nF = Math.round(total*FPS);
  for(let fi=0; fi<nF; fi++){ const t = fi/FPS; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); await draw(g, t);
    const vf = new VideoFrame(c, {timestamp:Math.round(fi*1e6/FPS), duration:Math.round(1e6/FPS)}); venc.encode(vf, {keyFrame:fi%60===0}); vf.close();
    if(venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 10)); if(prog && fi%15===0) prog(t, total); }
  if(ab){ const aenc = new AudioEncoder({output:(ch,m) => muxer.addAudioChunk(ch,m), error:e => err = e}); aenc.configure(enc.acfg);
    const L0 = ab.getChannelData(0), L1 = ab.numberOfChannels>1 ? ab.getChannelData(1) : L0, step = 4800, len = Math.min(ab.length, Math.ceil(total*SR));
    for(let off=0; off<len; off+=step){ const k = Math.min(step, len-off), d = new Float32Array(k*2); d.set(L0.subarray(off,off+k),0); d.set(L1.subarray(off,off+k),k);
      const ad = new AudioData({format:'f32-planar', sampleRate:SR, numberOfFrames:k, numberOfChannels:2, timestamp:Math.round(off/SR*1e6), data:d}); aenc.encode(ad); ad.close(); }
    await aenc.flush(); aenc.close(); }
  await venc.flush(); venc.close(); if(err) throw new Error('Error al codificar: '+err.message); if(!n) throw new Error('El codificador no devolvió imágenes.');
  muxer.finalize(); return new Blob([muxer.target.buffer], {type:'video/mp4'});
}
async function v596Audio(blob, total){
  if(!blob) return null; const ac = new (window.AudioContext||window.webkitAudioContext)();
  let b = null; try{ b = await ac.decodeAudioData(await blob.arrayBuffer()); }catch(e){} ac.close(); if(!b) return null;
  const oc = new OfflineAudioContext(2, Math.ceil(SR*total), SR), s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start(0); return await oc.startRendering();   // sin normalizar: audio original tal cual
}
function v596Lib(re){ return st.lib.find(x => isVideo(x.name) && re.test(x.name)); }
// Portada al estilo del canal: rayos azules, plano del vídeo con flecha roja, texto grande y recuadro con LUCKY 1V1 + código.
async function v596Cover(v, an, t, l1, l2){
  try{ await document.fonts.load('80px "Luckiest Guy"'); }catch(e){}
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#0a3cff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f5dff';
  for(let i=0; i<36; i++){ const a0 = i*Math.PI/18, a1 = a0+Math.PI/36; g.beginPath(); g.moveTo(W/2, H*0.55); g.lineTo(W/2+3000*Math.cos(a0), H*0.55+3000*Math.sin(a0)); g.lineTo(W/2+3000*Math.cos(a1), H*0.55+3000*Math.sin(a1)); g.fill(); }
  await seek(v, t); const sy = an.split + (an.code ? Math.round(an.vh*0.045) : 0), sh = an.vh - sy,   /* sin el código de la otra isla */ bw = 980, bh = Math.min(1150, Math.round(bw*sh/an.vw)), x0 = (W-bw)/2, y0 = 430;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0-12, y0-12, bw+24, bh+24, 50); g.fill();
  g.save(); g.beginPath(); g.roundRect(x0, y0, bw, bh, 40); g.clip(); const s = Math.max(bw/an.vw, bh/sh), cw = bw/s, ch = bh/s;
  g.drawImage(v, (an.vw-cw)/2, sy + (sh-ch)/2, cw, ch, x0, y0, bw, bh); g.restore();
  v596ArrowAt(g, x0+bw*0.42, y0+bh*0.4);
  const prev = cxRef.c; cxRef.c = g;
  try{ v595Txt(g, l1, W/2, 170, 140, '#ffffff', 1000); v595Txt(g, l2, W/2, 320, 140, '#ffe600', 1000);
    g.fillStyle = '#ffe600'; g.strokeStyle = '#000'; g.lineWidth = 10; g.beginPath(); g.roundRect(90, 1640, 900, 220, 40); g.fill(); g.stroke();
    v595Txt(g, 'LUCKY 1V1', W/2, 1705, 90, '#ffffff', 860); v595Txt(g, S.code, W/2, 1800, 92, '#ff2a2a', 860); } finally{ cxRef.c = prev; }
  return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
}
function v596ArrowAt(g, x, y){ v596Arrow(g, x, y-150); }   /* punta hacia abajo, señalando el plano */
function v596Texts(skin){
  const n = skin ? v592ShortName(v5Normalize(skin), 'es').toUpperCase() || skin.toUpperCase() : '';
  const title = (n ? '¿HAS VISTO A '+n+'? 😱' : '¡NO ME ESPERABA ESTO EN FORTNITE! 😱')+' #shorts';
  const desc = (n ? n+' en Fortnite, con su reacción. ¿Te gusta? 🔥' : 'Reacción a una isla de Fortnite. ¿Qué habrías hecho tú? 😂')
    + '\n\n🎮 Prueba nuestro mapa LUCKY 1V1 🎄\n🔎 Código: '+S.code+'\n👤 Creador: PREMIAZO'
    + '\n\nℹ️ Algunas escenas son de otra isla de Fortnite (de otro creador). Las skins, pavos y recompensas que aparecen no se consiguen en LUCKY 1V1.'
    + '\n\n#fortnite #fortnitecreativo #lucky1v1 #premiazo #shorts #fortniteshorts' + (n ? ' #'+n.toLowerCase().replace(/[^a-z0-9ñ]/g,'') : '');
  const pin = (n ? '¿Te gusta '+n+'? 🔥 ' : '¿Qué habrías hecho tú? 😂 ') + 'Prueba LUCKY 1V1: código '+S.code;
  return {title, desc, pin};
}
// Réplica directa de una referencia (con su audio aparte opcional).
async function v596Render(file, audioFile, an, opts, log){
  const busq = v596Lib(/^MAPA__menu_codigo_y_isla/i), isla = v596Lib(/^MAPA__menu_favorito_y_me_gusta/i) || v596Lib(/^MAPA__menu_.*(isla|codigo)/i);
  if(!busq || !isla) throw new Error('Faltan en la biblioteca MAPA__menu_codigo_y_isla y MAPA__menu_favorito_y_me_gusta (07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo).');
  const u = URL.createObjectURL(file), v = await loadVideo(u); v.muted = true;
  const bu = URL.createObjectURL((await dBlob(busq)).blob), iu = URL.createObjectURL((await dBlob(isla)).blob), bv = await loadVideo(bu), iv = await loadVideo(iu);
  const total = an.dur, sc = W/an.vw, sy = Math.round(an.split*sc), a0 = an.a0, a1 = an.a1, hasWin = a1 - a0 > 0.5, wb = Math.min(1.3, (a1-a0)*0.45);
  log('Mezclando audio…'); const ab = await v596Audio(audioFile || file, total);
  if(!ab) log('Aviso: sin audio (la referencia no trae pista y no se ha elegido audio aparte).');
  const band = {x:W*0.27, y:sy+Math.round(H*0.002), w:W*0.46, h:Math.round(H*0.04)};
  const blob = await v596Encode(total, async (g, t) => {
    await seek(v, Math.min(an.dur-0.04, t)); g.drawImage(v, 0, 0, W, H);
    if(hasWin && t >= a0 && t < a1){   // nuestro buscador y la portada de Lucky 1V1 en la parte de juego
      const k = t - a0, useB = k < wb, cv = useB ? bv : iv, off = useB ? 0.45 + k : 0.1 + (k - wb);
      await seek(cv, Math.min(cv.duration-0.04, off)); g.save(); g.beginPath(); g.rect(0, sy, W, H-sy); g.clip(); v59Cover(g, cv, 0, sy, W, H-sy); g.restore();
      if(useB) v596Arrow(g, 330, sy+120);
    }
    if(an.code || opts.forceCode){   // se borra el código de la otra isla y se pone el nuestro
      if(an.code){ g.save(); g.beginPath(); g.rect(band.x, band.y, band.w, band.h); g.clip(); g.filter = 'blur(14px)'; g.drawImage(g.canvas, band.x-20, band.y-20, band.w+40, band.h+40, band.x-20, band.y-20, band.w+40, band.h+40); g.restore(); }
      const prev = cxRef.c; cxRef.c = g; try{ v595Txt(g, S.code, W/2, (an.split ? sy : 0) + 46, 56, '#ffffff', 700); } finally{ cxRef.c = prev; }
    }
  }, ab, (t, tt) => log('Montando… '+t.toFixed(1)+' / '+tt.toFixed(1)+' s', true));
  const tx = v596Texts(opts.skin), first = Math.max(0.3, (an.cuts.find(x => x > 0.6) || 1) / 2);   /* portada: plano inicial (skin), no pantallas de pavos */
  const cover = await v596Cover(v, an, first, ...(opts.skin ? ['¿HAS VISTO A', v592ShortName(v5Normalize(opts.skin),'es').toUpperCase()+'?'] : ['¡NO ME', 'ESPERABA ESTO!']));
  [v, bv, iv].forEach(x => { x.pause(); x.removeAttribute('src'); x.load(); }); [u, bu, iu].forEach(x => URL.revokeObjectURL(x));
  return {blob, cover, tx};
}
// Clips sueltos de la referencia: cada plano de la parte de juego (sin el tramo del buscador ni el código) y la cámara del streamer.
async function v596Clips(file, an, opts, log){
  const out = [], u = URL.createObjectURL(file), v = await loadVideo(u), ref = (opts.skin ? v5Normalize(opts.skin) : 'REF_'+v5Normalize(file.name.replace(/\.[^.]+$/,''))).replace(/^_+/,'');
  const top = an.split + (an.code ? Math.round(an.vh*0.045) : 0), bounds = [0, ...an.cuts, an.dur], segs = [];
  for(let i=0; i<bounds.length-1; i++){ let a = bounds[i]+0.03, b = bounds[i+1]-0.03; if(an.a1-an.a0 > 0.5 && b > an.a0 && a < an.a1) continue; if(b-a >= 0.45) segs.push([a, b]); }
  for(const [k,[a,b]] of segs.entries()){
    log('Clip '+(k+1)+'/'+segs.length+'…');
    const blob = await v596Encode(b-a, async (g, t) => { await seek(v, Math.min(an.dur-0.04, a+t)); const sh = an.vh-top, s = Math.max(W/an.vw, H/sh), cw = W/s, ch = H/s;
      g.drawImage(v, (an.vw-cw)/2, top+(sh-ch)/2, cw, ch, 0, 0, W, H); }, null);
    const name = ref+'__referencia_'+String(k+1).padStart(2,'0')+'__V916.mp4';
    out.push({name, folder:'10_CLIPS_IMPORTADOS/REVISAR', blob});
  }
  if(an.split){ log('Cámara del streamer…');
    const blob = await v596Encode(an.dur, async (g, t) => { await seek(v, Math.min(an.dur-0.04, t)); const ch = Math.round(an.split*0.92);
      g.save(); g.filter = 'blur(30px) brightness(.85)'; g.drawImage(v, 0, 0, an.vw, ch, -200, -200, W+400, H+400); g.restore();
      const hh = Math.round(W*ch/an.vw); g.drawImage(v, 0, 0, an.vw, ch, 0, (H-hh)/2, W, hh); }, null);
    out.push({name:'REACCION__'+(opts.skin ? v5Normalize(opts.skin) : 'SKIN')+'__STREAMER__completa__V916.mp4', folder:'03_REACCIONES/Videos', blob}); }
  v.pause(); URL.revokeObjectURL(u);
  for(const c of out) if(!st.lib.some(x => x.name===c.name)) st.lib.push({id:'v596_'+Date.now()+'_'+out.indexOf(c), name:c.name, folder:c.folder, size:c.blob.size, src:'local', file:new File([c.blob], c.name, {type:'video/mp4'}), created:Date.now()});
  return out;
}
(function(){
  if(!$('v596Go')) return;
  const log = (m, live) => { const L = $('v596Log'); if(live && L.lastChild && L.lastChild.dataset.live){ L.lastChild.textContent = m; return L.lastChild; } const li = document.createElement('li'); li.textContent = m; if(live) li.dataset.live = '1'; L.appendChild(li); return li; };
  const rows = () => { const R = V59.v596.refs; $('v596Table').innerHTML = R.length ? '<table class="v59-table"><tr><th>Referencia</th><th>Audio aparte</th><th>Skin / tema</th><th>Buscador desde (s)</th><th>hasta (s)</th><th>Código de otra isla</th></tr>'
    + R.map((r,i) => '<tr><td>'+v596Esc(r.file.name)+'<br><small>'+r.an.dur.toFixed(1)+' s · '+(r.an.split?'cámara arriba':'pantalla completa')+'</small></td><td>'+(r.audio?v596Esc(r.audio.name):'—')+'</td><td><input data-i="'+i+'" data-k="skin" value="'+v596Esc(r.skin||'')+'" placeholder="p. ej. DRAKE" list="skinlist"></td><td><input type="number" step="0.05" data-i="'+i+'" data-k="a0" value="'+r.an.a0+'"></td><td><input type="number" step="0.05" data-i="'+i+'" data-k="a1" value="'+r.an.a1+'"></td><td>'+(r.an.code?'✓ se sustituye':'no detectado')+'</td></tr>').join('')+'</table>' : '';
    $('v596Table').querySelectorAll('input').forEach(inp => inp.addEventListener('change', e => { const r = V59.v596.refs[+e.target.dataset.i], k = e.target.dataset.k; if(k==='skin') r.skin = e.target.value; else r.an[k] = +e.target.value; })); };
  $('v596Files').addEventListener('change', async e => {
    const vids = [...e.target.files].filter(f => /^video\//.test(f.type) || /\.(mp4|mov|webm)$/i.test(f.name)), auds = [...e.target.files].filter(f => /^audio\//.test(f.type) || /\.(m4a|mp3|wav|aac|ogg)$/i.test(f.name));
    const num = n => { const m = n.match(/_(\d+)\.[^.]+$/); return m ? +m[1] : 0; };
    vids.sort((a,b) => num(a.name)-num(b.name)); auds.sort((a,b) => num(a.name)-num(b.name));
    $('v596Log').innerHTML = ''; V59.v596.refs = [];
    for(const [i,f] of vids.entries()){ log('Analizando '+f.name+'…'); try{ const an = await v596Analyze(f); V59.v596.refs.push({file:f, audio:auds[i]||null, an, skin:v595SkinFromName(f.name)});
        log('✓ '+f.name+': '+(an.a1-an.a0>0.5 ? 'buscador de '+an.a0+' a '+an.a1+' s' : 'no veo buscador (ajusta los segundos)')+(an.code?' · código de otra isla detectado':'')); }catch(err){ log('✗ '+f.name+': '+err.message); } }
    rows(); $('v596Go').disabled = !V59.v596.refs.length; });
  $('v596Go').addEventListener('click', async () => {
    const b = $('v596Go'); b.disabled = true; const files = [];
    try{ if(!st.lib.length) await loadDrive();
      for(const [i,r] of V59.v596.refs.entries()){
        const nm = 'REPLICA_'+String(i+1).padStart(2,'0')+'_'+(r.skin ? v5Normalize(r.skin) : v5Normalize(r.file.name.replace(/\.[^.]+$/,'')))+'_LUCKY1V1';
        log('Réplica '+(i+1)+'/'+V59.v596.refs.length+': '+r.file.name);
        const res = await v596Render(r.file, r.audio, r.an, {skin:r.skin}, log);
        files.push({path:'PREMIAZO_REPLICAS_LUCKY/01_VIDEOS/'+nm+'.mp4', data:res.blob}, {path:'PREMIAZO_REPLICAS_LUCKY/02_PORTADAS/'+nm+'.jpg', data:res.cover},
          {path:'PREMIAZO_REPLICAS_LUCKY/03_TITULOS_Y_DESCRIPCIONES/'+nm+'.txt', data:new Blob(['TÍTULO\n'+res.tx.title+'\n\nDESCRIPCIÓN\n'+res.tx.desc+'\n\nCOMENTARIO FIJADO\n'+res.tx.pin+'\n'], {type:'text/plain'})});
        const li = log('✓ '+nm+' '); const a = document.createElement('a'); a.href = URL.createObjectURL(res.blob); a.download = nm+'.mp4'; a.textContent = '⬇ Vídeo'; li.appendChild(a);
        if($('v596Clips').checked){ const cl = await v596Clips(r.file, r.an, {skin:r.skin}, (m,l)=>log(m,l)); cl.forEach(c => files.push({path:'PREMIAZO_REPLICAS_LUCKY/04_CLIPS_PREMIAZO_Biblioteca_V2/'+c.folder+'/'+c.name, data:c.blob})); log('✓ '+cl.length+' clips sueltos añadidos a la biblioteca de la sesión'); }
      }
      V59.v596.out = files;
      const zip = await v594Zip(files); const li = log('Todo en un ZIP (vídeos, portadas, títulos y clips): '); const a = document.createElement('a'); a.href = URL.createObjectURL(zip); a.download = 'PREMIAZO_REPLICAS_LUCKY_'+today()+'.zip'; a.textContent = '⬇ ZIP'; li.appendChild(a);
    }catch(err){ log('✗ '+err.message); } finally{ b.disabled = false; }
  });
})();

// ====================== PREMIAZO v6.0 · MODO FÁCIL ======================
// Una sola pantalla: sueltas los vídeos, eliges «Replicar» u «Otra skin», el audio (el suyo, uno de la biblioteca o aleatorio) y pulsas un botón.
// «Otra skin» = lo que se hizo a mano con Barricade: se deja la cámara del streamer, el principio pasa a ser la skin elegida
// (clips que sueltes o los de la biblioteca), el buscador y la portada de LUCKY 1V1 en medio, y al final un único clip de nuestra isla
// (bóveda: entrar y llegar a la caja fuerte). Portadas nuevas al estilo de las de Drive (skin grande recortada, flecha, panel con el código).
V59.v600 = {items:[], clips:[], audios:[], out:[], cov:null};
const V600_STYLES = {skin:'Skin grande + flecha', panel:'Panel con el código', marco:'Plano del vídeo + título arriba', clasica:'Clásica (rayos azules)'};
function v600Name(skin){ return skin ? (v592ShortName(v5Normalize(skin), 'es') || String(skin).replace(/_/g,' ')).toUpperCase() : ''; }
// Titulares sin prometer que la skin se consigue gratis ni en LUCKY 1V1 (el aviso va en la descripción).
function v600Titles(skin){
  const n = v600Name(skin);
  return n ? [['¡'+n+' YA','ESTÁ AQUÍ!'], ['¿HAS VISTO','A '+n+'?'], ['¡LA SKIN', n+'!'], ['¡NUEVA SKIN', n+'!'], ['¡MIRA ESTA','SKIN!']]
           : [['¡MIRA LO QUE','SALE AQUÍ!'], ['¡NO ME','ESPERABA ESTO!'], ['¡MIRA ESTA','SKIN!']];
}
function v600Grab(v, w, src){   // fotograma reducido para analizar
  const s = src || {x:0, y:0, w:v.videoWidth, h:v.videoHeight}, h = Math.max(8, Math.round(w*s.h/s.w));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(v, s.x, s.y, s.w, s.h, 0, 0, w, h); return {c, g, w, h, d:g.getImageData(0, 0, w, h).data};
}
// Franja nítida: muchos vídeos vienen como 16:9 en el centro con el mismo plano desenfocado arriba y abajo.
function v600Band(v){
  const f = v600Grab(v, 180), {d, w, h} = f, gr = [], vd = [];
  for(let y=0; y<h; y++){ let s = 0, t = 0; for(let x=0; x<w-1; x++){ const i = (y*w+x)*4; s += Math.abs(v596Lum(d,i)-v596Lum(d,i+4)); if(y<h-1) t += Math.abs(v596Lum(d,i)-v596Lum(d,i+w*4)); } gr.push(s/w); vd.push(t/w); }
  const peaks = vd.map((x,y) => [x,y]).filter(([x,y]) => y>2 && y<h-3 && x>=Math.max(vd[y-1],vd[y+1])).sort((a,b) => b[0]-a[0]).slice(0, 10).map(p => p[1]);
  const mean = (a,b) => { let s = 0, n = 0; for(let y=a; y<b; y++){ s += gr[y]; n++; } return n ? s/n : 0; };
  let best = null;
  for(const a of peaks) for(const b of peaks){ if(b-a < h*0.22 || b-a > h*0.8) continue;
    const ins = mean(a+1, b), out = (mean(0, a)*a + mean(b+1, h)*(h-b-1)) / Math.max(1, h-(b-a));
    if(out < ins*0.45 && (!best || ins-out > best.k)) best = {k:ins-out, y0:a+1, y1:b}; }
  const sy = v.videoHeight/h;
  return best ? {x:0, y:Math.round(best.y0*sy), w:v.videoWidth, h:Math.round((best.y1-best.y0)*sy), band:true} : {x:0, y:0, w:v.videoWidth, h:v.videoHeight, band:false};
}
// Skin sobre el fondo azul de la taquilla / recompensa → recorte con transparencia. Si no es ese tipo de plano, null.
function v600Cutout(v, src){
  const P = 360, f = v600Grab(v, P, src), {d, w, h} = f, fg = new Uint8Array(w*h);
  for(let i=0, p=0; p<w*h; i+=4, p++){ const r = d[i], g = d[i+1], b = d[i+2]; fg[p] = (b > r+35 && b > g+12 && b > 90) ? 0 : 1; }
  let bgN = 0; for(let p=0; p<w*h; p++) bgN += 1-fg[p]; if(bgN < w*h*0.35) return (v600Cutout.why='r1', null);   // no hay fondo azul de taquilla
  const yA = Math.round(h*0.04), yB = Math.round(h*0.78), col = new Float32Array(w);
  for(let x=0; x<w; x++){ let s = 0; for(let y=yA; y<yB; y++) s += fg[y*w+x]; col[x] = s/(yB-yA); }
  const sm = col.map((_, x) => { let s = 0, n = 0; for(let k=-5; k<=5; k++){ const q = x+k; if(q>=0 && q<w){ s += col[q]; n++; } } return s/n; });
  let cx = Math.round(w*0.2); for(let x=Math.round(w*0.2); x<w*0.8; x++) if(sm[x] > sm[cx]) cx = x;
  const pk = sm[cx]; if(pk < 0.25) return (v600Cutout.why='r2', null);
  let x0 = cx, x1 = cx; while(x0 > 0 && sm[x0-1] > pk*0.2) x0--; while(x1 < w-1 && sm[x1+1] > pk*0.2) x1++; x0 = Math.max(0, x0-4); x1 = Math.min(w-1, x1+4);
  const bw = x1-x0+1; if(bw < w*0.1 || bw > w*0.75) return (v600Cutout.why='r3', null);
  let y0 = -1, y1 = -1; const yMax = Math.round(h*0.72); for(let y=0; y<yMax; y++){ let s = 0; for(let x=x0; x<=x1; x++) s += fg[y*w+x]; if(s > bw*0.08){ if(y0<0) y0 = y; y1 = y; } }
  if(y0 < 0 || y1-y0 < h*0.4) return (v600Cutout.why='r4', null);
  let n = 0; for(let y=y0; y<=y1; y++) for(let x=x0; x<=x1; x++) n += fg[y*w+x]; if(n/(bw*(y1-y0+1)) < 0.18) return (v600Cutout.why='r5', null);
  // solo la pieza más grande (fuera letras sueltas de la interfaz, p. ej. «CONGRATULATIONS»)
  const lab = new Int32Array(w*h).fill(-1); let bestL = -1, bestN = 0, L = 0;
  for(let y=y0; y<=y1; y++) for(let x=x0; x<=x1; x++){ const p0 = y*w+x; if(!fg[p0] || lab[p0] >= 0) continue; let cnt = 0; const q = [p0]; lab[p0] = L;
    while(q.length){ const p1 = q.pop(); cnt++; const px = p1 % w, py = (p1-px)/w;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx = px+dx, ny = py+dy; if(nx<x0 || nx>x1 || ny<y0 || ny>y1) continue; const p2 = ny*w+nx; if(fg[p2] && lab[p2] < 0){ lab[p2] = L; q.push(p2); } } }
    if(cnt > bestN){ bestN = cnt; bestL = L; } L++; }
  // máscara a resolución completa del recorte
  const sx = src.w/w, sy = src.h/h, R = {x:src.x+x0*sx, y:src.y+y0*sy, w:bw*sx, h:(y1-y0+1)*sy}, k = Math.min(1, 900/R.h), cw = Math.round(R.w*k), ch = Math.round(R.h*k);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.drawImage(v, R.x, R.y, R.w, R.h, 0, 0, cw, ch);
  const im = g.getImageData(0, 0, cw, ch), D = im.data;
  for(let i=0; i<D.length; i+=4){ const r = D[i], gg = D[i+1], b = D[i+2]; const t = (b-r-35) + (b-gg-12)*0.8; if(b > 90 && t > 0) D[i+3] = Math.max(0, 255 - t*9);
    const px = (i/4) % cw, py = ((i/4)-px)/cw, mx = Math.min(w-1, x0 + Math.floor(px/cw*bw)), my = Math.min(h-1, y0 + Math.floor(py/ch*(y1-y0+1)));
    let keep = false; for(let dy=-1; dy<=1 && !keep; dy++) for(let dx=-1; dx<=1; dx++){ const qx = mx+dx, qy = my+dy; if(qx>=0 && qy>=0 && qx<w && qy<h && lab[qy*w+qx] === bestL){ keep = true; break; } }
    if(!keep) D[i+3] = 0; }
  for(let y=Math.round(ch*0.85); y<ch; y++){ const f = (ch-y)/(ch*0.15); for(let x=0; x<cw; x++){ const i = (y*cw+x)*4+3; D[i] = D[i]*f; } }   /* se difumina por abajo (barra de objetos) */
  g.putImageData(im, 0, 0);
  return {c, cx:(R.x+R.w/2), rect:R, score:(y1-y0)/h};
}
function v600FrameScore(v, src){
  const f = v600Grab(v, 120, src); let L = 0, G = 0; const {d, w, h} = f;
  for(let y=0; y<h; y++) for(let x=0; x<w-1; x++){ const i = (y*w+x)*4; L += v596Lum(d,i); G += Math.abs(v596Lum(d,i)-v596Lum(d,i+4)); }
  L /= w*h; G /= w*h; return (L>35 && L<215 ? 1 : 0.3) * Math.min(1, G/12);
}
// Busca los mejores fotogramas para la portada dentro de [a, b] (por defecto, todo el vídeo).
async function v600Candidates(v, opts){
  opts = opts || {}; const dur = v.duration, a = opts.a != null ? opts.a : Math.min(0.3, dur/4), b = opts.b != null ? opts.b : Math.max(a+0.1, dur-0.3), N = opts.n || 14, out = [];
  await seek(v, Math.min(dur-0.05, (a+b)/2)); const src = opts.src || v600Band(v);
  for(let k=0; k<N; k++){ const t = a + (b-a)*(k+0.5)/N; await seek(v, t); const cut = v600Cutout(v, src);
    out.push({t, src, cut:!!cut, score:(cut ? 1 + cut.score : 0) + v600FrameScore(v, src)}); }
  out.sort((x,y) => y.score-x.score); return out;
}
function v600Lightning(g, seed){
  let s = seed||7; const rnd = () => (s = (s*16807) % 2147483647) / 2147483647;
  g.save(); g.strokeStyle = 'rgba(190,225,255,.85)'; g.shadowColor = '#7fc4ff'; g.shadowBlur = 25; g.lineWidth = 5;
  for(let k=0; k<3; k++){ let x = rnd()*W, y = 0; g.beginPath(); g.moveTo(x, y); while(y < H*0.45){ x += (rnd()-0.5)*120; y += 40+rnd()*60; g.lineTo(x, y); } g.stroke(); }
  g.restore();
}
function v600CurvedArrow(g, x0, y0, x1, y1){
  const mx = (x0+x1)/2 + (y1-y0)*0.35, my = (y0+y1)/2 - (x1-x0)*0.35, a = Math.atan2(y1-my, x1-mx);
  g.save(); g.lineCap = 'round';
  for(const [col, lw] of [['#fff', 58], ['#ff1e1e', 38]]){ g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1-Math.cos(a)*50, y1-Math.sin(a)*50); g.stroke(); }
  g.translate(x1, y1); g.rotate(a); g.fillStyle = '#ff1e1e'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(10, 0); g.lineTo(-85, -62); g.lineTo(-85, 62); g.closePath(); g.stroke(); g.fill(); g.restore();
}
function v600Tag(g, x, y, txt, ang){
  g.save(); g.translate(x, y); g.rotate(ang||-0.2); g.font = '70px "Luckiest Guy", Impact, sans-serif'; const tw = g.measureText(txt).width + 70;
  g.fillStyle = '#e8132b'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.roundRect(-tw/2, -55, tw, 110, 22); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 6); g.restore();
}
function v600CodeBox(g){
  g.fillStyle = '#ffe600'; g.strokeStyle = '#000'; g.lineWidth = 10; g.beginPath(); g.roundRect(90, 1640, 900, 220, 40); g.fill(); g.stroke();
  v595Txt(g, 'LUCKY 1V1', W/2, 1705, 90, '#ffffff', 860); v595Txt(g, S.code, W/2, 1800, 92, '#ff2a2a', 860);
}
function v600Bg(g, v, src, seed){
  g.save(); g.filter = 'blur(26px) brightness(.5) saturate(1.4)'; const s = Math.max(W/src.w, H/src.h), cw = W/s, ch = H/s;
  g.drawImage(v, src.x + (src.w-cw)/2, src.y + (src.h-ch)/2, cw, ch, -60, -60, W+120, H+120); g.restore();
  const gr = g.createRadialGradient(W/2, H*0.45, 100, W/2, H*0.45, H*0.75); gr.addColorStop(0, 'rgba(40,90,255,.35)'); gr.addColorStop(1, 'rgba(12,4,48,.85)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H); v600Lightning(g, seed);
}
function v600Framed(g, v, src, x, y, w, h, cxHint){
  const s = Math.max(w/src.w, h/src.h), cw = w/s, ch = h/s; let sx = (cxHint != null ? cxHint - cw/2 : src.x + (src.w-cw)/2); sx = Math.max(src.x, Math.min(src.x+src.w-cw, sx));
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x-12, y-12, w+24, h+24, 50); g.fill();
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 40); g.clip(); g.drawImage(v, sx, src.y + (src.h-ch)/2, cw, ch, x, y, w, h); g.restore();
}
// Compone la portada (1080×1920) a partir del fotograma actual del vídeo.
async function v600Compose(v, src, o){
  try{ await document.fonts.load('80px "Luckiest Guy"'); }catch(e){}
  o = Object.assign({style:'skin', l1:'', l2:'', tag:'NUEVA', seed:7}, o||{});
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), prev = cxRef.c; cxRef.c = g;
  try{
    const cut = o.style === 'clasica' ? null : v600Cutout(v, src);
    if(o.style === 'clasica'){
      g.fillStyle = '#0a3cff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f5dff';
      for(let i=0; i<36; i++){ const a0 = i*Math.PI/18, a1 = a0+Math.PI/36; g.beginPath(); g.moveTo(W/2, H*0.55); g.lineTo(W/2+3000*Math.cos(a0), H*0.55+3000*Math.sin(a0)); g.lineTo(W/2+3000*Math.cos(a1), H*0.55+3000*Math.sin(a1)); g.fill(); }
      v600Framed(g, v, src, 50, 430, 980, 1150); v596Arrow(g, 590, 650);
    } else if(o.style === 'marco'){
      v600Bg(g, v, src, o.seed); const cutM = v600Cutout(v, src); v600Framed(g, v, src, 40, 450, 1000, 1120, cutM ? cutM.cx : null);
      v596Arrow(g, W/2, 560); if(o.tag) v600Tag(g, W/2, 1500, '¡'+o.tag.replace(/[¡!]/g,'')+'!', 0);
    } else {
      v600Bg(g, v, src, o.seed);
      const right = o.style === 'panel', boxH = 1230, cxT = right ? 720 : W/2+40;
      if(cut){ const k = boxH/cut.c.height, dw = cut.c.width*k, dx = Math.max(-80, Math.min(W-dw+80, cxT-dw/2)), dy = 1630-boxH;
        g.save(); g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 45; g.drawImage(cut.c, dx, dy, dw, boxH); g.restore(); g.drawImage(cut.c, dx, dy, dw, boxH);
        o._sx = dx+dw*0.5; o._sy = dy+boxH*0.32; }
      else { const x = right ? 380 : 60, w = right ? 660 : 960; v600Framed(g, v, src, x, 430, w, 1150); o._sx = x+w*0.5; o._sy = 820; }
      if(right){   // panel tipo «SECRET CODE», pero con el código real de nuestro mapa
        const px = 50, py = 470, pw = 600, ph = 430; g.save(); g.shadowColor = '#38a8ff'; g.shadowBlur = 40; g.fillStyle = 'rgba(10,22,58,.95)'; g.beginPath(); g.roundRect(px, py, pw, ph, 26); g.fill(); g.restore();
        g.strokeStyle = '#4fb4ff'; g.lineWidth = 6; g.beginPath(); g.roundRect(px, py, pw, ph, 26); g.stroke();
        g.fillStyle = '#fff'; g.font = '800 40px Inter, "DM Sans", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('PANEL LUCKY 1V1', px+34, py+58);
        g.fillStyle = '#9fb3d9'; g.font = '600 28px ui-monospace, monospace'; g.fillText('./premiazo', px+34, py+118); g.fillText('$ buscar_isla --codigo', px+34, py+158);
        g.fillStyle = '#eef4ff'; g.beginPath(); g.roundRect(px+30, py+200, pw-60, 90, 16); g.fill(); g.fillStyle = '#0b1a3a'; g.font = '800 54px Inter, "DM Sans", sans-serif'; g.textAlign = 'center'; g.fillText(S.code, px+pw/2, py+247);
        g.fillStyle = '#ffd400'; g.beginPath(); g.roundRect(px+30, py+318, 300, 78, 14); g.fill(); g.fillStyle = '#1b1b1b'; g.font = '800 34px Inter, sans-serif'; g.fillText('CONFIRMAR', px+180, py+358);
        g.fillStyle = '#2b3a5c'; g.beginPath(); g.roundRect(px+350, py+318, 220, 78, 14); g.fill(); g.fillStyle = '#dfe7f5'; g.fillText('CANCELAR', px+460, py+358);
        v600CurvedArrow(g, px+200, py+ph+20, o._sx-60, o._sy+180);
      } else v600CurvedArrow(g, 230, 430, o._sx-70, o._sy);
      if(o.tag) v600Tag(g, right ? 870 : 840, 470, o.tag, -0.22);
    }
    v595Txt(g, o.l1, W/2, 165, 140, '#ffffff', 1010); v595Txt(g, o.l2, W/2, 315, 140, '#ffe600', 1010);
    v600CodeBox(g);
  } finally { cxRef.c = prev; }
  return c;
}
const v600Jpg = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
function v600Texts(skin, mode, lines){
  const n = v600Name(skin), t = (lines && lines.length ? lines.join(' ') : (n ? '¿HAS VISTO A '+n+'?' : '¡NO ME ESPERABA ESTO!')).replace(/\s+/g,' ').trim();
  const aviso = mode === 'otra' ? 'Las escenas del streamer son de otro creador. '+(n ? n+' es una skin de Fortnite' : 'La skin es de Fortnite')+': no se consigue en LUCKY 1V1.'
    : 'Algunas escenas son de otra isla de Fortnite (de otro creador). Las skins, pavos y recompensas que aparecen no se consiguen en LUCKY 1V1.';
  const desc = (n ? n+' en Fortnite'+(mode === 'otra' ? ' + la bóveda de LUCKY 1V1' : '')+' 😳' : 'Reacción en Fortnite 😳')
    + '\n\n🎮 Prueba nuestro mapa LUCKY 1V1 🎄\n🔎 Código: '+S.code+'\n👤 Creador: PREMIAZO\n\nℹ️ '+aviso
    + '\n\n👍 Like y suscríbete para más Shorts de Fortnite cada día.\n\n#fortnite #fortnitecreativo #lucky1v1 #premiazo #shorts #fortniteshorts' + (n ? ' #'+n.toLowerCase().replace(/[^a-z0-9ñ]/g,'') : '');
  return {title:t+' 🔥 #shorts', desc, pin:(n ? '¿Te gusta '+n+'? 🔥 ' : '¿Qué habrías hecho tú? 😂 ')+'Pásate por LUCKY 1V1: código '+S.code};
}
// ---------- audio ----------
async function v600HasAudio(file){
  try{ const ac = new (window.AudioContext||window.webkitAudioContext)(); const b = await ac.decodeAudioData(await file.arrayBuffer()); ac.close();
    const d = b.getChannelData(0); let m = 0; for(let i=0; i<d.length; i+=97) m = Math.max(m, Math.abs(d[i])); return m > 0.01; }catch(e){ return false; }
}
function v600Music(){ return v595MusicPool().slice().sort((a,b) => a.name.localeCompare(b.name)); }
async function v600AudioFor(it, log){
  const sel = it.audioSel || 'auto';
  if(sel.startsWith('suelto:')){ const a = V59.v600.audios[+sel.slice(7)]; if(a) return {blob:a, name:a.name}; }
  if(sel.startsWith('lib:')){ const m = st.lib.find(x => x.name === sel.slice(4)); if(m) return {blob:(await dBlob(m)).blob, name:m.name}; }
  if(sel === 'subir' && $('v600AudioUp').files[0]) return {blob:$('v600AudioUp').files[0], name:$('v600AudioUp').files[0].name};
  if(sel === 'original') return {blob:it.file, name:'audio del vídeo'};
  if(sel === 'auto' && await v600HasAudio(it.file)) return {blob:it.file, name:'audio del vídeo'};
  const m = v595PickMusic(); if(m) return {blob:(await dBlob(m)).blob, name:m.name};
  log('Aviso: no hay música en la biblioteca (carga la biblioteca o sube un audio); el vídeo sale sin sonido.'); return {blob:null, name:'sin audio'};
}
// ---------- clips de la skin y de nuestra isla ----------
function v600SkinClips(skin){
  if(V59.v600.clips.length) return V59.v600.clips.map(f => ({file:f, name:f.name}));
  const k = v5Normalize(skin||''); if(!k) return [];
  const all = st.lib.filter(x => isVideo(x.name) && v5Normalize(x.name).startsWith(k+'_') && /02_SKINS|10_CLIPS|^$/i.test(x.folder||''));
  const rank = x => /desbloqueo_completo/i.test(x.name) ? 0 : /recompensa/i.test(x.name) ? 1 : /taquilla/i.test(x.name) ? 2 : /gameplay/i.test(x.name) ? 3 : 4;
  return all.sort((a,b) => rank(a)-rank(b) || a.name.localeCompare(b.name)).map(x => ({item:x, name:x.name}));
}
function v600TailClip(){ return v596Lib(/^MAPA__tesoro_boveda__pasillo_y_sala/i) || v596Lib(/^MAPA__tesoro_boveda__entrada_y_sala/i) || v596Lib(/^MAPA__(tesoro_boveda|caja_fuerte|gameplay_09)/i) || v596Lib(/boveda|caja_fuerte/i); }
async function v600OpenClip(c){ const blob = c.file || (await dBlob(c.item)).blob, u = URL.createObjectURL(blob), v = await loadVideo(u); v.muted = true; return {v, u}; }
// Recorte del clip de la skin para la parte de abajo: franja nítida, ampliada y centrada en la skin.
async function v600ClipSrc(v, tw, th){
  await seek(v, Math.min(v.duration-0.05, Math.max(0.2, v.duration*0.4))); const b = v600Band(v), cut = v600Cutout(v, b);
  const r = tw/th; let w = b.w, h = b.h; if(w/h > r) w = h*r; else h = w/r;
  const cx = cut ? cut.cx : b.x + b.w/2; return {x:Math.max(b.x, Math.min(b.x+b.w-w, cx-w/2)), y:b.y + (b.h-h)/2, w, h};
}
// Render: igual que la réplica directa, con principio (skin) y final (isla) opcionales.
async function v600Render(it, idx, log){
  const an = it.an, busq = v596Lib(/^MAPA__menu_codigo_y_isla/i), isla = v596Lib(/^MAPA__menu_favorito_y_me_gusta/i) || v596Lib(/^MAPA__menu_.*(isla|codigo)/i);
  if(!busq || !isla) throw new Error('Faltan en la biblioteca MAPA__menu_codigo_y_isla y MAPA__menu_favorito_y_me_gusta: pulsa «Cargar biblioteca».');
  const urls = [], vids = [], open = async (blob) => { const u = URL.createObjectURL(blob), v = await loadVideo(u); v.muted = true; urls.push(u); vids.push(v); return v; };
  const v = await open(it.file), bv = await open((await dBlob(busq)).blob), iv = await open((await dBlob(isla)).blob);
  const total = an.dur, sy = Math.round(an.split*W/an.vw), a0 = an.a0, a1 = an.a1, hasWin = a1-a0 > 0.5, wb = Math.min(1.3, (a1-a0)*0.45), otra = it.mode === 'otra';
  let head = [], tail = null;
  if(otra){
    const list = v600SkinClips(it.skin); if(!list.length) throw new Error('Para «Otra skin» escribe la skin (con clips en la biblioteca) o suelta sus clips.');
    let need = hasWin ? a0 : Math.min(3, total*0.3), t0 = 0;
    for(const c of list){ if(need <= 0.05) break; const o = await v600OpenClip(c); urls.push(o.u); vids.push(o.v);
      const d = Math.min(need, Math.max(0.5, o.v.duration-0.4)), room = Math.max(0, o.v.duration-0.3-d), ss = room > 0 ? 0.3 + ((idx*3.7) % room) : 0.1;
      head.push({v:o.v, ss, t0, t1:t0+d, src:await v600ClipSrc(o.v, W, H-sy), name:c.name}); t0 += d; need -= d; }
    if(hasWin){ const tc = v600TailClip(); if(tc){ const o = await v600OpenClip({item:tc}); urls.push(o.u); vids.push(o.v); tail = {v:o.v, ss:Math.min(0.6, Math.max(0, o.v.duration-(total-a1)-0.05)), name:tc.name}; }
      else log('Aviso: no encuentro el clip de la bóveda (MAPA__tesoro_boveda…) en la biblioteca: el final se queda como en el vídeo.'); }
    log('Skin: '+head.map(h => h.name).join(' + ')+(tail ? ' · final: '+tail.name : ''));
  }
  const au = await v600AudioFor(it, log); log('Audio: '+au.name); const ab = au.blob ? await v596Audio(au.blob, total) : null;
  const band = {x:W*0.27, y:sy+Math.round(H*0.002), w:W*0.46, h:Math.round(H*0.04)};
  const blob = await v596Encode(total, async (g, t) => {
    await seek(v, Math.min(an.dur-0.04, t)); g.drawImage(v, 0, 0, W, H);
    const h = head.find(x => t >= x.t0 && t < x.t1);
    g.save(); g.beginPath(); g.rect(0, sy, W, H-sy); g.clip();
    if(h){ await seek(h.v, Math.min(h.v.duration-0.04, h.ss + t - h.t0)); g.fillStyle = '#000'; g.fillRect(0, sy, W, H-sy); g.drawImage(h.v, h.src.x, h.src.y, h.src.w, h.src.h, 0, sy, W, H-sy); }
    else if(tail && t >= a1){ await seek(tail.v, Math.min(tail.v.duration-0.04, tail.ss + t - a1)); v59Cover(g, tail.v, 0, sy, W, H-sy); }
    g.restore();
    if(hasWin && t >= a0 && t < a1){ const k = t-a0, useB = k < wb, cv = useB ? bv : iv, off = useB ? 0.45+k : 0.1+(k-wb);
      await seek(cv, Math.min(cv.duration-0.04, off)); g.save(); g.beginPath(); g.rect(0, sy, W, H-sy); g.clip(); v59Cover(g, cv, 0, sy, W, H-sy); g.restore(); if(useB) v596Arrow(g, 330, sy+120); }
    if(an.code){ if(!h && !(tail && t >= a1) && !(hasWin && t >= a0 && t < a1)){ g.save(); g.beginPath(); g.rect(band.x, band.y, band.w, band.h); g.clip(); g.filter = 'blur(14px)'; g.drawImage(g.canvas, band.x-20, band.y-20, band.w+40, band.h+40, band.x-20, band.y-20, band.w+40, band.h+40); g.restore(); }
      const prev = cxRef.c; cxRef.c = g; try{ v595Txt(g, S.code, W/2, (an.split ? sy : 0) + 46, 56, '#ffffff', 700); } finally{ cxRef.c = prev; } }
  }, ab, (t, tt) => log('Montando… '+t.toFixed(1)+' / '+tt.toFixed(1)+' s', true));
  // portada
  const T = v600Titles(it.skin), lines = T[idx % T.length], style = $('v600Style') ? $('v600Style').value : 'skin';
  let cv = v, src = null, cand;
  if(head.length){ cv = head[0].v; cand = (await v600Candidates(cv, {n:10}))[0]; src = cand.src; }
  else { const top = an.split ? Math.round((an.split + (an.code ? an.vh*0.045 : 0))) : 0; src = {x:0, y:top, w:an.vw, h:an.vh-top};
    cand = (await v600Candidates(v, {a:0.2, b:Math.max(0.5, (hasWin ? a0 : total*0.3)-0.1), n:8, src}))[0]; }
  await seek(cv, cand.t); const cover = await v600Jpg(await v600Compose(cv, src, {style, l1:lines[0], l2:lines[1], tag:it.skin ? 'NUEVA' : '', seed:idx+3}));
  vids.forEach(x => { x.pause(); x.removeAttribute('src'); x.load(); }); urls.forEach(u => URL.revokeObjectURL(u));
  return {blob, cover, tx:v600Texts(it.skin, it.mode, lines)};
}
// ---------- interfaz ----------
(function(){
  if(!$('v600Go')) return;
  const L = $('v600Log'), log = (m, live) => { if(live && L.lastChild && L.lastChild.dataset.live){ L.lastChild.textContent = m; return L.lastChild; } const li = document.createElement('li'); li.textContent = m; if(live) li.dataset.live = '1'; L.appendChild(li); return li; };
  const adv = on => { document.body.classList.toggle('adv', on); $('v600Adv').textContent = on ? '✕ Ocultar opciones avanzadas' : '⚙ Más opciones'; save('v600Adv', on); if(!on) v59GoTab('facil'); };
  $('v600Adv').addEventListener('click', () => adv(!document.body.classList.contains('adv'))); adv(load('v600Adv', false));
  const libInfo = () => { const n = st.lib.length, m = v600Music().length, tc = v600TailClip(), mc = v596Lib(/^MAPA__menu_codigo_y_isla/i);
    $('v600LibInfo').textContent = n ? n+' archivos · '+m+' canciones · buscador '+(mc?'✓':'✗')+' · bóveda '+(tc?'✓':'✗') : 'Biblioteca sin cargar (hace falta para el buscador, la música y la bóveda).'; fillAudio(); };
  const audioOpts = () => '<option value="auto">Automático (su audio; si no tiene, música aleatoria)</option><option value="random">🎲 Música aleatoria de la biblioteca</option><option value="original">Audio del propio vídeo</option>'
    + (V59.v600.audios.length ? '<optgroup label="Audios que has soltado">'+V59.v600.audios.map((a,i) => '<option value="suelto:'+i+'">'+v596Esc(a.name)+'</option>').join('')+'</optgroup>' : '')
    + (v600Music().length ? '<optgroup label="Música de la biblioteca">'+v600Music().map(m => '<option value="lib:'+v596Esc(m.name)+'">'+v596Esc(m.name.replace(/\.[^.]+$/,'').replace(/^MUSICA__/,''))+'</option>').join('')+'</optgroup>' : '')
    + '<option value="subir">⬆ Un audio que subo yo…</option>';
  function fillAudio(){ const s = $('v600AudioAll'), cur = s.value; s.innerHTML = audioOpts(); if([...s.options].some(o => o.value === cur)) s.value = cur; rows(); }
  function rows(){
    const R = V59.v600.items; $('v600Go').disabled = !R.length || !!V59.v600.busy;
    $('v600Table').innerHTML = R.length ? '<table class="v59-table"><tr><th>Vídeo</th><th>¿Qué hago?</th><th>Skin</th><th>Audio</th><th>Buscador (s)</th></tr>' + R.map((r,i) => '<tr><td>'+v596Esc(r.file.name)+'<br><small>'+r.an.dur.toFixed(1)+' s'+(r.an.code ? ' · código de otra isla ✓' : '')+'</small></td>'
      + '<td><select data-i="'+i+'" data-k="mode"><option value="replicar"'+(r.mode==='replicar'?' selected':'')+'>Replicar (isla → LUCKY 1V1)</option><option value="otra"'+(r.mode==='otra'?' selected':'')+'>Otra skin + mi isla</option><option value="ambos"'+(r.mode==='ambos'?' selected':'')+'>Las dos versiones</option></select></td>'
      + '<td><input data-i="'+i+'" data-k="skin" value="'+v596Esc(r.skin||'')+'" list="skinlist" placeholder="p. ej. BARRICADE"></td>'
      + '<td><select data-i="'+i+'" data-k="audioSel">'+audioOpts().replace('value="'+(r.audioSel||'')+'"', 'value="'+(r.audioSel||'')+'" selected')+'</select></td>'
      + '<td><input type="number" step="0.05" data-i="'+i+'" data-k="a0" value="'+r.an.a0+'" style="width:80px"> – <input type="number" step="0.05" data-i="'+i+'" data-k="a1" value="'+r.an.a1+'" style="width:80px"></td></tr>').join('') + '</table>' : '';
    $('v600Table').querySelectorAll('[data-k]').forEach(el => el.addEventListener('change', e => { const r = V59.v600.items[+e.target.dataset.i], k = e.target.dataset.k;
      if(k === 'a0' || k === 'a1') r.an[k] = +e.target.value; else r[k] = e.target.value; if(k === 'audioSel' && r[k] === 'subir') $('v600AudioUp').click(); }));
  }
  $('v600AudioAll').addEventListener('change', () => { V59.v600.items.forEach(r => r.audioSel = $('v600AudioAll').value); rows(); if($('v600AudioAll').value === 'subir') $('v600AudioUp').click(); });
  $('v600AudioUp').addEventListener('change', () => { const f = $('v600AudioUp').files[0]; $('v600AudioUpName').textContent = f ? 'Audio subido: '+f.name : ''; });
  const take = async files => {
    files = [...files]; const vids = files.filter(f => /^video\//.test(f.type) || /\.(mp4|mov|webm)$/i.test(f.name)), auds = files.filter(f => /^audio\//.test(f.type) || /\.(m4a|mp3|wav|aac|ogg)$/i.test(f.name));
    const num = n => { const m = n.match(/_(\d+)\.[^.]+$/); return m ? +m[1] : 0; }; vids.sort((a,b) => num(a.name)-num(b.name)); auds.sort((a,b) => num(a.name)-num(b.name));
    V59.v600.audios.push(...auds);
    for(const f of vids){ log('Analizando '+f.name+'…'); try{ const an = await v596Analyze(f);
        V59.v600.items.push({file:f, an, skin:v595SkinFromName(f.name), mode:'replicar', audioSel:$('v600AudioAll').value});
        log('✓ '+f.name+(an.a1-an.a0 > 0.5 ? ' · buscador '+an.a0+'–'+an.a1+' s' : ' · no veo buscador (revisa los segundos)')); }catch(err){ log('✗ '+f.name+': '+err.message); } }
    // emparejado por orden (el número del nombre); se puede cambiar en la tabla si no cuadra
    V59.v600.items.forEach((r, i) => { if(!r._paired && V59.v600.audios[i]){ r.audioSel = 'suelto:'+i; r._paired = true; } });
    rows();
  };
  const drop = (zone, input, fn) => { zone.addEventListener('click', () => input.click()); input.addEventListener('change', () => { fn(input.files); input.value = ''; });
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('is-dragging'); }); zone.addEventListener('dragleave', () => zone.classList.remove('is-dragging'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('is-dragging'); fn(e.dataTransfer.files); }); };
  drop($('v600Drop'), $('v600Files'), take);
  drop($('v600ClipDrop'), $('v600ClipFiles'), fs => { V59.v600.clips.push(...[...fs].filter(f => isVideo(f.name) || /^video\//.test(f.type))); $('v600ClipInfo').textContent = V59.v600.clips.length ? V59.v600.clips.length+' clips: '+V59.v600.clips.map(f => f.name).join(', ') : ''; });
  $('v600ClipClear').addEventListener('click', () => { V59.v600.clips = []; $('v600ClipInfo').textContent = 'Se usarán los clips de la biblioteca con el nombre de la skin.'; });
  $('v600Clear').addEventListener('click', () => { V59.v600.items = []; V59.v600.audios = []; L.innerHTML = ''; $('v600Res').innerHTML = ''; rows(); });
  $('v600Load').addEventListener('click', async () => { const b = $('v600Load'); b.disabled = true; try{ await loadDrive(); }catch(e){ toast(e.message); } b.disabled = false; libInfo(); });
  $('v600Style').innerHTML = Object.entries(V600_STYLES).map(([k,v]) => '<option value="'+k+'">'+v+'</option>').join(''); $('v600Style').value = load('v600Style', 'skin');
  $('v600Style').addEventListener('change', () => save('v600Style', $('v600Style').value));
  $('v600Go').addEventListener('click', async () => {
    const b = $('v600Go'); b.disabled = true; V59.v600.busy = true; const files = [], P = 'PREMIAZO_VIDEOS_'+today()+'/'; $('v600Res').innerHTML = '';
    try{ if(!st.lib.length) await loadDrive(); libInfo(); let n = 0;
      const jobs = []; V59.v600.items.forEach(r => { if(r.mode !== 'otra') jobs.push(Object.assign({}, r, {mode:'replicar'})); if(r.mode !== 'replicar') jobs.push(Object.assign({}, r, {mode:'otra'})); });
      for(const [i,j] of jobs.entries()){
        const nm = String(i+1).padStart(2,'0')+'_REPLICA_'+v5Normalize(j.file.name.replace(/\.[^.]+$/,'')).replace(/^VIDEOPLAYBACK_?/,'')+(j.mode === 'otra' ? '_'+v5Normalize(j.skin||'SKIN') : '')+'_LUCKY1V1';
        log('Vídeo '+(i+1)+'/'+jobs.length+' ('+(j.mode === 'otra' ? 'otra skin' : 'réplica')+'): '+j.file.name);
        try{ const res = await v600Render(j, i, log); n++;
          files.push({path:P+'01_VIDEOS/'+nm+'.mp4', data:res.blob}, {path:P+'02_PORTADAS/'+nm+'.jpg', data:res.cover},
            {path:P+'03_TITULOS_Y_DESCRIPCIONES/'+nm+'.txt', data:new Blob(['TÍTULO\n'+res.tx.title+'\n\nDESCRIPCIÓN\n'+res.tx.desc+'\n\nCOMENTARIO FIJADO\n'+res.tx.pin+'\n'], {type:'text/plain'})});
          const card = document.createElement('div'); card.className = 'v600-out';
          card.innerHTML = '<video controls playsinline src="'+URL.createObjectURL(res.blob)+'"></video><img alt="Portada" src="'+URL.createObjectURL(res.cover)+'"><div><b>'+v596Esc(nm)+'</b><p class="hint">'+v596Esc(res.tx.title)+'</p><a download="'+nm+'.mp4" href="'+URL.createObjectURL(res.blob)+'">⬇ Vídeo</a> · <a download="'+nm+'.jpg" href="'+URL.createObjectURL(res.cover)+'">⬇ Portada</a></div>';
          $('v600Res').appendChild(card); log('✓ '+nm);
          if(j.mode === 'replicar' && $('v600Clips').checked){ const cl = await v596Clips(j.file, j.an, {skin:j.skin}, (m,l) => log(m,l)); cl.forEach(c => files.push({path:P+'04_CLIPS_PREMIAZO_Biblioteca_V2/'+c.folder+'/'+c.name, data:c.blob})); }
        }catch(err){ log('✗ '+j.file.name+': '+err.message); } }
      V59.v600.out = files;
      if(files.length){ const zip = await v594Zip(files), li = log('✓ '+n+' vídeos listos. Todo junto: '), a = document.createElement('a'); a.href = URL.createObjectURL(zip); a.download = 'PREMIAZO_VIDEOS_'+today()+'.zip'; a.textContent = '⬇ Descargar ZIP'; li.appendChild(a); }
    }catch(err){ log('✗ '+err.message); } finally{ V59.v600.busy = false; b.disabled = false; }
  });
  // ---------- portada desde mi vídeo ----------
  const C = () => V59.v600.cov;
  async function draw(){ const c = C(); if(!c) return; const k = c.cands[c.sel]; await seek(c.v, k.t);
    const ln = $('v600CovTitle').value === 'propio' ? [$('v600CovL1').value, $('v600CovL2').value] : v600Titles($('v600CovSkin').value)[+$('v600CovTitle').value] || ['',''];
    c.canvas = await v600Compose(c.v, k.src, {style:$('v600CovStyle').value, l1:ln[0], l2:ln[1], tag:$('v600CovTag').value, seed:c.sel+5});
    const pv = $('v600CovPrev'), g = pv.getContext('2d'); g.drawImage(c.canvas, 0, 0, pv.width, pv.height); $('v600CovDl').disabled = false; }
  function titles(){ const T = v600Titles($('v600CovSkin').value), cur = $('v600CovTitle').value;
    $('v600CovTitle').innerHTML = T.map((t,i) => '<option value="'+i+'">'+v596Esc(t.join(' '))+'</option>').join('') + '<option value="propio">✏ Escribir el mío…</option>';
    if(cur === 'propio') $('v600CovTitle').value = 'propio'; $('v600CovOwn').hidden = $('v600CovTitle').value !== 'propio'; }
  async function covTake(files){
    const f = [...files].find(x => isVideo(x.name) || /^video\//.test(x.type) || isImage(x.name)); if(!f) return;
    $('v600CovInfo').textContent = 'Analizando '+f.name+'…'; const old = C(); if(old){ URL.revokeObjectURL(old.u); }
    const u = URL.createObjectURL(f), v = isImage(f.name) ? await loadStill(u) : await loadVideo(u);
    let cands; if(v.isStill){ const src = {x:0, y:0, w:v.videoWidth, h:v.videoHeight}; cands = [{t:0, src, cut:!!v600Cutout(v, src)}]; } else cands = (await v600Candidates(v, {n:16})).slice(0, 6);
    V59.v600.cov = {u, v, cands, sel:0, file:f};
    const sk = v595SkinFromName(f.name); if(sk && !$('v600CovSkin').value) $('v600CovSkin').value = sk; titles();
    const thumbs = []; for(const [i,k] of cands.entries()){ await seek(v, k.t); const c = document.createElement('canvas'); c.width = 120; c.height = Math.round(120*k.src.h/k.src.w);
      c.getContext('2d').drawImage(v, k.src.x, k.src.y, k.src.w, k.src.h, 0, 0, c.width, c.height); thumbs.push('<button type="button" class="v600-th'+(i?'':' on')+'" data-i="'+i+'" title="'+k.t.toFixed(1)+' s'+(k.cut?' · skin recortable':'')+'"><img src="'+c.toDataURL('image/jpeg', 0.8)+'">'+(k.cut?'<i>✂</i>':'')+'</button>'); }
    $('v600CovThumbs').innerHTML = thumbs.join('');
    $('v600CovInfo').textContent = f.name+(cands[0].src.band ? ' · franja nítida detectada' : '')+(cands.some(k => k.cut) ? ' · skin recortable en '+cands.filter(k=>k.cut).length+' planos' : ' · no veo fondo de taquilla: va en marco');
    await draw();
  }
  drop($('v600CovDrop'), $('v600CovFile'), covTake);
  $('v600CovThumbs').addEventListener('click', e => { const t = e.target.closest('[data-i]'); if(!t || !C()) return; C().sel = +t.dataset.i; $('v600CovThumbs').querySelectorAll('.v600-th').forEach(x => x.classList.toggle('on', x === t)); draw(); });
  $('v600CovStyle').innerHTML = Object.entries(V600_STYLES).map(([k,v]) => '<option value="'+k+'">'+v+'</option>').join('');
  ['v600CovStyle','v600CovTag','v600CovL1','v600CovL2'].forEach(id => $(id).addEventListener('change', draw));
  $('v600CovTitle').addEventListener('change', () => { $('v600CovOwn').hidden = $('v600CovTitle').value !== 'propio'; draw(); });
  $('v600CovSkin').addEventListener('change', () => { titles(); draw(); });
  $('v600CovNext').addEventListener('click', () => { const c = C(); if(!c) return; const s = $('v600CovStyle'), keys = Object.keys(V600_STYLES); s.value = keys[(keys.indexOf(s.value)+1) % keys.length]; draw(); });
  $('v600CovDl').addEventListener('click', async () => { const c = C(); if(!c || !c.canvas) return; const a = document.createElement('a'); a.href = URL.createObjectURL(await v600Jpg(c.canvas));
    a.download = 'PORTADA__'+(v5Normalize($('v600CovSkin').value) || 'SKIN')+'__'+$('v600CovStyle').value+'.jpg'; a.click(); });
  titles(); libInfo(); setInterval(() => { if(document.body.classList.contains('adv')) return; const n = st.lib.length; if(n !== libInfo._n){ libInfo._n = n; libInfo(); } }, 2000);
})();

renderBasket(); setStatus(); showMarks();
window.PZ_V5_DEBUG = { templates:V5_TEMPLATES,plan:v5SelectBatch,clipsFor:v5TemplateClips,script:v5BuildScript };
window.PZ_DEBUG = { v59:{v600Compose, v600Candidates, v600Cutout, v600Band, v600Render, v600State:()=>V59.v600, v596Cover, v596State:()=>V59.v596, v596Analyze, v596Render, v596Clips, pickMusic:v595PickMusic, v595Replica:v595RenderReplica, v595FromRef:v595FromReference, v595Detect:v595DetectSkin, v595Rank:()=>V59.v595.lastRank, coverClip:v594CoverClip, makeCover:(...a)=>makeCover(...a), scan:v594Scan, classify:v594Classify, exportFrag:v594ExportFrag, analyzer:V594A, plan:v594Plan, run:v594Run, prepJob:v594PrepareJob, zip:v594Zip, feasible:v594Feasible, pub:pubTexts, origins:v593Origins, prepare:v59PrepareAuto, attach:v592Attach, hook:v592Hook, replica:v592PrepareReplica, ordered:v59OrderedTemplates, compose:v53Compose, validate:v53ValidateAndPlan, candidates:v53Candidates, roleMatch:v53RoleMatch, planBatch:v59PlanBatch, applyMasks:v59ApplyMasks, maskCfg:v59MaskCfg, saveMasks:v59SaveMasks, userMasks:v59UserMasks, state:V59, templates:V53_TEMPLATES, defaults:V54_DEFAULT_TEMPLATES, hist}, st, S, render, plan, planMachine, normalizeLoudness, measureLufs, addToBasket, renderLib, planLote, skinPriority, clipsFor, tokenEvidence, pickRewardPath, loteOrder, makeScript, pubTexts, inferReward, ownMap, hookMedia, tweetMedia, scoreClip, pickRanked, coherentSkinSequence, editorialAllowed };
})();
