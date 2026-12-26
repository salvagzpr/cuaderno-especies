// Conexión con la hoja privada. Sin enlace personal no hay datos: la página pública está vacía.
// Cada cambio se guarda primero en el dispositivo y después se envía: se puede anotar sin cobertura.
const DATOS=(()=>{
const G=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},P=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const lee=t=>{const m=String(t).match(/#enlace=(.+)$/);if(!m)return;let a;try{a=decodeURIComponent(m[1].trim()).split('|')}catch{return}
  if(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(a[0])&&/^\w{20,}$/.test(a[1]||''))return{u:a[0],k:a[1]}};
const n=lee(location.hash);if(n){P('cuaderno-enlace',n);history.replaceState(null,'',location.pathname+location.search)}
let E=G('cuaderno-enlace'),D=G('cuaderno-d',{}),cola=G('cuaderno-cola',{}),temp,enviando=false,avisa=()=>{};
const pide=async(op,x)=>{const r=await fetch(E.u,{method:'POST',body:JSON.stringify({k:E.k,op,...x})}).then(r=>r.json());if(!r.ok)throw Error(r.error);return r.r};
const estado=e=>avisa(e?(e.message=='clave'?'El enlace personal ya no es válido.':Object.keys(cola).length?'Cambios guardados en este dispositivo, pendientes de enviar a la hoja.':'Sin conexión con la hoja. Se muestran los últimos datos.'):'');
async function envia(){
  clearTimeout(temp);if(enviando||!E)return;enviando=true;let err;
  try{for(let l;(l=Object.keys(cola).slice(0,40)).length;){const c=l.map(id=>({id,d:cola[id]})),antes=c.map(x=>JSON.stringify(x.d));await pide('lote',{c});l.forEach((id,i)=>{if(JSON.stringify(cola[id])==antes[i])delete cola[id]});P('cuaderno-cola',cola)}}
  catch(e){err=e;temp=setTimeout(envia,30000)}
  enviando=false;estado(err)}
return{
  hay:()=>!!E,todas:()=>Object.values(D),una:id=>D[id],
  enlace:()=>E?location.origin+location.pathname+'#enlace='+encodeURIComponent(E.u+'|'+E.k):'',
  conecta(t){const n=lee(t);if(!n)return false;P('cuaderno-enlace',E=n);return true},
  al(f){avisa=f},
  pon(d){d={...d,id:String(d.id)};D[d.id]=d;cola[d.id]=d;const ok=P('cuaderno-cola',cola)&&P('cuaderno-d',D);clearTimeout(temp);temp=setTimeout(envia,900);return ok},
  quita(id){delete D[id];cola[id]=null;P('cuaderno-cola',cola);P('cuaderno-d',D);clearTimeout(temp);temp=setTimeout(envia,900)},
  async trae(){if(!E)return;try{const r=await pide('todo');D=Object.fromEntries(r.map(x=>[x.id,x]));for(const[i,d]of Object.entries(cola))if(d)D[i]=d;else delete D[i];P('cuaderno-d',D);await envia()}catch(e){estado(e)}},
  envia,pendientes:()=>Object.keys(cola).length}
})();
addEventListener('online',()=>DATOS.envia());
