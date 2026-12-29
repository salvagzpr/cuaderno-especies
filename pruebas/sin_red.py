# Prepara una ruta con conexión, corta toda la red, vuelve a abrir la aplicación y comprueba mapa, perfil, notas y fotos.
# Uso: PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1 python3 pruebas/sin_red.py copia.json carpeta_bibliotecas
import os;os.environ['PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS']='1'
from simulador import *
from simulador import h,TE
import subprocess,time
S=subprocess.Popen(['python3','-m','http.server','8125','--bind','127.0.0.1'],cwd=RA,stdout=-3,stderr=-3);time.sleep(1);RED=[True];FALLOS=[]
def ruta(r):
    if not RED[0]: FALLOS.append(r.request.url);return r.abort()
    return r.continue_() if '127.0.0.1' in r.request.url else h(r)
G='<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="37.94" lon="-5.76"><name>Fuente</name><desc>Agua todo el año</desc><link href="https://s1.wklcdn.com/image_1/2/3/4_tn.jpg"/></wpt><trk><name>Prueba</name><trkseg><trkpt lat="37.93" lon="-5.76"/><trkpt lat="37.95" lon="-5.76"/></trkseg></trk></gpx>'
try:
    with P() as p:
        b=p.chromium.launch();c=b.new_context(viewport=dict(width=390,height=800));c.route('**/*',ruta);g=c.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)))
        g.goto('http://127.0.0.1:8125/');g.wait_for_function('navigator.serviceWorker.controller',timeout=30000);g.wait_for_timeout(1500)
        g.click('#brut');g.set_input_files('#rar',dict(name='x.gpx',mimeType='application/gpx+xml',buffer=G.encode()));g.wait_for_selector('#rgm',timeout=30000);g.wait_for_timeout(800);g.click('#rgm')
        g.wait_for_selector('[data-rmb]',timeout=60000);assert 'Lista para usar sin cobertura' in g.inner_text('#rof') and 'Fotos: 1 de 1' in g.inner_text('#rof'),g.inner_text('#rof')
        n=len(TE);RED[0]=False;S.kill();S.wait();g.close();g=c.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8125/');g.wait_for_timeout(1500)
        g.click('#brut');assert 'Lista para usar sin cobertura' in g.inner_text('.ru');g.click('[data-rv]');g.wait_for_selector('.leaflet-tile-loaded',timeout=15000);g.wait_for_timeout(1500)
        t=g.evaluate("[...document.querySelectorAll('#rma .leaflet-tile')].map(i=>i.naturalWidth>0)");assert t and all(t),t
        assert 'Sube' in g.inner_text('#rda') and g.is_visible('#rpe') and len(TE)==n;g.click('.pm.con');assert 'Agua todo el año' in g.inner_text('#rpu');g.wait_for_function("document.querySelector('#rpu .tf img').naturalWidth>0");g.screenshot(path='/tmp/sinred.png')
        g.evaluate("SENDAS._.mapa().setZoom(16)");g.wait_for_timeout(1200);t=g.evaluate("[...document.querySelectorAll('#rma .leaflet-tile')].map(i=>i.naturalWidth>0)");assert sum(t)>=len(t)*.9,t
        assert not E,E;print('sin red, correcto')
finally: S.kill()
