"""v5.9.6 · Réplica directa para Lucky 1V1 en Google Chrome headless: sube las referencias V7–V11 a la pestaña Replicar
y pulsa «Generar réplicas Lucky 1V1» (lo hace la propia app).
Carga la biblioteca local completa (clips, imágenes, audios originales y música libre), ejecuta el módulo
de producción de la app (v594Run) con un plan explícito de 20 Shorts y guarda cada archivo generado.
Modo «plan»: solo prepara los montajes (sin renderizar) para revisar las escenas elegidas.
Uso: python3 replica_lucky.py SRV OUT - ref1.mp4,ref2.mp4,..."""
import http.server, json, os, socketserver, sys, threading, base64, time
from playwright.sync_api import sync_playwright
SRV, OUT = sys.argv[1], sys.argv[2]; MODE = sys.argv[3] if len(sys.argv) > 3 else 'render'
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


FILES = sys.argv[4].split(',')
log = []
def say(*a): t = ' '.join(map(str, a)); print(t, flush=True); log.append(t)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required', '--mute-audio'])
    pg = b.new_page(viewport={'width': 1400, 'height': 1000}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/app/index.html'); pg.wait_for_function('window.PZ_DEBUG')
    pg.evaluate("""async(media)=>{ const st=PZ_DEBUG.st; st.lib=[]; for(const [i,m] of media.entries()){ if(!/^(07_|06_)/.test(m.folder)) continue; const bl=await (await fetch(m.url)).blob();
      st.lib.push({id:'loc_'+i,name:m.name,folder:m.folder,size:bl.size,src:'local',file:new File([bl],m.name,{type:bl.type})}); } PZ_DEBUG.renderLib(); }""", media)
    pg.click('#tabs button[data-tab="replicar"]')
    pg.set_input_files('#v596Files', FILES)
    pg.wait_for_function("!document.getElementById('v596Go').disabled", timeout=300000, polling=1000)
    say(json.dumps(pg.evaluate("PZ_DEBUG.v59.v596State().refs.map(r=>({f:r.file.name,a:r.audio&&r.audio.name,split:r.an.split,a0:r.an.a0,a1:r.an.a1,code:r.an.code,cuts:r.an.cuts}))"), ensure_ascii=False))
    pg.click('#v596Go'); pg.wait_for_timeout(1000)
    pg.wait_for_function("!document.getElementById('v596Go').disabled", timeout=1800000, polling=2000)
    say('\n'.join(pg.evaluate("[...document.querySelectorAll('#v596Log li')].map(l=>l.textContent)")))
    n = pg.evaluate("PZ_DEBUG.v59.v596State().out.length")
    for k in range(n):
        path, d = pg.evaluate("""async(k)=>{ const f=PZ_DEBUG.v59.v596State().out[k]; const u=new Uint8Array(await f.data.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return [f.path, btoa(s)]; }""", k)
        dst = os.path.join(OUT, path); os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, 'wb').write(base64.b64decode(d))
    say('archivos:', n, '· errores de página:', errs or 'ninguno'); b.close()
open(os.path.join(OUT, 'log_directa.txt'), 'w').write('\n'.join(log))
