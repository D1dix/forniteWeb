"""v5.9.4 · Primer lote real de producción en Google Chrome headless.
Carga la biblioteca local completa (clips, imágenes, audios originales y música libre), ejecuta el módulo
de producción de la app (v594Run) con un plan explícito de 20 Shorts y guarda cada archivo generado.
Modo «plan»: solo prepara los montajes (sin renderizar) para revisar las escenas elegidas.
Uso: python3 produccion.py SRV OUT [plan|render] [n1,n2,...]"""
import http.server, json, os, socketserver, sys, threading, base64, time
from playwright.sync_api import sync_playwright
SRV, OUT = sys.argv[1], sys.argv[2]; MODE = sys.argv[3] if len(sys.argv) > 3 else 'render'
ONLY = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=SRV, **k)
    def log_message(self, *a): pass
httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
EXT = ('.mp4', '.png', '.jpg', '.jpeg', '.wav', '.mp3', '.m4a')
FOLD = {'07': '07_CLIPS_NUESTRO_MAPA/Gameplay', '02': '02_SKINS', '11': '11_GAMEPLAY_BR', '01': '01_TOKEN'}
media, seen = [], set()
def add(url, name, folder):
    if name in seen: return
    seen.add(name); media.append({'url': url, 'name': name, 'folder': folder})
# 1) Biblioteca V2 acumulada (nombres de carpeta reales de Drive), 2) paquetes v5.9.1/v5.9.2, 3) clips base, 4) música libre
for base in ('acu', 'pkg', 'pkg592'):
    for root, _, files in os.walk(os.path.join(SRV, base), followlinks=True):
        for f in sorted(files):
            if f.lower().endswith(EXT):
                rel = os.path.relpath(os.path.join(root, f), os.path.join(SRV, base)); add('/' + base + '/' + rel, f, os.path.dirname(rel))
for root, _, files in os.walk(os.path.join(SRV, 'media'), followlinks=True):
    for f in sorted(files):
        if not f.lower().endswith(EXT): continue
        rel = os.path.relpath(os.path.join(root, f), os.path.join(SRV, 'media')); top, *mid = rel.split('/')[:-1]; sub = '/'.join(mid)
        folder = '07_CLIPS_NUESTRO_MAPA/' + sub if top == '07' and sub in ('Menu_con_el_codigo', 'Variantes') else FOLD[top] + ('/' + sub if sub else '')
        add('/media/' + rel, f, folder)
for f in sorted(os.listdir(os.path.join(SRV, 'music'))): add('/music/' + f, f, '06_MUSICA_Y_SONIDOS/Musica_libre')

F = {  # familia → (etiqueta, categoría, plantillas, audio)
 'skin_replica': ('Skin · réplica audio viral', 'FREE_SKIN', None, 'viral'),
 'skin_planos': ('Skin · planos distintos', 'FREE_SKIN', ['V594_SKIN_PLANOS'], 'music'),
 'skin_pregunta': ('Skin · pregunta', 'FREE_SKIN', ['V594_SKIN_PREGUNTA'], 'music'),
 'skin_viral': ('Skin · viral + mapa', 'FREE_SKIN', ['V591_VIRAL_SKIN_GAMEPLAY', 'V591_VIRAL_SKIN_REGALO'], 'music'),
 'skin_comparacion': ('Skin · comparación de variantes', 'FREE_SKIN', ['V594_COMPARACION_VARIANTES'], 'music'),
 'skin_recompensa': ('Skin · recompensa real', 'FREE_SKIN', ['V594_RECOMPENSA_APARTE', 'V59_SKIN_B_15', 'V59_SKIN_A_17'], 'music'),
 'reaccion': ('Reacción', 'FREE_SKIN', ['V594_REACCION_SKIN'], 'music'),
 'regalos': ('Regalos y salas secretas', 'MAP_DISCOVERY', ['V594_REGALO_GIGANTE', 'V591_VIRAL_ISLAS_REGALOS'], 'music'),
 'secretos': ('Secretos de otras islas', 'MAP_DISCOVERY', ['V594_SECRETO_ISLA', 'V59_ISLAS_GAMEPLAY_18'], 'music'),
 'token': ('Tokens y recompensas', 'FREE_TOKEN', ['V594_TOKEN_NOTICIA_BR', 'V59_V5_TOKEN_BR', 'V59_TOKEN_NOTICIA_COFRE_20', 'V591_VIRAL_TOKEN'], 'music'),
 'meme': ('Momentos y memes', 'MAP_DISCOVERY', ['V594_MEME_BR'], 'music'),
 'promo': ('Promoción Lucky 1V1', 'MAP_DISCOVERY', ['V594_LUCKY_PROMO_A', 'V594_LUCKY_PROMO_B', 'V59_MAPA_LUCKY_15'], 'music'),
}
PLAN = [  # (familia, skin, idioma, plantillas preferidas opcionales)
 ('skin_replica', 'YURI', 'es', None),
 ('skin_pregunta', 'YURI', 'en', None),
 ('skin_planos', 'YURI', 'es', None),
 ('skin_replica', 'NATSUKI', 'es', None),
 ('skin_viral', 'NATSUKI', 'en', ['V591_VIRAL_SKIN_GAMEPLAY']),
 ('skin_viral', 'NATSUKI', 'es', ['V591_VIRAL_SKIN_REGALO']),
 ('skin_comparacion', 'TREASURE_HUNTER_HOPE_DORADA', 'es', None),
 ('skin_pregunta', 'TREASURE_HUNTER_HOPE_DORADA', 'en', None),
 ('skin_viral', 'TREASURE_HUNTER_HOPE_DORADA', 'es', ['V591_VIRAL_SKIN_GAMEPLAY', 'V591_VIRAL_SKIN_REGALO']),
 ('skin_replica', 'ARIELLA', 'es', None),
 ('skin_recompensa', 'SCOTT_PILGRIM', 'en', None),
 ('regalos', '', 'es', ['V594_REGALO_GIGANTE']),
 ('regalos', '', 'en', ['V591_VIRAL_ISLAS_REGALOS', 'V594_REGALO_GIGANTE']),
 ('secretos', '', 'es', ['V594_SECRETO_ISLA']),
 ('token', '', 'es', ['V594_TOKEN_NOTICIA_BR']),
 ('token', '', 'en', ['V59_V5_TOKEN_BR', 'V591_VIRAL_TOKEN', 'V59_TOKEN_NOTICIA_COFRE_20']),
 ('meme', '', 'es', None),
 ('reaccion', 'MIDAS_DORADO', 'es', None),
 ('promo', '', 'es', ['V594_LUCKY_PROMO_A']),
 ('promo', '', 'en', ['V594_LUCKY_PROMO_B']),
]
def job(fam, skin, lang, tpls):
    lab, cat, dt, audio = F[fam]
    return {'family': fam, 'label': lab, 'cat': cat, 'skin': skin, 'lang': lang, 'tpls': tpls or dt, 'audio': audio}
JOBS = [job(*p) for p in PLAN]
idx = ONLY or list(range(1, len(JOBS) + 1))
log = []
def say(*a): s = ' '.join(map(str, a)); print(s, flush=True); log.append(s)
OPTS = {'count': len(JOBS), 'lang': 'ambos', 'themes': [], 'maxDur': 0, 'audio': 'auto', 'covers': True, 'texts': True, 'drive': False, 'recursos': 'todos'}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required', '--mute-audio'])
    pg = b.new_page(viewport={'width': 1400, 'height': 1000}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/app/index.html'); pg.wait_for_function('window.PZ_DEBUG')
    pg.evaluate("""async(media)=>{ const st=PZ_DEBUG.st; st.lib=[]; for(const [i,m] of media.entries()){ const bl=await (await fetch(m.url)).blob();
      st.lib.push({id:'loc_'+i,name:m.name,folder:m.folder,size:bl.size,src:'local',file:new File([bl],m.name,{type:bl.type})}); }
      PZ_DEBUG.renderLib(); }""", media)
    say('Recursos cargados:', len(media), '· música:', sum(1 for m in media if m['folder'].startswith('06_MUSICA')))
    jobs = [JOBS[i - 1] for i in idx]
    if MODE == 'plan':
        for i, j in zip(idx, jobs):
            r = pg.evaluate("""(j)=>{ const D=PZ_DEBUG, $=id=>document.getElementById(id); let notes;
              try{ notes=D.v59.prepJob(j); }catch(e){ return {error:e.message}; }
              const pl=D.v59.validate(); return {tpl:D.st.v53TemplateId, hook:$('hook').value, audio:D.st.v592Audio?D.st.v592Audio.label:($('libMusic').selectedOptions[0]||{}).textContent,
                total:pl.total, err:pl.error||'', notes, scenes:D.st.basket.map(b=>b.dur+'s '+b.item.name)}; }""", j)
            say(f'\n{i:02d} {j["family"]} {j["skin"]} [{j["lang"]}] →', json.dumps(r, ensure_ascii=False, indent=1))
    else:
        t0 = time.time()
        res = pg.evaluate("""async(a)=>{ const [opts,jobs]=a; const r=await PZ_DEBUG.v59.run(opts, jobs); if(!r) return {error:'sin resultado'};
          return {rows:r.rows, files:PZ_DEBUG.st.v594Files.map(f=>f.path), zip:r.zip.size}; }""", [OPTS, jobs])
        say('Tiempo de generación:', round(time.time() - t0), 's')
        if res.get('error'): say('✗', res['error'])
        else:
            for k, path in enumerate(res['files']):
                data = pg.evaluate("""async(k)=>{ const f=PZ_DEBUG.st.v594Files[k]; const bl=f.data instanceof Blob?f.data:new Blob([f.data]);
                  const u=new Uint8Array(await bl.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); }""", k)
                dst = os.path.join(OUT, path); os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, 'wb').write(base64.b64decode(data))
            # ZIP generado por la propia app, descargado por trozos para verificarlo con unzip -t
            size = res['zip']; CH = 8 << 20
            with open(os.path.join(OUT, 'ZIP_DE_LA_APP.zip'), 'wb') as fz:
                for off in range(0, size, CH):
                    d = pg.evaluate("""async(a)=>{ const u=new Uint8Array(await PZ_DEBUG.st.v594Zip.slice(a[0],a[0]+a[1]).arrayBuffer()); let s='';
                      for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); }""", [off, CH])
                    fz.write(base64.b64decode(d))
            log_ui = pg.evaluate("[...document.querySelectorAll('#v594Log li')].map(l=>l.textContent)")
            say('\n'.join(log_ui)); json.dump(res['rows'], open(os.path.join(OUT, 'filas.json'), 'w'), ensure_ascii=False, indent=1)
    say('\nErrores de página:', errs or 'ninguno'); b.close()
open(os.path.join(OUT, 'log_' + MODE + '.txt'), 'w').write('\n'.join(log))
