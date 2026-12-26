// Mapa del cielo: posición real de estrellas, planetas y Luna para un lugar y una hora, con orientación por los sensores del móvil.
const CIELO=(()=>{
const $=s=>document.querySelector(s),R=Math.PI/180,esc=s=>APP.esc(s);
const N=ESTR.length/5,V=new Float32Array(N*3),IX={};for(let i=0;i<N;i++){const a=ESTR[i*5+1]*R,d=ESTR[i*5+2]*R;V[i*3]=Math.cos(d)*Math.cos(a);V[i*3+1]=Math.cos(d)*Math.sin(a);V[i*3+2]=Math.sin(d);IX[ESTR[i*5]]=i}
const vec=(a,d)=>[Math.cos(d*R)*Math.cos(a*R),Math.cos(d*R)*Math.sin(a*R),Math.sin(d*R)],norma=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],por=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const seg=L=>L.map(l=>{const r=[];for(let i=0;i<l.length;i+=2)r.push(vec(l[i],l[i+1]));return r});
const LV={};for(const k in LINS)LV['c-'+k]=seg(LINS[k]);for(const k in ASTE)LV['k-'+k]=seg(ASTE[k]);
const CC={};for(const k in LV){const p=LV[k].flat();CC[k]=norma([0,1,2].map(i=>p.reduce((s,v)=>s+v[i],0)))}
const PROF={Q2469:[10.68,41.27],Q13903:[83.82,-5.39],Q13423:[56.87,24.1],Q11312:[250.42,36.46],Q321:[266.4,-29]};
const PLA={Q405:'Moon',Q313:'Venus',Q111:'Mars',Q319:'Jupiter',Q193:'Saturn',Q308:'Mercury'},PN={Sun:'Sol',Moon:'Luna',Venus:'Venus',Mars:'Marte',Jupiter:'Júpiter',Saturn:'Saturno',Mercury:'Mercurio'};
const color=b=>b<0?'#b9ceff':b<3?'#e3ebff':b<7?'#fff':b<11?'#ffe9c4':'#ffc58f';
const nombre=id=>APP.CAT[id]?.c.split(',')[0]||(id[0]=='s'?NOMB[id.slice(2)]?.[0]:'')||id;

/* ---------- Dibujos para fichas y repaso ---------- */
const cache={};
function dibujo(id){
  if(cache[id])return cache[id];const t=id[0],h=+id.slice(2),clave=t=='s'?'c-'+NOMB[h]?.[2]:id;if(!LV[clave])return[];
  const f=CC[clave],r=norma(cruz(f,[0,0,1])),u=cruz(r,f),pr=v=>{const z=por(f,v);return z<.2?null:[por(r,v)/(1+z),por(u,v)/(1+z)]};
  const P=LV[clave].flat().map(pr).filter(Boolean),m=Math.max(.05,...P.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))))*1.22,k=200/m,X=p=>(200+p[0]*k).toFixed(1)+','+(200-p[1]*k).toFixed(1);
  let e='',et='';for(let i=0;i<N;i++){const p=pr([V[i*3],V[i*3+1],V[i*3+2]]);if(!p||Math.abs(p[0])>m||Math.abs(p[1])>m)continue;const g=ESTR[i*5+3]/10,[x,y]=X(p).split(','),q=Math.max(.9,6.2-g*1.05);e+=`<circle cx="${x}" cy="${y}" r="${q.toFixed(1)}" fill="${color(ESTR[i*5+4])}"/>`;const n=NOMB[ESTR[i*5]];if(n&&g<3.3&&('c-'+n[2]==clave||t=='k'))et+=`<text x="${+x+8}" y="${+y+5}">${n[0].split(',')[0]}</text>`}
  const l='<g stroke="#7fa6d8" stroke-width="1.6" fill="none">'+LV[clave].map(s=>'<polyline points="'+s.map(pr).filter(Boolean).map(X).join(' ')+'"/>').join('')+'</g>';
  let an='';if(t=='s'){const i=IX[h],p=X(pr([V[i*3],V[i*3+1],V[i*3+2]])).split(',');an=`<circle cx="${p[0]}" cy="${p[1]}" r="16" fill="none" stroke="#ffd84d" stroke-width="3"/>`}
  const s=x=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><rect width="400" height="400" fill="#0b1533"/>'+x+'</svg>'),a='Dibujo propio con datos de Hipparcos (d3-celestial)';
  return cache[id]=[{u:s(l+e+an+'<g fill="#dfe8ff" font-family="sans-serif" font-size="15">'+et+'</g>'),a,et:1},{u:s(l+e+an),a},...(t=='s'?[]:[{u:s(e),a:a+', sin líneas'}])];
}

/* ---------- Estado y cálculo ---------- */
let abierto=false,lug=null,fecha=0,A=null,rot=null,cuerpos=[],mira={az:180,al:35},base=null,campo=75,sensor=false,suave=null,sel=null,ruta=null,noche=false,ultimo='',dib=0,reloj;
const leer=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},grabar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const lib=()=>lib.p??=new Promise((r,x)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js';s.onload=()=>r(window.Astronomy);s.onerror=()=>{lib.p=null;x(Error('carga'))};document.head.append(s)});
const hv=(az,al)=>[Math.sin(az*R)*Math.cos(al*R),Math.cos(az*R)*Math.cos(al*R),Math.sin(al*R)]; // este, norte, arriba
const azal=v=>[(Math.atan2(v[0],v[1])/R+360)%360,Math.asin(Math.max(-1,Math.min(1,v[2])))/R];
const ahora=()=>new Date(Date.now()+fecha*6e4);
function calcula(){
  const t=ahora(),o=new A.Observer(lug[0],lug[1],0),m=A.Rotation_EQJ_HOR(A.MakeTime(t),o).rot;
  const f=v=>{const x=m[0][0]*v[0]+m[1][0]*v[1]+m[2][0]*v[2],y=m[0][1]*v[0]+m[1][1]*v[1]+m[2][1]*v[2],z=m[0][2]*v[0]+m[1][2]*v[1]+m[2][2]*v[2];return[-y,x,z]};rot=f;
  cuerpos=['Sun','Moon','Venus','Mars','Jupiter','Saturn','Mercury'].map(b=>{const e=A.Equator(b,t,o,true,true),h=A.Horizon(t,o,e.ra,e.dec,'normal');return{b,v:hv(h.azimuth,h.altitude),al:h.altitude,az:h.azimuth}});
}
const donde=id=>{if(PLA[id])return cuerpos.find(c=>c.b==PLA[id])?.v;if(PROF[id])return rot(vec(...PROF[id]));if(CC[id])return rot(CC[id]);const i=IX[id.slice(2)];return i===undefined?null:rot([V[i*3],V[i*3+1],V[i*3+2]])};
const rumbo=az=>['norte','nordeste','este','sudeste','sur','sudoeste','oeste','noroeste'][Math.round(az/45)%8];
const situa=id=>{const v=donde(id);if(!v)return'';const[az,al]=azal(v);return al<0?'Ahora está bajo el horizonte.':`Mire al ${rumbo(az)}, a ${Math.round(al)}° de altura${al>70?', casi en el cenit':al<12?', muy bajo':''}.`};

/* ---------- Dibujo ---------- */
function ejes(){if(sensor&&suave)return suave;const f=hv(mira.az,mira.al),r=[Math.cos(mira.az*R),-Math.sin(mira.az*R),0];return{f,r,u:cruz(r,f)}}
function pinta(){
  dib=0;const c=$('#cv');if(!abierto||!c||!rot)return;const W=c.clientWidth,H=c.clientHeight,d=Math.min(devicePixelRatio||1,2);if(c.width!=W*d||c.height!=H*d){c.width=W*d;c.height=H*d}
  const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);const E=base=ejes(),K=Math.min(W,H)/2/Math.tan(campo/4*R),P=v=>{const z=por(E.f,v);return z<-.35?null:[W/2+por(E.r,v)*K/(1+z),H/2-por(E.u,v)*K/(1+z)]},dentro=(p,m=20)=>p&&p[0]>-m&&p[0]<W+m&&p[1]>-m&&p[1]<H+m;
  const C=noche?{f:'#0a0000',l:'#5a1010',t:'#e04a3a',h:'#8a1c12',s:'#ff7a66'}:{f:'#070d22',l:'#44639a',t:'#cfdcf7',h:'#3f8f5e',s:''};x.fillStyle=C.f;x.fillRect(0,0,W,H);
  const linea=(L,co,w)=>{x.strokeStyle=co;x.lineWidth=w;x.beginPath();for(const s of L){let a=null;for(const v of s){const p=P(rot(v));if(p&&a&&Math.hypot(p[0]-a[0],p[1]-a[1])<W*2){x.moveTo(...a);x.lineTo(...p)}a=p}}x.stroke()};
  for(const k in LV)if(k[0]=='c')linea(LV[k],C.l,1);if(sel&&LV[sel])linea(LV[sel],'#ffd84d',2.5);
  const lim=campo>60?4.8:5.5,z=Math.sqrt(75/campo);
  for(let i=0;i<N;i++){const g=ESTR[i*5+3]/10;if(g>lim)continue;const v=rot([V[i*3],V[i*3+1],V[i*3+2]]),p=P(v);if(!dentro(p,4))continue;x.globalAlpha=v[2]<0?.25:1;x.fillStyle=C.s||color(ESTR[i*5+4]);x.beginPath();x.arc(p[0],p[1],Math.max(.7,(3.9-g*.62)*z),0,7);x.fill();const n=NOMB[ESTR[i*5]];if(n&&g<(campo>60?1.7:2.8)){x.fillStyle=C.t;x.font='13px "Alegreya Sans",sans-serif';x.fillText(n[0].split(',')[0],p[0]+7,p[1]+4)}}
  x.globalAlpha=1;x.textAlign='center';x.font='italic 15px Alegreya,serif';
  for(const k of CONS){const v=rot(CC['c-'+k[0]]||vec(k[4],k[5])),p=P(v);if(!dentro(p,0))continue;x.globalAlpha=v[2]<0?.25:.8;x.fillStyle=noche?C.t:'#8fb2ea';x.fillText(k[1].split(',')[0],p[0],p[1])}
  x.globalAlpha=1;for(const id in PROF){if(id=='Q321')continue;const p=P(donde(id));if(!dentro(p,0))continue;x.strokeStyle=noche?C.t:'#d59cff';x.strokeRect(p[0]-4,p[1]-4,8,8);if(campo<62){x.fillStyle=x.strokeStyle;x.font='13px "Alegreya Sans",sans-serif';x.fillText(nombre(id),p[0],p[1]+19)}}
  for(const b of cuerpos){const p=P(b.v);if(!dentro(p,10))continue;x.fillStyle=noche?C.s:b.b=='Sun'?'#ffd23e':b.b=='Moon'?'#f3f1e4':b.b=='Mars'?'#ff9a6b':'#ffe9a8';x.beginPath();x.arc(p[0],p[1],b.b=='Sun'||b.b=='Moon'?10:5.5,0,7);x.fill();x.font='700 14px "Alegreya Sans",sans-serif';x.fillText(PN[b.b],p[0],p[1]-13)}
  // Horizonte y puntos cardinales
  x.strokeStyle=C.h;x.lineWidth=2;x.beginPath();let a=null;for(let g=0;g<=360;g+=3){const p=P(hv(g,0));if(p&&a&&Math.hypot(p[0]-a[0],p[1]-a[1])<W){x.moveTo(...a);x.lineTo(...p)}a=p}x.stroke();
  x.fillStyle=noche?C.t:'#8fe0ae';x.font='700 17px "Alegreya Sans",sans-serif';['N','NE','E','SE','S','SO','O','NO'].forEach((t,i)=>{const p=P(hv(i*45,0));if(dentro(p,0))x.fillText(t,p[0],p[1]+20)});
  if(sel){const v=donde(sel),p=v&&P(v);if(dentro(p,-14)){if(!LV[sel]){x.strokeStyle='#ffd84d';x.lineWidth=2.5;x.beginPath();x.arc(p[0],p[1],15,0,7);x.stroke()}}else if(v){const q=Math.atan2(-por(E.u,v),por(E.r,v)),l=Math.min(W,H)/2-34;x.save();x.translate(W/2+Math.cos(q)*l,H/2+Math.sin(q)*l);x.rotate(q);x.fillStyle='#ffd84d';x.beginPath();x.moveTo(20,0);x.lineTo(-9,-13);x.lineTo(-9,13);x.fill();x.restore()}}
  x.strokeStyle=noche?C.t:'#ffffff99';x.lineWidth=1.2;x.beginPath();x.arc(W/2,H/2,13,0,7);x.moveTo(W/2-20,H/2);x.lineTo(W/2-13,H/2);x.moveTo(W/2+13,H/2);x.lineTo(W/2+20,H/2);x.stroke();x.textAlign='start';centro();
}
const pide=()=>{if(!dib)dib=requestAnimationFrame(pinta)};
// Qué hay cerca de una dirección: planetas y objetos primero, luego estrellas con nombre y, si no, la constelación.
function cerca(v,g){
  let m=Math.cos(g*R),r=null;for(const b of cuerpos){const c=por(b.v,v);if(c>m&&b.b!='Sun'){m=c;r=Object.keys(PLA).find(k=>PLA[k]==b.b)}}if(r)return r;
  for(const id in PROF){if(id=='Q321')continue;const c=por(donde(id),v);if(c>m){m=c;r=id}}
  let me=2;for(const h in NOMB){const i=IX[h];if(i===undefined)continue;const c=por(rot([V[i*3],V[i*3+1],V[i*3+2]]),v);if(c>m){m=c;r='s-'+h}}return r;
}
const constel=v=>{let m=-2,r='';for(const k in LV){if(k[0]!='c')continue;for(const s of LV[k])for(const q of s){const c=por(rot(q),v);if(c>m){m=c;r=k}}}return m>Math.cos(14*R)?r:''};
function centro(){
  if(sel||!base)return;const e=cerca(base.f,3.5),c=constel(base.f),k=e+'|'+c;if(k==ultimo)return;ultimo=k;const[az,al]=azal(base.f);
  $('#ci').innerHTML=(e||c?`<strong>En el centro: ${[e&&nombre(e),c&&nombre(c)].filter(Boolean).map(esc).join(', en ')}</strong><div class="fila">${[e,c].filter(Boolean).map(i=>`<button data-csel="${esc(i)}">${esc(nombre(i))}</button>`).join('')}</div>`:`<strong>Mira al ${rumbo(az)}, a ${Math.round(al)}°</strong><p>Lleve algo al centro o tóquelo para saber qué es.</p>`);
}
function elige(id,va=true){
  sel=id;ultimo='';if(va&&!sensor){const v=donde(id);if(v){const[az,al]=azal(v);mira={az,al:Math.max(-10,Math.min(88,al))}}}
  const x=APP.CAT[id],p=ruta?RUTAS[ruta.k][1][ruta.i]:null,n=ruta?RUTAS[ruta.k][1].length:0;
  $('#ci').innerHTML=(ruta?`<p><strong>${ruta.i+1} de ${n}.</strong> ${esc(p[1])}</p>`:'')+`<strong style="font-size:20px">${esc(nombre(id))}</strong><p>${esc(situa(id))}${!ruta&&x?.rec?' '+esc(x.rec):''}</p><div class="fila">${ruta?`<button data-cr="-1" ${ruta.i?'':'disabled'}>Anterior</button><button class="pri" data-cr="1">${ruta.i<n-1?'Siguiente':'Terminar'}</button>`:''}<button data-cfi="${esc(id)}">${DATOS.una(id)?'Ver mi ficha':'Añadir al cuaderno'}</button>${ruta?'':'<button data-cno>Soltar</button>'}</div>`;pide();
}
/* ---------- Pantalla ---------- */
async function abre(id){
  const d=$('#dcl');APP.abre(d,`<div class="cab"><strong>Mapa del cielo</strong><button data-x>Cerrar</button></div><div id="cz"><canvas id="cv" aria-label="Mapa del cielo. Arrastre para moverlo."></canvas><div id="cq"><button data-cz="-1" aria-label="Acercar">+</button><button data-cz="1" aria-label="Alejar">−</button></div></div><div id="ci" role="status"><p>Preparando el cielo…</p></div><div class="cu" style="padding-top:6px"><div class="fila"><button class="pri" id="cse">Apuntar con el móvil</button><button id="cno" aria-pressed="false">Luz roja</button><button data-chy>Qué se ve ahora</button></div><label>Buscar en el cielo<input id="cb" list="clb" autocomplete="off" placeholder="Vega, Orión, Júpiter…"><datalist id="clb"></datalist></label><label>Recorrido guiado<select id="cru"><option value="">Ninguno</option>${Object.entries(RUTAS).map(([k,r])=>`<option value="${k}">${esc(r[0])}${k==['invierno','invierno','primavera','primavera','primavera','verano','verano','verano','otono','otono','otono','invierno'][new Date().getMonth()]?' (época actual)':''}</option>`).join('')}</select></label><label>Hora: <output id="cho"></output><input type="range" id="chr" min="-720" max="720" step="10" value="0"></label><p id="cdi"></p><p class="cr" id="clu"></p><div id="chl"></div><p class="cr">También puede abrir <a href="https://play.google.com/store/apps/details?id=com.google.android.stardroid" target="_blank" rel="noopener">Sky Map</a> o <a href="https://stellarium-web.org/" target="_blank" rel="noopener">Stellarium Web</a>. No mire nunca al Sol con prismáticos o telescopio.</p></div>`);
  abierto=true;sel=null;ruta=null;fecha=0;sensor=false;suave=null;ultimo='';campo=75;d.classList.toggle('roja',noche);
  $('#clb').innerHTML=CATALOGO.filter(x=>x.g=='c').map(x=>`<option value="${esc(x.c.split(',')[0])}">`).join('');
  lug=leer('cuaderno-cielo-lugar',null)||[37.39,-5.99];mano();
  try{A=await lib()}catch{$('#ci').innerHTML='<p>No se ha podido cargar el cálculo del cielo. Compruebe la conexión y vuelva a abrirlo.</p>';return}
  if(!abierto)return;calcula();
  // De día se adelanta el mapa hasta que sea noche cerrada.
  const sol=()=>cuerpos[0].al;let dia=false;if(sol()>-6){dia=true;while(fecha<720&&sol()>-13){fecha+=10;calcula()}$('#chr').value=fecha}
  hora();if(dia)$('#cdi').textContent='Ahora es de día: se muestra el cielo de esta noche. Mueva la hora para cambiarlo.';if(id)elige(id);else pide();situo(false);clearInterval(reloj);reloj=setInterval(()=>{if(abierto&&A){calcula();pide()}},20000);
}
function situo(){
  const p=$('#clu');p.textContent='Buscando su ubicación…';if(!navigator.geolocation){p.textContent='Cielo calculado para Sevilla.';return}
  navigator.geolocation.getCurrentPosition(g=>{if(!abierto)return;lug=[+g.coords.latitude.toFixed(2),+g.coords.longitude.toFixed(2)];grabar('cuaderno-cielo-lugar',lug);calcula();if(sel)elige(sel);else pide();$('#clu').textContent=`Cielo calculado para su ubicación (${lug.map(x=>x.toFixed(2)).join(', ')}).`},()=>{if($('#clu'))$('#clu').textContent=(leer('cuaderno-cielo-lugar',null)?'Sin ubicación: se usa la última ('+lug.join(', ')+').':'Sin ubicación: cielo calculado para Sevilla.')},{timeout:12000,maximumAge:36e5});
}
const hora=()=>{$('#cho').textContent=ahora().toLocaleString('es',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+(fecha?'':' (ahora)')};
function mano(){
  const c=$('#cv'),D=new Map;let ini=null,mov=0;
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);D.set(e.pointerId,[e.clientX,e.clientY]);mov=0;ini=null};
  c.onpointermove=e=>{if(!D.has(e.pointerId))return;const a=D.get(e.pointerId),b=[e.clientX,e.clientY];D.set(e.pointerId,b);const P=[...D.values()];
    if(P.length==2){const q=Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]);if(ini)campo=Math.max(12,Math.min(120,ini.c*ini.q/q));else ini={q,c:campo};mov=99;pide();return}
    const dx=b[0]-a[0],dy=b[1]-a[1];mov+=Math.abs(dx)+Math.abs(dy);if(sensor)return;const g=campo/Math.min(c.clientWidth,c.clientHeight);mira.az=(mira.az-dx*g/Math.max(.25,Math.cos(mira.al*R))+720)%360;mira.al=Math.max(-20,Math.min(90,mira.al+dy*g));pide()};
  c.onpointerup=c.onpointercancel=e=>{D.delete(e.pointerId);if(mov<8&&e.type=='pointerup'&&rot&&base){const r=c.getBoundingClientRect(),K=Math.min(r.width,r.height)/2/Math.tan(campo/4*R),x=(e.clientX-r.left-r.width/2)/K,y=(r.height/2-e.clientY+r.top)/K,q=x*x+y*y,z=(1-q)/(1+q),v=norma([0,1,2].map(i=>base.f[i]*z+(base.r[i]*x+base.u[i]*y)*(1+z))),id=cerca(v,campo/22)||constel(v);if(id){ruta=null;$('#cru').value='';elige(id,false)}}};
  c.onwheel=e=>{e.preventDefault();campo=Math.max(12,Math.min(120,campo*(e.deltaY>0?1.1:.9)));pide()};
}
let evento='';
// Orientación del aparato en ejes este, norte, arriba: f hacia donde mira la cámara trasera, r derecha y u arriba de la pantalla. La comparte cumbres.js.
function orienta(e,s){
  if(e.alpha==null)return null;if(e.type=='deviceorientation'&&!e.absolute&&e.webkitCompassHeading==null)return null;
  const al=(e.webkitCompassHeading!=null?360-e.webkitCompassHeading:e.alpha)*R,b=e.beta*R,g=e.gamma*R,ca=Math.cos(al),sa=Math.sin(al),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
  const M=[[ca*cg-sa*sb*sg,-sa*cb,ca*sg+sa*sb*cg],[sa*cg+ca*sb*sg,ca*cb,sa*sg-ca*sb*cg],[-cb*sg,sb,cb*cg]],X=M.map(f=>f[0]),Y=M.map(f=>f[1]),Z=M.map(f=>-f[2]),o=(screen.orientation?.angle||0)*R,co=Math.cos(o),so=Math.sin(o);
  // Al girar la pantalla, «derecha» y «arriba» cambian respecto al aparato.
  const nr=X.map((v,i)=>v*co-Y[i]*so),nu=X.map((v,i)=>v*so+Y[i]*co);if(!s)return{f:Z,r:nr,u:nu};
  const k=.18,f=norma(s.f.map((v,i)=>v+(Z[i]-v)*k)),t=s.r.map((v,i)=>v+(nr[i]-v)*k),q=por(t,f),r=norma(t.map((v,i)=>v-q*f[i]));return{f,r,u:cruz(r,f)};
}
function giro(e){
  if(!abierto)return;const s=orienta(e,suave);if(!s)return;suave=s;
  if(!evento){evento=e.type;const p=$('#clu');if(p)p.textContent+=' Si el mapa no coincide, dibuje un ocho en el aire con el móvil para calibrar la brújula y aléjelo de metales.'}pide();
}
async function apunta(){
  const b=$('#cse');if(sensor){const[az,al]=azal(base.f);mira={az,al};sensor=false;suave=null;b.textContent='Apuntar con el móvil';pide();return}
  try{if(typeof DeviceOrientationEvent!='undefined'&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!='granted')throw 0}catch{$('#clu').textContent='No se ha permitido el uso de los sensores.';return}
  sensor=true;suave=null;evento='';b.textContent='Mover con el dedo';setTimeout(()=>{if(abierto&&sensor&&!suave){sensor=false;b.textContent='Apuntar con el móvil';$('#clu').textContent='Este dispositivo no da una orientación fiable. Mueva el mapa con el dedo o el ratón.'}},2500);
}
addEventListener('deviceorientationabsolute',giro);addEventListener('deviceorientation',giro);addEventListener('resize',pide);
function visibles(){
  const sol=cuerpos.find(c=>c.b=='Sun').al,al=id=>azal(donde(id))[1],L=CATALOGO.filter(x=>x.g=='c'&&x.id!='Q321'&&!/^k/.test(x.id)).map(x=>({x,a:al(x.id)})).filter(o=>o.a>10).sort((a,b)=>b.a-a.a),f=(t,l)=>l.length?`<h3 style="margin-top:14px">${t}</h3><div class="op">${l.map(o=>`<button data-csel="${esc(o.x.id)}">${esc(nombre(o.x.id))}</button>`).join('')}</div>`:'';
  const lu=A.Illumination('Moon',ahora()).phase_fraction;
  $('#chl').innerHTML=(sol>-6?`<p>${sol>0?'El Sol está fuera':'Aún hay claridad'}: adelante la hora para ver el cielo de la noche.</p>`:'')+f('Luna y planetas',L.filter(o=>PLA[o.x.id]))+`<p class="cr">Luna iluminada al ${Math.round(lu*100)} %.</p>`+f('Constelaciones',L.filter(o=>o.x.id[0]=='c'&&o.x.rec))+f('Estrellas',L.filter(o=>o.x.id[0]=='s'))+f('Otros objetos',L.filter(o=>PROF[o.x.id]));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.cielo!==undefined){document.querySelectorAll('dialog[open]').forEach(d=>d.close());abre(D.cielo)}
  if(!abierto)return;
  if(D.csel){ruta=null;$('#cru').value='';elige(D.csel);$('#dcl').scrollTop=0}if('cno'in D){sel=null;ultimo='';pide()}
  if(D.cz){campo=Math.max(12,Math.min(120,campo*(D.cz>0?1.3:.77)));pide()}
  if(D.cr){const n=ruta.i+ +D.cr;if(n>=RUTAS[ruta.k][1].length){ruta=null;$('#cru').value='';sel=null;ultimo='';pide()}else{ruta.i=n;elige(RUTAS[ruta.k][1][n][0])}}
  if(D.cfi){const id=D.cfi;$('#dcl').close();if(DATOS.una(id))APP.ficha(id);else if(APP.CAT[id])CAMPO.ver(id);else CAMPO.estrella(id)}
  if('chy'in D&&A)visibles();if(b.id=='cse')apunta();if(b.id=='cno'){noche=!noche;b.setAttribute('aria-pressed',noche);$('#dcl').classList.toggle('roja',noche);pide()}
});
document.addEventListener('input',e=>{if(!abierto||!A)return;if(e.target.id=='chr'){fecha=+e.target.value;calcula();hora();if(sel)elige(sel,false);pide()}
  if(e.target.id=='cb'){const q=APP.norm(e.target.value.trim());if(q.length<3)return;const x=CATALOGO.find(x=>x.g=='c'&&APP.norm(x.c).split(', ').includes(q));let id=x?.id;if(!id){const h=Object.keys(NOMB).find(h=>APP.norm(NOMB[h][0])==q);if(h&&IX[h]!==undefined)id='s-'+h}if(id){ruta=null;$('#cru').value='';elige(id)}}
  if(e.target.id=='cru'){const k=e.target.value;if(k){ruta={k,i:0};elige(RUTAS[k][1][0][0])}else{ruta=null;sel=null;ultimo='';pide()}$('#dcl').scrollTop=0}});
$('#dcl').addEventListener('close',()=>{abierto=false;sensor=false;clearInterval(reloj)});
$('#bcie').onclick=()=>abre();
return{dibujo,abre,lib,orienta,_:{giro,ejes:()=>suave,azal,donde:i=>azal(donde(i)),nombre,calcula:async(l,d)=>{A=await lib();lug=l;fecha=(d-Date.now())/6e4;calcula()}}};
})();
