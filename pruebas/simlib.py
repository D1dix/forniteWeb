"""Construye una biblioteca simulada (solo nombres y carpetas) a partir de los índices reales."""
import csv, io, json, os, sys
OUT = sys.argv[1]
items = []
def add(path, size=1000000):
    path = path.replace('PREMIAZO_Biblioteca_V2/','')
    folder, name = path.rsplit('/',1)
    items.append({'id':'d_'+str(len(items)), 'did':str(len(items)), 'name':name, 'folder':folder, 'size':size, 'src':'drive', 'created':0})
t = open('/home/claude/work/indice.txt', encoding='utf-8-sig').read().replace('\\_','_').replace('\\','')
for r in csv.DictReader(io.StringIO(t)):
    d = (r.get('destino') or '').strip()
    if '/' in d and not d.startswith('(') and not d.startswith('07_'): add(d)
sub = {'Menu_con_el_codigo':'07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo', 'Variantes':'07_CLIPS_NUESTRO_MAPA/Variantes'}
for root, _, files in os.walk('/home/claude/lib/07'):
    s = os.path.basename(root)
    for f in files: add((sub.get(s) or '07_CLIPS_NUESTRO_MAPA/Gameplay/'+s)+'/'+f)
for p in ['01_RECORRIDOS_LARGOS/MAPA__recorrido_largo__sala_maquinas_y_pasillo__ID06__D16p3s.mp4','01_RECORRIDOS_LARGOS/MAPA__recorrido_largo__xp_hacia_pasillo_boveda__ID05__D23p0s.mp4',
          '01_RECORRIDOS_LARGOS/MAPA__recorrido_largo__zona_de_xp__ID04__D14p0s.mp4','01_RECORRIDOS_LARGOS/MAPA__recorrido_largo__zona_xp_y_portales__ID01__D15p4s.mp4',
          '02_RECORRIDOS_MEDIOS/MAPA__recorrido_medio__entrada_y_maquina_central__ID02__D7p4s.mp4','02_RECORRIDOS_MEDIOS/MAPA__recorrido_medio__zona_portales_y_maquina__ID03__D8p2s.mp4']:
    add('07_CLIPS_NUESTRO_MAPA/Gameplay/'+p)
add('07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo/MAPA__menu_buscar_codigo_2678-6238-9804.mp4')
# paquete acumulado (subido a Drive por Diego): todas las rutas del índice maestro
for r in csv.DictReader(open('/home/claude/out/PREMIAZO_PAQUETE_ACUMULADO_2026-12-02/INDICES/INDICE_MAESTRO.csv', encoding='utf-8-sig'), delimiter=';'):
    add(r['archivo'])
# v5.9.1: recursos nuevos
for root,_,files in [*os.walk('/home/claude/v591/pkg'), *[(r.replace('/home/claude/v592/pkg','/home/claude/v591/pkg'),d,f) for r,d,f in []]]:
    for f in files: add(os.path.relpath(os.path.join(root,f),'/home/claude/v591/pkg'))
for root,_,files in os.walk('/home/claude/v592/pkg'):
    for f in files: add(os.path.relpath(os.path.join(root,f),'/home/claude/v592/pkg'))
for f in os.listdir('/home/claude/v594/music'): add('06_MUSICA_Y_SONIDOS/Musica_libre/'+f)
# sin duplicados exactos de ruta
seen=set(); out=[]
for it in items:
    k=(it['folder']+'|'+it['name']).lower()
    if k in seen: continue
    seen.add(k); out.append(it)
json.dump(out, open(OUT,'w'), ensure_ascii=False)
print(len(out), 'archivos simulados')
