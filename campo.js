// Trabajo de campo: geología del lugar, clave guiada, catálogo y observaciones con foto y posición.
const CAMPO=(()=>{
const A=()=>APP,$=s=>document.querySelector(s),esc=s=>APP.esc(s),O=DATOS.obs;
const carga=(()=>{const h={};return u=>h[u]??=new Promise((r,x)=>{const s=document.createElement(u.endsWith('.css')?'link':'script');if(s.tagName=='LINK'){s.rel='stylesheet';s.href=u}else s.src=u;s.onload=r;s.onerror=()=>{delete h[u];x(Error('carga'))};document.head.append(s)})})();
const LF='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.';
const ident=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6),dos=n=>String(n).padStart(2,'0');
const fechaDe=d=>[d.getFullYear(),dos(d.getMonth()+1),dos(d.getDate())].join('-'),horaDe=d=>dos(d.getHours())+':'+dos(d.getMinutes());
const legible=f=>{const[a,m,d]=String(f).split('-').map(Number);return a?new Date(a,m-1,d).toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Sin fecha'};
const donde=()=>new Promise((r,x)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>r(p.coords),()=>x(Error('No se ha podido obtener la ubicación. Compruebe que está activada y permitida.')),{enableHighAccuracy:true,timeout:15000,maximumAge:3e4}):x(Error('Este navegador no da la ubicación.')));
const coord=t=>{const m=String(t).trim().replace(/(\d),(\d)/g,(z,a,b)=>/\./.test(t)?a+', '+b:a+'.'+b).match(/^(-?\d{1,2}(?:\.\d+)?)[\s,;]+(-?\d{1,3}(?:\.\d+)?)$/);if(!m)return null;const a=+m[1],b=+m[2];return Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null};
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};

/* ---------- Geología de un punto ---------- */
const TILDES={cambrico:'cámbrico',ordovicico:'ordovícico',silurico:'silúrico',devonico:'devónico',carbonifero:'carbonífero',permico:'pérmico',triasico:'triásico',jurasico:'jurásico',cretacico:'cretácico',paleogeno:'paleógeno',neogeno:'neógeno',precambrico:'precámbrico',proterozoico:'proterozoico'};
const edad=t=>{t=String(t||'').toLowerCase().replace(/[a-z]+/g,w=>TILDES[w]||w).trim();return t&&t!='null'?t[0].toUpperCase()+t.slice(1):''};
const rango=(a,b)=>{a=edad(a);b=edad(b);return !a||a==b?b:!b?a:b+' a '+a.toLowerCase()};
const ING={schist:'esquisto',slate:'pizarra',limestone:'caliza',sandstone:'arenisca',granite:'granito',basalt:'basalto',gneiss:'gneis',marble:'mármol',quartzite:'cuarcita',dolomite:'dolomía',dolostone:'dolomía',shale:'lutita',mudstone:'lutita',marl:'marga',conglomerate:'conglomerado',clay:'arcilla',sand:'arena',gravel:'grava',silt:'limo',claystone:'arcillita',siltstone:'limolita',phyllite:'filita',andesite:'andesita',rhyolite:'riolita',gabbro:'gabro',breccia:'brecha','volcanic':'volcánica','sedimentary':'sedimentaria','metamorphic':'metamórfica','plutonic':'plutónica',mica:'micáceo',and:'y',or:'o',related:'relacionadas',rocks:'rocas',rock:'roca'};
const EPOCA={Quaternary:'Cuaternario',Neogene:'Neógeno',Paleogene:'Paleógeno',Precambrian:'Precámbrico',Archean:'Arcaico',Holocene:'Holoceno',Pleistocene:'Pleistoceno',Pliocene:'Plioceno',Miocene:'Mioceno',Oligocene:'Oligoceno',Eocene:'Eoceno',Paleocene:'Paleoceno',Cretaceous:'Cretácico',Jurassic:'Jurásico',Triassic:'Triásico',Permian:'Pérmico',Carboniferous:'Carbonífero',Devonian:'Devónico',Silurian:'Silúrico',Ordovician:'Ordovícico',Cambrian:'Cámbrico',Ediacaran:'Ediacárico',Paleozoic:'Paleozoico',Mesozoic:'Mesozoico',Cenozoic:'Cenozoico',Proterozoic:'Proterozoico'};
const trad=(t,d)=>String(t||'').replace(/\[[^\]]*\]/g,'').replace(/[A-Za-z]+/g,w=>d[w]||d[w.toLowerCase()]||w).replace(/\s+/g,' ').replace(/\s*;\s*/g,', ').trim();
async function geologia(a,b){
  const e=.005,bb=[b-e,a-e,b+e,a+e].map(x=>x.toFixed(6)).join(','),q='service=WMS&version=1.3.0&request=GetFeatureInfo&styles=&crs=CRS:84&bbox='+bb+'&width=101&height=101&i=50&j=50&format=image/png&';
  const xy=a.toFixed(5)+','+b.toFixed(5),fallos=[];
  if(a>27&&a<44.2&&b>-18.6&&b<4.6)try{
    const j=await APP.pide('https://mapas.igme.es/gis/services/Cartografia_Geologica/IGME_Geode_50/MapServer/WMSServer?'+q+'layers=1&query_layers=1&info_format=application/geo%2Bjson'),v=new Set;
    const L=(j.features||[]).map(f=>f.properties).map(p=>({id:'ui-'+String((p['Código zona GEODE']||'')+'-'+(p['Código de Unidad Geológica']||'')).replace(/[^\w-]/g,''),c:p['Descripción Unidad Geológica']||'',n:rango(p['Edad Superior'],p['Edad Inferior']),xy})).filter(x=>x.c&&!v.has(x.id)&&v.add(x.id));
    if(L.length)return{L,f:'Mapa geológico continuo del IGME, 1:50.000'}
  }catch{fallos.push('IGME')}
  if(a>41.2&&a<51.3&&b>-5.4&&b<9.8)try{
    const c=new AbortController,t=setTimeout(()=>c.abort(),15000),r=await fetch('https://geoservices.brgm.fr/geologie?'+q+'layers=LITHO_1M_SIMPLIFIEE&query_layers=LITHO_1M_SIMPLIFIEE&info_format=text/plain',{signal:c.signal});clearTimeout(t);const x=await r.text(),d=x.match(/DESCR = '([^\n]*)'/),k=x.match(/CODE_GEOL = '(\w+)'/),y=x.match(/TYPE = '([^\n]*)'/);
    if(d)return{L:[{id:'ub-'+(k?.[1]||'x'),c:d[1],n:y?.[1]||'',xy}],f:'Mapa litológico de Francia del BRGM, 1:1.000.000 (en francés y muy general)'}
  }catch{fallos.push('BRGM')}
  try{const j=await APP.pide('https://macrostrat.org/api/v2/geologic_units/map?response=short&lat='+a.toFixed(5)+'&lng='+b.toFixed(5)),R={large:0,medium:1,small:2,tiny:3},L=(j.success?.data||[]).sort((x,y)=>(R[x.scale]??4)-(R[y.scale]??4)).slice(0,2).map(u=>({id:'um-'+u.map_id,c:trad(u.lith||u.name,ING)||'Sin litología',n:trad(u.best_int_name||u.t_int_name,EPOCA)+(u.b_age?` (${Math.round(u.t_age)} a ${Math.round(u.b_age)} millones de años)`:''),xy}));
    if(L.length)return{L,f:'Macrostrat, mapa mundial (traducción automática de términos)'}}catch{fallos.push('Macrostrat')}
  return{L:[],f:'',fallo:fallos.length>0}
}
async function lugares(a,b){
  if(!(a>27&&a<44.2&&b>-18.6&&b<4.6))return[];
  const j=await APP.pide('https://mapas.igme.es/gis/rest/services/BasesDatos/IGME_IELIG/MapServer/0/query?geometry='+b+','+a+'&geometryType=esriGeometryPoint&inSR=4326&outSR=4326&returnGeometry=true&maxAllowableOffset=0.002&outFields=CODIGO,Denominacion,Descripcion,InteresPrincipal,Confidencialidad&distance=15000&units=esriSRUnit_Meter&f=json');
  if(j.error)throw Error('LIG');
  return(j.features||[]).filter(f=>/^p[úu]blico/i.test(f.attributes.Confidencialidad||'')).map(f=>{const p=f.attributes,R=f.geometry?.rings||[],V=R.flat();let dentro=false;for(const r of R)for(let i=0,k=r.length-1;i<r.length;k=i++)if(r[i][1]>a!=r[k][1]>a&&b<(r[k][0]-r[i][0])*(a-r[i][1])/(r[k][1]-r[i][1])+r[i][0])dentro=!dentro;
    const m=V.reduce((s,v)=>[s[0]+v[1]/V.length,s[1]+v[0]/V.length],[0,0]);return{id:'l'+String(p.CODIGO).replace(/[^\w-]/g,''),c:p.Denominacion||'Sin nombre',n:'Lugar de interés geológico',rec:p.InteresPrincipal||'',cur:APP.texto(p.Descripcion).slice(0,1200),xy:m[0].toFixed(5)+','+m[1].toFixed(5),web:'https://info.igme.es/ielig/LIGInfo.aspx?codigo='+encodeURIComponent(p.CODIGO),d:dentro?0:Math.min(...V.map(v=>km(a,b,v[1],v[0])))}}).sort((x,y)=>x.d-y.d);
}
// Rocas y minerales del catálogo citados en la descripción de la unidad (español, francés e inglés).
const PAL={Q41177:'granit',Q43338:'basalt',Q46947:'gab(b)?ro',Q181908:'andesit',Q190727:'r(h)?(i|y)olit',Q187408:'diorit',Q105630:'pegmatit',Q239918:'peridotit',Q207079:'pizarra|ardoise|slate',Q15315:'esquist|schist',Q166409:'gneis',Q40861:'marmol|marbre|marble',Q237883:'cuarcit|quartzit',Q731880:'filit|phyllit|phyllade',Q737339:'serpentin',Q23757:'caliza|calcaire|limestone',Q1134814:'dolomi|dolosto',Q13085:'arenisca|\\bgres\\b|sandstone',Q191704:'conglomer',Q191250:'brecha|breche|breccia',Q1196152:'lutita|arcillita|argilit|shale|mudstone',Q184053:'marga|marne|\\bmarl',Q83087:'silex|chert',Q187156:'travertin|toba',Q2286246:'calcarenit',Q82658:'yeso|gypse|gypsum',Q5314:'halita|sal gema',Q43010:'\\bcuarzo'};
const citadas=t=>{t=APP.norm(t);return Object.keys(PAL).filter(k=>new RegExp(PAL[k]).test(t))};
let punto=null;
function aqui(p){
  APP.abre($('#dc'),APP.cab('¿Qué hay aquí?')+`<div class="cu"><p>Consulta el mapa geológico y los lugares de interés que haya a menos de 15 km.</p><button class="pri" data-gps>Usar mi ubicación</button><label>O escriba las coordenadas (latitud, longitud)<input id="cxy" placeholder="37.93, -5.76" autocomplete="off"></label><button data-cxy>Consultar</button><div id="gr" role="status"></div></div>`);
  if(p)consulta(...p);
}
let vez=0;
async function consulta(a,b){
  const n=++vez,g=$('#gr');punto={a,b};$('#cxy').value=a.toFixed(5)+', '+b.toFixed(5);g.innerHTML='<p>Consultando…</p>';
  const [u,l]=await Promise.allSettled([geologia(a,b),lugares(a,b)]);if(n!=vez||!g.isConnected)return;
  const U=u.value||{L:[]},L=l.value||[];punto={a,b,U:U.L,L};
  const c=[...new Set(U.L.flatMap(x=>citadas(x.c)))].map(k=>APP.CAT[k]);await APP.deCatalogo(c).catch(()=>{});if(n!=vez)return;
  g.innerHTML=(U.L.length?U.L.map((x,i)=>`<div class="uni" style="margin-bottom:10px"><h3>${esc(x.c)}</h3><p>${esc(x.n)||'Edad no indicada'}</p><div class="fila">${DATOS.una(x.id)?`<button data-abre="${esc(x.id)}">Ver mi ficha</button>`:`<button data-gu="${i}">Guardar ficha</button>`}</div></div>`).join('')+`<p class="cr">Fuente: ${esc(U.f)}.</p>`:`<p>${U.fallo||u.reason?'No se ha podido consultar el mapa geológico. Compruebe la conexión.':'El mapa no tiene datos en ese punto.'}</p>`)
  +'<button class="pri" data-an style="margin:14px 0">Anotar observación aquí</button>'
  +(c.length?`<h3 style="margin-top:10px">Rocas que cita la unidad</h3>${c.map(fila).join('')}`:'')
  +(L.length?`<h3 style="margin-top:20px">Lugares de interés geológico cercanos</h3>${L.map((x,i)=>`<div class="ob"><strong>${esc(x.c)}</strong><span style="color:var(--mut)">${x.d<.05?'Está dentro del lugar':'A '+(x.d<10?x.d.toFixed(1).replace('.',','):Math.round(x.d))+' km en línea recta'}${x.rec?'. Interés '+esc(x.rec.toLowerCase()):''}</span>${x.cur?`<details><summary>Descripción</summary><p>${esc(x.cur)}</p></details>`:''}<div class="fila">${DATOS.una(x.id)?`<button data-abre="${esc(x.id)}">Ver mi ficha</button>`:`<button data-lu="${i}">Guardar ficha</button>`}<a href="${esc(x.web)}" target="_blank" rel="noopener">Ver en el IGME</a></div></div>`).join('')}`:l.reason?'<p>No se han podido consultar los lugares de interés.</p>':'');
}
const guardaF=x=>{const{d,...f}=x;DATOS.pon({g:'f',...f,alta:fechaDe(new Date)});APP.pinta()};

/* ---------- Catálogo y clave ---------- */
const mini=id=>{const p=APP.esDib(id)?CIELO.dibujo(id)[0]:APP.F()[id]?.general?.[0];return p?`<img loading="lazy" src="${esc(p.u)}" alt="">`:''};
const fila=x=>`<button class="li" data-cat="${x.id}">${mini(x.id)}<span><strong>${esc(x.c)}</strong><small>${esc(x.n)}${DATOS.una(x.id)?'. Ya está en su cuaderno':''}</small></span></button>`;
let nc=0;
async function catalogo(g,q){
  const z=$('#catg'),n=++nc;if(!g){z.hidden=true;return}
  const L=CATALOGO.filter(x=>x.g==g&&!DATOS.una(x.id)&&(g!='c'||x.rec||q)&&(!q||APP.norm([x.c,x.n,x.o,x.rec].join(' ')).includes(q)));z.hidden=!L.length;
  const pinta=()=>z.innerHTML=`<h2>Catálogo ${g=='c'?'del cielo':'de '+APP.G[g].toLowerCase()}</h2><p>Toque una para verla y añadirla a su cuaderno.</p><div class="rj">${L.map(x=>`<button class="fi" data-cat="${x.id}"><div class="fo">${mini(x.id)}</div><strong>${esc(x.c.split(',')[0])}</strong></button>`).join('')}</div>`;
  pinta();if(L.some(x=>x.ft.length&&!APP.F()[x.id]?.general?.length)){await APP.deCatalogo(L).catch(()=>{});if(n==nc)pinta()}
}
async function ver(id){
  if(DATOS.una(id)){document.querySelectorAll('dialog[open]').forEach(d=>d.close());return APP.ficha(id)}
  const x=APP.CAT[id];APP.abre($('#dn'),APP.cab('Catálogo')+`<div class="cu"><div class="tz"><h2>${esc(x.c)}</h2><p class="n">${esc(x.n)}</p><p>${esc(x.o)}</p></div><div class="gal" tabindex="0" aria-label="Fotografías"></div><div class="dos">${x.rec?`<section><h3>Cómo reconocerla</h3><p>${esc(x.rec)}</p></section>`:''}${x.cur?`<section><h3>Curiosidad</h3><p>${esc(x.cur)}</p></section>`:''}</div>${x.g=='c'?`<button data-cielo="${esc(id)}">Ver en el cielo</button>`:''}<button class="pri" data-mete="${id}">Añadir a mi cuaderno</button></div>`,x.g);
  const p=await APP.fotos(id,'general').catch(()=>[]),g=$('#dn .gal');if(g)g.innerHTML=p.map(y=>`<figure><img src="${esc(y.u)}" alt=""><figcaption>${esc(y.a)}</figcaption></figure>`).join('')||'<p>No se han podido cargar las fotos.</p>';
}
const mete=id=>{const{g,c,n,o,rec,cur}=APP.CAT[id];DATOS.pon({id,g,c,n,o,rec,cur,nota:'',alta:fechaDe(new Date)});APP.pinta();APP.portadas()};
let RW=[],tw,nw=0;
function altaGeo(){
  APP.abre($('#dn'),APP.cab('Añadir geología o cielo')+`<div class="cu"><div class="tabs"><button data-bio aria-pressed="false">Planta o animal</button><button aria-pressed="true">Geología o cielo</button></div><label>Nombre<input id="gn" type="search" autocomplete="off"></label><div id="gres" role="status"></div></div>`);
  $('#gn').oninput=()=>{const q=APP.norm($('#gn').value.trim());clearTimeout(tw);nw++;if(q.length<2){$('#gres').innerHTML='';return}
    const L=CATALOGO.filter(x=>APP.norm(x.c).includes(q)).slice(0,8);$('#gres').innerHTML=L.map(fila).join('');tw=setTimeout(()=>wiki(q),600)};$('#gn').focus();
}
async function wiki(q){
  const n=++nw;try{const j=await APP.pide('https://es.wikipedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrlimit=6&prop=pageprops|extracts&ppprop=wikibase_item&exintro=1&explaintext=1&exlimit=6&gsrsearch='+encodeURIComponent(q+' (roca OR mineral OR geología OR astronomía)'));if(n!=nw||!$('#gres'))return;
    RW=Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).filter(p=>/^Q\d+$/.test(p.pageprops?.wikibase_item||'')&&!APP.CAT[p.pageprops.wikibase_item]).map(p=>({id:p.pageprops.wikibase_item,c:p.title.replace(/ \(.*\)$/,''),x:p.extract||''}));
    if(RW.length)$('#gres').insertAdjacentHTML('beforeend',`<h3 style="margin-top:16px">En Wikipedia</h3>${RW.map((p,i)=>`<button class="li" data-wk="${i}"><span><strong>${esc(p.c)}</strong><small>${esc(p.x.slice(0,110))}…</small></span></button>`).join('')}`)}catch{}
}
function formW(i){const p=RW[i];if(DATOS.una(p.id)){$('#dn').close();return APP.ficha(p.id)}
  APP.abre($('#dn'),APP.cab('Añadir')+`<div class="cu"><h2>${esc(p.c)}</h2><label>Grupo<select id="wg">${[...APP.GEO,'c'].map(k=>`<option value="${k}">${APP.G[k]}</option>`).join('')}</select></label><label>Clase o composición<input id="wn"></label><label>Mi nota<textarea id="wt" rows="3"></textarea></label><label>Curiosidad<textarea id="wc" rows="4"></textarea></label><button class="pri" data-wok="${i}">Guardar</button></div>`);
  $('#wc').value=p.x.replace(/\s+/g,' ').slice(0,420).replace(/[^.]*$/,'')+' (Wikipedia)'}
// Clave guiada: cada respuesta que no encaja suma un fallo; se listan las de menos fallos.
let KL={g:'m',r:{}};
const DUR={u:[0,2.5],c:[2.6,3.5],a:[3.3,5.5],d:[5.5,10]};
const casa=(k,q,v)=>{if(q=='h'){const[a,b]=(k.h||'0-10').split('-').map(Number);return a<=DUR[v][1]&&b>=DUR[v][0]}return(k[q]||'').includes(v)};
function clave(){
  APP.abre($('#dc'),APP.cab('Clave de rocas y minerales')+`<div class="cu"><div class="tabs"><button data-kg="m">Mineral</button><button data-kg="r">Roca</button></div><p>Responda solo a lo que pueda comprobar. Si se ven granos distintos mezclados, es una roca.</p><div id="kp"></div><details><summary>Cómo hacer las pruebas</summary><p>Use una cara fresca, sin alterar. Dureza: raye con la uña (2,5), una moneda de cobre (3), una navaja (5,5) o compruebe si raya un vidrio, apoyado en la mesa y no en la mano. Ácido: una gota de clorhídrico diluido al 10 %, con guantes y gafas; el vinagre da una reacción más débil. No pruebe ni chupe minerales: algunos contienen plomo, mercurio o arsénico. Pida permiso antes de romper o recoger; en espacios protegidos suele estar prohibido.</p></details><div id="kr" role="status"></div></div>`);pintaK();
}
async function pintaK(){
  $('#dc').querySelectorAll('[data-kg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kg==KL.g));
  $('#kp').innerHTML=CLAVE[KL.g].map(([q,t,o])=>`<div style="margin-bottom:14px"><strong>${t}</strong><div class="op">${Object.entries(o).map(([v,n])=>`<button data-kq="${q}" data-kv="${v}" aria-pressed="${KL.r[q]==v}">${n}</button>`).join('')}</div></div>`).join('');
  const R=Object.entries(KL.r);if(!R.length){$('#kr').innerHTML='';return}
  const P=CATALOGO.filter(x=>x.g==KL.g).map(x=>({x,f:R.filter(([q,v])=>!casa(x.k,q,v)).length})).sort((a,b)=>a.f-b.f),ok=P.filter(p=>!p.f),casi=ok.length<3?P.filter(p=>p.f==1).slice(0,5):[];
  const pon=()=>{if($('#kr'))$('#kr').innerHTML=`<h3>${ok.length?ok.length+(ok.length==1?' coincide':' coinciden'):'Ninguna coincide del todo'}</h3>${ok.slice(0,12).map(p=>fila(p.x)).join('')}${casi.length?`<h3 style="margin-top:16px">Fallan en una respuesta</h3>${casi.map(p=>fila(p.x)).join('')}`:''}<p class="cr" style="margin-top:12px">Compara con ${P.length} ${KL.g=='m'?'minerales':'rocas'} frecuentes. Si no encaja ninguna, puede ser otra.</p>`};
  pon();await APP.deCatalogo([...ok.slice(0,12),...casi].map(p=>p.x)).then(pon).catch(()=>{});
}

/* ---------- Observaciones ---------- */
const deFicha=id=>O.todas().filter(o=>o.ficha==id).sort(orden);
const orden=(a,b)=>((b.fecha||'')+(b.hora||'')).localeCompare((a.fecha||'')+(a.hora||''));
const ids=o=>(o.fotos||'').split(' ').filter(Boolean);
const src=b=>/^[A-Za-z0-9+/=]+$/.test(b||'')?'data:image/jpeg;base64,'+b:'';
async function fotosDe(id){const L=[];for(const i of deFicha(id).flatMap(ids).slice(0,6)){const u=src(await DATOS.foto.lee(i).catch(()=>''));if(u)L.push(u)}return L}
const tarjeta=(o,t)=>{const s=DATOS.una(o.ficha);return`<article class="ob">${t?`<strong>${esc(s?s.c.split(',')[0]:o.nombre||'Por identificar')}</strong>`:`<strong>${esc(legible(o.fecha))}</strong>`}${ids(o).length?`<div class="fs">${ids(o).map(i=>`<img data-foto="${esc(i)}" alt="Foto propia">`).join('')}</div>`:''}${o.nota?`<p class="nota">${esc(o.nota)}</p>`:''}<p style="color:var(--mut)">${esc([o.hora,o.lugar,o.lat?(+o.lat).toFixed(5)+', '+(+o.lng).toFixed(5)+(o.prec?' (±'+o.prec+' m)':''):'',o.geo].filter(Boolean).join('. '))}</p><div class="fila"><button data-oe="${esc(o.id)}">Editar</button>${t&&s?`<button data-abre="${esc(s.id)}">Ver ficha</button>`:''}${o.lat?`<button data-oq="${esc(o.id)}">Geología del punto</button>`:''}</div></article>`};
const lista=L=>{setTimeout(cargaFotos);return L.map(o=>tarjeta(o,false)).join('')};
async function cargaFotos(){for(const i of document.querySelectorAll('img[data-foto]')){const id=i.dataset.foto;i.removeAttribute('data-foto');const u=src(await DATOS.foto.lee(id).catch(()=>''));if(u)i.src=u;else i.alt='Foto no disponible sin conexión'}}
let N=null,mapa=null,mapaF=null;const quitaMapaF=()=>{if(mapaF){mapaF.remove();mapaF=null}};
async function anota(p={}){
  const ed=p.id&&O.una(p.id),d=new Date,ult=O.todas().sort(orden)[0];
  N=ed?{...ed,fs:ids(ed).map(id=>({id})),borrar:[],pos:'fija'}:{id:ident('o'),fecha:fechaDe(d),hora:horaDe(d),salida:ult?.fecha==fechaDe(d)?ult.salida||'':'',ficha:p.ficha||'',lugar:'',lat:p.lat||'',lng:p.lng||'',prec:'',nota:'',geo:'',fs:[],borrar:[],pos:p.lat?'fija':'',nueva:1};
  const T=APP.todas().sort((a,b)=>APP.norm(a.c)<APP.norm(b.c)?-1:1),un=k=>[...new Set(O.todas().map(o=>o[k]).filter(Boolean))].slice(0,30).map(x=>`<option value="${esc(x)}">`).join('');
  quitaMapaF();APP.abre($('#dc'),APP.cab(ed?'Editar observación':'Anotar observación')+`<div class="cu"><div class="dos" style="gap:10px"><label class="file">Hacer una foto<input type="file" id="oc" accept="image/*" capture="environment"></label><label class="file sec">Elegir de la galería<input type="file" id="og" accept="image/*" multiple></label></div><div class="pf" id="opf"></div>
  <label>Qué es<select id="ofi"><option value="">Por identificar</option>${T.map(s=>`<option value="${esc(s.id)}">${esc(s.c.split(',')[0])} (${esc(s.n)})</option>`).join('')}</select></label>
  <label>Nota<textarea id="ono" rows="3" placeholder="Hábitat, tamaño, comportamiento, color en fresco…"></textarea></label>
  <div class="dos"><label>Fecha<input type="date" id="ofe"></label><label>Hora<input type="time" id="oho"></label><label>Salida<input id="osa" list="dsa" placeholder="Nombre de la excursión" autocomplete="off"><datalist id="dsa">${un('salida')}</datalist></label><label>Lugar<input id="olu" list="dlu" placeholder="Paraje o municipio" autocomplete="off"><datalist id="dlu">${un('lugar')}</datalist></label></div>
  <div><label>Coordenadas (latitud, longitud)<input id="oxy" autocomplete="off"></label><p class="cr" id="opo" role="status"></p><div class="fila" style="margin-top:8px"><button data-ogps>Usar mi ubicación</button><button data-omap>Elegir en el mapa</button></div></div><div id="omp" class="map" hidden></div>
  <button class="pri" data-ogu>Guardar observación</button><p id="ove" role="alert"></p>${ed?'<button data-odel>Borrar observación</button>':''}</div>`);
  $('#ofi').value=N.ficha;$('#ono').value=N.nota||'';$('#ofe').value=N.fecha||'';$('#oho').value=N.hora||'';$('#osa').value=N.salida||'';$('#olu').value=N.lugar||'';ponXY();
  $('#oc').onchange=e=>{const f=e.target.files[0];if(f)mas(f,true);e.target.value=''};$('#og').onchange=async e=>{const L=[...e.target.files];for(const f of L)await mas(f,false);if($('#og'))$('#og').value=''};
  $('#oxy').onchange=()=>{const c=coord($('#oxy').value);if(!c&&$('#oxy').value.trim()){$('#opo').textContent='Escriba dos números, por ejemplo 37.93, -5.76.';return}N.lat=c?String(c[0]):'';N.lng=c?String(c[1]):'';N.prec='';N.pos='fija';$('#opo').textContent=''};
  $('#ofe').onchange=$('#oho').onchange=()=>N.fijaF=1;
  pintaF();if(p.foto)await mas(p.foto.f,p.foto.cam);else if(!ed&&!N.lat)gps(true);
}
const ponXY=()=>{const i=$('#oxy');if(i)i.value=N.lat?(+N.lat).toFixed(5)+', '+(+N.lng).toFixed(5):''};
async function gps(auto){const M=N,o=$('#opo');if(o)o.textContent='Buscando su ubicación…';try{const c=await donde();if(N!=M||!$('#oxy')||auto&&N.pos)return;N.lat=c.latitude.toFixed(6);N.lng=c.longitude.toFixed(6);N.prec=String(Math.round(c.accuracy));N.pos=auto?'auto':'fija';ponXY();$('#opo').textContent='Ubicación actual, con un error de unos '+N.prec+' m.'}catch(e){if(N==M&&$('#opo'))$('#opo').textContent=e.message}}
async function mas(f,cam){
  const M=N;if(N.fs.length>=4){$('#ove').textContent='Máximo cuatro fotos por observación.';return}
  let b;try{for(const[l,c]of[[1000,.72],[800,.6],[640,.5]]){const z=await APP.reduce(f,l,c);b=await new Promise((r,x)=>{const q=new FileReader;q.onload=()=>r(q.result.split(',')[1]);q.onerror=x;q.readAsDataURL(z)});if(b.length<340000)break}}catch{if($('#ove'))$('#ove').textContent='No se ha podido abrir esa imagen.';return}
  if(N!=M||!$('#opf'))return;N.fs.push({b});pintaF();
  if(cam){if(!N.pos)gps(true);return}
  // Foto de galería: el lugar y la fecha son los de la foto, no los de ahora.
  let x={};try{await carga('https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/lite.umd.js');x=await exifr.parse(f)||{}}catch{}
  if(N!=M||!$('#oxy'))return;
  if(N.pos!='fija'){if(Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)&&(x.latitude||x.longitude)){N.lat=x.latitude.toFixed(6);N.lng=x.longitude.toFixed(6);N.prec='';N.pos='exif';ponXY();$('#opo').textContent='Lugar tomado de la foto.'}else if(N.pos!='exif'){N.lat=N.lng=N.prec='';N.pos='galeria';ponXY();$('#opo').textContent='La foto no trae el lugar. Indíquelo en el mapa o con las coordenadas.'}}
  const t=x.DateTimeOriginal;if(!N.fijaF&&t instanceof Date&&!isNaN(t)){$('#ofe').value=fechaDe(t);$('#oho').value=horaDe(t)}else if(!t&&!N.fijaF&&N.nueva)$('#ove').textContent='La foto no trae la fecha: revísela.';
}
function pintaF(){$('#opf').innerHTML=N.fs.map((x,i)=>`<span><img ${x.b?`src="${src(x.b)}"`:`data-foto="${esc(x.id)}"`} alt="Foto ${i+1}"><button data-ofx="${i}" aria-label="Quitar foto ${i+1}">×</button></span>`).join('');cargaFotos()}
async function guardaO(){
  if($('#oxy').value.trim()&&!coord($('#oxy').value)){$('#ove').textContent='Las coordenadas no son válidas.';return}
  if(!$('#ofe').value){$('#ove').textContent='Falta la fecha.';return}
  const s=DATOS.una($('#ofi').value),M=N;$('[data-ogu]').disabled=true;
  try{for(const x of N.fs)if(x.b&&!x.id){x.id=ident('p');await DATOS.foto.pon(x.id,x.b)}for(const id of N.borrar)await DATOS.foto.quita(id)}catch{$('[data-ogu]').disabled=false;$('#ove').textContent='No se han podido guardar las fotos en este dispositivo. Puede que falte espacio.';return}
  const xy=coord($('#oxy').value),mov=!xy||xy[0].toFixed(4)!=(+(O.una(M.id)?.lat||0)).toFixed(4)||xy[1].toFixed(4)!=(+(O.una(M.id)?.lng||0)).toFixed(4);
  const o={id:M.id,fecha:$('#ofe').value,hora:$('#oho').value,salida:$('#osa').value.trim(),ficha:s?.id||'',nombre:s?s.c.split(',')[0]:'',lugar:$('#olu').value.trim(),lat:xy?String(xy[0]):'',lng:xy?String(xy[1]):'',prec:xy?M.prec:'',geo:mov?'':M.geo,nota:$('#ono').value.trim(),fotos:M.fs.map(x=>x.id).join(' ')};
  O.pon(o);N=null;$('#dc').close();APP.pinta();vista('s');
  if(xy&&!o.geo){const g=await geologia(...xy).catch(()=>null),a=O.una(o.id);if(g?.L[0]&&a&&a.lat==o.lat&&a.lng==o.lng){O.pon({...a,geo:g.L[0].c+(g.L[0].n?' ('+g.L[0].n+')':'')});pinta()}}
}
const OSM='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
async function creaMapa(el,c,z){
  await Promise.all([carga(LF+'css'),carga(LF+'js')]);const m=L.map(el,{scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,inertia:false}).setView(c,z);
  const base={'Mapa':L.tileLayer(OSM,{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m),'Ortofoto (España)':L.tileLayer('https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}&format=image/jpeg',{maxZoom:19,attribution:'PNOA, IGN España'})};
  const w=(u,l,a)=>L.tileLayer.wms(u,{layers:l,format:'image/png',transparent:true,version:'1.3.0',opacity:.55,attribution:a});
  L.control.layers(base,{'Geología (España)':w('https://mapas.igme.es/gis/services/Cartografia_Geologica/IGME_Geode_50/MapServer/WMSServer','1,2','GEODE, IGME-CSIC'),'Geología (Francia)':w('https://geoservices.brgm.fr/geologie','SCAN_H_GEOL50','BRGM')}).addTo(m);return m;
}
async function eligeMapa(){
  const e=$('#omp'),M=N;e.hidden=false;try{const c=N.lat?[+N.lat,+N.lng]:[37.4,-5.9],m=await creaMapa(e,c,N.lat?15:8);if(N!=M||!e.isConnected){m.remove();return}mapaF=m;let k=N.lat?L.circleMarker(c,{radius:9,color:'#5a3da8',fillOpacity:.6}).addTo(m):null;$('#opo').textContent='Toque el mapa para fijar el punto.';
    m.on('click',v=>{const q=v.latlng.wrap();N.lat=q.lat.toFixed(6);N.lng=q.lng.toFixed(6);N.prec='';N.pos='fija';ponXY();if(k)k.setLatLng(q);else k=L.circleMarker(q,{radius:9,color:'#5a3da8',fillOpacity:.6}).addTo(m)})}catch{e.hidden=true;$('#opo').textContent='No se ha podido cargar el mapa. Escriba las coordenadas.'}
}
let vis='f',firma='';
function vista(v){vis=v;$('#vf').setAttribute('aria-pressed',v=='f');$('#vs').setAttribute('aria-pressed',v=='s');$('#zf').hidden=$('#rej').hidden=v!='f';$('#sal').hidden=v!='s';if(v=='f')APP.pinta();else{$('#catg').hidden=true;firma='';pinta()}if(v=='f'&&scrollY>200)scrollTo(0,0)}
async function pinta(){
  if(vis!='s')return;const T=O.todas().sort(orden),fi=JSON.stringify(T);if(fi==firma)return;firma=fi;const z=$('#sal');if(mapa){mapa.remove();mapa=null}
  if(!T.length){z.innerHTML='<h2>Salidas de campo</h2><p>Aún no hay observaciones. Pulse «Anotar» para guardar la primera, con foto, lugar y nota.</p>';return}
  const H=new Map;for(const o of T){const k=(o.fecha||'')+'|'+(o.salida||'');if(!H.has(k))H.set(k,[]);H.get(k).push(o)}const P=T.filter(o=>o.lat);
  z.innerHTML=(P.length?'<div class="map" id="mp" style="height:min(56vh,440px);margin-bottom:14px"></div>':'')+`<div class="fila" style="margin-bottom:10px"><button id="bgj">Exportar a QGIS (GeoJSON)</button></div>`+[...H].map(([k,L])=>{const[f,s]=k.split('|');return`<section style="margin-top:26px"><h2>${esc(s||L[0].lugar||'Observaciones')}</h2><p>${esc(legible(f))}. ${L.length} ${L.length==1?'observación':'observaciones'}</p>${L.map(o=>tarjeta(o,true)).join('')}</section>`}).join('');
  cargaFotos();$('#bgj').onclick=exporta;
  if(P.length)try{const m=await creaMapa($('#mp'),[+P[0].lat,+P[0].lng],13);if(!$('#mp')?.contains(m.getPanes().mapPane)){m.remove();return}mapa=m;const C={h:'#f0c02c',l:'#1f6a4d',a:'#c23a4f',r:'#8a5a3c',m:'#0d6f78',f:'#4f5f86'};
    for(const o of P){const s=DATOS.una(o.ficha),e=document.createElement('div');e.textContent=(s?s.c.split(',')[0]:o.nombre||'Por identificar')+', '+(o.fecha||'');L.circleMarker([+o.lat,+o.lng],{radius:8,weight:2,color:'#fff',fillColor:C[s?.g]||'#333',fillOpacity:.95}).bindPopup(e).addTo(m)}
    if(P.length>1)m.fitBounds(P.map(o=>[+o.lat,+o.lng]),{padding:[30,30],maxZoom:15,animate:false})}catch{if($('#mp'))$('#mp').textContent='No se ha podido cargar el mapa.'}
}
function exporta(){
  const G={type:'FeatureCollection',name:'observaciones_campo',features:O.todas().filter(o=>o.lat).map(o=>{const s=DATOS.una(o.ficha);return{type:'Feature',geometry:{type:'Point',coordinates:[+o.lng,+o.lat]},properties:{id:o.id,fecha:o.fecha||'',hora:o.hora||'',salida:o.salida||'',grupo:s?APP.G[s.g]:'',nombre:s?s.c.split(',')[0]:o.nombre||'',cientifico:s&&APP.esBio(s)?s.n:'',lugar:o.lugar||'',precision_m:o.prec?+o.prec:null,geologia:o.geo||'',nota:o.nota||''}}})};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(G,null,1)],{type:'application/geo+json'}));a.download='observaciones_campo.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);
}

/* ---------- Pulsaciones ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.cat)ver(D.cat);if(D.mete){mete(D.mete);document.querySelectorAll('dialog[open]').forEach(d=>d.close());APP.ficha(D.mete)}
  if('bio'in D)APP.alta();if(D.wk)formW(+D.wk);
  if(D.wok){const p=RW[D.wok];DATOS.pon({id:p.id,g:$('#wg').value,c:p.c,n:$('#wn').value.trim(),nota:$('#wt').value.trim(),cur:$('#wc').value.trim(),alta:fechaDe(new Date)});$('#dn').close();APP.pinta();APP.ficha(p.id);APP.portadas()}
  if(D.abre){document.querySelectorAll('dialog[open]').forEach(d=>d.close());APP.ficha(D.abre)}
  if(D.kg){KL={g:D.kg,r:{}};pintaK()}if(D.kq){if(KL.r[D.kq]==D.kv)delete KL.r[D.kq];else KL.r[D.kq]=D.kv;pintaK()}
  if('gps'in D){$('#gr').innerHTML='<p>Buscando su ubicación…</p>';try{const c=await donde();if($('#gr'))consulta(c.latitude,c.longitude)}catch(x){if($('#gr'))$('#gr').textContent=x.message}}
  if('cxy'in D){const c=coord($('#cxy').value);if(c)consulta(...c);else $('#gr').textContent='Escriba dos números, por ejemplo 37.93, -5.76.'}
  if(D.gu||D.lu){const x=D.gu?punto.U[D.gu]:punto.L[D.lu];guardaF(x);b.outerHTML=`<button data-abre="${esc(x.id)}">Guardada. Ver ficha</button>`}
  if('an'in D){const u=punto.U?.[0];anota({lat:String(punto.a),lng:String(punto.b),ficha:u&&DATOS.una(u.id)?u.id:''})}
  if(D.oe){document.querySelectorAll('dialog[open]').forEach(d=>d.close());anota({id:D.oe})}
  if(D.oq){const o=O.una(D.oq);document.querySelectorAll('dialog[open]').forEach(d=>d.close());aqui([+o.lat,+o.lng])}
  if('ogps'in D)gps(false);if('omap'in D&&$('#omp').hidden)eligeMapa();if('ogu'in D)guardaO();
  if(D.ofx){const[x]=N.fs.splice(+D.ofx,1);if(x.id)N.borrar.push(x.id);pintaF()}
  if('odel'in D){if(D.odel!='si'){D.odel='si';b.textContent='Confirmar: borrar observación y fotos';return}for(const i of ids(O.una(N.id)))await DATOS.foto.quita(i).catch(()=>{});O.quita(N.id);N=null;$('#dc').close();firma='';pinta();APP.pinta()}
});
$('#dc').onclose=()=>{N=null;vez++;quitaMapaF()};
$('#baqui').onclick=()=>aqui();$('#bclave').onclick=clave;$('#bobs').onclick=()=>anota();$('#vf').onclick=()=>vista('f');$('#vs').onclick=()=>vista('s');
// Estrella con nombre que no está en el catálogo comentado.
function estrella(id){const n=NOMB[id.slice(2)];if(!n)return;const c=CONS.find(c=>c[0]==n[2]);DATOS.pon({id,g:'c',c:n[0],n:'Estrella. '+(n[1]?n[1]+' ':'')+(c?c[3]:''),nota:'',alta:fechaDe(new Date)});APP.pinta();APP.ficha(id)}
return{ver,estrella,coord,creaMapa,donde,aqui,leaflet:()=>Promise.all([carga(LF+'css'),carga(LF+'js')]),de:deFicha,fotosDe,lista,catalogo,altaGeo,anota,pinta,geologia,lugares,vista}
})();
