from simulador import *
from simulador import MD,TE,h,BD,OB,FO,CAE,CV,FALLO,SEM,jwt,ph
import datetime
def CAMPO(pag,L,b):
    n=pag(1100);n.goto(L);n.wait_for_timeout(800)
    # Catálogo, alta y ficha geológica
    n.click('[data-f=r]');n.wait_for_selector('#catg [data-cat]');assert n.locator('#catg [data-cat]').count()==27
    n.click('[data-cat=Q41177]');n.wait_for_selector('#dn .gal img');n.click('[data-mete]');n.wait_for_timeout(1300);assert BD['Q41177']['c']=='Granito' and n.locator('#dfi .gal img').count()==6
    assert n.locator('[data-cam]').count()==0;n.click('#dfi [data-x]')
    # ¿Qué hay aquí?
    n.click('#baqui');n.click('[data-gps]');n.wait_for_selector('[data-gu]');t=n.inner_text('#gr');assert 'Cámbrico inferior' in t and 'Caliza' in t and 'El Cerro <b>del Hierro' in t and 'km' in t,t
    n.screenshot(path='/tmp/aqui.png');n.click('[data-gu]');n.click('[data-lu]');n.wait_for_timeout(1300);assert BD['ui-Z1500-182']['g']=='f' and BD['lAND577']['web'].startswith('https://info.igme')
    n.fill('#cxy','44.24, 3.92');n.click('[data-cxy]');n.wait_for_timeout(700);assert 'Schistes et grès' in n.inner_text('#gr') and 'Esquisto' in n.inner_text('#gr')
    n.fill('#cxy','37,93 -5,76');n.click('[data-cxy]');n.wait_for_timeout(500);assert n.input_value('#cxy').startswith('37.93')
    n.fill('#cxy','-33.4, -70.6');n.click('[data-cxy]');n.wait_for_timeout(500);assert 'esquisto' in n.inner_text('#gr').lower();n.click('#dc [data-x]')
    # Clave
    n.click('#bclave');
    for k in ('b=m','r=n','t=c'): a,v=k.split('=');n.click(f'[data-kq={a}][data-kv={v}]')
    n.wait_for_timeout(500);t=n.inner_text('#kr');assert 'Galena' in t and 'Pirita' in t and 'Yeso' not in t;n.screenshot(path='/tmp/clave.png');n.click('#dc [data-x]')
    # Observación desde galería, sin lugar en la foto; edición, mapa, exportación y borrado
    from PIL import Image
    im=io.BytesIO();Image.effect_noise((1600,1200),90).convert('RGB').save(im,'JPEG');F=dict(name='g.jpg',mimeType='image/jpeg',buffer=im.getvalue())
    n.click('#bobs');n.wait_for_timeout(300);assert n.input_value('#oxy').startswith('37.93');n.set_input_files('#og',F);n.wait_for_selector('#opf img');n.wait_for_timeout(500);assert n.input_value('#oxy')=='' and 'no trae el lugar' in n.inner_text('#opo')
    n.click('[data-omap]');n.wait_for_selector('#omp.leaflet-container');n.wait_for_timeout(300);n.click('#omp',position=dict(x=200,y=150));assert n.input_value('#oxy')
    n.select_option('#ofi','Q41177');n.fill('#osa','Sierra Norte');n.fill('#ono','=nota');k=len(OB);n.click('[data-ogu]');n.wait_for_timeout(2500);assert len(OB)==k+1 and n.locator('#mp.leaflet-container').count()==1
    o=[x for x in OB.values() if x.get('salida')=='Sierra Norte'][0];assert 1000<len(FO[o['fotos']])<340000 and n.locator('#sal .fs img[src^=data]').count()>=1;n.screenshot(path='/tmp/salidas.png')
    with n.expect_download() as d:n.click('#bgj')
    d.value.save_as('/tmp/o.geojson');G=json.load(open('/tmp/o.geojson'));assert len(G['features'])==len([x for x in OB.values() if x.get('lat')]) and G['features'][0]['geometry']['coordinates'][0]<0
    # La foto propia aparece en la ficha desde otro dispositivo
    s=pag(380,True);s.goto(L);s.wait_for_timeout(900);assert s.evaluate('document.documentElement.scrollWidth<=innerWidth');s.screenshot(path='/tmp/movil.png');s.click('[data-id=Q41177]');s.wait_for_selector('.gal img[src^=data]');assert s.evaluate("document.querySelector('#dfi').scrollWidth<=innerWidth")
    s.click('#dfi [data-oe]');s.click('[data-odel]');s.click('[data-odel]');s.wait_for_timeout(1500);assert o['id'] not in OB and o['fotos'] not in FO;s.click('#vf') if s.is_visible('#vf') else None
    # Cielo
    if n.locator('dialog[open]').count(): n.click('dialog[open] [data-x]')
    n.evaluate("navigator.permissions");n.click('#bcie');n.wait_for_function("document.querySelector('#ci').innerText.includes('Mira')||document.querySelector('#ci').innerText.includes('centro')")
    # Comprobación independiente: a 26/12/2026 23:00 en Sevilla, la Polar está al norte a unos 37 grados y Orión alto al sudeste o sur
    r=n.evaluate("(async()=>{await CIELO._.calcula([37.39,-5.99],new Date('2026-12-26T22:00:00Z'));return ['s-11767','c-Ori','s-32349','s-91262','c-Sco'].map(i=>CIELO._.donde(i))})()")
    assert min(r[0][0],360-r[0][0])<1.2 and abs(r[0][1]-37.4)<1 and 120<r[1][0]<200 and 40<r[1][1]<60 and 0<r[2][1]<40 and r[4][1]<0,r
    n.click('#dcl [data-x]');n.click('#bcie');n.wait_for_timeout(900);n.select_option('#cru','invierno');n.wait_for_timeout(300);assert '1 de 9' in n.inner_text('#ci') and 'Orión' in n.inner_text('#ci');n.click('[data-cr="1"]');n.click('[data-cr="1"]');assert 'Sirio' in n.inner_text('#ci');n.screenshot(path='/tmp/cielo.png')
    n.fill('#cb','Vega');n.wait_for_timeout(200);assert 'Vega' in n.inner_text('#ci');n.click('[data-chy]');assert 'Constelaciones' in n.inner_text('#chl') or 'claridad' in n.inner_text('#chl')
    n.click('[data-cfi]');n.wait_for_selector('#dn .gal img');n.click('[data-mete]');n.wait_for_timeout(1200);assert BD['s-91262']['g']=='c';n.click('#dfi [data-cielo]');n.wait_for_timeout(500);assert 'Vega' in n.inner_text('#ci')
    # Sensores: móvil vertical mirando al norte, al horizonte
    n.evaluate("document.querySelector('#cse').click();for(let i=0;i<60;i++)CIELO._.giro({type:'deviceorientationabsolute',absolute:true,alpha:0,beta:90,gamma:0})");az=n.evaluate("CIELO._.azal(CIELO._.ejes().f)");assert min(az[0],360-az[0])<1 and abs(az[1])<1,az
    n.evaluate("for(let i=0;i<90;i++)CIELO._.giro({type:'deviceorientationabsolute',absolute:true,alpha:270,beta:135,gamma:0})");az=n.evaluate("CIELO._.azal(CIELO._.ejes().f)");assert abs(az[0]-90)<2 and abs(az[1]-45)<2,az
    n.click('#dcl [data-x]')
    # Cumbres: horizonte sobre un terreno inventado
    n.click('#bcum')
    try:n.wait_for_function("document.querySelector('#ui').innerText.includes('a la vista')",timeout=60000)
    except Exception:n.screenshot(path='/tmp/mal.png');raise AssertionError(n.inner_text('#ui'))
    V=n.evaluate("CUMBRES._.V().map(p=>[p.c,p.az,p.d,p.g,p.h])");v={x[0]:x for x in V};assert set(v)=={'Pico Sur','Pico <b>Este','Loma Norte'},v
    assert abs(v['Pico Sur'][1]-180)<.05 and abs(v['Pico Sur'][2]-40000)<60 and abs(v['Pico Sur'][3]-3.24)<.1 and abs(v['Pico <b>Este'][1]-90)<.3 and min(v['Loma Norte'][1],360-v['Loma Norte'][1])<.05,v
    assert abs(n.evaluate("CUMBRES._.H().S[1800]")-3.2)<.25 and abs(n.evaluate("CUMBRES._.suelo()")-100)<1
    n.wait_for_timeout(500);n.screenshot(path='/tmp/cumbres.png');n.fill('#ub','Pico Sur');n.wait_for_timeout(200);assert '2500' in n.inner_text('#ui').replace('.','') and 'sur' in n.inner_text('#ui')
    n.click('[data-uf]');n.wait_for_timeout(1200);assert BD['n-1']['g']=='f' and BD['n-1']['xy'].startswith('37.57')
    # Sol: el Pico Sur (3,2 grados) no lo tapa; sale por el sudeste y se pone por el sudoeste en diciembre
    a=n.evaluate("CUMBRES._.astros().map(a=>[a.b,a.sale&&a.sale[1],a.pone&&a.pone[1]])");assert a[0][0]=='Sun' and 45<a[0][1]<125 and 235<a[0][2]<315,a
    # Al subir se destapa la cumbre oculta
    n.evaluate("(()=>{const i=document.querySelector('#usu');i.value=100;i.dispatchEvent(new Event('input',{bubbles:true}))})()");n.wait_for_timeout(600);n.wait_for_function("document.querySelector('#ui').innerText.includes('a la vista')",timeout=60000);assert 'Oculto' in n.evaluate("CUMBRES._.V().map(p=>p.c)")
    # Toque sobre el dibujo, imagen y anotación
    n.evaluate("(()=>{const i=document.querySelector('#usu');i.value=0;i.dispatchEvent(new Event('input',{bubbles:true}))})()");n.wait_for_timeout(600);n.wait_for_function("CUMBRES._.V().length==3",timeout=60000)
    n.evaluate("CUMBRES._.mira().az=180;CUMBRES._.campo(60)");n.wait_for_timeout(300);B=n.locator('#uc').bounding_box();n.mouse.click(B['x']+B['width']/2,B['y']+B['height']*.62-3.24*B['width']/60);n.wait_for_timeout(200);assert 'Pico Sur' in n.inner_text('#ui'),n.inner_text('#ui')
    with n.expect_download() as d:n.click('#uim')
    assert d.value.suggested_filename=='horizonte.jpg';d.value.save_as('/tmp/horizonte.jpg');k=len(OB);n.click('#uan');n.wait_for_selector('#opf img');assert n.input_value('#oxy').startswith('37.93') and n.input_value('#ofi')=='n-1';n.click('[data-ogu]');n.wait_for_timeout(1800);assert len(OB)==k+1;n.click('#vf')
    # Sensores y mirar desde la cima
    n.click('#bcum');n.wait_for_function("CUMBRES._.V().length==3",timeout=60000);n.evaluate("document.querySelector('#use').click();setTimeout(()=>{for(let i=0;i<60;i++)CUMBRES._.giro({type:'deviceorientationabsolute',absolute:true,alpha:180,beta:90,gamma:0})},50)");n.wait_for_timeout(2100);assert 'arrastre' in n.inner_text('#upo'),(n.inner_text('#upo'),n.evaluate("[isSecureContext,typeof DeviceOrientationEvent,typeof (self.DeviceOrientationEvent||{}).requestPermission]"));B=n.locator('#uc').bounding_box();n.mouse.click(B['x']+B['width']/2,B['y']+B['height']*.62-6.24*B['width']/65);n.wait_for_timeout(200);assert 'Pico Sur' in n.inner_text('#ui'),n.inner_text('#ui')
    n.click('[data-uv]');n.wait_for_timeout(300);n.wait_for_function("CUMBRES._.suelo()>2300&&document.querySelector('#ui').innerText.includes('a la vista')",timeout=60000);assert 'Oculto' in n.evaluate("CUMBRES._.V().map(p=>p.c)")
    n.click('#dcu [data-x]')
    # Rutas: GPX que sube la Loma Norte (cono de 100 a 600 m, 2 km de radio)
    pts=[(37.9999+i*.0004,-5.76) for i in range(101)];G='<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="38.0199" lon="-5.76"><ele>598.4</ele><name>Cima &lt;b&gt;x</name><cmt>Vista al valle</cmt><desc>Vista al valle</desc><link href="https://s1.wklcdn.com/image_1/2/3/4_tn.jpg"/></wpt><wpt lat="38.0050" lon="-5.76"><name>Fuente</name><cmt></cmt><desc>Agua todo el año\nTraer vaso</desc></wpt><trk><name>Loma &lt;img src=x onerror=boom()&gt;</name><trkseg>'+''.join(f'<trkpt lat="{a:.6f}" lon="{b}"><ele>5</ele></trkpt>' for a,b in pts)+'</trkseg></trk></gpx>'
    n.evaluate("navigator.serviceWorker&&(navigator.serviceWorker.getRegistration=async()=>({active:1}))");n.click('#brut');n.set_input_files('#rar',dict(name='x.gpx',mimeType='application/gpx+xml',buffer=G.encode()));n.wait_for_function("document.querySelector('#rda')?.innerText.includes('Sube')",timeout=30000);n.wait_for_selector('#rma.leaflet-container path',state='attached')
    r=n.evaluate("(r=>[r.km,r.sube,r.baja,r.max,r.perfil.f,r.seg.flat().length])(SENDAS._.ruta())");assert abs(r[0]-4.448)<.02 and 475<r[1]<=500 and 475<r[2]<=500 and 595<r[3]<=600 and r[4]=='es' and r[5]==2,r
    assert 'MDT del IGN' in n.inner_text('#rfu') and '<img' in n.inner_text('#dru h2') and MD[-1]=='Elevacion4258_5';n.wait_for_timeout(500);n.screenshot(path='/tmp/ruta.png')
    n.click('[data-rg]');n.wait_for_timeout(1500);k=[x for x in OB if x.startswith('r-')];assert len(k)==1 and OB[k[0]]['nombre']=='Ruta' and FO[k[0].replace('r-','t-')] and 'Sube' in OB[k[0]]['geo']
    P=n.evaluate("SENDAS._.PU()");assert [p['n'] for p in P]==['Fuente','Cima <b>x'] and P[0]['t']=='Agua todo el año\nTraer vaso' and P[1]['t']=='Vista al valle' and P[1]['h']==598 and abs(P[1]['x']-2224)<30,P
    n.evaluate("document.querySelector('#dru').scrollTop=0");n.wait_for_selector('.pm.con img[src^=blob]');n.click('.pm.con');assert 'Vista al valle' in n.inner_text('#rpu') and '598 m' in n.inner_text('#rpu');n.wait_for_selector('#rpu .tf img[src^=blob]');n.wait_for_timeout(300);n.screenshot(path='/tmp/punto.png')
    assert n.evaluate("document.querySelector('#rpu .tf img').naturalWidth")==700;n.click('#rpu .tf button');n.wait_for_selector('#dfo img[src^=blob]');n.click('#dfo [data-x]');n.click('#rpu [aria-label="Punto anterior"]');assert 'Traer vaso' in n.inner_text('#rpu');n.click('[data-rpc]');assert n.locator('.pt').count()==2
    n.evaluate("document.querySelector('#dru').scrollTop=0");n.wait_for_timeout(200);B=n.locator('#rma').bounding_box();n.evaluate("SENDAS._.mapa().fire('click',{latlng:L.latLng(38.0199,-5.7603)})");n.wait_for_selector('#rpt .uni');t=n.inner_text('#rpt');assert 'm de altitud' in t and 'Pendiente' in t,t
    h=int(t.split(' m de')[0].replace('.',''));assert 500<h<601,h
    n.click('[data-rge]');n.wait_for_selector('#rex .ob');assert 'Calizas' in n.inner_text('#rex')
    with n.expect_download() as d:n.click('[data-rgx]')
    d.value.save_as('/tmp/r.gpx');import xml.dom.minidom as X;g=X.parse('/tmp/r.gpx');assert len(g.getElementsByTagName('trkpt'))==2 and len(g.getElementsByTagName('ele'))==3 and 'Traer vaso' in open('/tmp/r.gpx').read() and '4_tn.jpg' in open('/tmp/r.gpx').read()
    n.click('#rgm');n.wait_for_selector('[data-rmb]',timeout=60000);u=n.evaluate("SENDAS._.urls(SENDAS._.ruta()).length");assert n.evaluate("caches.open('cuaderno-mapas').then(c=>c.keys()).then(k=>k.length)")==u and 60<u<400,u;y=n.evaluate("caches.open('cuaderno-mapas').then(async c=>{let s=0;for(const k of await c.keys()){const b=await(await c.match(k)).blob();s+=b.size}return s})");assert list(n.evaluate("JSON.parse(localStorage['cuaderno-mapas-rutas'])").values())[0]['by']==y,y
    k0=len(TE);n.click('#dru [data-ri]');n.wait_for_selector('.ru .si svg');assert '<img' in n.inner_text('.ru strong');n.screenshot(path='/tmp/rutas.png');n.click('[data-rv]');n.wait_for_function("document.querySelector('#rda')?.innerText.includes('Sube')");n.wait_for_timeout(700);assert len(TE)==k0,TE[k0:]
    n.click('#rsi');n.wait_for_selector('#rse:not([hidden])');assert 'de la ruta' in n.inner_text('#rse');n.click('#rsi');assert n.locator('#rse').is_hidden()
    n.click('[data-rmb]');n.wait_for_selector('#rgm');assert n.evaluate("caches.open('cuaderno-mapas').then(c=>c.keys()).then(k=>k.length)")==0
    s=pag(380,True);s.goto(L);s.wait_for_timeout(900);s.click('#vs');s.wait_for_timeout(300);assert 'Loma' not in s.inner_text('#sal');s.click('#brut');s.click('[data-rv]');s.wait_for_function("document.querySelector('#rda')?.innerText.includes('Sube')");assert s.evaluate("document.querySelector('#dru').scrollWidth<=innerWidth");s.wait_for_timeout(500);s.screenshot(path='/tmp/ruta-m.png');s.context.close()
    n.click('[data-rx]');n.click('[data-rx]');n.wait_for_timeout(1500);assert not [x for x in OB if x.startswith('r-')] and not [x for x in FO if x.startswith('t-')]
    # KML de Wikiloc: enlace, fotos de la ruta y de los puntos, sin la plantilla; KMZ con la foto dentro
    pie='<tr><td align="right" colspan="2"><a href="https://www.wikiloc.com/wikiloc/upload.do"><b>Upload your trail</b></a></td></tr></table>';cab='<table><tr><td><a href="https://www.wikiloc.com"><img src="https://sc.wklcdn.com/wikiloc/images/wikiloc.png?v=3.0"></a></td></tr><tr><td><font><a href="%s">X</a></font><br/>near Y</td></tr><tr><td><img src="https://sc.wklcdn.com/wikiloc/images/pictograms/29.png"/></td><td>Elevation 5</td></tr>'
    R0='https://www.wikiloc.com/hiking-trails/x-402';d1=(cab%R0)+'<tr><td><a href="'+R0+'/photo-1"><img src="https://s1.wklcdn.com/image_1/2/3/1_tn.jpg"/></a>&nbsp;</td></tr><tr><td>Ruta preciosa <a href="'+R0+'">">read more</a></td></tr>'+pie;d2=(cab%(R0+'#wp-9'))+'<tr><td><a href="'+R0+'/photo-2"><img src="https://s1.wklcdn.com/image_1/2/3/2_tn.jpg"/></a></td></tr><tr><td>Cruce a la izquierda</td></tr>'+pie
    ln='<Placemark><name>Path</name><LineString><coordinates>-5.76,37.93,100 -5.76,37.95,100</coordinates></LineString></Placemark>';pm=lambda nm,d,la:f'<Placemark><name>{nm}</name><description><![CDATA[{d}]]></description><Point><coordinates>-5.76,{la},120.4</coordinates></Point></Placemark>'
    K=lambda *x:('<?xml version="1.0"?><kml xmlns="http://earth.google.com/kml/2.0"><Document><name>Track Mi ruta :wikiloc.com</name>'+''.join(x)+'</Document></kml>').encode()
    abre=lambda nm,b:(n.set_input_files('#rar',dict(name=nm,mimeType='application/octet-stream',buffer=b)),n.wait_for_function("SENDAS._.ruta()?.perfil"),n.evaluate("(r=>({n:r.n,web:r.web,desc:r.desc,fotos:r.fotos,wp:r.wp}))(SENDAS._.ruta())"))[2]
    r=abre('w.kml',K(pm('Mi ruta',d1,37.93),ln,pm('Cruce',d2,37.94)));assert r['n']=='Mi ruta' and r['web']==R0 and r['desc']=='Ruta preciosa' and r['fotos']==[['https://s1.wklcdn.com/image_1/2/3/1_tn.jpg',R0+'/photo-1']] and len(r['wp'])==1 and r['wp'][0][3]=='Cruce a la izquierda' and len(r['wp'][0][4])==1 and r['wp'][0][5]==120,r
    n.wait_for_timeout(500);n.evaluate("document.querySelector('#rpl').scrollIntoView()");n.wait_for_timeout(300);n.screenshot(path='/tmp/kml.png');n.click('#dru [data-ri]');n.click('#dru [data-ri]')
    import zipfile;z=io.BytesIO();y=zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED);y.writestr('doc.kml',K(ln,pm('Refugio','<img src="files/a b.jpg"/>Abierto <b>siempre</b>',37.94)));q=io.BytesIO();Image.effect_noise((2000,1500),80).convert('RGB').save(q,'JPEG');y.writestr('files/a b.jpg',q.getvalue());y.close()
    r=abre('z.kmz',z.getvalue());assert r['wp'][0][3]=='Abierto siempre' and '/_ruta/' in r['wp'][0][4][0][0],r;n.wait_for_selector('.pt img[src^=blob]');n.wait_for_function("[...document.querySelectorAll('.pt img')].some(i=>i.naturalWidth==1200)",timeout=8000);n.click('#dru [data-ri]');n.click('#dru [data-ri]')
    # Buscador: une tramos desordenados y deja fuera la variante
    n.fill('#rlu','Cazalla');n.click('[data-rb]');n.wait_for_selector('[data-ro]');assert n.locator('[data-ro]').count()==2 and '<b>del Rey' in n.inner_text('#rli');n.click('[data-ro="1"]') if 'GR 7' not in n.inner_text('[data-ro="1"]') else n.click('[data-ro="0"]')
    n.wait_for_function("SENDAS._.ruta()?.perfil");r=n.evaluate("SENDAS._.ruta()");assert len(r['seg'])==1 and abs(r['km']-3.336)<.01,r['km']
    n.click('#dru [data-ri]');n.click('#dru [data-ri]');assert n.locator('[data-rp]').count()==1
    # Francia y archivo no válido
    n.evaluate("SENDAS.abre({n:'F',seg:[[[44.246,3.925],[44.256,3.925]]],wp:[]})");n.wait_for_function("SENDAS._.ruta()?.perfil");assert n.evaluate("SENDAS._.ruta().perfil.f")=='fr' and 'IGN francés' in n.inner_text('#rfu')
    n.click('#dru [data-ri]');n.click('#dru [data-ri]');n.set_input_files('#rar',dict(name='x.txt',mimeType='text/plain',buffer=b'hola'));n.wait_for_timeout(300);assert 'KML o KMZ' in n.inner_text('#rdi');n.click('#dru [data-x]')
    # Repaso de cielo y de geología
    for g in ('c','geo'):
        n.click('#brep');n.select_option('#qg',g);n.click('[data-ini]')
        for i in range(12):
            n.wait_for_timeout(120)
            if n.locator('[data-otra]').count():break
            n.wait_for_selector('#qf img');assert n.locator('#qo button').count()==4
            if i==0:n.screenshot(path=f'/tmp/q{g}.png')
            n.locator('#qo button').first.click();n.click('[data-sig]')
        n.click('#dq [data-x]')
with P() as p:
    b=p.chromium.launch();ERR=[]
    def pag(w=1200,oscuro=False):
        c=b.new_context(service_workers='block',permissions=['geolocation'],geolocation=dict(latitude=37.93,longitude=-5.76,accuracy=8),timezone_id='Europe/Madrid',locale='es-ES',viewport=dict(width=w,height=800),color_scheme='dark' if oscuro else 'light');g=c.new_page();g.on('pageerror',lambda e:ERR.append(str(e)));g.route('**/*',h);return g
    L='https://app.test/#enlace=https%3A%2F%2Fscript.google.com%2Fmacros%2Fs%2FAb-1%2Fexec%7C'+'k'*30
    g=pag();g.goto('https://app.test/');g.wait_for_selector('#pega');assert g.locator('.fi').count()==0
    g.fill('#pega',L);g.wait_for_timeout(300);assert 'vacío' in g.inner_text('#rej')
    g.set_input_files('#fimp',SEM);g.wait_for_timeout(1800);assert len(BD)==39,len(BD)
    m=pag(380,True);m.goto(L);m.wait_for_timeout(700);assert m.locator('.fi').count()==39 and 'enlace' not in m.url
    assert m.evaluate('document.documentElement.scrollWidth<=innerWidth')
    m.click('[data-id="69821"]');m.click('[data-cam]');m.fill('#an','https://www.inaturalist.org/observations/5');R=m.locator('#ares');m.wait_for_timeout(700)
    m.fill('#an','cigu');m.wait_for_selector('#ares button');m.click('#ares button');m.wait_for_timeout(300);assert 'acículas' in m.input_value('#at');m.click('[data-ok]');m.wait_for_timeout(1400)
    assert '69821' not in BD and 'acículas' in BD['4937']['nota'] and BD['4937']['f']=='Fam';m.click('#dfi [data-x]')
    CAE[0]=True;m.click('[data-id="76764"]');m.click('[data-ed]');m.fill('#at','<img src=x onerror=boom()>');m.click('[data-ok]');m.wait_for_timeout(1300)
    assert m.inner_text('.nota').startswith('<img') and 'onerror' not in BD['76764'].get('nota','');m.click('#dfi [data-x]');assert 'pendientes' in m.inner_text('#aviso')
    CAE[0]=False;m.reload();m.wait_for_timeout(900);assert 'onerror' in BD['76764']['nota'] and m.locator('#aviso').is_hidden()
    m.click('[data-id="153440"]');m.click('[data-rv]');m.click('#dfi [data-x]')
    for modo in 'op':
        m.click('#brep');m.select_option('#qm',modo);m.click('[data-ini]')
        for i in range(10):
            m.wait_for_selector('#qf img')
            if modo=='o': assert m.locator('#qo button').count()==4;m.locator('#qo button').first.click();m.click('[data-sig]')
            else: m.click('[data-ver]');m.click('[data-pc="1"]')
        assert 'de 10' in m.inner_text('#dq h2');m.click('#dq [data-x]')
    m.wait_for_timeout(1300);assert BD['153440']['rv']=='sí' and sum('prox' in x for x in BD.values())>=10
    m.click('[data-id="4937"]');m.click('[data-del]');m.click('[data-del]');m.wait_for_timeout(1300);assert '4937' not in BD and len(BD)==38
    from PIL import Image
    im=io.BytesIO();Image.new('RGB',(3000,2000),'green').save(im,'JPEG');F=dict(name='f.jpg',mimeType='image/jpeg',buffer=im.getvalue())
    m.click('#bide');m.wait_for_selector('#ren');m.fill('#ptk','{"api_token":"'+jwt(-5)+'"}');assert 'caducado' in m.inner_text('#pm')
    m.fill('#ptk','{"api_token":"'+jwt(86400)+'"}');m.wait_for_selector('#ff',state='attached');m.set_input_files('#ff',F);m.wait_for_selector('#ares button')
    assert '91 %' in m.inner_text('#ares') and 'Ya está' in m.inner_text('#ares') and CV[-1].startswith('a.');m.screenshot(path='/tmp/ident.png');assert m.get_attribute('#fc','capture')=='environment' and m.get_attribute('#ff','capture') is None
    assert m.evaluate('document.documentElement.scrollWidth<=innerWidth')
    m.click('#ares button');m.wait_for_selector('#aob');m.click('[data-ok]');m.wait_for_selector('#opf img');m.fill('#ono','En el campanario');m.wait_for_function("document.querySelector('#oxy').value") if False else None;m.fill('#oxy','37.95, -5.61');m.dispatch_event('#oxy','change');m.click('[data-ogu]');m.wait_for_timeout(2500);o=list(OB.values())[0];assert BD['4937']['g']=='a' and o['ficha']=='4937' and o['lat']=='37.95' and 'Calizas' in o['geo'] and o['fotos'] in FO,o;m.click('#vf')
    m.click('#bide');m.wait_for_selector('#ff',state='attached');FALLO[0]=True;m.set_input_files('#fc',F);m.wait_for_selector('#ren');FALLO[0]=False
    m.context.grant_permissions(['clipboard-read','clipboard-write'],origin='https://app.test');m.evaluate('t=>navigator.clipboard.writeText(t)',jwt(86400));m.evaluate("dispatchEvent(new Event('focus'))");m.wait_for_selector('#ff',state='attached')
    m.click('#dn [data-x]');m.click('footer summary:has-text("Copias")');m.click('#bqr');m.click('[data-cop]');m.wait_for_function("document.querySelector('#cm').textContent.startsWith('Copiado')");copia=m.evaluate('navigator.clipboard.readText()')
    otro=pag(380);otro.goto('https://app.test/');otro.fill('#pega',copia);otro.wait_for_selector('.fi');assert otro.locator('.fi').count()==len(BD)
    try:CAMPO(pag,L,b)
    except Exception:print('ERR',ERR);raise
    g.reload();g.wait_for_timeout(500);g.click('footer summary:has-text("Copias")');g.click('#bqr');assert g.locator('#qr svg').count()==1
    assert not ERR,ERR;print('correcto')
