import json,sys,os
RA=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BD={};CAE=[False];CV=[];FALLO=[False]
import base64,time,io
jwt=lambda s:'a.'+base64.urlsafe_b64encode(json.dumps(dict(user_id=1,exp=int(time.time())+s)).encode()).decode().rstrip('=')+'.c'
SEM=sys.argv[1]  # copia .json con al menos 39 especies (no se guarda en el repositorio)
from playwright.sync_api import sync_playwright as P
from urllib.parse import urlparse,parse_qs
def ph(i,l='cc-by'): return dict(id=i,license_code=l,url=f'https://inaturalist-open-data.s3.amazonaws.com/photos/{i}/square.jpg',attribution='(c) Autor, some rights reserved (CC BY)')
def h(r):
    u=urlparse(r.request.url)
    if 'amazonaws' in u.netloc:
        assert '/medium.' in u.path or '/square.' in u.path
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
        if q['op']=='todo': j=dict(ok=True,r=list(BD.values()))
        else:
            for x in q['c']:
                if x['d'] is None: BD.pop(x['id'],None)
                else: BD[x['id']]={k:str(v) for k,v in x['d'].items() if v!=''}
            j=dict(ok=True)
    elif u.netloc=='app.test':
        import mimetypes,os
        f=RA+(u.path if u.path!='/' else '/index.html');return r.fulfill(body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'text/plain')
    elif 'qrcode' in u.path: return r.fulfill(content_type='text/javascript',body='function qrcode(){return{addData(x){},make(){},createSvgTag(){return "<svg/>"}}}')
    else: return r.abort()
    r.fulfill(json=j,headers={'access-control-allow-origin':'*'})
with P() as p:
    b=p.chromium.launch();ERR=[]
    def pag(w=1200,oscuro=False):
        c=b.new_context(viewport=dict(width=w,height=800),color_scheme='dark' if oscuro else 'light');g=c.new_page();g.on('pageerror',lambda e:ERR.append(str(e)));g.route('**/*',h);return g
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
    m.click('#ares button');m.wait_for_selector('#at');m.click('[data-ok]');m.wait_for_timeout(1300);assert BD['4937']['g']=='a';m.click('#dfi [data-x]')
    m.click('#bide');m.wait_for_selector('#ff',state='attached');FALLO[0]=True;m.set_input_files('#fc',F);m.wait_for_selector('#ren');FALLO[0]=False
    m.context.grant_permissions(['clipboard-read','clipboard-write'],origin='https://app.test');m.evaluate('t=>navigator.clipboard.writeText(t)',jwt(86400));m.evaluate("dispatchEvent(new Event('focus'))");m.wait_for_selector('#ff',state='attached')
    m.click('#dn [data-x]');m.click('#bqr');m.click('[data-cop]');m.wait_for_function("document.querySelector('#cm').textContent.startsWith('Copiado')");copia=m.evaluate('navigator.clipboard.readText()')
    otro=pag(380);otro.goto('https://app.test/');otro.fill('#pega',copia);otro.wait_for_selector('.fi');assert otro.locator('.fi').count()==len(BD)
    g.click('#bqr');assert g.locator('#qr svg').count()==1
    assert not ERR,ERR;print('correcto')
