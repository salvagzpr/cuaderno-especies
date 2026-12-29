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
MD=[];TE=[]
def tif(a0,a1,b0,b1):
    import numpy as np,struct
    e=5/111195;w=max(2,round((b1-b0)/e));h=max(2,round((a1-a0)/e));LO,LA=np.meshgrid(b0+(np.arange(w)+.5)*(b1-b0)/w,a1-(np.arange(h)+.5)*(a1-a0)/h);z=np.full(LO.shape,100.)
    for _,a,b,c,R in MONTES:
        d=np.hypot((LA-a)*111.195,(LO-b)*111.195*np.cos(np.radians(a)));z=np.maximum(z,100+(c-100)*np.clip(1-d/R,0,1))
    D=np.round(z).astype('<i2').tobytes();x=struct.pack('<3d',(b1-b0)/w,(a1-a0)/h,0)+struct.pack('<6d',0,0,0,b0,a1,0);T=[(256,3,1,w),(257,3,1,h),(258,3,1,16),(259,3,1,1),(273,4,1,0),(279,4,1,len(D)),(33550,12,3,0),(33922,12,6,0)];o=8+2+12*len(T)+4
    V={33550:o,33922:o+24,273:o+72};return b'II*\0'+struct.pack('<I',8)+struct.pack('<H',len(T))+b''.join(struct.pack('<HHI',t,y,n)+(struct.pack('<HH',v,0) if y==3 else struct.pack('<I',V.get(t,v))) for t,y,n,v in T)+struct.pack('<I',0)+x+D
def ph(i,l='cc-by'): return dict(id=i,license_code=l,url=f'https://inaturalist-open-data.s3.amazonaws.com/photos/{i}/square.jpg',attribution='(c) Autor, some rights reserved (CC BY)')
def h(r):
    u=urlparse(r.request.url)
    if 'wklcdn' in u.netloc:
        from PIL import Image
        TE.append(r.request.url);o=io.BytesIO();Image.new('RGB',(75,75) if '_tn' in u.path else (700,460),(40,120,190)).save(o,'JPEG');return r.fulfill(content_type='image/jpeg',body=o.getvalue(),headers={'access-control-allow-origin':'*'})
    if 'wcs-inspire' in u.path:
        q=parse_qs(u.query);(a0,a1),(b0,b1)=[[float(v) for v in s[s.index('(')+1:-1].split(',')] for s in q['subset']];MD.append(q['coverageid'][0])
        if a0>43.9: return r.fulfill(status=400,body='fuera',headers={'access-control-allow-origin':'*'})
        return r.fulfill(content_type='image/tiff',body=tif(a0,a1,b0,b1),headers={'access-control-allow-origin':'*'})
    if 'altimetrie' in u.path:
        n=len(parse_qs(u.query)['lon'][0].split('|'));return r.fulfill(json=dict(elevations=[300+k for k in range(n)]),headers={'access-control-allow-origin':'*'})
    if 'nominatim' in u.netloc: return r.fulfill(json=[dict(lat='37.93',lon='-5.76',display_name='Cazalla, Sevilla, España')],headers={'access-control-allow-origin':'*'})
    if 'geopf.fr' in u.netloc or 'ign.es' in u.netloc and 'mapa-raster' in u.path: TE.append(r.request.url);return r.fulfill(content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e4ecd8" stroke="#99a"/></svg>',headers={'access-control-allow-origin':'*'})
    if 'overpass' in u.netloc and 'relation' in r.request.post_data:
        t=dict(name='Sendero <b>del Rey',ref='PR-A 1',network='lwn',distance='9,5')
        if 'geom' in r.request.post_data:
            g=lambda *p:[dict(lat=a,lon=b) for a,b in p];w=lambda *p,role='':dict(type='way',role=role,geometry=g(*p))
            return r.fulfill(json=dict(elements=[dict(id=9,tags=t,members=[w((37.93,-5.76),(37.94,-5.76)),w((37.96,-5.76),(37.95,-5.76)),w((37.94,-5.76),(37.95,-5.76)),w((37.95,-5.7),(37.96,-5.7),role='alternative')])]),headers={'access-control-allow-origin':'*'})
        return r.fulfill(json=dict(elements=[dict(type='relation',id=9,tags=t),dict(type='relation',id=8,tags=dict(ref='GR 7',network='nwn'))]),headers={'access-control-allow-origin':'*'})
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
