// Conexión con la hoja privada. Sin enlace personal no hay datos: la página pública está vacía.
// Cada cambio se guarda primero en el dispositivo y después se envía: se puede anotar sin cobertura.
const DATOS=(()=>{
const G=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},P=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const lee=t=>{const m=String(t).match(/#enlace=(.+)$/);if(!m)return;let a;try{a=decodeURIComponent(m[1].trim()).split('|')}catch{return}
  if(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(a[0])&&/^\w{20,}$/.test(a[1]||''))return{u:a[0],k:a[1]}};
const n=lee(location.hash);if(n){P('cuaderno-enlace',n);history.replaceState(null,'',location.pathname+location.search)}
let E=G('cuaderno-enlace'),temp,enviando=false,avisa=()=>{},fotosPend=new Set;
const pide=async(op,x)=>{const r=await fetch(E.u,{method:'POST',body:JSON.stringify({k:E.k,op,...x})}).then(r=>r.json());if(!r.ok)throw Error(r.error);return r.r};
const luego=t=>{clearTimeout(temp);temp=setTimeout(envia,t)};
// Un almacén por pestaña de la hoja.
const almacen=(h,kd,kc)=>{let D=G(kd,{}),cola=G(kc,{});return{h,todas:()=>Object.values(D),una:id=>D[id],pend:()=>Object.keys(cola).length,
  pon(d){d={...d,id:String(d.id)};D[d.id]=d;cola[d.id]=d;const ok=P(kc,cola)&&P(kd,D);luego(900);return ok},
  quita(id){delete D[id];cola[id]=null;P(kc,cola);P(kd,D);luego(900)},
  recibe(r){D=Object.fromEntries(r.map(x=>[x.id,x]));for(const[i,d]of Object.entries(cola))if(d)D[i]=d;else delete D[i];P(kd,D)},
  async envia(){for(let l;(l=Object.keys(cola).slice(0,40)).length;){const c=l.map(id=>({id,d:cola[id]})),antes=c.map(x=>JSON.stringify(x.d));await pide('lote',{h,c});l.forEach((id,i)=>{if(JSON.stringify(cola[id])==antes[i])delete cola[id]});P(kc,cola)}}}};
const S=almacen('especies','cuaderno-d','cuaderno-cola'),O=almacen('observaciones','cuaderno-o','cuaderno-cola-o');
// Fotos propias en IndexedDB: {id,b (base64 JPEG),p (1 pendiente, 0 enviada, 2 por borrar)}
let bd;const abre=()=>bd??=new Promise((r,x)=>{const q=indexedDB.open('cuaderno-fotos',1);q.onupgradeneeded=()=>q.result.createObjectStore('f',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)});
const bdx=async(m,f)=>{const d=await abre();return new Promise((r,x)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>r(q.result);t.onerror=t.onabort=()=>x(t.error)})};
const pendientesF=abre().then(()=>bdx('readonly',s=>s.getAll())).then(l=>l.filter(x=>x.p).forEach(x=>fotosPend.add(x.id))).catch(()=>{});
const foto={
  async pon(id,b){await bdx('readwrite',s=>s.put({id,b,p:1}));fotosPend.add(id);luego(900)},
  async lee(id){const x=await bdx('readonly',s=>s.get(id)).catch(()=>null);if(x)return x.p==2?'':x.b;if(!E)return'';const b=await pide('foto',{id});if(b)bdx('readwrite',s=>s.put({id,b,p:0})).catch(()=>{});return b},
  async quita(id){await bdx('readwrite',s=>s.put({id,b:'',p:2}));fotosPend.add(id);luego(900)}};
async function enviaFotos(){await pendientesF;for(const id of [...fotosPend]){const x=await bdx('readonly',s=>s.get(id));if(x?.p==1){await pide('foto',{id,b:x.b});await bdx('readwrite',s=>s.put({...x,p:0}))}else if(x?.p==2){await pide('foto',{id,b:''});await bdx('readwrite',s=>s.delete(id))}fotosPend.delete(id)}}
// Las rutas comparten pestaña con las observaciones: se distinguen por el identificador «r-…».
const esR=o=>/^r-/.test(o.id),obs={...O,todas:()=>O.todas().filter(o=>!esR(o))};
const pend=()=>S.pend()+O.pend()+fotosPend.size;
const estado=e=>avisa(e?(e.message=='clave'?'El enlace personal ya no es válido.':pend()?'Cambios guardados en este dispositivo, pendientes de enviar a la hoja.':'Sin conexión con la hoja. Se muestran los últimos datos.'):'');
async function envia(){
  clearTimeout(temp);if(enviando||!E)return;enviando=true;let err;
  try{await S.envia();await O.envia();await enviaFotos()}catch(e){err=e;temp=setTimeout(envia,30000)}
  enviando=false;estado(err)}
return{
  hay:()=>!!E,todas:S.todas,una:S.una,pon:S.pon,quita:S.quita,obs,rutas:()=>O.todas().filter(esR),foto,
  enlace:()=>E?location.origin+location.pathname+'#enlace='+encodeURIComponent(E.u+'|'+E.k):'',
  conecta(t){const n=lee(t);if(!n)return false;P('cuaderno-enlace',E=n);return true},
  al(f){avisa=f},
  async trae(){if(!E)return;try{const r=await pide('completo');S.recibe(r.especies);O.recibe(r.observaciones);await envia()}catch(e){estado(e)}},
  envia,pendientes:pend}
})();
addEventListener('online',()=>DATOS.envia());
// Con la página ya abierta, el enlace personal solo cambia lo que va tras #: se recarga para recogerlo. Otra ventana sin conectar se recarga al conectarse una.
addEventListener('hashchange',()=>{if(location.hash.startsWith('#enlace='))location.reload()});
addEventListener('storage',e=>{if(e.key=='cuaderno-enlace'&&!e.oldValue&&e.newValue)location.reload()});
