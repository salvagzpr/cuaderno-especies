{
const $=s=>document.querySelector(s),API='https://api.inaturalist.org/v1/',LIC='cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const G={h:'Herbáceas',l:'Árboles y arbustos',a:'Animales',r:'Rocas',m:'Minerales',f:'Formaciones',c:'Cielo'},BIO=['h','l','a'],GEO=['r','m','f'],esBio=s=>/^\d+$/.test(s.id),esDib=id=>/^[csk]-/.test(id),CAT=Object.fromEntries(CATALOGO.map(x=>[x.id,x])),ORG={mias:'Mis fotos',general:'Aspecto',flor:'Con flor',fruto:'Con fruto',hoja:'Con hoja'},TERM={flor:[12,13],fruto:[12,14],hoja:[36,38]};
const leer=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const grabar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let F=leer('cuaderno-fotos',{}),filtro='t';
const grabaF=()=>{if(!grabar('cuaderno-fotos',F)){F={};grabar('cuaderno-fotos',F)}};
const orden=s=>norm(s.c||s.n);
const todas=()=>DATOS.todas().map(s=>({...s,c:s.c||s.n,rev:s.rv?'':s.rev||'',dis:s.dis?s.dis.split(';').map(x=>x.trim()):null})).sort((a,b)=>orden(a)<orden(b)?-1:1);
const cambia=(id,x)=>{if(!DATOS.pon({...DATOS.una(id),...x}))aviso('No queda espacio en este navegador: el cambio puede perderse.')};
const aviso=t=>{$('#aviso').textContent=t;$('#aviso').hidden=!t};
const pide=async u=>{const c=new AbortController,t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}};
const foto=p=>({u:p.url.replace(/\/square\./,'/medium.'),a:(p.attribution||'').replace('some rights reserved','algunos derechos reservados').replace('no rights reserved','sin derechos reservados')});
const buena=p=>p&&p.license_code&&/^https:\/\//.test(p.url||'');
// Fotos de Wikimedia Commons: por identificador (catálogo) o por elemento representado (altas propias).
const COM='https://commons.wikimedia.org/w/api.php?origin=*&format=json&action=query&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640&iiextmetadatafilter=LicenseShortName|Artist&';
const texto=h=>new DOMParser().parseFromString(String(h||''),'text/html').body.textContent.replace(/\s+/g,' ').trim();
async function comunes(q){const j=await pide(COM+q);return Object.values(j.query?.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)).filter(p=>{const i=p.imageinfo?.[0];return i&&/jpeg|png/.test(i.mime)&&/^(cc|public domain|pd)/i.test(i.extmetadata?.LicenseShortName?.value||'')&&/^https:/.test(i.thumburl||'')}).map(p=>{const i=p.imageinfo[0];return{p:p.pageid,u:i.thumburl,a:(texto(i.extmetadata.Artist?.value).slice(0,80)||'Autoría en Commons')+', '+i.extmetadata.LicenseShortName.value+', Wikimedia Commons'}})}
async function deCatalogo(L){ // rellena F con las fotos de varias fichas del catálogo a la vez
  const f=L.filter(x=>x.ft.length&&!F[x.id]?.general?.length),ids=f.flatMap(x=>x.ft),M={};
  for(let i=0;i<ids.length;i+=50)for(const x of await comunes('pageids='+ids.slice(i,i+50).join('|')))M[x.p]=x;
  for(const x of f)F[x.id]={...F[x.id],general:x.ft.map(p=>M[p]).filter(Boolean).map(({u,a})=>({u,a}))};if(f.length)grabaF();
}
const deCommons=async q=>(await comunes('generator=search&gsrnamespace=6&gsrlimit=10&gsrsearch='+encodeURIComponent('haswbstatement:P180='+q+' filetype:bitmap'))).slice(0,6).map(({u,a})=>({u,a}));
const mapaGeo=xy=>{const[a,b]=String(xy).split(',').map(Number),d=.025;return Number.isFinite(a)&&Number.isFinite(b)?'https://mapas.igme.es/gis/services/Cartografia_Geologica/IGME_Geode_50/MapServer/WMSServer?service=WMS&version=1.3.0&request=GetMap&layers=1,2&styles=&crs=CRS:84&bbox='+[b-d,a-d*.8,b+d,a+d*.8].map(x=>x.toFixed(4))+'&width=500&height=500&format=image/png':''};
// Mapa geológico del entorno para fichas de unidades y lugares: IGME en España, BRGM en Francia.
const enEsp=xy=>{const[a,b]=xy.split(',').map(Number);return a>35.9&&a<43.8&&b>-9.4&&b<3.4||a>27.5&&a<29.5&&b>-18.3&&b<-13.3};
const mapaDe=s=>!s?.xy?'':/^(ui|l)/.test(s.id)||s.id[0]=='n'&&enEsp(s.xy)?mapaGeo(s.xy):/^ub/.test(s.id)?mapaGeo(s.xy).replace(/^.*\?/,'https://geoservices.brgm.fr/geologie?').replace('layers=1,2','layers=SCAN_H_GEOL50'):'';
async function portadas(){
  const f=todas().filter(s=>esBio(s)&&!F[s.id]?.general).map(s=>s.id);
  try{await deCatalogo(todas().map(s=>CAT[s.id]).filter(Boolean));for(const s of todas())if(/^Q/.test(s.id)&&!CAT[s.id]&&!F[s.id]?.general)F[s.id]={...F[s.id],general:await deCommons(s.id)};grabaF();pinta()}catch{}
  for(let i=0;i<f.length;i+=20){
    try{const j=await pide(API+'taxa/'+f.slice(i,i+20).join(',')+'?locale=es');
      for(const t of j.results)F[t.id]={...F[t.id],general:(t.taxon_photos||[]).map(x=>x.photo).filter(buena).slice(0,8).map(foto)};
      grabaF();pinta()}
    catch{aviso('No se han podido cargar algunas fotografías. Compruebe la conexión y recargue la página.');return}
  }
}
async function fotos(id,k){
  if(k=='mias')return(await CAMPO.fotosDe(id)).map(u=>({u,a:'Foto propia',mia:1}));
  if(esDib(id))return CIELO.dibujo(id);
  if(!/^\d+$/.test(id)){if(F[id]?.general)return F[id].general;if(CAT[id])await deCatalogo([CAT[id]]);else if(/^Q/.test(id)){F[id]={...F[id],general:await deCommons(id)};grabaF()}return F[id]?.general||[]}
  const c=F[id]?.[k];if(c&&(k!='general'||c.length>3||F[id].ext))return c;
  const t=TERM[k],j=await pide(API+'observations?photos=true&per_page=8&order_by=votes&taxon_id='+id+'&photo_license='+LIC+(t?`&term_id=${t[0]}&term_value_id=${t[1]}`:'&quality_grade=research'));
  const n=j.results.map(o=>o.photos.find(buena)).filter(Boolean).map(foto);
  F[id]={...F[id],[k]:k=='general'?[...(c||[]),...n].slice(0,8):n};if(k=='general')F[id].ext=1;grabaF();return F[id][k];
}
const hoy=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),SALTO=[0,1,3,7,16,35];
const toca=s=>(+s.prox||0)<=hoy();
let ult='',lim=null; // último dibujo de las fichas: si nada cambia, no se rehace y se conserva el desplazamiento
const portada=s=>esDib(s.id)?CIELO.dibujo(s.id)[0]?.u:F[s.id]?.general?.[0]?.u||mapaDe(s);
const tarjeta=s=>{const p=portada(s);return`<button class="fi" data-id="${esc(s.id)}"><div class="fo">${p?`<img loading="lazy" src="${esc(p)}" alt="">`:''}${s.rev?'<b title="Con dudas" aria-label="Con dudas">?</b>':''}</div><strong>${esc(s.c.split(',')[0])}</strong><span class="${esBio(s)?'sci':'sub'}">${esc(s.n)}</span></button>`};
function pinta(){
  const T=todas(),q=norm($('#bus').value.trim()),cu={t:T.length,o:0};for(const s of T){cu[s.g]=(cu[s.g]||0)+1;if(s.rev)cu.o++}
  if(filtro=='o'&&!cu.o)filtro='t';const d=DISENO.dia(T),todo=filtro=='t'&&!q;
  DISENO.corte(filtro,cu);document.body.dataset.g=G[filtro]?filtro:d?.g||'c';$('#npe').textContent=T.filter(s=>conFoto(s)&&toca(s)).length||'';
  $('#mas').innerHTML=`${filtro!='t'?`<button data-f="t">Ver todas (${cu.t})</button>`:''}${cu.o?`<button data-f="o" aria-pressed="${filtro=='o'}">Con dudas (${cu.o})</button>`:''}`;
  $('#dia').hidden=!todo||!d;if(todo&&d)DISENO.pintaDia(d,portada(d));
  const L=T.filter(s=>(filtro=='t'||filtro==s.g||filtro=='o'&&s.rev)&&(!q||norm([s.n,s.c,s.f,s.o,s.nota,s.rec].join(' ')).includes(q)));
  let h=DISENO.ORDEN.map(g=>{const M=L.filter(s=>s.g==g);return M.length?`<section class="zo${todo&&M.length>8?' tira':''}" data-g="${g}"><header><h2>${G[g]}</h2><span>${M.length}</span>${todo&&M.length>8?`<button data-ir="${g}" aria-label="Ver todo: ${G[g]}">Ver todo</button>`:''}</header><div class="re">${M.map(tarjeta).join('')}</div></section>`:''}).join('');
  const V=todo&&T.length?DISENO.ORDEN.filter(g=>!cu[g]&&CATALOGO.some(x=>x.g==g)):[];
  if(V.length)h+=`<div id="vac">${V.map(g=>`<button data-ir="${g}" data-g="${g}"><strong>${G[g]}</strong>Elegir entre ${CATALOGO.filter(x=>x.g==g).length} del catálogo</button>`).join('')}</div>`;
  h=h||`<p>${T.length?(G[filtro]&&!q?'Todavía no tiene fichas de este grupo.':'Ninguna ficha coincide con la búsqueda.'):DATOS.hay()?'El cuaderno está vacío. Añada la primera ficha.':'Este navegador aún no está conectado al cuaderno. Si ya lo ve en otro navegador, pulse allí «Copias y conexión» y «Conectar otro dispositivo», al final de la página, copie el enlace y péguelo aquí.'}</p>`+(DATOS.hay()?'':'<label>Enlace personal<input id="pega" autocomplete="off"></label>');
  if(h!=ult||lim!=filtro){const X={};if(lim==filtro)document.querySelectorAll('#rej .tira').forEach(z=>X[z.dataset.g]=z.querySelector('.re').scrollLeft);$('#rej').innerHTML=ult=h;lim=filtro;for(const g in X){const z=$(`#rej .tira[data-g=${g}] .re`);if(z)z.scrollLeft=X[g]}}
  CAMPO.catalogo(DATOS.hay()&&[...GEO,'c'].includes(filtro)?filtro:'',q);
}
function filtra(f){
  if($('#zf').hidden)CAMPO.vista('f');const n=()=>{filtro=f==filtro&&G[f]?'t':f;$('#bus').value='';pinta()};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.startViewTransition(n).finished.catch(()=>{}).then(baja);else{n();baja()}
}
// En el móvil el corte ocupa casi toda la pantalla: al elegir grupo se baja hasta sus fichas.
const baja=()=>{if(innerWidth<900&&filtro!='t')$('#zf').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
const cab=t=>`<div class="cab"><strong>${t}</strong><button data-x>Cerrar</button></div>`;
const abre=(d,h,g)=>{g=({dcl:'c',dcu:'f',dru:'h'})[d.id]||g;if(g)d.dataset.g=g;else delete d.dataset.g;d.innerHTML=h;if(!d.open)d.showModal();d.scrollTop=0};
let actual=0;
function ficha(id){
  const s=todas().find(x=>x.id==id);if(!s)return;actual=id;
  const mias=CAMPO.de(id),org=[...(mias.some(o=>o.fotos)?['mias']:[]),...(esBio(s)&&s.g!='a'?['general','flor','fruto','hoja']:['general'])],cat=CAT[id];
  abre($('#dfi'),cab(G[s.g])+`<div class="cu"><div class="tz"><h2>${esc(s.c)}</h2><p class="n"><${esBio(s)?'i':'span'}>${esc(s.n)}</${esBio(s)?'i':'span'}></p><p>${esc([s.f,s.o].filter(Boolean).join('. '))}</p></div>
  <div class="tabs">${org.length>1?org.map(k=>`<button data-o="${k}" aria-pressed="${k==org[0]}">${ORG[k]}</button>`).join(''):''}</div><div class="gal" tabindex="0" aria-label="Fotografías"></div>
  <div class="dos">${s.rec?`<section><h3>${s.id[0]=='l'?'Interés':'Cómo reconocerla'}</h3><p>${esc(s.rec)}</p></section>`:''}${s.cur?`<section><h3>${s.id[0]=='l'?'Descripción':'Curiosidad'}</h3><p>${esc(s.cur)}</p></section>`:''}</div>
  ${s.rev?`<section class="rev"><h3>Observación sobre la nota</h3><p>${esc(s.rev)}</p><button data-rv style="margin-top:10px">Marcar como revisada</button></section>`:''}
  <section><h3>Mi nota</h3><p class="nota">${esc(s.nota)||'Sin nota.'}</p><div class="fila" style="margin-top:8px"><button data-ed>Editar ficha</button>${esBio(s)?'<button data-cam>Cambiar de especie</button>':''}${s.g=='c'&&(CAT[s.id]||esDib(s.id))?`<button class="pri" data-cielo="${esc(s.id)}">Ver en el cielo</button>`:''}${s.g=='f'&&s.xy?`<button data-cumbre="${esc(s.xy)}">Ver el horizonte desde aquí</button>`:''}</div></section>
  <section><h3>Mis observaciones</h3>${CAMPO.lista(mias)||'<p>Todavía no ha anotado ninguna.</p>'}<button class="pri" data-anota style="margin-top:8px">Anotar observación</button></section>
  <section id="mes"></section>
  <div class="fila">${esBio(s)?`<a href="https://www.inaturalist.org/taxa/${+s.id}" target="_blank" rel="noopener">Ver en iNaturalist</a><a href="https://es.wikipedia.org/w/index.php?search=${encodeURIComponent(s.n)}" target="_blank" rel="noopener">Ver en Wikipedia</a>`:esDib(s.id)?`<a href="https://es.wikipedia.org/w/index.php?search=${encodeURIComponent(s.c.split(',')[0]+(s.id[0]=='c'?' constelación':s.id[0]=='s'?' estrella':''))}" target="_blank" rel="noopener">Ver en Wikipedia</a>`:s.id[0]=='n'?`<a href="https://www.openstreetmap.org/node/${esc(s.id.slice(2))}" target="_blank" rel="noopener">Ver en OpenStreetMap</a>`:/^Q/.test(s.id)?`<a href="https://www.wikidata.org/wiki/Special:GoToLinkedPage/eswiki/${esc(s.id)}" target="_blank" rel="noopener">Ver en Wikipedia</a>`:''}${/^https:\/\//.test(s.web||'')?`<a href="${esc(s.web)}" target="_blank" rel="noopener">Ver en el IGME</a>`:''}<button data-del>Quitar del cuaderno</button></div></div>`,s.g);
  galeria(org[0]);if(esBio(s))meses(id);
}
let turno=0;
async function galeria(k){
  const id=actual,t=++turno,g=$('#dfi .gal');g.innerHTML='<p>Cargando fotografías…</p>';
  let h;try{let p=await fotos(id,k);const s=DATOS.una(id);if(!p.length&&k=='general'&&mapaDe(s))p=[{u:mapaDe(s),a:'Mapa geológico del entorno, 1:50.000. '+(s.id[1]=='b'?'BRGM':'IGME (GEODE)')}];h=p.map(x=>`<figure><img src="${esc(x.u)}" alt="${ORG[k]}"><figcaption>${esc(x.a)}</figcaption></figure>`).join('')||'<p>No hay fotografías etiquetadas así.</p>'}catch{h='<p>No se han podido cargar. Compruebe la conexión.</p>'}
  if(t==turno&&g.isConnected){g.innerHTML=h;g.scrollLeft=0}
}
async function meses(id){
  try{let m=F[id]?.mes;if(!m){const j=await pide(API+'observations/histogram?taxon_id='+id+'&place_id=6774&date_field=observed&interval=month_of_year');m=Array.from({length:12},(_,i)=>+j.results.month_of_year[i+1]||0);F[id]={...F[id],mes:m};grabaF()}
    const n=m.reduce((a,b)=>a+b,0),x=Math.max(...m);if(n<20||id!=actual||!$('#mes'))return;
    $('#mes').innerHTML=`<h3>Cuándo se fotografía en España</h3><div class="mes">${m.map((v,i)=>`<div title="${v}"><span style="height:${v/x*100}%"></span>${'EFMAMJJASOND'[i]}</div>`).join('')}</div><p class="cr">${n.toLocaleString('es')} observaciones en iNaturalist. Indica cuándo llama la atención, no la época exacta de floración.</p>`}catch{}
}
$('#dfi').onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.o){$('#dfi').querySelectorAll('[data-o]').forEach(x=>x.setAttribute('aria-pressed',x==b));galeria(D.o)}
  if('rv'in D){cambia(actual,{rv:'sí'});b.closest('.rev').remove();pinta()}
  if('ed'in D){const s=DATOS.una(actual);$('#dfi').close();viejo=null;nueva={...s};formulario('Editar ficha')}
  if('anota'in D){const s=DATOS.una(actual);$('#dfi').close();CAMPO.anota({ficha:s.id,...(s.xy&&!esBio(s)?{lat:s.xy.split(',')[0],lng:s.xy.split(',')[1]}:{})})}
  if('cam'in D){$('#dfi').close();alta(actual)}
  if('del'in D){if(D.del!='si'){D.del='si';b.textContent='Confirmar: quitar';return}
    DATOS.quita(actual);pinta();$('#dfi').close()}};
// Repaso: sistema de cajas. Cada acierto aleja la siguiente vez; cada fallo la devuelve a hoy.
// Las cumbres quedan fuera: su imagen suele ser el horizonte rotulado, que ya dice el nombre.
const conFoto=s=>s.id[0]!='n'&&(esBio(s)||F[s.id]?.general?.length||CAT[s.id]||esDib(s.id)||CAMPO.de(s.id).some(o=>o.fotos));
const baraja=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let Q=null;
function menu(){
  const T=todas().filter(conFoto),n=T.filter(toca).length,d=T.filter(s=>(+s.caja||0)>=4).length;
  abre($('#dq'),cab('Repasar')+`<div class="cu"><div><h2>${n} ${n==1?'ficha pendiente':'fichas pendientes'} hoy</h2><p>${d} de ${T.length} ya consolidadas. Cada acierto espacia el siguiente repaso: 1, 3, 7, 16 y 35 días.</p></div>
  <div class="dos"><label>Qué repasar<select id="qg"><option value="t">Todo</option><option value="bio">Plantas y animales</option><option value="geo">Geología</option>${Object.entries(G).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
  <label>Cómo<select id="qm"><option value="o">Elegir entre cuatro</option><option value="p">Pensar y comprobar</option></select></label></div><button class="pri" data-ini>Empezar</button><p id="qv" role="status"></p></div>`);
}
function inicia(){
  const g=$('#qg').value,T=todas().filter(s=>conFoto(s)&&(g=='t'||s.g==g||g=='bio'&&BIO.includes(s.g)||g=='geo'&&GEO.includes(s.g)));if(!T.length){$('#qv').textContent='Todavía no hay fichas de ese grupo.';return}
  const p=baraja(T.filter(toca)),r=baraja(T.filter(s=>!toca(s)));
  Q={L:(p.length?p:r).slice(0,10),i:0,ok:0,m:$('#qm').value};pregunta();
}
async function pregunta(){
  const q=Q,s=q.L[q.i];if(!s)return fin();q.hecho=false;
  abre($('#dq'),cab(`${q.i+1} de ${q.L.length}`)+`<div class="cu"><div class="fila"><div class="bar"><span style="width:${q.i/q.L.length*100}%"></span></div></div><div id="qf"><p>Cargando fotografía…</p></div><p class="cr" id="qa"></p><h3>${esBio(s)?'¿Qué especie es?':'¿Qué es?'}</h3><div id="qo"></div><div id="qr"></div></div>`);
  if(q.m=='o'){
    const nom=x=>x.c.split(',')[0]+'|'+x.n,D=s.dis?baraja(s.dis):!esBio(s)&&CATALOGO.some(x=>x.g==s.g)?baraja(CATALOGO.filter(x=>x.g==s.g&&x.id!=s.id&&(s.g!='c'||x.rec&&x.id[0]==s.id[0])&&x.c.split(',')[0]!=s.c.split(',')[0])).map(nom):baraja(todas().filter(x=>x.id!=s.id&&x.g==s.g)).concat(baraja(todas().filter(x=>x.id!=s.id&&x.g!=s.g))).map(nom);
    $('#qo').innerHTML=baraja([nom(s),...D.slice(0,3)]).map(o=>{const[a,b]=o.split('|');return`<button data-r="${esc(o)}">${esc(a)}${esBio(s)?`<span class="sci">${esc(b)}</span>`:''}</button>`}).join('');
  }else $('#qo').innerHTML='<button class="pri" data-ver>Comprobar</button>';
  let k=baraja([...(esBio(s)&&s.g!='a'?['general','flor','fruto','hoja']:['general']),...(CAMPO.de(s.id).some(o=>o.fotos)?['mias']:[])])[0],p=[];
  try{p=await fotos(s.id,k);if(!p.length)p=await fotos(s.id,k=k=='general'?'mias':'general')}catch{p=F[s.id]?.general||[];k='general'}
  p=p.filter(x=>!x.et);
  if(Q!=q||q.L[q.i]!=s||!$('#qf'))return;
  const x=baraja(p)[0];$('#qf').innerHTML=x?`<img src="${esc(x.u)}" alt="Fotografía de la especie que hay que reconocer">`:'<p>Sin fotografía disponible.</p>';$('#qa').textContent=x?(k=='general'?'':ORG[k]+'. ')+x.a:'';
}
function responde(ok){
  const s=Q.L[Q.i];if(Q.hecho)return;Q.hecho=true;if(ok)Q.ok++;const c=ok?Math.min((+s.caja||0)+1,5):0;cambia(s.id,{caja:String(c),prox:String(hoy()+SALTO[c])});
}
const solu=(s,b)=>`<h2>${esc(s.c)}</h2><p>${esBio(s)?`<i>${esc(s.n)}</i>`:esc(s.n)}</p><p style="margin:8px 0">${esc(s.rec||s.nota)}</p><div class="fila">${b}</div>`;
function fin(){abre($('#dq'),cab('Repaso terminado')+`<div class="cu"><h2>${Q.ok} de ${Q.L.length} acertadas</h2><p>Las falladas quedan pendientes para hoy.</p><button class="pri" data-otra>Volver a repasar</button></div>`);Q=null}
$('#dq').onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset,S='<button class="pri" data-sig>Siguiente</button>';
  if('ini'in D)inicia();if('otra'in D)menu();
  if(D.r&&!Q.hecho){const s=Q.L[Q.i],si=s.c.split(',')[0]+'|'+s.n,ok=D.r==si;responde(ok);$('#qo').querySelectorAll('button').forEach(x=>{if(x.dataset.r==si)x.classList.add('ok');else if(x==b)x.classList.add('no')});$('#qr').innerHTML=`<p><strong>${ok?'Correcto':'No es esa'}</strong></p>`+solu(s,S);$('[data-sig]').focus()}
  if('ver'in D){$('#qo').innerHTML='';$('#qr').innerHTML=solu(Q.L[Q.i],'<button class="pri" data-pc="1">La sabía</button><button data-pc="0">No la sabía</button>')}
  if(D.pc){responde(D.pc=='1');Q.i++;pregunta()}
  if('sig'in D){Q.i++;pregunta()}};
// Alta, edición y cambio de especie. Busca en iNaturalist por nombre o por enlace de taxón u observación.
let R=[],tb,nb=0,nueva=null,viejo=null;
function alta(v){viejo=v||null;deFoto=null;abre($('#dn'),cab(viejo?'Cambiar de especie':'Añadir planta o animal')+`<div class="cu">${viejo?'':'<div class="tabs"><button aria-pressed="true">Planta o animal</button><button data-geo aria-pressed="false">Geología o cielo</button></div>'}<label>Nombre común, científico o enlace de iNaturalist<input id="an" autocomplete="off" type="search"></label>${viejo?'<p>Se conservan su nota y el grupo; el resto se toma de la especie nueva.</p>':''}<div id="ares" role="status"></div></div>`);$('#an').focus();
  $('#an').oninput=()=>{clearTimeout(tb);tb=setTimeout(busca,450)}}
async function busca(){const q=$('#an')?.value.trim(),n=++nb;if(!q||q.length<3)return;
  try{const m=q.match(/inaturalist\.[a-z.]+\/(taxa|observations)\/(\d+)/);let r;
    if(m){r=(await pide(API+m[1]+'/'+m[2]+'?locale=es&preferred_place_id=6774')).results;if(m[1]=='observations')r=r.map(o=>o.taxon).filter(Boolean)}
    else r=(await pide(API+'taxa/autocomplete?locale=es&preferred_place_id=6774&per_page=8&q='+encodeURIComponent(q))).results;
    if(n!=nb||!$('#ares'))return;R=r;
    $('#ares').innerHTML=R.map((t,i)=>`<button data-i="${i}">${buena(t.default_photo)?`<img src="${esc(t.default_photo.url)}" alt="">`:''}<span>${esc(t.preferred_common_name||t.name)}<br><i>${esc(t.name)}</i></span></button>`).join('')||'<p>Sin resultados.</p>'}
  catch{if($('#ares'))$('#ares').textContent='No se ha podido buscar. Compruebe la conexión.'}}
// Identificación por foto con el modelo de iNaturalist. Exige un permiso (JWT) de la cuenta del usuario, que caduca a las 24 horas.
const PERM='cuaderno-inat';
const caduca=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000||0}catch{return 0}};
const permiso=()=>{const t=leer(PERM,'');return caduca(t)>Date.now()+6e4?t:''};
function guardaPermiso(x){const t=(String(x||'').match(/[\w-]+\.[\w-]+\.[\w-]+/)||[])[0]||'';if(caduca(t)<=Date.now()+6e4)return false;grabar(PERM,t);return true}
let deFoto=null; // foto recién identificada, para poder guardarla como observación
function identifica(){viejo=null;deFoto=null;nb++;permiso()?eligeFoto():renueva()}
function renueva(m){
  abre($('#dn'),cab('Conectar con iNaturalist')+`<div class="cu" id="ren"><p>${m||'iNaturalist da un permiso de 24 horas. Hay que renovarlo el día que vaya a identificar.'}</p><p>1. Abra la página del permiso y copie todo el texto. Si no ha iniciado sesión, iNaturalist se lo pedirá antes.</p><a class="enl" href="https://www.inaturalist.org/users/api_token" target="_blank" rel="noopener">Abrir la página del permiso</a><p>2. Vuelva aquí y péguelo.</p><button class="pri" data-peg>Pegar permiso</button><label>O péguelo a mano<input id="ptk" autocomplete="off"></label><p id="pm" role="status"></p></div>`);
  $('#ptk').oninput=e=>{if(e.target.value.length>40)recibe(e.target.value)};
}
function recibe(t,callado){if(guardaPermiso(t))eligeFoto();else if(!callado)$('#pm').textContent='Ese texto no es un permiso válido o ya ha caducado. Cópielo de nuevo.'}
async function pega(callado){let t;try{t=await navigator.clipboard.readText()}catch{if(!callado&&$('#pm'))$('#pm').textContent='El navegador no deja leer el portapapeles. Péguelo a mano en el recuadro.';return}if($('#ren'))recibe(t,callado)}
// Al volver de iNaturalist, si ya se dio acceso al portapapeles, se recoge sin tocar nada.
addEventListener('focus',async()=>{if(!$('#ren')||!$('#dn').open)return;try{if((await navigator.permissions.query({name:'clipboard-read'})).state=='granted')pega(true)}catch{}});
function eligeFoto(){
  const h=new Date(caduca(permiso())).toLocaleString('es',{weekday:'long',hour:'2-digit',minute:'2-digit'});
  abre($('#dn'),cab('Identificar foto')+`<div class="cu" id="idf"><div class="dos" style="gap:10px"><label class="file">Hacer una foto<input type="file" id="fc" accept="image/*" capture="environment"></label><label class="file sec">Elegir de la galería<input type="file" id="ff" accept="image/*"></label></div><label class="chk"><input type="checkbox" id="fl">Usar mi ubicación actual para afinar (solo si la foto es de aquí)</label><div id="fv"></div><div id="ares" role="status"></div><p class="cr">La foto se envía a iNaturalist solo para identificarla; no se publica. Permiso válido hasta el ${esc(h)}.</p></div>`);
  $('#fl').checked=leer('cuaderno-lugar',false);$('#fl').onchange=e=>grabar('cuaderno-lugar',e.target.checked);
  $('#fc').onchange=$('#ff').onchange=e=>{const f=e.target.files[0],cam=e.target.id=='fc';if(f){deFoto={f,cam};puntua(f)}e.target.value=''};
}
async function reduce(f,lado=1024,cal=.88){
  const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,lado/Math.max(b.width,b.height)),c=document.createElement('canvas');
  c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
  return new Promise((r,x)=>c.toBlob(z=>z?r(z):x(Error('foto')),'image/jpeg',cal)); // sin metadatos: no viaja la posición guardada en la foto
}
const lugar=()=>new Promise(r=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>r(p.coords),()=>r(null),{timeout:8000,maximumAge:6e5}):r(null));
async function puntua(f){
  const n=++nb,di=t=>{if(n==nb&&$('#ares'))$('#ares').textContent=t};let z;R=[];di('Preparando la foto…');
  try{z=await reduce(f)}catch{return di('No se ha podido abrir esa imagen. Pruebe con otra en JPG.')}
  if(n!=nb||!$('#fv'))return;const u=URL.createObjectURL(z);$('#fv').innerHTML=`<img src="${u}" alt="Foto que se identifica">`;$('#fv img').onload=()=>URL.revokeObjectURL(u);
  const d=new FormData;d.append('image',z,'foto.jpg');let sin='';
  if($('#fl').checked){di('Buscando su ubicación…');const p=await lugar();if(p){d.append('lat',p.latitude.toFixed(2));d.append('lng',p.longitude.toFixed(2))}else sin='<p>No se ha podido usar la ubicación.</p>'}
  if(n!=nb)return;di('Identificando…');const a=new AbortController,t=setTimeout(()=>a.abort(),40000);let j;
  try{const r=await fetch(API+'computervision/score_image?locale=es&preferred_place_id=6774',{method:'POST',body:d,headers:{Authorization:permiso()},signal:a.signal});
    if(r.status==401){if(n==nb){grabar(PERM,'');renueva('El permiso ha caducado o no es válido. Renuévelo y repita la foto.')}return}
    if(!r.ok)throw Error(r.status);j=await r.json()}
  catch(e){return di(e.message=='429'?'iNaturalist ha recibido demasiadas peticiones. Espere un minuto.':'No se ha podido identificar. Compruebe la conexión y repita la foto.')}finally{clearTimeout(t)}
  if(n!=nb||!$('#ares'))return;
  const L=(j.results||[]).filter(x=>x.taxon).slice(0,8),v=x=>+(x.combined_score??x.vision_score)||0;R=L.map(x=>x.taxon);
  $('#ares').innerHTML=sin+(R.length?`<h3>${v(L[0])>=80?'Lo más probable':'No hay un resultado claro: compare las fotos'}</h3>`:'<p>iNaturalist no ha dado ningún resultado.</p>')+L.map((x,i)=>{const t=x.taxon,s=v(x);return`<button data-i="${i}">${buena(t.default_photo)?`<img src="${esc(t.default_photo.url)}" alt="">`:''}<span>${esc(t.preferred_common_name||t.name)}<br><i>${esc(t.name)}</i><small>${s<1?'menos del 1':Math.round(s)} %${DATOS.una(t.id)?'. Ya está en su cuaderno':''}</small></span></button>`}).join('');
}
function formulario(t){
  abre($('#dn'),cab(t)+`<div class="cu"><${esBio(nueva)?'i':'span'} style="font-size:24px">${esc(nueva.n)}</${esBio(nueva)?'i':'span'}><label>Nombre común<input id="ac"></label><label>Grupo<select id="ag">${Object.entries(G).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label>Mi nota (dónde la vi, en qué me fijo)<textarea id="at" rows="3"></textarea></label><label>Cómo reconocerla<textarea id="ar" rows="2"></textarea></label><label>Curiosidad<textarea id="au" rows="4"></textarea></label>${deFoto?'<label class="chk"><input type="checkbox" id="aob" checked>Anotar después la observación con esta foto</label>':''}<button class="pri" data-ok>Guardar</button></div>`);
  $('#ac').value=nueva.c||'';$('#ag').value=nueva.g;$('#at').value=nueva.nota||'';$('#ar').value=nueva.rec||'';$('#au').value=nueva.cur||'';
}
$('#dn').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;if('peg'in D)return pega();if('geo'in D)return CAMPO.altaGeo();if('cop'in D){try{await navigator.clipboard.writeText(DATOS.enlace());$('#cm').textContent='Copiado. Abra el cuaderno en el otro navegador y péguelo en «Enlace personal».'}catch{$('#cm').innerHTML='<label>Cópielo de aquí<input id="ce" readonly></label>';$('#ce').value=DATOS.enlace();$('#ce').select()}return}
  if(D.i){const t=R[D.i],v=viejo&&DATOS.una(viejo);if(DATOS.una(t.id)){const x=deFoto;$('#dn').close();if(x)CAMPO.anota({ficha:String(t.id),foto:x});else ficha(t.id);return}
    const d=new Date;nueva={id:String(t.id),n:t.name,c:t.preferred_common_name||t.name,g:v?v.g:t.iconic_taxon_name=='Plantae'?'h':'a',nota:v?.nota||'',alta:v?.alta||[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
    formulario(v?'Cambiar de especie':'Añadir especie');$('#au').placeholder='Buscando en Wikipedia…';const yo=nueva;
    const [w,x]=await Promise.allSettled([pide('https://es.wikipedia.org/w/api.php?origin=*&format=json&action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&titles='+encodeURIComponent(t.name)),pide(API+'taxa/'+t.id+'?locale=es')]);
    const an=x.value?.results?.[0]?.ancestors||[],f=an.find(a=>a.rank=='family')?.name||'';yo.f=f;
    if(nueva!=yo){if(f&&DATOS.una(yo.id)&&!DATOS.una(yo.id).f)cambia(yo.id,{f});return}
    const tx=Object.values(w.value?.query?.pages||{})[0]?.extract||'',au=$('#au');if(au){au.placeholder='';if(!au.value&&tx)au.value=tx.replace(/\s+/g,' ').slice(0,420).replace(/[^.]*$/,'')+' (Wikipedia)'}}
  if('ok'in D&&nueva){const s={...nueva,c:$('#ac').value.trim()||nueva.n,g:$('#ag').value,nota:$('#at').value.trim(),rec:$('#ar').value.trim(),cur:$('#au').value.trim()};
    const x=deFoto&&$('#aob')?.checked?deFoto:null;deFoto=null;nueva=null;DATOS.pon(s);if(viejo&&viejo!=s.id)DATOS.quita(viejo);viejo=null;$('#dn').close();pinta();if(x)CAMPO.anota({ficha:s.id,foto:x});else ficha(s.id);portadas()}};
$('#dn').onclose=()=>{nueva=null;nb++};
document.addEventListener('click',e=>{if(e.target.closest('[data-x]'))e.target.closest('dialog').close()});
$('#rej').onclick=e=>{const i=e.target.closest('[data-ir]'),b=e.target.closest('[data-id]');if(i){filtra(i.dataset.ir);if(innerWidth>=900)scrollTo(0,0)}if(b)ficha(b.dataset.id)};
$('#filtros').onclick=$('#mas').onclick=e=>{const b=e.target.closest('[data-f]');if(b)filtra(b.dataset.f)};$('#dia').onclick=e=>{const b=e.target.closest('[data-hoy]');if(b)ficha(b.dataset.hoy)};
$('#bus').oninput=pinta;$('#brep').onclick=menu;$('#bnue').onclick=()=>alta();$('#bide').onclick=identifica;
$('#rej').oninput=e=>{if(e.target.id=='pega'&&DATOS.conecta(e.target.value))arranca()};
$('#bexp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:2,especies:DATOS.todas(),observaciones:DATOS.obs.todas().concat(DATOS.rutas())},null,1)],{type:'application/json'}));a.download='cuaderno-campo-copia.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};
$('#bimp').onclick=()=>$('#fimp').click();
$('#fimp').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(j.v!==2||!Array.isArray(j.especies)||!j.especies.every(s=>/^[\w-]{1,60}$/.test(s.id)&&s.n&&G[s.g]))throw 0;
  const n=j.especies.filter(s=>!DATOS.una(s.id));n.forEach(DATOS.pon);const ob=(Array.isArray(j.observaciones)?j.observaciones:[]).filter(o=>/^[\w-]{1,60}$/.test(o.id)&&!DATOS.obs.una(o.id));ob.forEach(DATOS.obs.pon);pinta();portadas();aviso(`Copia cargada: ${n.length} fichas y ${ob.length} observaciones nuevas. Las que ya estaban no se han cambiado.`)}catch{aviso('Ese archivo no es una copia válida del cuaderno.')}e.target.value=''};
$('#bqr').onclick=()=>{const u=DATOS.enlace();if(!u)return;const q=qrcode(0,'M');q.addData(u);q.make();
  abre($('#dn'),cab('Mi enlace personal')+`<div class="cu"><p>Cada navegador necesita abrirlo una vez. Quien lo tenga puede leer y cambiar el cuaderno.</p><div><h3>En otro navegador de este dispositivo</h3><button class="pri" data-cop>Copiar enlace</button><p id="cm" role="status" style="margin-top:8px"></p></div><h3>En otro dispositivo, escanee el código</h3><div id="qr" style="max-width:320px;background:#fff;padding:8px">${q.createSvgTag({scalable:true,margin:2})}</div></div>`)};
window.APP={esDib,$,esc,norm,G,GEO,CAT,F:()=>F,abre,cab,ficha,pinta,portadas,pide,texto,reduce,deCatalogo,fotos,aviso,hoy,esBio,todas,alta};
DATOS.al(aviso);
async function arranca(){$('#bqr').hidden=!DATOS.hay();pinta();CAMPO.pinta();await DATOS.trae();pinta();CAMPO.pinta();portadas()}
addEventListener('DOMContentLoaded',()=>arranca());
addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&!document.querySelector('dialog[open]'))DATOS.trae().then(()=>{pinta();CAMPO.pinta()})});
}
