"""v6.0 · Modo fácil en Chrome headless: suelta videoplayback_15/18 + audios, «Las dos versiones» con BARRICADE (clips soltados) y música aleatoria en el 18;
después genera las 4 portadas a partir del vídeo de desbloqueo de Barricade. Uso: python3 modo_facil.py CARPETA_SALIDA (rutas locales del espacio de trabajo)."""
import http.server, json, os, socketserver, sys, threading, base64
from playwright.sync_api import sync_playwright
SRV='/home/claude/srv600'; OUT=sys.argv[1]; os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory=SRV,**k)
    def log_message(self,*a): pass
httpd=socketserver.ThreadingTCPServer(('127.0.0.1',0),H); port=httpd.server_address[1]; threading.Thread(target=httpd.serve_forever,daemon=True).start()
media=[]
for base,fold in (('acu',None),('music','06_MUSICA_Y_SONIDOS/Musica_libre'),('skins','02_SKINS')):
    for root,_,files in os.walk(os.path.join(SRV,base),followlinks=True):
        for f in sorted(files):
            if not f.lower().endswith(('.mp4','.mp3','.m4a')): continue
            rel=os.path.relpath(os.path.join(root,f),os.path.join(SRV,base))
            folder=fold+('/'+os.path.dirname(rel) if fold=='02_SKINS' and os.path.dirname(rel) else '') if fold else os.path.dirname(rel)
            if fold is None and not folder.startswith('07_'): continue
            media.append({'url':'/'+base+'/'+rel,'name':f,'folder':folder})
N='/home/claude/v600/named/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required','--mute-audio'])
    pg=b.new_page(viewport={'width':1400,'height':1000}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/app/index.html'); pg.wait_for_function('window.PZ_DEBUG')
    pg.screenshot(path=OUT+'/ui_inicio.png')
    pg.evaluate("""async(media)=>{ const st=PZ_DEBUG.st; st.lib=[]; for(const [i,m] of media.entries()){ const bl=await (await fetch(m.url)).blob();
      st.lib.push({id:'loc_'+i,name:m.name,folder:m.folder,size:bl.size,src:'local',file:new File([bl],m.name,{type:bl.type})}); } }""", media)
    pg.wait_for_timeout(2500)
    print(pg.inner_text('#v600LibInfo'))
    pg.set_input_files('#v600Files',[N+'videoplayback_15.mp4',N+'videoplayback_18.mp4',N+'videoplayback_3.m4a',N+'videoplayback_5.m4a'])
    pg.wait_for_function("PZ_DEBUG.v59.v600State().items.length==2",timeout=300000)
    pg.set_input_files('#v600ClipFiles',['/home/claude/v600/up/BARRICADE_desbloqueo.mp4'])
    pg.select_option('#v600Table select[data-i="0"][data-k="mode"]','ambos'); pg.fill('#v600Table input[data-i="0"][data-k="skin"]','BARRICADE'); pg.dispatch_event('#v600Table input[data-i="0"][data-k="skin"]','change')
    pg.select_option('#v600Table select[data-i="1"][data-k="audioSel"]','random')
    print(json.dumps(pg.evaluate("PZ_DEBUG.v59.v600State().items.map(r=>({f:r.file.name,mode:r.mode,skin:r.skin,a:r.audioSel,a0:r.an.a0,a1:r.an.a1,split:r.an.split,code:r.an.code}))")))
    pg.screenshot(path=OUT+'/ui_tabla.png',full_page=True)
    pg.click('#v600Go'); pg.wait_for_timeout(1500)
    pg.wait_for_function("!document.getElementById('v600Go').disabled",timeout=1800000,polling=2000)
    print('\n'.join(pg.evaluate("[...document.querySelectorAll('#v600Log li')].map(l=>l.textContent)")))
    n=pg.evaluate("PZ_DEBUG.v59.v600State().out.length")
    for k in range(n):
        path,d=pg.evaluate("""async(k)=>{ const f=PZ_DEBUG.v59.v600State().out[k]; const u=new Uint8Array(await f.data.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return [f.path, btoa(s)]; }""",k)
        dst=os.path.join(OUT,path); os.makedirs(os.path.dirname(dst),exist_ok=True); open(dst,'wb').write(base64.b64decode(d))
    pg.screenshot(path=OUT+'/ui_resultado.png',full_page=True)
    # portada desde mi vídeo
    pg.set_input_files('#v600CovFile',['/home/claude/v600/up/BARRICADE_desbloqueo.mp4'])
    pg.wait_for_function("!document.getElementById('v600CovDl').disabled",timeout=120000)
    print(pg.inner_text('#v600CovInfo'))
    for st in ['skin','panel','marco','clasica']:
        pg.select_option('#v600CovStyle',st); pg.wait_for_timeout(2500)
        d=pg.evaluate("PZ_DEBUG.v59.v600State().cov.canvas.toDataURL('image/jpeg',0.9)")
        open(OUT+f'/portada_{st}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
    pg.screenshot(path=OUT+'/ui_portada.png',full_page=True)
    print('errores:',errs or 'ninguno'); b.close()
