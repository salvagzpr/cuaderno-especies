import json,sys,os
RA=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BD={};OB={};FO={};LIB=sys.argv[2] if len(sys.argv)>2 else ''  # carpeta con leaflet, exifr y astronomy-engine
CAE=[False];CV=[];FALLO=[False]
import base64,time,io
jwt=lambda s:'a.'+base64.urlsafe_b64encode(json.dumps(dict(user_id=1,exp=int(time.time())+s)).encode()).decode().rstrip('=')+'.c'
SEM=sys.argv[1]  # copia .json con al menos 39 especies (no se guarda en el repositorio)
from playwright.sync_api import sync_playwright as P
from urllib.parse import urlparse,parse_qs
# Terreno inventado: llano a 100 m y conos en puntos conocidos (nombre, latitud, longitud, cota, radio en km)
MONTES=[('Pico Sur',37.5703,-5.76,2500,6),('Pico <b>Este',37.93,-5.4174,1500,5),('Oculto',37.93,-5.19,1100,4),('Loma Norte',38.0199,-5.76,600,2)]
def tesela(z,X,Y):
    import numpy as np
    from PIL import Image
    n=2**z*256;x=(X*256+np.arange(256)+.5)/n;y=(Y*256+np.arange(256)+.5)/n;lo=x*360-180;la=np.degrees(np.arctan(np.sinh(np.pi*(1-2*y))));LO,LA=np.meshgrid(lo,la);h=np.full(LO.shape,100.)
    for _,a,b,e,R in MONTES:
        d=np.hypot((LA-a)*111.195,(LO-b)*111.195*np.cos(np.radians(a)));h=np.maximum(h,100+(e-100)*np.clip(1-d/R,0,1))
    v=np.round((h+32768)*256).astype(np.int64);o=io.BytesIO();Image.fromarray(np.dstack([v>>16,(v>>8)&255,v&255]).astype('uint8')).save(o,'PNG');return o.getvalue()
def ph(i,l='cc-by'): return dict(id=i,license_code=l,url=f'https://inaturalist-open-data.s3.amazonaws.com/photos/{i}/square.jpg',attribution='(c) Autor, some rights reserved (CC BY)')
def h(r):
    u=urlparse(r.request.url)
    if 'amazonaws' in u.netloc and 'elevation-tiles' not in u.path:
        assert any(k in u.path for k in ('/medium.','/square.','/large.'))
        n=int(u.path.split('/')[2])%360
        return r.fulfill(content_type='image/svg+xml',body=f'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="400"><rect width="500" height="400" fill="hsl({n} 45% 55%)"/></svg>')
    if 'wikipedia' in u.netloc: j=dict(query=dict(pages={'1':dict(extract='Ave zancuda. Muy blanca. Resto')}))
    elif 'inaturalist' in u.netloc:
        if 'histogram' in u.path: j=dict(results=dict(month_of_year={str(i):i*9 for i in range(1,13)}))
        elif 'score_image' in u.path:
            if r.request.method=='OPTIONS': return r.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
            CV.append(r.request.headers.get('authorization'));cu=r.request.post_data_buffer;assert b'\xff\xd8' in cu and b'Exif' not in cu
            if FALLO[0]: return r.fulfill(status=401,json={},headers={'access-control-allow-origin':'*'})
            j=dict(results=[dict(combined_score=91.4,taxon=dict(id=4937,name='Ciconia ciconia',preferred_common_name='Cigüeña',iconic_taxon_name='Aves',default_photo=ph(7))),dict(combined_score=.4,taxon=dict(id=76764,name='Echium plantagineum',iconic_taxon_name='Plantae'))])
        elif 'autocomplete' in u.path: j=dict(results=[dict(id=4937,name='Ciconia ciconia',preferred_common_name='Cigüeña <b>blanca',iconic_taxon_name='Aves',default_photo=ph(7))])
        elif '/taxa/' in u.path: j=dict(results=[dict(id=int(i),ancestors=[dict(rank='family',name='Fam')],taxon_photos=[dict(photo=ph(int(i)+k,None if k==0 else 'cc-by')) for k in range(6)]) for i in u.path.split('/')[-1].split(',')])
        else: j=dict(results=[dict(photos=[ph(100+k)]) for k in range(5)])
    elif 'script.google' in u.netloc:
        if CAE[0]: return r.abort()
        q=json.loads(r.request.post_data);assert q['k']=='k'*30
        if q['op']=='completo': j=dict(ok=True,r=dict(especies=list(BD.values()),observaciones=list(OB.values())))
        elif q['op']=='foto':
            if 'b' in q:
                if q['b']: FO[q['id']]=q['b']
                else: FO.pop(q['id'],None)
            j=dict(ok=True,r=FO.get(q['id'],''))
        else:
            for x in q['c']:
                T=OB if q['h']=='observaciones' else BD
                if x['d'] is None: T.pop(x['id'],None)
                else: T[x['id']]={k:str(v) for k,v in x['d'].items() if v!=''}
            j=dict(ok=True)
    elif 'commons' in u.netloc:
        q=parse_qs(u.query);ids=q.get('pageids',['900|901|902'])[0].split('|')
        j=dict(query=dict(pages={i:dict(pageid=int(i),imageinfo=[dict(mime='image/jpeg',thumburl=f'https://inaturalist-open-data.s3.amazonaws.com/photos/{int(i)%997}/medium.jpg',extmetadata=dict(LicenseShortName=dict(value='CC BY 4.0'),Artist=dict(value='<a href="x">Autor</a>')))]) for i in ids}))
    elif 'mapas.igme' in u.netloc:
        if 'GetMap' in u.query: return r.fulfill(content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#caa"/></svg>')
        if 'IELIG' in u.path: j=dict(features=[dict(attributes=dict(CODIGO='AND577',Denominacion='El Cerro <b>del Hierro',Descripcion='Paleokarst <a href="http://x">aquí</a>',InteresPrincipal='Minero',Confidencialidad='Público'),geometry=dict(rings=[[[-5.62,37.96],[-5.60,37.96],[-5.60,37.94],[-5.62,37.96]]]))])
        else: j=dict(features=[dict(properties={'Descripción Unidad Geológica':'Calizas y lutitas carbonatadas','Edad Superior':'CAMBRICO INFERIOR','Edad Inferior':'CAMBRICO INFERIOR','Código de Unidad Geológica':'182','Código zona GEODE':'Z1500'})])
    elif 'elevation-tiles' in u.path:
        z,X,Y=[int(v) for v in u.path.replace('.png','').split('/')[-3:]];return r.fulfill(content_type='image/png',body=tesela(z,X,Y),headers={'access-control-allow-origin':'*'})
    elif 'overpass' in u.netloc or 'private.coffee' in u.netloc:
        assert 'natural' in r.request.post_data;j=dict(elements=[dict(type='node',id=i+1,lat=a,lon=b,tags=dict(name=n,ele=str(e),natural='peak',**({'wikipedia':'es:Monte'} if i==0 else {}))) for i,(n,a,b,e,_) in enumerate(MONTES)])
    elif 'brgm' in u.netloc: return r.fulfill(content_type='text/plain',body="Layer\n    DESCR = 'Schistes et grès'\n    CODE_GEOL = '12'\n    TYPE = 'Roches Métamorphiques'\n",headers={'access-control-allow-origin':'*'})
    elif 'macrostrat' in u.netloc: j=dict(success=dict(data=[dict(map_id=5,scale='medium',lith='schist',best_int_name='Ediacaran',t_age=538.8,b_age=635)]))
    elif any(x in u.netloc for x in ('jsdelivr','cdnjs')) and LIB and os.path.exists(LIB+'/'+u.path.split('/')[-1]):
        n=u.path.split('/')[-1];return r.fulfill(body=open(LIB+'/'+n,'rb').read(),content_type='text/css' if n.endswith('css') else 'text/javascript')
    elif any(x in u.netloc for x in ('openstreetmap','ign.es')): return r.fulfill(content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#dde" stroke="#99a"/></svg>')
    elif u.netloc=='app.test':
        import mimetypes
        f=RA+(u.path if u.path!='/' else '/index.html');return r.fulfill(body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'text/plain')
    elif 'qrcode' in u.path: return r.fulfill(content_type='text/javascript',body='function qrcode(){return{addData(x){},make(){},createSvgTag(){return "<svg/>"}}}')
    else: return r.abort()
    r.fulfill(json=j,headers={'access-control-allow-origin':'*'})
