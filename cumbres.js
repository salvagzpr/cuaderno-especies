// Horizonte con nombres: dibuja el relieve que se ve desde un punto y rotula las cumbres. Código propio.
// Relieve: Terrain Tiles (AWS). Cumbres: OpenStreetMap mediante Overpass.
const CUMBRES=(()=>{
const $=s=>document.querySelector(s),R=Math.PI/180,RT=6371000,REF=(1-.13)/(2*RT),esc=s=>APP.esc(s); // REF: curvatura terrestre con refracción media
const NA=3600,NB=28,D0=60,D1=230000,BORDE=i=>D0*Math.pow(D1/D0,i/NB),CAPAS=[[12,9000],[10,65000],[8,235000]];
const mod=a=>((a%360)+360)%360,dif=a=>mod(a+180)-180,num=n=>Math.round(n).toLocaleString('es'),lejos=d=>d<10000?(d/1000).toFixed(1).replace('.',','):num(d/1000);
const rumbo=a=>['norte','nordeste','este','sudeste','sur','sudoeste','oeste','noroeste'][Math.round(mod(a)/45)%8];
const leer=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},grabar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

/* ---------- Relieve ---------- */
const CAJA='cuaderno-relieve',caja=()=>self.caches?caches.open(CAJA).catch(()=>null):Promise.resolve(null);
async function guardado(u,op){const c=await caja(),h=c&&await c.match(u);if(h)return h;const a=new AbortController,t=setTimeout(()=>a.abort(),45000);try{const r=await fetch(op?.url||u,{signal:a.signal,...op?.init});if(!r.ok)throw Error(r.status);if(c)await c.put(u,r.clone()).catch(()=>{});return r}finally{clearTimeout(t)}}
const mx=lo=>(lo+180)/360,my=s=>.5-Math.log((1+s)/(1-s))/(4*Math.PI); // s = seno de la latitud
async function mosaico(la,lo,z,r,avance){
  const n=2**z,g=r/RT/R,s=v=>Math.sin(Math.max(-85,Math.min(85,v))*R),x0=Math.floor(mx(lo-g/Math.cos(la*R))*n),x1=Math.floor(mx(lo+g/Math.cos(la*R))*n),y0=Math.floor(my(s(la+g))*n),y1=Math.floor(my(s(la-g))*n),W=(x1-x0+1)*256,H=(y1-y0+1)*256,D=new Float32Array(W*H),L=[];let mal=0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)L.push([x,y]);
  const uno=async([x,y])=>{try{
    const b=await(await guardado(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${((x%n)+n)%n}/${y}.png`)).blob(),im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=c.height=256;const k=c.getContext('2d',{willReadFrequently:true});k.drawImage(im,0,0);im.close();const p=k.getImageData(0,0,256,256).data,ox=(x-x0)*256,oy=(y-y0)*256;
    for(let j=0,i=0;j<256;j++)for(let q=0,o=(oy+j)*W+ox;q<256;q++,i+=4,o++)D[o]=Math.max(0,p[i]*256+p[i+1]+p[i+2]/256-32768)}catch{mal++}avance(1)};
  const cola=[...L];await Promise.all(Array.from({length:8},async()=>{while(cola.length)await uno(cola.pop())}));
  return{z,r,D,W,H,ox:x0*256,oy:y0*256,k:n*256,mal,total:L.length};
}
const lee=(m,X,Y)=>{const x=X*m.k-m.ox-.5,y=Y*m.k-m.oy-.5,i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=m.W-1||j>=m.H-1)return 0;const a=x-i,b=y-j,o=j*m.W+i,D=m.D;return(D[o]*(1-a)+D[o+1]*a)*(1-b)+(D[o+m.W]*(1-a)+D[o+m.W+1]*a)*b};
const cota=(M,la,lo,d=0)=>lee(M.find(m=>d<m.r)||M[2],mx(lo),my(Math.sin(la*R)));
// Punto a una distancia y rumbo, con vectores: evita trigonometría en cada muestra.
function rayo(la,lo,az){const s=Math.sin(la*R),c=Math.cos(la*R),sl=Math.sin(lo*R),cl=Math.cos(lo*R),n=Math.cos(az*R),e=Math.sin(az*R);return{u:[c*cl,c*sl,s],t:[-s*cl*n-sl*e,-s*sl*n+cl*e,c*n]}}
function alturaEn(M,y,d,lo){const q=d/RT,a=Math.cos(q),b=Math.sin(q),x=y.u[0]*a+y.t[0]*b,w=y.u[1]*a+y.t[1]*b,z=y.u[2]*a+y.t[2]*b;let l=Math.atan2(w,x)/R;if(l-lo>180)l-=360;else if(l-lo<-180)l+=360;return lee(d<M[0].r?M[0]:d<M[1].r?M[1]:M[2],mx(l),my(z))}
const paso=d=>Math.max(30,d*.006),angulo=(h,h0,d)=>Math.atan((h-h0-d*d*REF)/d)/R;
const geo=(a,b,c,d)=>{const x=Math.sin((c-a)*R/2)**2+Math.cos(a*R)*Math.cos(c*R)*Math.sin((d-b)*R/2)**2,D=2*RT*Math.asin(Math.sqrt(x)),y=Math.sin((d-b)*R)*Math.cos(c*R),w=Math.cos(a*R)*Math.sin(c*R)-Math.sin(a*R)*Math.cos(c*R)*Math.cos((d-b)*R);return[D,mod(Math.atan2(y,w)/R)]};

/* ---------- Cálculo del horizonte y de las cumbres visibles ---------- */
const pausa=()=>new Promise(r=>setTimeout(r));
async function perfil(M,la,lo,h0,sigue){
  const P=new Float32Array(NB*NA).fill(-90),S=new Float32Array(NA).fill(-90),SD=new Float32Array(NA),lb=NB/Math.log(D1/D0);let t=performance.now();
  for(let a=0;a<NA;a++){const y=rayo(la,lo,a*360/NA);let m=-90,md=0;for(let d=D0;d<D1;d+=paso(d)){const g=angulo(alturaEn(M,y,d,lo),h0,d),b=Math.min(NB-1,Math.log(d/D0)*lb|0);if(g>P[b*NA+a])P[b*NA+a]=g;if(g>m){m=g;md=d}}S[a]=m;SD[a]=md;
    if(performance.now()-t>25){await pausa();if(!sigue())return null;t=performance.now()}}
  return{P,S,SD};
}
const SERV=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];
async function nombres(la,lo){
  // Zonas ya consultadas: si hay una a menos de 8 km, sirve la misma lista.
  const Z=leer('cuaderno-cumbres-zonas',[]),z=Z.find(q=>geo(la,lo,q[0],q[1])[0]<8000),c=z||[+la.toFixed(3),+lo.toFixed(3)],k=location.origin+location.pathname+'_cumbres/'+c[0]+','+c[1];
  const q=`[out:json][timeout:40];(node[natural~"^(peak|volcano)$"][name](around:40000,${c});node[natural~"^(peak|volcano)$"][name][ele~"^[1-9][0-9]{3}"](around:170000,${c}););out qt;`;
  let r;for(const u of SERV)try{r=await guardado(k,{url:u,init:{method:'POST',body:new URLSearchParams({data:q})}});break}catch{}
  if(!r)throw Error('cumbres');const j=await r.json();if(!z){Z.push(c);grabar('cuaderno-cumbres-zonas',Z)}
  return j.elements.map(e=>({id:e.id,la:e.lat,lo:e.lon,c:e.tags['name:es']||e.tags.name,e:parseFloat(String(e.tags.ele||'').replace(',','.')),w:e.tags.wikipedia||''}));
}
async function visibles(M,H,la,lo,h0,T,sigue){
  const V=[],v=new Set;let t=performance.now();
  for(const p of T){
    const[d,az]=geo(la,lo,p.la,p.lo);if(d<150||d>D1||v.has(p.id))continue;const dem=cota(M,p.la,p.lo,d);let h=p.e;if(!(h>0)||Math.abs(h-dem)>Math.max(150,d*.004))h=dem;const g=angulo(h,h0,d),a=Math.round(az*NA/360)%NA;
    let m=-90;const y=rayo(la,lo,az),fin=d*.975-120;if(H.S[a]>g+1.5&&H.SD[a]<fin)continue;for(let x=D0;x<fin;x+=paso(x)){const q=angulo(alturaEn(M,y,x,lo),h0,x);if(q>m){m=q;if(m>g+.03)break}}
    if(m<=g+.03){v.add(p.id);V.push({...p,h,d,az,g,cielo:g>=H.S[a]-.12})}
    if(performance.now()-t>25){await pausa();if(!sigue())return null;t=performance.now()}
  }
  for(const p of V)p.s=p.h/900+(p.w?1.2:0)+(p.cielo?1.3:0)-p.d/90000+Math.min(2,Math.max(0,p.g)/3);
  return V.sort((a,b)=>b.s-a.s);
}

/* ---------- Estado ---------- */
let on=false,n=0,pto=null,M=null,H=null,V=[],T=[],suelo=0,sube=0,mira={az:180,al:3},campo=60,vex=1,alc=230,sel=null,sensor=false,suave=null,ajuste=0,video=null,flujo=null,astros=null,dib=0,mapa=null,dir='';
const sigo=k=>()=>on&&k==n;
async function situa(la,lo,opc={}){
  const k=++n,i=$('#ui');pto=[la,lo];sel=null;V=[];H=null;astros=null;sube=opc.sube||0;$('#usu').value=0;$('#uxy').value=la.toFixed(5)+', '+lo.toFixed(5);$('#uli').innerHTML='';$('#uas').innerHTML='';grabar('cuaderno-cumbres-lugar',pto);pide();
  let hecho=0,tot=0;const av=()=>{hecho++;if(k==n)i.innerHTML=`<p>Cargando el relieve… ${hecho} de unas 70 piezas.</p>`};i.innerHTML='<p>Cargando el relieve…</p>';
  const pn=nombres(la,lo).then(x=>x,()=>null);const m=[];for(const[z,r]of CAPAS){m.push(await mosaico(la,lo,z,r,av));if(k!=n||!on)return}
  tot=m.reduce((s,x)=>s+x.total,0);const mal=m.reduce((s,x)=>s+x.mal,0);if(mal>tot*.3){i.innerHTML='<p>No se ha podido cargar el relieve. Compruebe la conexión o elija una zona que ya haya abierto con cobertura.</p>';return}
  M=m;suelo=cota(M,la,lo);await calcula(k);if(k!=n)return;i.innerHTML='<p>Buscando los nombres de las cumbres…</p>';T=await pn;if(k!=n||!on)return;const sin=!T;T=T||[];await rotula(k);if(k!=n)return;
  if(opc.hacia!=null)mira.az=opc.hacia;else if(V[0])mira.az=V[0].az;encuadra();pide();resumen(sin?'No se han podido cargar los nombres. Vuelva a intentarlo en un momento.':mal?'Faltan algunas piezas del relieve: puede haber huecos.':'');sol();
}
async function calcula(k){$('#ui').innerHTML='<p>Calculando el horizonte…</p>';const h=await perfil(M,pto[0],pto[1],suelo+2+sube,sigo(k));if(h){H=h;pide()}}
async function rotula(k){const v=await visibles(M,H,pto[0],pto[1],suelo+2+sube,T,sigo(k));if(v){V=v;lista();pide()}}
function resumen(t=''){const c=V.length;$('#ui').innerHTML=`<strong>${c?num(c)+(c==1?' cumbre con nombre a la vista':' cumbres con nombre a la vista'):'Ninguna cumbre con nombre a la vista'}</strong><p>Está a ${num(suelo+sube)} m de altitud${sube?', '+num(sube)+' m por encima del suelo':''}. ${c?'Toque una para saber más.':'Pruebe a subir sobre el suelo o a cambiar de lugar.'} ${esc(t)}</p>`}
const donde=p=>`${num(p.h)} m. A ${lejos(p.d)} km, hacia el ${rumbo(p.az)} (${Math.round(p.az)}°).`;
function elige(p,mueve=true){sel=p;if(mueve&&!sensor){mira.az=p.az;encuadra()}
  const f='n-'+p.id,w=p.w.match(/^([a-z-]{2,12}):(.+)$/);$('#ui').innerHTML=`<strong style="font-size:22px">${esc(p.c)}</strong><p>${donde(p)}</p><div class="fila">${DATOS.una(f)?`<button data-abre="${esc(f)}">Ver mi ficha</button>`:'<button data-uf>Guardar ficha</button>'}<button data-uv>Mirar desde esa cima</button><button data-ux>Soltar</button><a href="https://www.openstreetmap.org/node/${+p.id}" target="_blank" rel="noopener">Mapa</a>${w?`<a href="https://${w[1]}.wikipedia.org/wiki/${encodeURIComponent(w[2])}" target="_blank" rel="noopener">Wikipedia</a>`:''}</div>`;pide()}
function lista(){const L=V.slice(0,60);$('#uli').innerHTML=L.length?`<details><summary>Lista de cumbres a la vista (${num(V.length)})</summary>${L.map((p,i)=>`<button class="li" data-ul="${i}"><span><strong>${esc(p.c)}</strong><small>${donde(p)}</small></span></button>`).join('')}</details>`:'';$('#ulb').innerHTML=V.slice(0,300).map(p=>`<option value="${esc(p.c)}">`).join('')}

/* ---------- Sol y Luna sobre el horizonte real ---------- */
const cielo=az=>H.S[Math.round(mod(az)*NA/360)%NA];
async function sol(){
  const k=n;let A;try{A=await CIELO.lib()}catch{return}if(k!=n||!H)return;
  const o=new A.Observer(pto[0],pto[1],suelo+sube),d=new Date;d.setHours(0,0,0,0);astros=[];
  for(const[b,t]of[['Sun','Sol'],['Moon','Luna']]){const L=[];let sale=null,pone=null,antes=null;for(let i=0;i<=1440;i+=4){const f=new Date(+d+i*6e4),e=A.Equator(b,f,o,true,true),h=A.Horizon(f,o,e.ra,e.dec,'normal'),v=h.altitude>cielo(h.azimuth);if(antes===false&&v&&!sale)sale=[f,h.azimuth];if(antes&&!v)pone=[f,h.azimuth];antes=v;L.push({m:i,az:h.azimuth,al:h.altitude})}astros.push({b,t,L,sale,pone})}
  const h=x=>x?`${x[0].toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'})}, por el ${rumbo(x[1])} (${Math.round(x[1])}°)`:'hoy no';
  $('#uas').innerHTML=astros.map(a=>`<p><strong>${a.t}.</strong> Asoma sobre el relieve: ${h(a.sale)}. Se oculta: ${h(a.pone)}.</p>`).join('');pide();
}

/* ---------- Dibujo ---------- */
function pinta(){
  dib=0;const c=$('#uc');if(!on||!c)return;const W=c.clientWidth,A=c.clientHeight;if(!W||!A)return;const q=Math.min(devicePixelRatio||1,2);if(c.width!=W*q||c.height!=A*q){c.width=W*q;c.height=A*q}const x=c.getContext('2d');x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,W,A);x.lineJoin='round';
  const cam=!!flujo;if(!cam){const g=x.createLinearGradient(0,0,0,A);g.addColorStop(0,'#7fb2d9');g.addColorStop(1,'#eaf3f4');x.fillStyle=g;x.fillRect(0,0,W,A)}
  if(!H)return;
  const K=W/campo;let caz=mira.az,cal=mira.al,P;
  if(sensor&&suave){const f=suave.f;caz=mod(Math.atan2(f[0],f[1])/R+ajuste);cal=Math.asin(Math.max(-1,Math.min(1,f[2])))/R}
  if(cam&&sensor&&suave){const F=W/2/Math.tan(campo/2*R);P=(a,g)=>{const z=(a-ajuste)*R,b=g*R,v=[Math.sin(z)*Math.cos(b),Math.cos(z)*Math.cos(b),Math.sin(b)],e=(m)=>m[0]*v[0]+m[1]*v[1]+m[2]*v[2],w=Math.max(.05,e(suave.f));return[W/2+F*e(suave.r)/w,A/2-F*e(suave.u)/w]}}
  else{const y0=A*.62;P=(a,g)=>[W/2+dif(a-caz)*K,y0-(g*vex-cal+3)*K]}
  const med=Math.min(178,campo/2+(cam?14:2)),i0=Math.floor((caz-med)*NA/360),i1=Math.ceil((caz+med)*NA/360),salto=Math.max(1,Math.floor((i1-i0)/(W*1.2)));
  if(astros&&$('#uso').checked)for(const a of astros){x.strokeStyle=x.fillStyle=a.b=='Sun'?'#e8a200':'#5d6b8a';x.lineWidth=2;x.setLineDash([5,5]);x.beginPath();let an=null;for(const p of a.L){if(p.al<-4||Math.abs(dif(p.az-caz))>med){an=null;continue}const z=P(caz+dif(p.az-caz),p.al);if(an)x.lineTo(...z);else x.moveTo(...z);an=z}x.stroke();x.setLineDash([]);x.font='13px Archivo,sans-serif';for(const p of a.L)if(p.m%60==0&&p.al>-1&&Math.abs(dif(p.az-caz))<med){const z=P(caz+dif(p.az-caz),p.al);x.beginPath();x.arc(z[0],z[1],3,0,7);x.fill();x.fillText(p.m/60+' h',z[0]+5,z[1]-5)}}
  const lim=alc*1000;
  for(let b=NB-1;b>=0;b--){if(BORDE(b)>lim)continue;const t=Math.log(BORDE(b)/D0)/Math.log(D1/D0),o=b*NA;x.beginPath();let prim=true;const top=[];for(let i=i0;i<=i1;i+=salto){let g=-90;for(let s=0;s<salto;s++)g=Math.max(g,H.P[o+((i+s)%NA+NA)%NA]);const z=P(caz+(i*360/NA-caz),Math.max(g,-35));top.push(z)}
    for(const z of top){if(prim){x.moveTo(...z);prim=false}else x.lineTo(...z)}
    if(!cam){const f=Math.pow(t,1.6),m=(u,v)=>Math.round(u+(v-u)*f);x.strokeStyle=`rgba(${m(30,95)},${m(52,130)},${m(38,160)},.75)`;x.lineWidth=1;x.stroke();x.lineTo(top[top.length-1][0],A+900);x.lineTo(top[0][0],A+900);x.closePath();x.fillStyle=`rgb(${m(92,205)},${m(122,222)},${m(82,232)})`;x.fill()}
  }
  if(cam){x.beginPath();for(let i=i0,p=true;i<=i1;i+=salto){const z=P(i*360/NA,H.S[(i%NA+NA)%NA]);if(p)x.moveTo(...z);else x.lineTo(...z);p=false}x.strokeStyle='#000a';x.lineWidth=4;x.stroke();x.strokeStyle='#ffe15a';x.lineWidth=1.8;x.stroke()}
  // Rumbos
  x.textAlign='center';x.font='700 15px Archivo,sans-serif';for(let a=0;a<360;a+=15){if(Math.abs(dif(a-caz))>campo/2)continue;const[X]=P(caz+dif(a-caz),0),t=a%45?a+'°':['N','NE','E','SE','S','SO','O','NO'][a/45];x.fillStyle=cam?'#000b':'#ffffffb0';x.fillRect(X-19,A-25,38,21);x.fillStyle=cam?'#fff':'#17301f';x.fillText(t,X,A-9)}
  // Rótulos: primero los más importantes; se descartan los que se pisan.
  const C=V.filter(p=>p.d<lim&&Math.abs(dif(p.az-caz))<campo/2+1).map(p=>({p,z:P(caz+dif(p.az-caz),p.g)})).filter(o=>o.z[0]>6&&o.z[0]<W-6&&o.z[1]>40&&o.z[1]<A-26),U=[];if(sel){const s=C.find(o=>o.p.id==sel.id);if(s)U.push(s)}
  for(const o of C)if(U.length<40&&U.every(u=>Math.abs(u.z[0]-o.z[0])>=20))U.push(o);puestos=U.map(u=>({p:u.p,x:u.z[0],y:u.z[1]}));
  const base=Math.max(128,Math.min(A*.5,...U.map(u=>u.z[1]))-16);x.textAlign='left';
  for(const u of U){const s=sel&&u.p.id==sel.id,t=u.p.c+' '+num(u.p.h);x.strokeStyle=s?'#5a3da8':cam?'#fffc':'#17301f88';x.lineWidth=s?2:1;x.beginPath();x.moveTo(u.z[0],u.z[1]);x.lineTo(u.z[0],base);x.stroke();x.beginPath();x.arc(u.z[0],u.z[1],s?5:2.5,0,7);x.fillStyle=s?'#5a3da8':cam?'#fff':'#17301f';x.fill();x.save();x.translate(u.z[0]+4,base-3);x.rotate(-1.02);x.font=(s?'700 ':'')+'15px Archivo,sans-serif';let l=t;while(l.length>6&&x.measureText(l).width>150)l=l.slice(0,-2);if(l!=t)l+='…';if(cam||s){x.lineWidth=4;x.strokeStyle=cam?'#000c':'#fffd';x.strokeText(l,0,0)}x.fillStyle=cam?'#fff':s?'#40278a':'#17301f';x.fillText(l,0,0);x.restore()}
  if(sel&&!U.some(u=>u.p.id==sel.id)){const s=dif(sel.az-caz)>0?1:-1;x.fillStyle='#5a3da8';x.beginPath();x.moveTo(W/2+s*(W/2-10),A/2);x.lineTo(W/2+s*(W/2-34),A/2-15);x.lineTo(W/2+s*(W/2-34),A/2+15);x.fill()}
  x.textAlign='start';
}
let puestos=[];// Baja el horizonte lo justo para que los rótulos quepan por encima de lo más alto que hay a la vista.
function encuadra(){const c=$('#uc');if(!H||!c?.clientWidth)return;const K=c.clientWidth/campo;let g=0;for(let a=-campo/2;a<=campo/2;a+=.5)g=Math.max(g,cielo(mira.az+a));mira.al=Math.max(3,g*vex+3-(c.clientHeight*.62-165)/K)}
const pide=()=>{if(!dib)dib=requestAnimationFrame(pinta)};

/* ---------- Pantalla ---------- */
function abre(p){
  const d=$('#dcu');APP.abre(d,`${APP.cab('Cumbres del horizonte')}<div id="uz"><video id="uv" playsinline muted hidden></video><canvas id="uc" aria-label="Horizonte con los nombres de las cumbres. Arrastre para girar."></canvas><div id="uq"><button data-uz="-1" aria-label="Acercar">+</button><button data-uz="1" aria-label="Alejar">−</button></div></div><div id="ui" role="status"></div>
  <div class="cu" style="padding-top:6px"><div class="fila"><button class="pri" id="use">Apuntar con el móvil</button><button id="uca">Ver con la cámara</button><button id="uim">Guardar imagen</button><button id="uan">Anotar con esta vista</button></div><p class="cr" id="upo" role="status"></p>
  <label>Buscar una cumbre a la vista<input id="ub" list="ulb" autocomplete="off"><datalist id="ulb"></datalist></label>
  <div class="dos"><label>Distancia máxima: <output id="uda">${alc} km</output><input type="range" id="ual" min="5" max="230" step="5" value="${alc}"></label><label>Subir sobre el suelo: <output id="uds">0 m</output><input type="range" id="usu" min="0" max="100" value="0"></label></div>
  <div class="fila"><label class="chk"><input type="checkbox" id="uso" checked>Recorrido del Sol y la Luna</label><label class="chk"><input type="checkbox" id="ure" ${vex>1?'checked':''}>Exagerar el relieve ×3</label></div><div id="uas"></div><div id="uli"></div>
  <h3>Desde dónde mira</h3><div class="fila"><button data-ug>Mi ubicación</button><button data-um>Elegir en el mapa</button></div><label>Coordenadas (latitud, longitud)<input id="uxy" autocomplete="off"></label><div id="ump" class="map" hidden></div>
  <details><summary>Usar sin cobertura</summary><p>Cada zona que abre con conexión queda guardada en este dispositivo. Antes de una salida, abra aquí el lugar al que va. Cada zona ocupa unos 10 MB.</p><p id="uzo"></p><button data-ub>Borrar zonas guardadas</button></details>
  <p class="cr">Calculado con un modelo del terreno: no tiene en cuenta árboles, edificios ni bruma, y puede fallar con obstáculos muy cercanos. No sirve para orientarse en una emergencia. Relieve: Terrain Tiles (Mapzen, AWS; incluye SRTM, EU-DEM de Copernicus y otras fuentes). Cumbres: © colaboradores de OpenStreetMap, ODbL.</p></div>`);
  on=true;sensor=false;suave=null;ajuste=0;campo=innerWidth<600?45:65;zonas();mano();
  if(p)return situa(p.la,p.lo,p);const u=leer('cuaderno-cumbres-lugar',null);aqui(u);
}
async function aqui(u){
  const k=++n;$('#ui').innerHTML='<p>Buscando su ubicación…</p>';try{const c=await new Promise((r,x)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>r(p.coords),x,{enableHighAccuracy:true,timeout:12000,maximumAge:6e4}):x());if(k==n&&on)situa(c.latitude,c.longitude)}
  catch{if(k!=n||!on)return;if(u)situa(...u);else $('#ui').innerHTML='<p>No se ha podido obtener la ubicación. Elija un punto en el mapa o escriba las coordenadas.</p>'}
}
const zonas=()=>{const z=leer('cuaderno-cumbres-zonas',[]).length;$('#uzo').textContent=z?`${z} ${z==1?'zona guardada':'zonas guardadas'}.`:'Todavía no hay zonas guardadas.'};
function mano(){
  const c=$('#uc'),D=new Map;let ini=null,mov=0;
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);D.set(e.pointerId,[e.clientX,e.clientY]);mov=0;ini=null};
  c.onpointermove=e=>{if(!D.has(e.pointerId))return;const a=D.get(e.pointerId),b=[e.clientX,e.clientY];D.set(e.pointerId,b);const P=[...D.values()];if(P.length==2){const q=Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]);if(ini)campo=Math.max(8,Math.min(120,ini.c*ini.q/q));else ini={q,c:campo};mov=99;pide();return}
    const g=campo/c.clientWidth,dx=b[0]-a[0],dy=b[1]-a[1];mov+=Math.abs(dx)+Math.abs(dy);if(sensor){ajuste=ajuste-dx*g}else{mira.az=mod(mira.az-dx*g);mira.al=Math.max(-25,Math.min(70,mira.al+dy*g))}pide()};
  c.onpointerup=c.onpointercancel=e=>{D.delete(e.pointerId);if(mov<8&&e.type=='pointerup'){const r=c.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top,o=puestos.map(p=>({p:p.p,d:Math.min(Math.hypot(p.x-X,p.y-Y),Y<p.y?Math.abs(p.x+Math.max(0,(Math.min(p.y,128)-Y)*.6)-X)+4:99)})).sort((a,b)=>a.d-b.d)[0];if(o&&o.d<30)elige(o.p,false)}};
  c.onwheel=e=>{e.preventDefault();campo=Math.max(8,Math.min(120,campo*(e.deltaY>0?1.1:.9)));pide()};
}
function giro(e){if(!on||!sensor)return;const s=CIELO.orienta(e,suave);if(s){suave=s;pide()}}
addEventListener('deviceorientationabsolute',giro);addEventListener('deviceorientation',giro);addEventListener('resize',pide);
async function apunta(si){
  if(!si){if(suave){mira.az=mod(Math.atan2(suave.f[0],suave.f[1])/R+ajuste)}sensor=false;suave=null;$('#use').textContent='Apuntar con el móvil';$('#upo').textContent='';pide();return false}
  try{await DeviceOrientationEvent.requestPermission?.()}catch{} // si se deniega, no llegan lecturas y avisa la comprobación siguiente
  sensor=true;suave=null;ajuste=0;$('#use').textContent='Mover con el dedo';await new Promise(r=>setTimeout(r,1800));if(!on||!sensor)return false;if(!suave){sensor=false;$('#use').textContent='Apuntar con el móvil';$('#upo').textContent='No llega una orientación fiable: el dispositivo no tiene brújula o el navegador no permite usarla. Gire la vista con el dedo o el ratón.';return false}
  $('#upo').textContent='Si los nombres no caen sobre las cumbres, arrastre la vista a izquierda o derecha hasta que encajen: la brújula del móvil suele desviarse unos grados.';return true;
}
function apagaCam(){flujo?.getTracks().forEach(t=>t.stop());flujo=null;const v=$('#uv');if(v){v.srcObject=null;v.hidden=true}const b=$('#uca');if(b)b.textContent='Ver con la cámara';pide()}
async function camara(){
  if(flujo)return apagaCam();if(!navigator.mediaDevices?.getUserMedia){$('#upo').textContent='Este navegador no da acceso a la cámara.';return}
  let f;try{f=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false})}catch{$('#upo').textContent='No se ha podido abrir la cámara. Compruebe el permiso del navegador.';return}
  if(!on){f.getTracks().forEach(t=>t.stop());return}flujo=f;const v=$('#uv');v.srcObject=f;v.hidden=false;await v.play().catch(()=>{});$('#uca').textContent='Quitar la cámara';const c=$('#uc');campo=c.clientWidth<c.clientHeight?46:62;if(!sensor)await apunta(true);$('#upo').textContent+=' Con + y − ajuste el tamaño hasta que la línea amarilla siga el perfil.';pide();
}
function imagen(){ // vídeo (si lo hay) y dibujo en una sola imagen
  const c=$('#uc'),o=document.createElement('canvas');o.width=c.width;o.height=c.height;const x=o.getContext('2d'),v=$('#uv');if(flujo&&v.videoWidth){const s=Math.max(o.width/v.videoWidth,o.height/v.videoHeight),w=v.videoWidth*s,h=v.videoHeight*s;x.drawImage(v,(o.width-w)/2,(o.height-h)/2,w,h)}x.drawImage(c,0,0);
  const t='Relieve: Terrain Tiles (Mapzen, AWS). Cumbres: © OpenStreetMap',e=c.width/c.clientWidth;x.font=11*e+'px sans-serif';x.lineJoin='round';x.lineWidth=3*e;x.strokeStyle='#fffc';x.fillStyle='#17301f';x.strokeText(t,8*e,14*e);x.fillText(t,8*e,14*e);return new Promise(r=>o.toBlob(r,'image/jpeg',.9));
}
let tm;
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.cumbre){const p=D.cumbre.split(',').map(Number);document.querySelectorAll('dialog[open]').forEach(d=>d.close());return abre({la:p[0],lo:p[1]})}
  if(!on)return;
  if(D.uz){campo=Math.max(8,Math.min(120,campo*(D.uz>0?1.25:.8)));pide()}if(D.ul){elige(V[+D.ul]);$('#dcu').scrollTop=0}if('ux'in D){sel=null;resumen();pide()}
  if('uf'in D&&sel){DATOS.pon({id:'n-'+sel.id,g:'f',c:sel.c,n:'Cumbre. '+num(sel.h)+' m',o:'',rec:'',cur:'',nota:'',xy:sel.la.toFixed(5)+','+sel.lo.toFixed(5),alta:new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)});APP.pinta();elige(sel,false)}
  if('uv'in D&&sel){const p=sel;if(sensor)apunta(false);if(flujo)apagaCam();$('#dcu').scrollTop=0;situa(p.la,p.lo,{hacia:mod(p.az+180)})}
  if('ug'in D){aqui(null);$('#dcu').scrollTop=0}if('um'in D)eligeMapa();if(b.id=='use')apunta(!sensor);if(b.id=='uca')camara();
  if(b.id=='uim'){const u=URL.createObjectURL(await imagen()),a=document.createElement('a');a.href=u;a.download='horizonte.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(u),5e3)}
  if(b.id=='uan'&&pto){const f=await imagen(),p=pto,s=sel&&DATOS.una('n-'+sel.id)?'n-'+sel.id:'';$('#dcu').close();CAMPO.anota({ficha:s,lat:String(p[0]),lng:String(p[1]),foto:{f,cam:true}})}
  if('ub'in D){if(D.ub!='si'){D.ub='si';b.textContent='Confirmar: borrar zonas guardadas';return}if(self.caches)await caches.delete(CAJA);grabar('cuaderno-cumbres-zonas',[]);D.ub='';b.textContent='Borrar zonas guardadas';zonas()}
});
document.addEventListener('input',e=>{if(!on)return;const i=e.target;if(i.id=='ual'){alc=+i.value;$('#uda').textContent=alc+' km';pide()}if(i.id=='uso')pide();if(i.id=='ure'){vex=i.checked?3:1;encuadra();pide()}
  if(i.id=='ub'){const q=APP.norm(i.value.trim()),p=q.length>2&&V.find(p=>APP.norm(p.c)==q);if(p){elige(p);$('#dcu').scrollTop=0}}
  if(i.id=='usu'){sube=Math.round((i.value/100)**2*3000);$('#uds').textContent=num(sube)+' m';clearTimeout(tm);tm=setTimeout(async()=>{if(!M||!on)return;const k=++n;sel=null;await calcula(k);if(k!=n)return;await rotula(k);if(k==n){resumen();sol()}},350)}});
document.addEventListener('change',e=>{if(on&&e.target.id=='uxy'){const c=CAMPO.coord(e.target.value);if(c)situa(...c);else $('#ui').innerHTML='<p>Escriba dos números, por ejemplo 37.18, -3.59.</p>'}});
async function eligeMapa(){const e=$('#ump');if(mapa)return;e.hidden=false;try{const m=await CAMPO.creaMapa(e,pto||[37.4,-5.9],pto?11:7);if(!on||!e.isConnected){m.remove();return}mapa=m;m.on('click',v=>{const q=v.latlng.wrap();$('#dcu').scrollTop=0;situa(q.lat,q.lng)})}catch{e.hidden=true;$('#ui').innerHTML='<p>No se ha podido cargar el mapa. Escriba las coordenadas.</p>'}}
$('#dcu').addEventListener('close',()=>{on=false;n++;apagaCam();sensor=false;suave=null;if(mapa){mapa.remove();mapa=null}M=H=null;V=[]});
$('#bcum').onclick=()=>abre();
// Altitud del relieve mundial en una zona, para rutas.js cuando no hay un modelo oficial.
async function altos(la,lo,r){const m=await mosaico(la,lo,r<30000?12:r<120000?10:8,r,()=>{});if(m.mal>m.total*.3)throw Error('relieve');return(a,b)=>lee(m,mx(b),my(Math.sin(a*R)))}
return{abre,altos,_:{V:()=>V,H:()=>H,mira:()=>mira,suelo:()=>suelo,astros:()=>astros,giro,campo:c=>{campo=c;pide()}}};
})();
