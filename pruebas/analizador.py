"""v5.9.4 · Analizador de vídeos largos en Chrome headless (sin IA): sube un vídeo de prueba con tramos útiles,
negro, imagen congelada y un tramo repetido; comprueba descartes, recorta los fragmentos útiles y los añade a la biblioteca."""
import http.server, json, os, socketserver, sys, threading, base64
from playwright.sync_api import sync_playwright
SRV, VID, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=SRV, **k)
    def log_message(self, *a): pass
httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page(viewport={'width':1400,'height':1000}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/app/index.html'); pg.wait_for_function('window.PZ_DEBUG')
    pg.evaluate("document.getElementById('v594AFold').open=true; document.querySelector('[data-tab=biblioteca],[data-tab=\"biblioteca\"]')?.click()")
    pg.set_input_files('#v594AFiles', VID); pg.uncheck('#v594AAI')
    pg.evaluate("document.getElementById('v594AGo').click()")
    pg.wait_for_function("/✓|Error/.test(document.getElementById('v594AStatus').textContent)", timeout=180000)
    st = pg.evaluate("document.getElementById('v594AStatus').textContent")
    frs = pg.evaluate("PZ_DEBUG.v59.analyzer.frags.map(f=>({a:f.a,b:f.b,cat:f.cat||'',conf:f.conf||'',discard:f.discard||'',keep:!!f.keep,motion:+f.motion.toFixed(1)}))")
    print(st); print(json.dumps(frs, ensure_ascii=False, indent=0))
    pg.evaluate("document.getElementById('v594AExport').click()")
    pg.wait_for_function("/clips añadidos|Error/.test(document.getElementById('v594AStatus').textContent)", timeout=300000)
    print(pg.evaluate("document.getElementById('v594AStatus').textContent"))
    items = pg.evaluate("PZ_DEBUG.v59.analyzer.items.map(i=>({name:i.name,folder:i.folder,size:i.size, enLib:PZ_DEBUG.st.lib.includes(i)}))")
    print(json.dumps(items, ensure_ascii=False, indent=0))
    for k,it in enumerate(items):
        d = pg.evaluate("""async(k)=>{ const u=new Uint8Array(await PZ_DEBUG.v59.analyzer.items[k].file.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); }""", k)
        open(os.path.join(OUT, it['name']), 'wb').write(base64.b64decode(d))
    print('Drive visible:', pg.evaluate("!document.getElementById('v594ADrive').hidden"), '(no se pulsa: no se sube nada)')
    pg.screenshot(path=os.path.join(OUT, 'analizador.png'), full_page=False)
    print('Errores de página:', errs or 'ninguno'); b.close()
