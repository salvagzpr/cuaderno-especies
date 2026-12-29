// Rutas: abre GPX y KML, busca senderos en OpenStreetMap, consulta el topográfico y el MDT oficiales y guarda solo la franja de mapa del recorrido.
// Cada ruta es una fila «r-…» de Observaciones; su trazado, comprimido, va en la pestaña «Fotos». Así no hay que cambiar el script.
const SENDAS=(()=>{
const $=s=>document.querySelector(s),R=Math.PI/180,RT=6371008.8,esc=s=>APP.esc(s),num=(n,d=0)=>Number(n).toLocaleString('es',{maximumFractionDigits:d,minimumFractionDigits:d});
const leer=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},grabar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const metros=(a,b)=>{const x=Math.sin((b[0]-a[0])*R/2)**2+Math.cos(a[0]*R)*Math.cos(b[0]*R)*Math.sin((b[1]-a[1])*R/2)**2;return 2*RT*Math.asin(Math.sqrt(x))};
const pide=async(u,op,ms=45000)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{...op,signal:c.signal});if(!r.ok)throw Error(r.status);return r}finally{clearTimeout(t)}};
const baja=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};
const valido=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=85&&Math.abs(b)<=180;

/* ---------- Leer y escribir archivos ---------- */
// Punto: [latitud, longitud, nombre, nota, fotos, altitud del archivo, enlace]. Foto: [dirección, página de la foto].
const IMG=/https?:\/\/[^\s"'<>]+?\.(?:jpe?g|png|webp)(?:\?[^\s"'<>]*)?/gi,ADORNO=/\/images\/(pictograms|wikiloc)|elevProfile|favicon|maps\.(google|gstatic)/;
const seg_=u=>String(u||'').replace(/^http:/,'https:'),esWeb=u=>/^https?:\/\//.test(u||'');
// Texto, fotos y enlace de una descripción. En los KML de Wikiloc quita la plantilla: logotipo, ficha técnica y pie.
function describe(h,Z){
  if(!h)return{t:'',f:[],l:''};const d=new DOMParser().parseFromString(/<\w/.test(h)?h:APP.esc(h).replace(/\n/g,'<br>'),'text/html'),F=[],hay=u=>F.some(x=>x[0]==u);
  for(const i of d.images){let u=i.getAttribute('src')||'';const l=i.closest('a')?.getAttribute('href')||'';if(ADORNO.test(u))continue;if(esWeb(u))u=seg_(u);else if(Z?.busca(u))u='zip:'+u;else continue;if(!hay(u))F.push([u,esWeb(l)?seg_(l):''])}
  const E=[...d.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(esWeb),l=E.find(u=>/wikiloc\.com\/[^?]*-\d+(#wp-\d+)?$|wikiloc\.com\/.*view\.do/.test(u)&&!/user\.do/.test(u))||'';
  if(/wikiloc\.com/.test(h))for(const f of d.querySelectorAll('tr'))if(f.querySelector('a[href*="upload.do"],img[src*="wikiloc.png"],font a[href*="wikiloc"],img[src*="pictograms"],img[src*="elevProfile"]'))f.remove();else for(const a of f.querySelectorAll('a'))if(/read more|leer más/i.test(a.textContent))a.remove();
  for(const b of d.querySelectorAll('br,p,tr,div,li'))b.after('\n');for(const x of d.querySelectorAll('script,style'))x.remove();let s=d.body.textContent;for(const u of s.match(IMG)||[])if(!ADORNO.test(u)){if(!hay(seg_(u)))F.push([seg_(u),'']);s=s.replace(u,'')}
  return{t:s.replace(/[^\S\n]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/\n{3,}/g,'\n\n').trim().slice(0,4000),f:F.slice(0,40),l:seg_(l)}
}
function lee(t,arch='',Z=null){
  const x=new DOMParser().parseFromString(t,'text/xml');if(x.querySelector('parsererror'))throw Error('archivo');
  const T=(e,n)=>e.getElementsByTagNameNS('*',n),hijo=(e,n)=>[...e.children].filter(c=>c.localName==n),uno=(e,n)=>hijo(e,n)[0]?.textContent.trim()||'',P=e=>[+e.getAttribute('lat'),+e.getAttribute('lon')];let seg=[],wp=[],n='',web='',desc='',autor='',fotos=[],H=[];
  // Notas y fotos de un punto GPX: texto, enlaces y cualquier imagen citada en sus extensiones.
  const extra=e=>{const N=[uno(e,'cmt'),uno(e,'desc')].filter((s,i,a)=>s&&a.indexOf(s)==i&&s!=uno(e,'name')).map(s=>describe(s,Z)),f=N.flatMap(d=>d.f),en=[...hijo(e,'link').map(k=>[k.getAttribute('href')||'',uno(k,'type')]),...hijo(e,'url').map(k=>[k.textContent.trim(),''])];let l=N.map(d=>d.l).find(Boolean)||'';
    for(const[u,ti]of en)if(/^image\//.test(ti)||/\.(jpe?g|png|webp)(\?|$)/i.test(u)){if(esWeb(u))f.push([seg_(u),'']);else if(Z?.busca(u))f.push(['zip:'+u,''])}else if(esWeb(u)&&!l)l=u;
    for(const g of hijo(e,'extensions'))for(const u of g.textContent.match(IMG)||[])f.push([seg_(u),'']);return{t:N.map(d=>d.t).filter(Boolean).join('\n'),f:f.filter((a,i)=>f.findIndex(b=>b[0]==a[0])==i).slice(0,40),l}};
  if(x.documentElement.localName=='gpx'){
    seg=[...T(x,'trkseg')].map(s=>[...T(s,'trkpt')].map(P));if(!seg.some(s=>s.length>1))seg=[...T(x,'rte')].map(s=>[...T(s,'rtept')].map(P));H=[...T(x,'trkpt')].map(p=>uno(p,'time'));
    const W=[...T(x,'wpt'),...[...T(x,'rtept')].filter(p=>uno(p,'name')&&(uno(p,'desc')||uno(p,'cmt')||hijo(p,'link').length))];wp=W.slice(0,500).map(w=>{const e=extra(w);return[...P(w),uno(w,'name').slice(0,120),e.t,e.f,parseFloat(uno(w,'ele')),e.l]});
    const q=T(x,'trk')[0]||T(x,'rte')[0],m=T(x,'metadata')[0];n=q&&uno(q,'name')||m&&uno(m,'name')||'';const a=[m,q].filter(Boolean).map(extra);web=a.map(e=>e.l).find(Boolean)||'';desc=a.map(e=>e.t).filter((s,i,b)=>s&&s!=n&&b.indexOf(s)==i).join('\n');fotos=a.flatMap(e=>e.f);const au=m&&hijo(m,'author')[0];autor=au?uno(au,'name'):'';
  }else if(x.documentElement.localName=='kml'){
    const C=s=>s.trim().split(/\s+/).map(c=>c.split(',').map(Number)).map(c=>[c[1],c[0],c[2]]);seg=[...T(x,'LineString')].map(l=>C(T(l,'coordinates')[0]?.textContent||'').map(c=>c.slice(0,2)));
    for(const g of T(x,'Track')){seg.push([...T(g,'coord')].map(c=>c.textContent.trim().split(/\s+/).map(Number)).map(c=>[c[1],c[0]]));H.push(...[...T(g,'when')].map(w=>w.textContent.trim()))}
    for(const m of T(x,'Placemark')){const p=T(m,'Point')[0],e=describe(uno(m,'description'),Z);for(const d of T(m,'Data'))if(/media_links/.test(d.getAttribute('name')||''))for(const u of uno(d,'value').split(/\s+/))if(esWeb(u))e.f.push([seg_(u),'']);
      // Wikiloc describe la ruta entera en el punto de salida: se reconoce porque su enlace no lleva «#wp-».
      if(!p||/wikiloc\.com/.test(e.l)&&!/#wp-/.test(e.l)){web||=e.l;desc||=e.t;fotos.push(...e.f);continue}
      const c=C(T(p,'coordinates')[0]?.textContent||'')[0]||[];wp.push([c[0],c[1],uno(m,'name').slice(0,120),e.t,e.f,c[2],e.l])}
    n=T(x,'Document')[0]&&uno(T(x,'Document')[0],'name')||'';
  }else throw Error('archivo');
  seg=seg.map(s=>s.filter(p=>valido(...p))).filter(s=>s.length>1);wp=wp.filter(w=>valido(w[0],w[1])).map(w=>{w[5]=Number.isFinite(w[5])&&w[5]?Math.round(w[5]):null;return w});if(!seg.length)throw Error('vacio');n=n.replace(/^Track (.*) :wikiloc\.com$/,'$1').replace(/^Wikiloc - /,'');
  H=H.map(h=>Date.parse(h)).filter(h=>h>3e11);const du=H.length>1?H.at(-1)-H[0]:0;
  return{n:(n||arch.replace(/\.\w+$/,'')||'Ruta sin nombre').slice(0,120),seg:aligera(seg),wp,web:/^https:/.test(seg_(web))?seg_(web):'',desc,autor:autor.slice(0,80),fotos:fotos.filter((a,i)=>fotos.findIndex(b=>b[0]==a[0])==i).slice(0,60),dia:H.length?new Date(H[0]).toISOString().slice(0,10):'',dur:du>6e4&&du<864e5*3?Math.round(du/6e4):0};
}
// KMZ y ZIP: índice central y descompresión del propio navegador.
async function zip(b){
  const d=new DataView(b),u8=new Uint8Array(b),E={};let p=b.byteLength-22;while(p>=0&&d.getUint32(p,1)!=0x06054b50)p--;if(p<0)throw Error('archivo');let q=d.getUint32(p+16,1);
  for(let i=0,n=d.getUint16(p+10,1);i<n&&i<2000;i++){if(d.getUint32(q,1)!=0x02014b50)break;const l=d.getUint16(q+28,1),nom=new TextDecoder().decode(u8.subarray(q+46,q+46+l));E[nom]={m:d.getUint16(q+10,1),c:d.getUint32(q+20,1),t:d.getUint32(q+24,1),o:d.getUint32(q+42,1)};q+=46+l+d.getUint16(q+30,1)+d.getUint16(q+32,1)}
  const saca=async n=>{const e=E[n];if(!e||e.t>6e7||e.m&&e.m!=8)throw Error('archivo');const o=e.o+30+d.getUint16(e.o+26,1)+d.getUint16(e.o+28,1),z=new Blob([u8.subarray(o,o+e.c)]);return e.m?new Response(z.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob():z};
  const K=Object.keys(E),lim=s=>{try{s=decodeURIComponent(s)}catch{}return s.replace(/^\.?\//,'')};return{K,saca,busca:u=>{const s=lim(u);return u&&(K.find(k=>k==s)||K.find(k=>k.endsWith('/'+s)))||''}}
}
// Simplifica (Douglas-Peucker) hasta 4.000 puntos: empieza con 1 m de tolerancia, por debajo del error de un GPS.
function aligera(S){let t=1,Q=S;do{Q=S.map(s=>dp(s,t));t*=1.6}while(Q.reduce((n,s)=>n+s.length,0)>4000);return Q.map(s=>s.map(p=>[+p[0].toFixed(6),+p[1].toFixed(6)]))}
function dp(s,t){const k=new Uint8Array(s.length),c=Math.cos(s[0][0]*R),M=RT*R,X=s.map(p=>[p[1]*c*M,p[0]*M]),pila=[[0,s.length-1]];k[0]=k[s.length-1]=1;
  while(pila.length){const[a,b]=pila.pop(),dx=X[b][0]-X[a][0],dy=X[b][1]-X[a][1],l=dx*dx+dy*dy;let m=t,i=0;for(let j=a+1;j<b;j++){const u=l?Math.max(0,Math.min(1,((X[j][0]-X[a][0])*dx+(X[j][1]-X[a][1])*dy)/l)):0,d=Math.hypot(X[j][0]-X[a][0]-u*dx,X[j][1]-X[a][1]-u*dy);if(d>m){m=d;i=j}}if(i){k[i]=1;pila.push([a,i],[i,b])}}
  return s.filter((_,i)=>k[i])}
function gpx(r){const p=r.perfil,z=d=>{if(!p)return'';const h=alturaEn(p,d);return h==null?'':`<ele>${h.toFixed(1)}</ele>`};let d=0;
  return`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Natureza" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${esc(r.n)}</name>${r.desc?`<desc>${esc(r.desc)}</desc>`:''}${r.osm?'<copyright author="OpenStreetMap contributors"><license>https://opendatacommons.org/licenses/odbl/</license></copyright>':''}</metadata>\n${r.wp.map(w=>`<wpt lat="${w[0]}" lon="${w[1]}">${w[5]!=null?`<ele>${+w[5]}</ele>`:''}<name>${esc(w[2])}</name>${w[3]?`<desc>${esc(w[3])}</desc>`:''}${(w[4]||[]).filter(f=>!propia(f[0])).map(f=>`<link href="${esc(f[0])}"><type>image/jpeg</type></link>`).join('')}${w[6]?`<link href="${esc(w[6])}"/>`:''}</wpt>`).join('\n')}<trk><name>${esc(r.n)}</name>\n${r.seg.map(s=>'<trkseg>'+s.map((q,i)=>{if(i)d+=metros(s[i-1],q);return`<trkpt lat="${q[0]}" lon="${q[1]}">${z(d)}</trkpt>`}).join('\n')+'</trkseg>').join('\n')}</trk></gpx>`}

/* ---------- Altitudes ---------- */
// MDT del IGN (5 m; 25 m en rutas largas) por WCS. Llega en metros enteros y sin comprimir.
function tiff(b){const d=new DataView(b);if(b.byteLength<8||d.getUint16(0)!=0x4949)throw Error('mdt');const o=d.getUint32(4,1),T={};for(let i=0,n=d.getUint16(o,1);i<n;i++){const p=o+2+i*12,g=d.getUint16(p,1),ty=d.getUint16(p+2,1),k=d.getUint32(p+4,1),S={3:2,4:4,12:8}[ty];if(!S)continue;const q=k*S>4?d.getUint32(p+8,1):p+8;T[g]=Array.from({length:k},(_,j)=>ty==3?d.getUint16(q+j*2,1):ty==4?d.getUint32(q+j*4,1):d.getFloat64(q+j*8,1))}
  const w=T[256][0],h=T[257][0];if(T[259]?.[0]>1||T[258][0]!=16||!T[273])throw Error('mdt');const D=new Int16Array(w*h);let i=0;T[273].forEach((f,j)=>{for(let q=0;q<T[279][j]&&i<D.length;q+=2)D[i++]=d.getInt16(f+q,1)});
  return{D,w,h,x:T[33922][3],y:T[33922][4],e:T[33550][0],f:T[33550][1]}}
async function mdt(la0,lo0,la1,lo1,c=5){const f=x=>x.toFixed(6);return tiff(await(await pide(`https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage&coverageid=Elevacion4258_${c}&subset=lat(${f(la0)},${f(la1)})&subset=long(${f(lo0)},${f(lo1)})&format=image/tiff`)).arrayBuffer())}
const enTif=(m,la,lo)=>{const x=(lo-m.x)/m.e-.5,y=(m.y-la)/m.f-.5,i=Math.max(0,Math.min(m.w-2,Math.floor(x))),j=Math.max(0,Math.min(m.h-2,Math.floor(y))),a=Math.max(0,Math.min(1,x-i)),b=Math.max(0,Math.min(1,y-j)),o=j*m.w+i,D=m.D,v=[D[o],D[o+1],D[o+m.w],D[o+m.w+1]];return v.some(q=>q<-50||q>4000)?null:(v[0]*(1-a)+v[1]*a)*(1-b)+(v[2]*(1-a)+v[3]*a)*b};
async function cotasES(P,largo){const c=largo>40000?.05:.01,k=largo>40000?25:5,B={},H=Array(P.length).fill(null);P.forEach((p,i)=>(B[Math.floor(p[0]/c)+','+Math.floor(p[1]/c)]??=[]).push(i));const L=Object.entries(B);if(L.length>140)throw Error('larga');
  const n=async()=>{for(let x;x=L.pop();){const[a,b]=x[0].split(',').map(Number),g=.0006,m=await mdt(a*c-g,b*c-g,(a+1)*c+g,(b+1)*c+g,k);for(const i of x[1])H[i]=enTif(m,...P[i])}};await Promise.all([n(),n(),n(),n()]);if(H.filter(h=>h==null||h==0).length>P.length*.5)throw Error('fuera');return H}
async function cotasFR(P){const H=[];for(let i=0;i<P.length;i+=130){const L=P.slice(i,i+130),j=await(await pide('https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?resource=ign_rge_alti_wld&zonly=true&delimiter=|&lon='+L.map(p=>p[1].toFixed(6)).join('|')+'&lat='+L.map(p=>p[0].toFixed(6)).join('|'))).json();H.push(...j.elevations.map(v=>v<-500?null:v))}if(H.length!=P.length||H.filter(h=>h==null).length>P.length*.5)throw Error('fuera');return H}
const FTE={es:'MDT del IGN',fr:'RGE ALTI del IGN francés',ot:'Terrain Tiles (relieve mundial, menos preciso)'};
const quizaES=p=>p[0]>27.5&&p[0]<43.9&&p[1]>-18.3&&p[1]<4.4,quizaFR=p=>p[0]>41.2&&p[0]<51.2&&p[1]>-5.3&&p[1]<9.7;
async function cotas(P,largo){
  // En la frontera decide el propio modelo: si no cubre el recorrido, se prueba el siguiente.
  if(quizaES(P[0]))try{return[await cotasES(P,largo),'es']}catch(e){if(!quizaFR(P[0])&&e.message=='larga')throw e}
  if(quizaFR(P[0]))try{return[await cotasFR(P),'fr']}catch{}
  const la=P.map(p=>p[0]),lo=P.map(p=>p[1]),c=[(Math.min(...la)+Math.max(...la))/2,(Math.min(...lo)+Math.max(...lo))/2],f=await CUMBRES.altos(...c,Math.max(...P.map(p=>metros(c,p)))+500);return[P.map(p=>f(...p)),'ot']}
// Perfil a paso fijo. Desniveles tras suavizar unos 60 m y sin contar oscilaciones de menos de 5 m, que son ruido.
async function perfila(r){
  const V=[];let d=0;for(const s of r.seg)s.forEach((p,i)=>{if(i)d+=metros(s[i-1],p);V.push([d,...p])});r.km=d/1000;const paso=Math.max(20,d/700),P=[],X=[];let j=0;
  for(let x=0;x<=d+paso*.5;x+=paso){const y=Math.min(x,d);while(j<V.length-2&&V[j+1][0]<y)j++;const a=V[j],b=V[j+1],t=b[0]>a[0]?(y-a[0])/(b[0]-a[0]):0;X.push(y);P.push([a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t])}
  const[H,f]=await cotas(P,d);let u=H.find(h=>h!=null)??0;const Z=H.map(h=>h==null?u:u=h),v=Math.max(1,Math.round(30/paso)),S=Z.map((_,i)=>{const L=Z.slice(Math.max(0,i-v),i+v+1);return L.reduce((a,b)=>a+b,0)/L.length});
  let sube=0,baja=0,ref=S[0];for(const h of S)if(Math.abs(h-ref)>=5){if(h>ref)sube+=h-ref;else baja+=ref-h;ref=h}
  r.perfil={X,P,H:S,f,paso};r.sube=Math.round(sube);r.baja=Math.round(baja);r.max=Math.round(Math.max(...Z));r.min=Math.round(Math.min(...Z));
  const th=r.km/4,tv=sube/400+baja/600;r.h=Math.max(th,tv)+Math.min(th,tv)/2; // criterio del método MIDE para sendas
}
const alturaEn=(p,d)=>{const i=Math.min(p.H.length-1,Math.max(0,d/p.paso)),a=Math.floor(i);return p.H[a]+((p.H[a+1]??p.H[a])-p.H[a])*(i-a)};
const horas=h=>{const m=Math.round(h*12)*5;return(m>=60?Math.floor(m/60)+' h ':'')+(m%60?m%60+' min':'')};

/* ---------- Guardado ---------- */
const flujo=async(b,T)=>new Response(new Blob([b]).stream().pipeThrough(new T('gzip'))).arrayBuffer();
async function empaca(o){const u=new Uint8Array(await flujo(JSON.stringify(o),CompressionStream));let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}
const abreP=async b=>JSON.parse(new TextDecoder().decode(await flujo(Uint8Array.from(atob(b),c=>c.charCodeAt()),DecompressionStream)));
const resumen=r=>`${num(r.km,1)} km. Sube ${num(r.sube)} m y baja ${num(r.baja)} m`;
async function guarda(){
  const r=ruta,p=r.perfil;r.id??='r-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  // Los puntos se guardan como diferencias enteras: comprimen mucho mejor.
  const c=r.seg.map(s=>{let a=0,b=0;return s.flatMap(q=>{const x=Math.round(q[0]*1e6),y=Math.round(q[1]*1e6),z=[x-a,y-b];a=x;b=y;return z})}),t=r.id.replace('r-','t-');
  await DATOS.foto.pon(t,await empaca({v:1,c,wp:r.wp,de:r.desc||'',au:r.autor||'',fo:r.fotos||[],di:r.dia||'',du:r.dur||0,web:r.web||'',osm:r.osm||0,m:[r.km,r.sube,r.baja,r.max,r.min,r.h],p:p&&{f:p.f,paso:p.paso,H:p.H.map(h=>Math.round(h*10)/10)}}));
  DATOS.obs.pon({id:r.id,fecha:r.fecha||=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),salida:r.n,nombre:'Ruta',lat:String(r.seg[0][0][0]),lng:String(r.seg[0][0][1]),geo:p?resumen(r):num(r.km,1)+' km',nota:r.nota||'',fotos:t});r.sucia=false;if(medias==r)medias=null;
}
async function recupera(id){
  const o=DATOS.obs.una(id),b=o&&await DATOS.foto.lee(o.fotos);if(!b)throw Error('no');const j=await abreP(b),seg=j.c.map(s=>{const L=[];let a=0,c=0;for(let i=0;i<s.length;i+=2)L.push([(a+=s[i])/1e6,(c+=s[i+1])/1e6]);return L});
  const r={id,n:o.salida,nota:o.nota||'',fecha:o.fecha,seg,wp:j.wp||[],desc:j.de||'',autor:j.au||'',fotos:j.fo||[],dia:j.di||'',dur:j.du||0,web:j.web,osm:j.osm};[r.km,r.sube,r.baja,r.max,r.min,r.h]=j.m;
  if(j.p){const X=j.p.H.map((_,i)=>Math.min(i*j.p.paso,r.km*1000)),V=[];let d=0;for(const s of seg)s.forEach((p,i)=>{if(i)d+=metros(s[i-1],p);V.push([d,...p])});let k=0;r.perfil={...j.p,X,P:X.map(y=>{while(k<V.length-2&&V[k+1][0]<y)k++;const a=V[k],b=V[k+1],t=b[0]>a[0]?Math.min(1,(y-a[0])/(b[0]-a[0])):0;return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]})}}
  return r;
}

/* ---------- Fotos de los puntos ---------- */
// Las de un KMZ se guardan reducidas en este dispositivo. Las enlazadas se piden al verlas y quedan guardadas, como en cualquier navegador.
const CF='cuaderno-rutas-fotos',BF=location.origin+location.pathname+'_ruta/',propia=u=>u.startsWith(BF),grande=u=>/wklcdn\.com\//.test(u)?u.replace(/_tn(\.\w+)$/,'$1'):u,cajaF=()=>self.caches?caches.open(CF).catch(()=>null):Promise.resolve(null);
async function imagen(u,g){
  const c=await cajaF(),G=g?grande(u):u;for(const k of g&&G!=u?[G]:[u]){const q=await c?.match(k);if(q)return URL.createObjectURL(await q.blob())}
  if(!propia(u))try{const q=await pide(G,{referrerPolicy:'no-referrer'},20000);if(!/^image\//.test(q.headers.get('content-type')||''))throw 0;await c?.put(G,q.clone()).catch(()=>{});return URL.createObjectURL(await q.blob())}catch{}
  if(g&&G!=u){const q=await c?.match(u);if(q)return URL.createObjectURL(await q.blob())}
  return propia(u)?'':G; // servidor que no permite copiarla: se enlaza sin más
}
async function pintaFotos(z){for(const i of z.querySelectorAll('img[data-ft]')){const u=i.dataset.ft,g='g'in i.dataset;i.removeAttribute('data-ft');i.referrerPolicy='no-referrer';i.onerror=()=>{i.closest('button')?.classList.add('sin');i.alt='Foto no disponible sin conexión'};const s=u.startsWith('obs:')?await DATOS.foto.lee(u.slice(4)).then(b=>b?'data:image/jpeg;base64,'+b:'').catch(()=>''):await imagen(u,g);if(s)i.src=s;else i.onerror()}}
async function meteFotos(r,Z){ // pasa las fotos de un KMZ al almacén y deja su dirección en la ruta
  const c=await cajaF(),V={};let n=0;for(const f of[...r.fotos,...r.wp.flatMap(w=>w[4])])if(f[0].startsWith('zip:')){const k=Z.busca(f[0].slice(4));if(!V[k]&&n<80)try{n++;const u=BF+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.jpg',b=await APP.reduce(await Z.saca(k),1200,.8);await c.put(u,new Response(b,{headers:{'content-type':'image/jpeg'}}));V[k]=u}catch{}f[0]=V[k]||''}
  r.fotos=r.fotos.filter(f=>f[0]);for(const w of r.wp)w[4]=w[4].filter(f=>f[0]);
}
const fotosDe=r=>[...(r.fotos||[]),...r.wp.flatMap(w=>w[4]||[])].map(f=>f[0]);

/* ---------- Mapas y copia sin cobertura ---------- */
const CM='cuaderno-mapas',wm=(u,l,f,x='')=>`${u}?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${l}&STYLE=${x||'normal'}&TILEMATRIXSET=${x?'GoogleMapsCompatible':'PM'}&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/${f}`,GP='https://data.geopf.fr/wmts';
const MAPA={es:{t:'Topográfico (España)',u:wm('https://www.ign.es/wmts/mapa-raster','MTN','jpeg','default'),a:'MTN © IGN España, CC BY 4.0',kb:20},fr:{t:'Plan IGN (Francia)',u:wm(GP,'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2','png'),a:'Plan IGN © IGN-F/Géoplateforme',kb:65},cu:{t:'Curvas de nivel (Francia)',u:wm(GP,'ELEVATION.CONTOUR.LINE','png'),a:'Courbes © IGN-F',kb:30},ot:{t:'OpenTopoMap (mundo)',u:'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',a:'© OpenStreetMap, SRTM, OpenTopoMap (CC BY-SA)'},oe:{t:'Ortofoto (España)',u:wm('https://www.ign.es/wmts/pnoa-ma','OI.OrthoimageCoverage','jpeg','default'),a:'PNOA © IGN España',mz:19},of:{t:'Ortofoto (Francia)',u:wm(GP,'HR.ORTHOIMAGERY.ORTHOPHOTOS','jpeg'),a:'© IGN-F/Géoplateforme',mz:19}};
const capasDe=f=>f=='fr'?['fr','cu']:f=='es'?['es']:[];
const caja=()=>self.caches?caches.open(CM).catch(()=>null):Promise.resolve(null);
let Capa;
function capa(k){
  Capa??=L.TileLayer.extend({createTile(c,ok){const i=document.createElement('img'),u=this.getTileUrl(c);i.alt='';i.onload=()=>{if(i.src.startsWith('blob:'))URL.revokeObjectURL(i.src);ok(null,i)};i.onerror=()=>ok(Error('mapa'),i);caja().then(q=>q?.match(u)).then(r=>r?r.blob():null).catch(()=>null).then(b=>i.src=b?URL.createObjectURL(b):u);return i}});
  const m=MAPA[k];return new Capa(m.u,{maxZoom:19,maxNativeZoom:m.mz||16,attribution:m.a});
}
// Teselas de los niveles 12 a 16 hasta la distancia elegida a cada lado (1,5 km como mínimo en los niveles generales).
function franja(r,an=600){const S=new Set;for(let z=12;z<=16;z++){const n=2**z,g=(z<14?Math.max(1500,an):an)/RT/R,Y=la=>{const s=Math.sin(la*R);return Math.floor((.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n)},X=lo=>Math.floor((lo+180)/360*n);
    for(const s of r.seg)for(let i=0;i<s.length;i++){const a=s[i],b=s[i+1]||a,k=Math.max(1,Math.ceil(metros(a,b)/300));for(let j=0;j<k;j++){const la=a[0]+(b[0]-a[0])*j/k,lo=a[1]+(b[1]-a[1])*j/k,h=g/Math.cos(la*R);for(let x=X(lo-h);x<=X(lo+h);x++)for(let y=Y(la+g);y<=Y(la-g);y++)S.add(z+'/'+x+'/'+y)}}}
  return[...S]}
const urls=(r,an=mapas()[r.id]?.an||600)=>capasDe(r.perfil?.f).flatMap(k=>franja(r,an).map(t=>{const[z,x,y]=t.split('/');return MAPA[k].u.replace('{z}',z).replace('{x}',x).replace('{y}',y)}));
const mapas=()=>leer('cuaderno-mapas-rutas',{});
// La propia aplicación también debe estar guardada: página, código y visor de mapas.
async function appLista(){try{const c=await caches.open('cuaderno-app'),U=['./',...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e=>e.src||e.href).filter(u=>u.startsWith(location.origin)||/leaflet/.test(u))];for(const u of U)if(!await c.match(u))await c.add(u);return!!(await navigator.serviceWorker.getRegistration())?.active}catch{return false}}
// Deja la ruta lista antes de salir: la guarda y descarga mapa, miniaturas y observaciones cercanas.
async function prepara(){
  const r=ruta,c=await caja();if(!c)return di('Este navegador no permite guardar mapas.');if(bajando){bajando=false;return}
  bajando=true;if(!r.id)try{await guarda()}catch{bajando=false;return di('No se ha podido guardar: puede que falte espacio.')}
  const an=+($('#ran')?.value||mapas()[r.id]?.an||600),U=urls(r,an),N=U.length;if(!N){bajando=false;return}const viejo=mapas()[r.id];if(viejo&&viejo.an!=an&&(viejo.an||600)>an)await borraMapa(r.id);
  navigator.storage?.persist?.().catch(()=>{});let n=0,mal=0,by=0;const cola=[...U];
  const uno=async()=>{for(let u;bajando&&ruta==r&&(u=cola.pop());){try{let q=await c.match(u);if(!q){q=await pide(u,{},30000);await c.put(u,q.clone())}const b=await q.blob();by+=b.size}catch(e){mal++;if(e.name=='QuotaExceededError')bajando=false}n++;if(ruta==r&&$('#rgm'))$('#rgm').textContent=`Detener (${Math.round(n/N*100)} %)`}};
  await Promise.all(Array.from({length:6},uno));let fo=0,ft=0;const F=[...new Set(fotosDe(r))];for(const u of F){if(!bajando||ruta!=r)break;ft++;const s=await imagen(u,false);if(s.startsWith('blob:')){fo++;URL.revokeObjectURL(s)}}
  for(const o of cercanas(r))for(const i of(o.fotos||'').split(' ').filter(Boolean))await DATOS.foto.lee(i).catch(()=>{});
  const ap=await appLista(),fin=bajando&&n==N&&mal<N*.03;bajando=false;const M=mapas();M[r.id]={by,n:n-mal,ok:fin&&ap,an,fo,ft};grabar('cuaderno-mapas-rutas',M);if(ruta!=r||!on)return;pintaBotones();
  di(fin&&ap?'':fin?'El mapa está guardado, pero la aplicación aún no. Cierre Natureza, ábrala de nuevo con conexión y repita.':'El mapa ha quedado incompleto. Vuelva a pulsar para terminar: lo ya guardado no se repite.');
}
async function borraMapa(id){
  const c=await caja(),M=mapas();if(!c||!M[id])return;const r=ruta?.id==id?ruta:await recupera(id),otras=new Set,viejas=urls(r,M[id].an||600);delete M[id];
  for(const o of Object.keys(M))try{urls(await recupera(o),M[o].an||600).forEach(u=>otras.add(u))}catch{return di('No se puede comprobar qué mapa comparten sus rutas. Inténtelo con conexión.')}
  for(const u of viejas)if(!otras.has(u))await c.delete(u);grabar('cuaderno-mapas-rutas',M)}

/* ---------- Pantallas ---------- */
let on=false,ruta=null,mapa=null,traza=null,punto=null,yo=null,vigila=null,luz=null,bajando=false,marcas=null,turno=0,zona=null,RES=[],enl='',ultAviso=0,medias=null; // medias: última ruta abierta sin guardar
const di=t=>{const e=$('#rdi');if(e)e.textContent=t||''};
const limpia=()=>{if(ruta?.sucia)medias=ruta;turno++;para();bajando=false;if(mapa){mapa.remove();mapa=null}ruta=null;punto=traza=marcas=null;PU=[];ver=-1};
const silueta=(H,an=300,al=56)=>{const a=Math.min(...H),b=Math.max(...H,a+60),q=Math.max(1,Math.floor(H.length/90)),L=H.filter((_,i)=>i%q==0);return`<svg viewBox="0 0 ${an} ${al}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${al}${L.map((h,i)=>`L${(i/(L.length-1||1)*an).toFixed(1)} ${(al-6-(h-a)/(b-a)*(al-14)).toFixed(1)}`).join('')}L${an} ${al}z"/></svg>`};
function inicio(){
  limpia();on=true;const L=DATOS.rutas().sort((a,b)=>(b.fecha+b.id).localeCompare(a.fecha+a.id)),M=mapas(),by=Object.values(M).reduce((s,m)=>s+m.by,0);
  APP.abre($('#dru'),APP.cab('Rutas')+`<div class="cu">${enl?`<div class="rev"><h3>Enlace recibido de Wikiloc</h3><p>Se añadirá a la próxima ruta que abra. Si aún no tiene el GPX, descárguelo desde ese enlace.</p><div class="fila"><a class="enl" style="padding:0 18px" href="${esc(enl)}" target="_blank" rel="noopener">Abrir en Wikiloc</a><button data-rq>Descartar</button></div></div>`:''}
  <label class="file">Abrir un GPX, KML o KMZ<input type="file" id="rar"></label>${medias?`<button data-rp>Volver a «${esc(medias.n)}», sin guardar</button>`:''}<p id="rdi" role="status"></p>
  <section><h3>Buscar senderos</h3><div id="rbu"><input id="rlu" type="search" placeholder="Municipio, sierra o paraje" aria-label="Lugar"><select id="rra" aria-label="Distancia"><option value="5">a 5 km</option><option value="15" selected>a 15 km</option><option value="30">a 30 km</option></select><button class="pri" data-rb>Buscar</button><button data-rc>Cerca de mí</button></div><div id="rre" role="status"></div>
  <p class="cr">Senderos señalizados de OpenStreetMap. Para más rutas y opiniones, <a href="https://es.wikiloc.com/" target="_blank" rel="noopener">abra Wikiloc</a>, descargue el archivo con su cuenta y ábralo aquí. <strong>Para que traiga las fotos, elija allí Google Earth (KML)</strong>: el GPX de Wikiloc solo lleva los nombres y las notas.</p></section>
  <section><h3>Mis rutas</h3><div id="rmi">${L.map(o=>`<button class="ru" data-rv="${esc(o.id)}"><span class="si" data-si="${esc(o.id)}"></span><strong>${esc(o.salida||'Ruta sin nombre')}</strong><small>${esc(o.geo||'')}</small><small class="es">${M[o.id]?.ok?'Lista para usar sin cobertura':'Necesita conexión para ver el mapa'}</small></button>`).join('')||'<p>Todavía no ha guardado ninguna.</p>'}</div>${by?`<p class="cr">Los mapas guardados ocupan ${num(by/1e6,1)} MB en este dispositivo.</p>`:''}</section></div>`);
  $('#rar').onchange=e=>{const f=e.target.files[0];if(f)archivo(f)};$('#rlu').onkeydown=e=>{if(e.key=='Enter')busca()};if(RES.length)pintaRes();
  siluetas();
}
async function siluetas(){const n=turno;for(const e of document.querySelectorAll('[data-si]')){try{const j=await abreP(await DATOS.foto.lee(DATOS.obs.una(e.dataset.si).fotos));if(n!=turno)return;if(j.p)e.innerHTML=silueta(j.p.H)}catch{}if(n!=turno)return}}
async function archivo(f){
  di('Abriendo el archivo…');try{if(f.size>1e8)throw Error('grande');const b=await f.arrayBuffer(),pk=b.byteLength>4&&new DataView(b).getUint32(0,1)==0x04034b50;let r,Z=null;
    if(pk){Z=await zip(b);const k=Z.K.find(k=>/\.kml$/i.test(k))||Z.K.find(k=>/\.gpx$/i.test(k));if(!k)throw Error('archivo');r=lee(await(await Z.saca(k)).text(),f.name||'',Z);await meteFotos(r,Z)}else{if(b.byteLength>25e6)throw Error('grande');r=lee(new TextDecoder().decode(b),f.name||'')}
    if(enl){r.web||=enl;enl=''}abre(r)}
  catch(e){if(!on)inicio();di(e.message=='vacio'?'Ese archivo no tiene ningún recorrido, solo puntos sueltos.':e.message=='grande'?'Ese archivo es demasiado grande.':'No se ha podido leer. Debe ser un archivo GPX, KML o KMZ.')}}

/* ---------- Buscador de OpenStreetMap ---------- */
const ov=async q=>{let e;for(const u of['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'])try{return(await(await pide(u,{method:'POST',body:new URLSearchParams({data:'[out:json][timeout:30];'+q})})).json()).elements}catch(x){e=x}throw e};
async function busca(c){
  const n=++turno,z=$('#rre'),km=+$('#rra').value;z.innerHTML='<p>Buscando…</p>';RES=[];
  try{if(!c){const t=$('#rlu').value.trim();if(t.length<3){z.innerHTML='<p>Escriba un lugar.</p>';return}const j=await(await pide('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=es&q='+encodeURIComponent(t))).json();if(n!=turno)return;if(!j[0]){z.innerHTML='<p>No se encuentra ese lugar. Pruebe con el municipio.</p>';return}c=[+j[0].lat,+j[0].lon,j[0].display_name.split(',').slice(0,2).join(',')]}
    const E=await ov(`relation[route~"^(hiking|foot)$"](around:${km*1000},${c[0]},${c[1]});out tags;`);if(n!=turno||!on)return;const O={iwn:0,nwn:1,rwn:2,lwn:3};
    zona=c[2]||'su ubicación';RES=E.map(e=>({id:e.id,n:e.tags['name:es']||e.tags.name||e.tags.ref||'Sendero sin nombre',ref:e.tags.ref||'',q:O[e.tags.network]??4,d:parseFloat(String(e.tags.distance||'').replace(',','.')),de:[e.tags.from,e.tags.to].filter(Boolean).join(' a '),web:/^https?:\/\//.test(e.tags.website||'')?e.tags.website:''})).sort((a,b)=>b.q-a.q||(a.n<b.n?-1:1));pintaRes();
  }catch{if(n==turno&&$('#rre'))$('#rre').innerHTML='<p>El buscador no responde. Espere un momento y repita.</p>'}
}
const RED=['Internacional','Gran recorrido','Regional','Local','Sin clasificar'];
function pintaRes(q=''){const z=$('#rre');if(!z)return;const L=RES.map((x,i)=>[x,i]).filter(([x])=>!q||APP.norm(x.n+' '+x.ref).includes(q));
  if(!$('#rfi'))z.innerHTML=`<p style="margin:10px 0 6px"><strong>${RES.length} ${RES.length==1?'sendero':'senderos'}</strong> cerca de ${esc(zona||'')}</p>${RES.length>8?'<input id="rfi" type="search" placeholder="Filtrar por nombre o número (GR, PR…)" aria-label="Filtrar">':''}<div id="rli"></div>`;
  $('#rli').innerHTML=L.slice(0,80).map(([x,i])=>`<button class="li" data-ro="${i}"><b class="re2" data-q="${x.q}">${esc(x.ref.slice(0,12)||'S/N')}</b><span><strong>${esc(x.n)}</strong><small>${esc([RED[x.q],x.d>0?num(x.d,1)+' km según OpenStreetMap':'',x.de].filter(Boolean).join('. '))}</small></span></button>`).join('')||(RES.length?'<p>Ninguno coincide.</p>':'<p>No hay senderos señalizados en OpenStreetMap a esa distancia.</p>');
  if($('#rfi'))$('#rfi').oninput=e=>pintaRes(APP.norm(e.target.value.trim()));
}
// Une los tramos de la relación por sus extremos. Las variantes y accesos se dejan fuera.
function une(W){W=W.map(w=>w.slice());const S=[],ig=(a,b)=>metros(a,b)<2;while(W.length){let s=W.shift(),k;do{k=false;for(let i=0;i<W.length;i++){const w=W[i],a=s[0],b=s[s.length-1],c=w[0],d=w[w.length-1];if(ig(b,c))s=s.concat(w.slice(1));else if(ig(b,d))s=s.concat(w.reverse().slice(1));else if(ig(a,d))s=w.concat(s.slice(1));else if(ig(a,c))s=w.reverse().concat(s.slice(1));else continue;W.splice(i,1);k=true;break}}while(k);S.push(s)}
  // Ordena los trozos sueltos por cercanía para que el perfil tenga sentido.
  const Q=[S.shift()];while(S.length){const f=Q[Q.length-1].at(-1);let m=1/0,i=0,v=0;S.forEach((s,j)=>{const a=metros(f,s[0]),b=metros(f,s.at(-1));if(Math.min(a,b)<m){m=Math.min(a,b);i=j;v=b<a}});const s=S.splice(i,1)[0];Q.push(v?s.reverse():s)}return Q}
async function deOSM(i){
  const x=RES[i],n=++turno;di('Cargando el sendero…');$('#dru').scrollTop=0;
  try{const e=(await ov(`relation(${+x.id});out geom;`))[0],W=(e?.members||[]).filter(m=>m.type=='way'&&m.geometry?.length>1&&!/altern|excurs|approach|connection|variant/.test(m.role||'')).map(m=>m.geometry.filter(Boolean).map(p=>[p.lat,p.lon]));if(n!=turno||!on)return;
    if(!W.length){di((e?.members||[]).some(m=>m.type=='relation')?'Esta ruta está dividida en etapas. Búsquelas en la lista por su nombre o número.':'OpenStreetMap no tiene el trazado de esta ruta.');return}
    if(W.length>3000){di('Ese recorrido es demasiado largo. Elija una de sus etapas.');return}abre({n:[x.ref&&!x.n.includes(x.ref)?x.ref:'',x.n].filter(Boolean).join('. ').slice(0,120),seg:aligera(une(W)),wp:[],osm:x.id,web:x.web})
  }catch{if(n==turno)di('No se ha podido cargar el sendero. Repita en un momento.')}
}

/* ---------- Ruta en el mapa ---------- */
const TR=[[8,'#1f8a4c'],[15,'#e0a800'],[25,'#e0641a'],[99,'#b3123c']],tono=p=>TR.find(t=>Math.abs(p)<t[0]||t[0]==99)[1];
async function abre(r){
  limpia();on=true;ruta=r;const n=turno;r.sucia=!r.id;let k=0;for(const s of r.seg)s.forEach((p,i)=>{if(i)k+=metros(s[i-1],p)});r.km=k/1000;
  APP.abre($('#dru'),`<div class="cab"><button data-ri>Mis rutas</button><button data-x>Cerrar</button></div><div id="rmz"><div id="rma"></div><div id="rse" role="status" hidden></div><div id="rpu" role="group" aria-label="Punto de la ruta" hidden></div></div><canvas id="rpe" aria-label="Perfil de la ruta. Deslice para recorrerla." hidden></canvas><div class="cu"><div><h2>${esc(r.n)}</h2><p id="rda">${num(r.km,1)} km. Calculando el desnivel…</p><p id="rle" hidden>Pendiente: ${['menos del 8 %','8 a 15 %','15 a 25 %','más del 25 %'].map((x,i)=>`<span><i style="background:${TR[i][1]}"></i>${x}</span>`).join(' ')}</p><p class="cr" id="rfu"></p></div><p id="rdi" role="status"></p><div id="rof"></div><div class="fila" id="rbo"></div><div id="rpt"></div><div id="rpl"></div><div id="rex"></div>
  <details><summary>Nombre, nota y enlace</summary><label>Nombre<input id="rno" autocomplete="off"></label><label>Nota<textarea id="rnt" rows="3"></textarea></label><label>Enlace de Wikiloc o de otra web<input id="rwe" inputmode="url" autocomplete="off"></label></details></div>`);
  $('#rno').value=r.n;$('#rnt').value=r.nota||'';$('#rwe').value=r.web||'';
  for(const[i,c]of[['#rno','n'],['#rnt','nota'],['#rwe','web']])$(i).onchange=async e=>{let v=e.target.value.trim();if(c=='web'&&v){v=(v.match(/https?:\/\/\S+/)||[])[0]||'';if(!v)di('El enlace debe empezar por https://');e.target.value=v}if(c=='n')v=v||'Ruta sin nombre';r[c]=v;if(c=='n')$('#dru h2').textContent=v;if(r.id)await guarda();pintaBotones()};
  ordena(r);listaPuntos(r);pintaBotones();const tareas=[pintaMapa(r,n)];if(!r.perfil)tareas.push(perfila(r).then(()=>{if(n==turno&&r.id)guarda()},()=>{}));await Promise.all(tareas);if(n!=turno||!on)return;datos();pintaMapa2(r);pintaBotones();
}
function datos(){const r=ruta,p=r.perfil;$('#rda').textContent=p?`${resumen(r)}. Entre ${num(r.min)} y ${num(r.max)} m. Unas ${horas(r.h)} sin paradas.`:`${num(r.km,1)} km. No se ha podido consultar la altitud: vuelva a abrirla con conexión.`;
  $('#rfu').textContent=p?`Altitudes: ${FTE[p.f]}. Desnivel aproximado; tiempo según el criterio MIDE para sendas.`:'';$('#rpe').hidden=$('#rle').hidden=!p;if(p)perfil()}
const ANCHOS=[[600,'600 m a cada lado'],[2000,'2 km a cada lado'],[5000,'5 km a cada lado']];
function pintaBotones(){
  const r=ruta,z=$('#rbo'),o=$('#rof');if(!r||!z)return;const m=r.id&&mapas()[r.id],k=capasDe(r.perfil?.f),kb=k.reduce((s,x)=>s+MAPA[x].kb,0),mb=an=>num(Math.max(1,franja(r,an).length*kb/1000)),el=+($('#ran')?.value||m?.an||600);
  o.innerHTML=!r.perfil?'':!k.length?'<p class="cr">El mapa de esta zona solo se puede consultar con conexión.</p>':m?.ok?`<div class="lista"><strong>Lista para usar sin cobertura</strong><p>Mapa guardado: ${num(m.by/1e6,1)} MB, ${ANCHOS.find(a=>a[0]==(m.an||600))[1]}.${m.ft?` Fotos: ${m.fo} de ${m.ft}.`:''}</p><div class="fila"><button data-rmb>Borrar mapa guardado</button></div></div>`
    :`<div class="lista no"><strong>Prepárela antes de salir</strong><p>Con conexión, por ejemplo en casa, guarde el mapa de la ruta. Después funcionará sin cobertura.</p><div class="fila"><select id="ran" aria-label="Anchura del mapa" style="width:auto">${ANCHOS.map(a=>`<option value="${a[0]}" ${a[0]==el?'selected':''}>${a[1]} (unos ${mb(a[0])} MB)</option>`).join('')}</select><button class="pri" id="rgm">${m?'Terminar de guardar':'Guardar para usar sin cobertura'}</button></div></div>`;
  z.innerHTML=`${r.id?'':'<button data-rg>Guardar solo la ruta</button>'}<button id="rsi" ${m?.ok?'class="pri"':''}>${vigila!=null?'Dejar de seguirme':'Seguirme en el mapa'}</button><button data-rgx>Descargar GPX</button><button data-rin>Invertir sentido</button><button data-rge>Geología del recorrido</button>${r.web?`<a class="bo" href="${esc(r.web)}" target="_blank" rel="noopener">${/wikiloc/.test(r.web)?'Ver comentarios en Wikiloc':'Abrir enlace'}</a>`:''}${r.osm?`<a class="bo" href="https://www.openstreetmap.org/relation/${+r.osm}" target="_blank" rel="noopener">Ver en OpenStreetMap</a>`:''}${r.id?'<button data-rx>Borrar ruta</button>':''}`}

/* ---------- Puntos, notas y fotos ---------- */
let PU=[],ver=-1;
// Puntos del archivo y observaciones propias, por orden de paso.
function ordena(r){PU=[...r.wp.map(w=>({q:[w[0],w[1]],n:w[2]||'Punto sin nombre',t:w[3]||'',f:w[4]||[],h:w[5],l:w[6]||''})),...cercanas(r).map(o=>({q:[+o.lat,+o.lng],n:o.nombre||'Observación por identificar',t:o.nota||'',f:(o.fotos||'').split(' ').filter(Boolean).map(i=>['obs:'+i,'']),mio:o.fecha||'propia',l:''}))].map(p=>{const[d,x]=cerca(r,p.q);return{...p,d,x}}).sort((a,b)=>a.x-b.x)}
const mini=(f,g='')=>`<img data-ft="${esc(f[0])}" ${g} alt="Foto del punto">`,sitio=p=>[`Km ${num(p.x/1000,1)}`,p.d>150?`a ${p.d<1000?num(p.d)+' m':num(p.d/1000,1)+' km'} del camino`:'',p.h!=null?num(p.h)+' m de altitud':'',p.mio?'observación propia':''].filter(Boolean).join(', ')+'.';
function listaPuntos(r){
  const z=$('#rpl');if(!z)return;const G=r.fotos||[],q=[r.autor?'Autoría: '+r.autor+'.':'',r.dia?`Grabada el ${new Date(r.dia+'T12:00').toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'})}${r.dur?`, en ${horas(r.dur/60)}`:''}.`:''].filter(Boolean).join(' ');
  z.innerHTML=`${r.desc||q?`<section><h3>Descripción</h3>${r.desc?`<p class="nota">${esc(r.desc)}</p>`:''}${q?`<p class="cr">${esc(q)}</p>`:''}</section>`:''}${G.length?`<section><h3>Fotos de la ruta</h3><div class="tf">${G.map((f,i)=>`<button data-rf="r,${i}">${mini(f)}</button>`).join('')}</div></section>`:''}${PU.length?`<section><h3>Puntos de la ruta (${PU.length})</h3>${PU.map((p,i)=>`<button class="pt" data-rpv="${i}"><b>${i+1}</b>${p.f.length?mini(p.f[0]):''}<span><strong>${esc(p.n)}</strong><small>${esc(sitio(p))}</small>${p.t?`<small>${esc(p.t.length>140?p.t.slice(0,140).replace(/\s\S*$/,'')+'…':p.t)}</small>`:''}</span></button>`).join('')}</section>`:''}`;pintaFotos(z);
}
function marcaPuntos(m){marcas?.remove();marcas=L.layerGroup().addTo(m);PU.forEach((p,i)=>{const e=document.createElement('span');e.className='pm'+(p.mio?' mio':'')+(p.f.length?' con':'');e.innerHTML=`${p.f.length?mini(p.f[0]):''}<b>${i+1}</b>`;L.marker(p.q,{icon:L.divIcon({html:e,className:'',iconSize:p.f.length?[42,42]:[26,26]}),title:p.n,alt:p.n,keyboard:true}).on('click',()=>muestra(i)).addTo(marcas);pintaFotos(e)})}
function muestra(i){
  const p=PU[i],z=$('#rpu');if(!p||!z)return;ver=i;z.hidden=false;z.innerHTML=`<div class="fila"><strong>${i+1}. ${esc(p.n)}</strong><button data-rpv="${i-1}" ${i?'':'disabled'} aria-label="Punto anterior">‹</button><button data-rpv="${i+1}" ${i<PU.length-1?'':'disabled'} aria-label="Punto siguiente">›</button><button data-rpc aria-label="Cerrar">×</button></div><small>${esc(sitio(p))}</small>${p.f.length?`<div class="tf">${p.f.map((f,j)=>`<button data-rf="${i},${j}">${mini(f,'data-g')}</button>`).join('')}</div>`:''}${p.t?`<p class="nota">${esc(p.t)}</p>`:''}${p.l?`<a href="${esc(p.l)}" target="_blank" rel="noopener">${/wikiloc/.test(p.l)?'Ver el punto en Wikiloc':'Abrir enlace'}</a>`:''}`;pintaFotos(z);
  if(mapa){const b=mapa.getSize(),c=mapa.latLngToContainerPoint(p.q);mapa.panBy([c.x-b.x/2,c.y-b.y*.24],{animate:false})}if(ruta.perfil){sel=Math.min(ruta.perfil.H.length-1,Math.round(p.x/ruta.perfil.paso));perfil()}$('#dru').scrollTop=0;
}
function amplia(k,j){const f=(k=='r'?ruta.fotos:PU[+k].f),n=f.length,x=f[j];if(!x)return;const d=$('#dfo');d.innerHTML=`<img data-ft="${esc(x[0])}" data-g alt="Foto ampliada"><div class="fila">${n>1?`<button data-rf="${k},${(j+n-1)%n}">Anterior</button><button data-rf="${k},${(j+1)%n}">Siguiente</button>`:''}${x[1]?`<a href="${esc(x[1])}" target="_blank" rel="noopener">Ver en Wikiloc</a>`:''}<button data-x>Cerrar</button></div>`;if(!d.open)d.showModal();pintaFotos(d)}
async function pintaMapa(r,n){
  try{await CAMPO.leaflet();if(n!=turno||!on)return;const m=L.map($('#rma'),{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,inertia:false,zoomSnap:.5}),b=L.latLngBounds(r.seg.flat());mapa=m;m.fitBounds(b,{padding:[24,24],animate:false});
    // Provisional hasta saber qué modelo del terreno cubre la ruta.
    r.c0=capa(r.perfil?.f||(quizaES(r.seg[0][0])?'es':quizaFR(r.seg[0][0])?'fr':'ot')).addTo(m);L.control.scale({imperial:false}).addTo(m);trazo(r,m);m.on('click',e=>consulta(e.latlng.wrap()))
  }catch{if(n==turno)di('No se ha podido cargar el mapa. Ábralo una vez con conexión.')}
}
function pintaMapa2(r){
  const m=mapa;if(!m)return;const f=r.perfil?.f||(quizaES(r.seg[0][0])?'es':'ot');r.c0.remove();const B={},A={};for(const k of['es','fr','ot','oe','of'])B[MAPA[k].t]=capa(k);B[MAPA[f].t].addTo(m);A[MAPA.cu.t]=capa('cu');if(f=='fr')A[MAPA.cu.t].addTo(m);
  A['Geología (España)']=L.tileLayer.wms('https://mapas.igme.es/gis/services/Cartografia_Geologica/IGME_Geode_50/MapServer/WMSServer',{layers:'1,2',format:'image/png',transparent:true,version:'1.3.0',opacity:.5,attribution:'GEODE, IGME-CSIC'});L.control.layers(B,A).addTo(m);trazo(r,m);
}
function trazo(r,m){
  traza?.remove();traza=L.layerGroup().addTo(m);const p=r.perfil;for(const s of r.seg)L.polyline(s,{color:'#fff',weight:8,opacity:.85,interactive:false}).addTo(traza);
  if(p){ // color según la pendiente media de unos 100 m
    const v=Math.max(1,Math.round(50/p.paso));let L0=[],c0='';const fin=()=>{if(L0.length>1)L.polyline(L0,{color:c0,weight:4.5,interactive:false}).addTo(traza)};
    p.P.forEach((q,i)=>{const a=Math.max(0,i-v),b=Math.min(p.H.length-1,i+v),c=tono((p.H[b]-p.H[a])/Math.max(1,p.X[b]-p.X[a])*100),salto=i&&metros(p.P[i-1],q)>p.paso*3;if(c!=c0||salto){if(L0.length&&!salto)L0.push(q);fin();L0=[];c0=c}L0.push(q)});fin();
  }else for(const s of r.seg)L.polyline(s,{color:'#b3123c',weight:4.5,interactive:false}).addTo(traza);
  const t=(q,x,c)=>L.circleMarker(q,{radius:7,color:'#fff',weight:2,fillColor:c,fillOpacity:1}).bindTooltip(x).addTo(traza);t(r.seg.at(-1).at(-1),'Final','#191a26');t(r.seg[0][0],'Inicio','#1f8a4c');
  marcaPuntos(m);
}
const cerca=(r,q)=>{let m=1/0,d=0,x=0;const c=Math.cos(q[0]*R),K=RT*R;for(const s of r.seg)for(let i=1;i<s.length;i++){const a=s[i-1],b=s[i],ax=(a[1]-q[1])*c*K,ay=(a[0]-q[0])*K,bx=(b[1]-a[1])*c*K,by=(b[0]-a[0])*K,l=bx*bx+by*by,t=l?Math.max(0,Math.min(1,-(ax*bx+ay*by)/l)):0,e=Math.hypot(ax+t*bx,ay+t*by),k=Math.sqrt(l);if(e<m){m=e;x=d+k*t}d+=k}return[m,x]};
const cercanas=r=>DATOS.obs.todas().filter(o=>o.lat&&cerca(r,[+o.lat,+o.lng])[0]<300);

/* ---------- Perfil ---------- */
let sel=-1;
function perfil(){
  const c=$('#rpe'),r=ruta,p=r?.perfil;if(!c||!p||c.hidden)return;const W=c.clientWidth,A=c.clientHeight,q=Math.min(devicePixelRatio||1,2);if(!W)return;c.width=W*q;c.height=A*q;const x=c.getContext('2d');x.scale(q,q);
  const es=getComputedStyle($('#dru')),ink=es.color,a=r.min,b=Math.max(r.max,a+80),m0=44,X=i=>m0+(W-m0-10)*p.X[i]/p.X.at(-1),Y=h=>A-22-(A-44)*(h-a)/(b-a);x.font='12px Archivo,sans-serif';x.fillStyle=ink;x.strokeStyle=ink;
  const s=[10,20,50,100,200,500,1000].find(s=>(b-a)/s<=4)||2000;for(let h=Math.ceil(a/s)*s;h<=b;h+=s){x.globalAlpha=.2;x.beginPath();x.moveTo(m0,Y(h));x.lineTo(W-10,Y(h));x.stroke();x.globalAlpha=.8;x.textAlign='right';x.fillText(num(h),m0-6,Y(h)+4)}
  const kk=[.5,1,2,5,10,20,50].find(k=>r.km/k<=W/70)||100;x.textAlign='center';for(let k=0;k<=r.km;k+=kk)x.fillText(k?num(k,kk<1?1:0):'0 km',m0+(W-m0-10)*k/r.km+(k?0:8),A-6);x.globalAlpha=1;
  const v=Math.max(1,Math.round(50/p.paso));for(let i=1;i<p.H.length;i++){const i0=Math.max(0,i-v),i1=Math.min(p.H.length-1,i+v);x.fillStyle=tono((p.H[i1]-p.H[i0])/Math.max(1,p.X[i1]-p.X[i0])*100);x.beginPath();x.moveTo(X(i-1),Y(p.H[i-1]));x.lineTo(X(i)+.6,Y(p.H[i]));x.lineTo(X(i)+.6,A-20);x.lineTo(X(i-1),A-20);x.fill()}
  for(const u of PU){const X0=m0+(W-m0-10)*u.x/(r.km*1000),Y0=Y(alturaEn(p,u.x));x.fillStyle=ink;x.beginPath();x.moveTo(X0,Y0-3);x.lineTo(X0-5,Y0-12);x.lineTo(X0+5,Y0-12);x.fill()}
  if(sel>=0&&sel<p.H.length){x.strokeStyle=ink;x.lineWidth=2;x.beginPath();x.moveTo(X(sel),8);x.lineTo(X(sel),A-20);x.stroke();x.fillStyle=ink;x.beginPath();x.arc(X(sel),Y(p.H[sel]),5,0,7);x.fill();const t=`${num(p.X[sel]/1000,1)} km, ${num(p.H[sel])} m`;x.font='700 14px Archivo,sans-serif';x.textAlign=X(sel)>W/2?'right':'left';x.fillText(t,X(sel)+(X(sel)>W/2?-8:8),16)}
}
function mueve(e){const c=$('#rpe'),p=ruta?.perfil;if(!p||e.type=='pointermove'&&e.pointerType!='mouse'&&!e.buttons)return;const b=c.getBoundingClientRect();sel=Math.round(Math.max(0,Math.min(1,(e.clientX-b.left-44)/(b.width-54)))*(p.H.length-1));perfil();if(mapa){punto?.remove();punto=L.circleMarker(p.P[sel],{radius:8,color:'#fff',weight:3,fillColor:'#191a26',fillOpacity:1,interactive:false}).addTo(mapa);if(!mapa.getBounds().contains(p.P[sel]))mapa.panTo(p.P[sel],{animate:false})}}

/* ---------- Consulta de un punto ---------- */
async function consulta(q){
  const n=turno,z=$('#rpt'),la=q.lat,lo=q.lng,xy=la.toFixed(5)+', '+lo.toFixed(5);punto?.remove();punto=L.circleMarker([la,lo],{radius:8,color:'#fff',weight:3,fillColor:'#191a26',fillOpacity:1,interactive:false}).addTo(mapa);z.innerHTML='<p>Consultando la altitud…</p>';let t;
  try{ // plano ajustado a una malla de 50 × 50 m: con cotas en metros enteros, la pendiente entre celdas vecinas no sería fiable
    const g=25/RT/R,h=g/Math.cos(la*R),P=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)P.push([la+g*i/2,lo+h*j/2]);const[H,f]=await cotas(P,50);let sx=0,sy=0,k=0;H.forEach((v,i)=>{const y=Math.floor(i/5)-2,x=i%5-2;sx+=x*v;sy+=y*v;k+=x*x});const a=sx/k/12.5,b=sy/k/12.5,m=Math.hypot(a,b)*100,o=(Math.atan2(-a,-b)/R+360)%360;if(H[12]==null)throw 0;
    t=`<strong style="font-size:22px">${num(H[12])} m de altitud</strong><p>Pendiente del terreno: ${num(m)} % (${num(Math.atan(m/100)/R)}°)${m>=5?', orientada al '+['norte','nordeste','este','sudeste','sur','sudoeste','oeste','noroeste'][Math.round(o/45)%8]:''}. ${xy}.</p><p class="cr">${FTE[f]}. Pendiente media en 50 × 50 m.</p>`}
  catch{t=`<p>No se ha podido consultar la altitud. ${xy}.</p>`}
  if(n!=turno||!$('#rpt'))return;z.innerHTML=`<div class="uni">${t}<div class="fila"><button data-cumbre="${la.toFixed(5)},${lo.toFixed(5)}">Cumbres desde aquí</button><button data-rq2="${xy}">Geología del punto</button><button data-ra="${xy}">Anotar aquí</button></div></div>`;
}
async function geologia(){
  const r=ruta,n=turno,z=$('#rex'),N=Math.min(12,Math.max(3,Math.round(r.km*1.5))),p=r.perfil,P=p?Array.from({length:N},(_,i)=>{const j=Math.round((i+.5)/N*(p.P.length-1));return[p.P[j],p.X[j]/1000]}):r.seg.flat().filter((_,i,a)=>i%Math.ceil(a.length/N)==0).map(q=>[q,cerca(r,q)[1]/1000]);z.innerHTML='<p>Consultando el mapa geológico…</p>';
  const G=await Promise.all(P.map(([q])=>CAMPO.geologia(...q).catch(()=>null)));if(n!=turno||!$('#rex'))return;const S=[];G.forEach((g,i)=>{const u=g?.L?.[0];if(!u)return;const c=u.c+(u.n?'|'+u.n:'');const a=S.at(-1);if(a?.c==c)a.b=P[i][1];else S.push({c,a:P[i][1],b:P[i][1]})});
  z.innerHTML=S.length?`<h3>Geología del recorrido</h3>${S.map(s=>{const[c,e]=s.c.split('|');return`<div class="ob"><strong>${esc(c)}</strong><span style="color:var(--mut)">${esc(e?e+'. ':'')}${s.a==s.b?'Hacia el km '+num(s.a,1):'Del km '+num(s.a,1)+' al '+num(s.b,1)}</span></div>`}).join('')}<p class="cr">Muestreo en ${P.length} puntos: puede haber unidades intermedias. Fuente: ${esc(G.find(Boolean).f)}.</p>`:'<p>No se ha podido consultar la geología de este recorrido.</p>';
}

/* ---------- Seguimiento ---------- */
function para(){if(vigila!=null)navigator.geolocation.clearWatch(vigila);vigila=null;luz?.release?.().catch(()=>{});luz=null;yo?.remove();yo=null;const e=$('#rse');if(e)e.hidden=true}
async function sigue(){
  if(vigila!=null){para();pintaBotones();return}if(!navigator.geolocation)return di('Este navegador no da la ubicación.');let centra=true;const r=ruta;
  vigila=navigator.geolocation.watchPosition(g=>{if(ruta!=r||!mapa)return;const q=[g.coords.latitude,g.coords.longitude],e=Math.round(g.coords.accuracy),[d,x]=cerca(r,q),fuera=d>40+e,p=r.perfil,z=$('#rse');
    if(!yo)yo=L.layerGroup().addTo(mapa);yo.clearLayers();L.circle(q,{radius:e,weight:1,color:'#2b3a9e',fillOpacity:.12,interactive:false}).addTo(yo);L.circleMarker(q,{radius:9,color:'#fff',weight:3,fillColor:'#2b6bff',fillOpacity:1,interactive:false}).addTo(yo);if(centra){mapa.setView(q,Math.max(mapa.getZoom(),15),{animate:false});centra=false}else if(!mapa.getBounds().pad(-.2).contains(q))mapa.panTo(q,{animate:false});
    let s=0;if(p){const i=Math.round(x/p.paso);let ref=p.H[i]??p.H.at(-1);for(const h of p.H.slice(i))if(Math.abs(h-ref)>=5){if(h>ref)s+=h-ref;ref=h}sel=Math.min(i,p.H.length-1);perfil()}
    z.hidden=false;z.className=fuera?'mal':'';z.textContent=(fuera?`Está a ${d<1000?num(d)+' m':num(d/1000,1)+' km'} de la ruta.`:`Quedan ${num(r.km-x/1000,1)} km${p?` y ${num(s)} m de subida`:''}.`)+(()=>{const s=!fuera&&PU.find(u=>u.x>x+25);return s?` Próximo punto: ${s.n}, a ${s.x-x<1000?num(s.x-x)+' m':num((s.x-x)/1000,1)+' km'}.`:''})()+` Precisión: ${e} m.`;
    if(fuera&&d<2000&&Date.now()-ultAviso>6e4){ultAviso=Date.now();navigator.vibrate?.([300,150,300])}
  },e=>{para();pintaBotones();di(e.code==1?'No ha dado permiso de ubicación.':'No se ha podido obtener la ubicación.')},{enableHighAccuracy:true,maximumAge:3000,timeout:30000});
  pintaBotones();di('Mantenga la pantalla encendida: con ella apagada, el navegador deja de seguirle.');try{luz=await navigator.wakeLock?.request('screen')}catch{}
}
document.addEventListener('visibilitychange',async()=>{if(vigila!=null&&document.visibilityState=='visible')try{luz=await navigator.wakeLock?.request('screen')}catch{}});

/* ---------- Pulsaciones y archivos compartidos ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||!on)return;const D=b.dataset;
  if('ri'in D){if(ruta?.sucia&&D.ri!='si'){D.ri='si';b.textContent='Salir sin guardar';return}inicio()}
  if(D.rv){di('Abriendo la ruta…');try{abre(await recupera(D.rv))}catch{di('Esa ruta no está en este dispositivo. Ábrala una vez con conexión.')}}
  if('rp'in D){const r=medias;medias=null;abre(r)}if('rb'in D)busca();if('rc'in D){$('#rre').innerHTML='<p>Buscando su ubicación…</p>';try{const c=await CAMPO.donde();busca([c.latitude,c.longitude])}catch(x){if($('#rre'))$('#rre').textContent=x.message}}
  if(D.ro)deOSM(+D.ro);if('rq'in D){enl='';inicio()}
  if(!ruta)return;
  if('rg'in D){b.disabled=true;try{await guarda();pintaBotones();di(DATOS.hay()?'Ruta guardada en su cuaderno.':'Ruta guardada en este navegador.')}catch{b.disabled=false;di('No se ha podido guardar: puede que falte espacio.')}}
  if(b.id=='rsi')sigue();if(b.id=='rgm')prepara();if(D.rpv)muestra(+D.rpv);if('rpc'in D){$('#rpu').hidden=true;ver=-1}if(D.rf){const[k,j]=D.rf.split(',');amplia(k,+j)}if('rmb'in D){b.disabled=true;await borraMapa(ruta.id);pintaBotones()}
  if('rgx'in D)baja(new Blob([gpx(ruta)],{type:'application/gpx+xml'}),(APP.norm(ruta.n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'ruta')+'.gpx');
  if('rin'in D){const r=ruta;r.seg=r.seg.map(s=>s.slice().reverse()).reverse();if(r.perfil){r.perfil.P.reverse();r.perfil.H.reverse();[r.sube,r.baja]=[r.baja,r.sube];const th=r.km/4,tv=r.sube/400+r.baja/600;r.h=Math.max(th,tv)+Math.min(th,tv)/2}sel=-1;ordena(r);listaPuntos(r);if($('#rpu'))$('#rpu').hidden=true;if(r.id)await guarda();datos();if(mapa)trazo(r,mapa)}
  if('rge'in D)geologia();if(D.rq2){const c=CAMPO.coord(D.rq2);$('#dru').close();CAMPO.aqui(c)}
  if(D.ra){const[a,c]=D.ra.split(', '),n=ruta.n;$('#dru').close();await CAMPO.anota({lat:a,lng:c});if($('#osa'))$('#osa').value=n}
  if('rx'in D){if(D.rx!='si'){D.rx='si';b.textContent='Confirmar: borrar ruta';return}const id=ruta.id,cf=await cajaF();for(const u of fotosDe(ruta)){await cf?.delete(u);await cf?.delete(grande(u))}await borraMapa(id).catch(()=>{});await DATOS.foto.quita(id.replace('r-','t-')).catch(()=>{});DATOS.obs.quita(id);inicio()}
});
document.addEventListener('pointerdown',e=>{if(e.target.id=='rpe'){e.target.setPointerCapture(e.pointerId);mueve(e)}});document.addEventListener('pointermove',e=>{if(e.target.id=='rpe')mueve(e)});addEventListener('resize',()=>{if(on)perfil()});
$('#dru').addEventListener('close',()=>{limpia();on=false});$('#brut').onclick=inicio;
// Lo que otra aplicación comparte con Natureza lo deja sw.js en una caja temporal.
addEventListener('load',async()=>{if(!/[?&]compartido/.test(location.search)||!self.caches)return;history.replaceState(null,'',location.pathname);try{const c=await caches.open('cuaderno-compartido'),a=await c.match('archivo'),t=await c.match('texto');await caches.delete('cuaderno-compartido');const u=((t?await t.text():'').match(/https:\/\/([\w-]+\.)?wikiloc\.com\/\S+/)||[])[0]||'';if(u)enl=u;inicio();if(a){const n=decodeURIComponent(a.headers.get('x-nombre')||'');archivo(new File([await a.blob()],n))}else if(!u)di('Lo que ha compartido no es un GPX ni un enlace de Wikiloc.')}catch{inicio();di('No se ha podido recibir el archivo.')}});
return{inicio,abre,archivo,_:{ruta:()=>ruta,mapa:()=>mapa,lee,franja,une,urls,PU:()=>PU}};
})();
