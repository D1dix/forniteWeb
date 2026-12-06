"""Prueba de la interfaz v5.9 en Google Chrome headless: botones reales, sin Drive (biblioteca local)."""
import http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
SRV, OUT, PLANTILLAS = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=SRV, **k)
    def log_message(self, *a): pass
httpd = socketserver.TCPServer(('127.0.0.1', 0), H); port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
FOLD = {'07':'07_CLIPS_NUESTRO_MAPA/Gameplay', '02':'02_SKINS', '11':'11_GAMEPLAY_BR', '01':'01_TOKEN'}
media = []
for root, _, files in os.walk(os.path.join(SRV, 'media')):
    for f in sorted(files):
        if not f.lower().endswith(('.mp4','.png','.jpg')): continue
        rel = os.path.relpath(os.path.join(root, f), os.path.join(SRV, 'media')).replace(os.sep, '/')
        top, *mid = rel.split('/')[:-1]; sub = '/'.join(mid)
        folder = '07_CLIPS_NUESTRO_MAPA/'+sub if top=='07' and sub in ('Menu_con_el_codigo','Variantes') else FOLD[top]+('/'+sub if sub else '')
        media.append({'url':'/media/'+rel, 'name':f, 'folder':folder})
res = {}; fails = []
def check(c, msg):
    print(('  ✓ ' if c else '  ✗ ')+msg, flush=True)
    if not c: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required','--mute-audio'])
    pg = b.new_page(viewport={'width':1400, 'height':1100}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: (errs.append('DIALOGO '+d.message), d.dismiss()))
    pg.goto(f'http://127.0.0.1:{port}/app/index.html'); pg.wait_for_function('window.PZ_DEBUG')
    pg.evaluate("""async(media)=>{ const st=PZ_DEBUG.st; st.lib=[]; for(const [i,m] of media.entries()){ const bl=await (await fetch(m.url)).blob();
      st.lib.push({id:'loc_'+i,name:m.name,folder:m.folder,size:bl.size,src:'local',file:new File([bl],m.name,{type:bl.type})}); } }""", media)
    pg.screenshot(path=os.path.join(OUT,'01_crear.png'), full_page=False)
    check(pg.is_visible('#v59IslandMode'), 'selector de islas visible en la pantalla principal')
    # ---- Máscaras
    pg.click('#tabs button[data-tab="herramientas"]')
    pg.wait_for_function("document.getElementById('v59MaskSrc').options.length>5")
    target = pg.evaluate("PZ_DEBUG.st.lib.find(x=>/pasillo_rosa/.test(x.name)).id")
    pg.select_option('#v59MaskSrc', target)
    pg.wait_for_function("/Listo/.test(document.getElementById('v59MaskStatus').textContent)", timeout=30000)
    pg.locator('#v59MaskOverlay').scroll_into_view_if_needed(); pg.evaluate('window.scrollBy(0,-160)'); box = pg.locator('#v59MaskOverlay').bounding_box()
    pg.mouse.move(box['x']+box['width']*0.30, box['y']+box['height']*0.10); pg.mouse.down()
    pg.mouse.move(box['x']+box['width']*0.60, box['y']+box['height']*0.20, steps=6); pg.mouse.up()
    check(pg.locator('#v59MaskList tr[data-mi]').count()==1, 'arrastrar crea una zona de máscara')
    pg.fill('#v59MaskList tr[data-mi] [data-k="label"]', 'nombre jugador')
    pg.click('#v59Fwd'); pg.click('#v59Fwd'); time.sleep(0.3)
    pg.select_option('#v59DrawMode', 'key')
    pg.locator('#v59MaskOverlay').scroll_into_view_if_needed(); pg.evaluate('window.scrollBy(0,-160)'); box = pg.locator('#v59MaskOverlay').bounding_box()
    pg.mouse.move(box['x']+box['width']*0.40, box['y']+box['height']*0.12); pg.mouse.down()
    pg.mouse.move(box['x']+box['width']*0.70, box['y']+box['height']*0.22, steps=6); pg.mouse.up()
    nkeys = pg.evaluate("(PZ_DEBUG.v59.state.edit.cfg.masks[0].keys||[]).length")
    check(nkeys==2, 'segunda posición (seguimiento) añadida a la misma zona (%d posiciones · celda: %r)' % (nkeys, pg.inner_text('#v59MaskList tr[data-mi] td:nth-child(7)')))
    pg.uncheck('#v59FocusAuto'); pg.fill('#v59FocusX', '0.35'); pg.dispatch_event('#v59FocusX', 'input')
    pg.click('#v59MaskSave')
    saved = pg.evaluate("JSON.parse(localStorage.getItem('premiazo_v1_v59Masks')||'{}')")
    k = [x for x in saved if 'pasillo_rosa' in x]
    check(bool(k) and saved[k[0]]['masks'][0]['label']=='nombre jugador' and abs(saved[k[0]]['focusX']-0.35)<1e-6, 'máscara y encuadre guardados por archivo')
    pg.screenshot(path=os.path.join(OUT,'02_mascaras.png'), full_page=True)
    # ---- Plantillas
    pg.click('#v59TplFold summary')
    pg.set_input_files('#v59TplFile', PLANTILLAS)
    pg.wait_for_selector('#v59TplSave')
    check(pg.locator('#v59TplReport .v59-imp').count()==6, 'PLANTILLAS.json: 6 plantillas en el informe de validación')
    pg.click('#v59TplSave'); time.sleep(0.3)
    n_imp = pg.evaluate("Object.values(PZ_DEBUG.v59.templates).filter(t=>t.imported).length")
    check(n_imp==6, 'las 6 plantillas importadas quedan en el motor (%d)' % n_imp)
    check(pg.evaluate("JSON.parse(localStorage.getItem('premiazo_v1_v59Templates')).length")==6, 'persistidas en el navegador')
    pg.screenshot(path=os.path.join(OUT,'03_plantillas.png'), full_page=True)
    # ---- Eventos
    pg.click('#v59EvFold summary'); pg.click('#v59EvList tr[data-eid="horas_tesoro_2026_12_05"]')
    check(pg.input_value('#v59EvSource').startswith('@Jorge_Most'), 'evento cargado en el formulario')
    pg.fill('#v59EvNotes', 'nota de prueba'); pg.click('#v59EvSave')
    check('Evento guardado' in pg.inner_text('#v59EvStatus'), 'evento guardado')
    # ---- Replicar: análisis IA + guardar como plantilla
    pg.click('#tabs button[data-tab="replicar"]')
    ref = os.path.join(SRV, 'media/07/03_RECORRIDOS_CORTOS/MAPA__recorrido_corto__pasillo_rosa__ID08__D6p0s.mp4')
    pg.set_input_files('#v58PickFiles', ref)
    tmp = os.path.join(OUT, 'analisis.json'); json.dump({'scenes':[{'start':0,'end':2.0,'rol':'CODIGO'},{'start':2.0,'end':4.5,'role':'island_gameplay'},{'start':4.5,'end':6.0,'rol':'interaccion X'}]}, open(tmp,'w'))
    pg.set_input_files('#v59ImportAnalysis', tmp)
    pg.wait_for_function("document.querySelectorAll('#v58Cuts .v59-src-ia').length===3", timeout=15000)
    roles = pg.evaluate("[...document.querySelectorAll('#v58Cuts select[data-field=role]')].map(s=>s.value)")
    check(roles==['island_code','island_gameplay','machine_x'], 'análisis IA convertido en funciones de escena: %s' % roles)
    pg.screenshot(path=os.path.join(OUT,'04_replicar.png'), full_page=True)
    pg.click('#v59SaveAsTemplate'); pg.wait_for_selector('#v59TplSave')
    check(pg.locator('#v59TplReport .v59-imp').count()==1, 'Replicar → plantilla reutilizable (informe de validación)')
    pg.click('#tabs button[data-tab="replicar"]'); pg.locator('#v58Cuts .v59-cutmask').nth(1).click()
    pg.wait_for_function("/Listo/.test(document.getElementById('v59MaskStatus').textContent)", timeout=30000)
    check(pg.evaluate("document.getElementById('v59MaskSrc').value.startsWith('v58_') && Math.abs(document.getElementById('v59MaskVideo').currentTime-2)<0.1"), 'botón Máscaras de un fragmento abre el editor en su segundo')
    pg.screenshot(path=os.path.join(OUT,'04b_mascara_fragmento.png'), full_page=False)
    # ---- Crear Short automáticamente (botón principal), solo Lucky, token
    pg.click('#tabs button[data-tab="crear"]')
    pg.evaluate("()=>{document.getElementById('simpleSaveDrive').checked=false; document.getElementById('useMusic').checked=false;}")
    pg.select_option('#v59IslandMode', 'lucky'); pg.click('[data-v51-cat="MAP_DISCOVERY"]')
    pg.click('#btnSimpleCreate')
    pg.wait_for_function("/terminado|No se ha podido/.test(document.getElementById('simpleProgress').textContent)", timeout=240000)
    st1 = pg.inner_text('#simpleProgress'); check('terminado' in st1, 'Crear Short automáticamente: '+st1[:120])
    t1 = pg.evaluate("PZ_DEBUG.st.v53TemplateId")
    # ---- Lote de 2 con el mismo motor
    pg.evaluate("()=>{document.getElementById('simpleBatch').open=true; const ln=document.getElementById('loteN'); if(![...ln.options].some(o=>o.value==='2')) ln.add(new Option('2','2')); ln.value='2'; document.getElementById('batchTemplates').checked=true; document.getElementById('loteDrive').checked=false; document.getElementById('loteAICover').checked=false;}")
    pg.click('#btnLote')
    pg.wait_for_function("/Terminado|Hoy ya|No encuentro/.test(document.getElementById('loteLog').textContent)", timeout=480000)
    lote = pg.inner_text('#loteLog'); print(lote)
    check('Terminado: 2 de 2' in lote, 'lote de 2 Shorts con el motor v5.9')
    pg.screenshot(path=os.path.join(OUT,'05_lote.png'), full_page=True)
    check(not [e for e in errs if 'DIALOGO' in e], 'ningún diálogo del navegador')
    print('Errores JS:', [e for e in errs] or 'ninguno')
    b.close()
print('\n'+('✗ %d fallos' % len(fails) if fails else '✓ Interfaz: todas las comprobaciones superadas'))
sys.exit(1 if fails else 0)
