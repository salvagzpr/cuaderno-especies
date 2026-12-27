// Aspecto de Natureza: el corte del terreno, que filtra por grupos, y la ficha del día.
const DISENO=(()=>{
const $=s=>document.querySelector(s),ORDEN=['c','f','l','a','h','r','m'],W=400,H=24;
// Perfil superior de cada capa, distinto según lo que representa. Siempre sale igual.
const azar=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const PERFIL={
  f(r){let p='',x=0;while(x<W){x+=14+r()*22;p+=`L${x} ${r()*18}`;x+=6+r()*14;p+=`L${x} ${11+r()*9}`}return p}, // sierra
  l(r){let p='',x=0;while(x<W){const w=11+r()*15;p+=`a${w/2} ${5+r()*9} 0 0 1 ${w} 0`;x+=w}return p}, // copas
  a(){let p='';for(let x=0;x<=W;x+=8)p+=`L${x} ${13+7*Math.sin(x/47)+3*Math.sin(x/19)}`;return p}, // lomas
  h(r){let p='',x=0;while(x<W){const w=3+r()*4;p+=`L${x+w/2+r()*3-1.5} ${r()*17}L${x+w} 21`;x+=w}return p}, // hierba
  r(r){let p='',x=0;while(x<W){const y=6+r()*13;p+=`L${x} ${y}`;x+=16+r()*30;p+=`L${x} ${y+r()*3}`}return p}, // bloques
  m(r){let p='',x=0;while(x<W){const w=10+r()*18;p+=`L${x+w*.3} ${r()*13}L${x+w*.55} ${2+r()*9}L${x+w} 20`;x+=w}return p} // cristales
};
const borde=g=>PERFIL[g]?`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${H}V20${PERFIL[g](azar(g.charCodeAt()*991))}L${W} 20V${H}z"/></svg>`:'';
function corte(f,cu){
  const z=$('#filtros');if(!z.children.length)z.innerHTML=ORDEN.map(g=>`<button class="cap" data-f="${g}" data-g="${g}">${borde(g)}<span>${APP.G[g]}</span><b></b></button>`).join('');
  for(const b of z.children){const g=b.dataset.f;b.setAttribute('aria-pressed',f==g);b.lastChild.textContent=cu[g]||0}
}
// Cielo de la cabecera según la hora: posición orientativa del Sol o la Luna, no un cálculo astronómico.
function cielo(){
  const d=new Date,h=d.getHours()+d.getMinutes()/60,dia=h>=8&&h<19,crep=h>=6.5&&h<8||h>=19&&h<20.5,col=dia?'#1f63ad':crep?'#7a3f86':'#1a2158',t=dia?(h-8)/11:((h+24-20.5)%24)/10,x=12+76*Math.min(1,Math.max(0,t)),y=crep?82:84-18*Math.sin(Math.PI*Math.min(1,Math.max(0,t)));
  document.documentElement.style.setProperty('--sky',col);$('meta[name=theme-color]').content=col;const r=azar(77);
  $('#astro').innerHTML=(dia?'':Array.from({length:crep?14:46},()=>`<circle cx="${r()*100}%" cy="${r()*100}%" r="${.5+r()*1.3}" fill="#fff" opacity="${.4+r()*.6}"/>`).join(''))+`<circle cx="${x}%" cy="${y}%" r="${dia||crep?19:13}" fill="${dia?'#ffd34d':crep?'#ffab5e':'#f3f0df'}"/>`;
}
// Ficha del día: cambia a medianoche y recorre todo el cuaderno antes de repetir, si no cambia el número de fichas.
function dia(T){const L=T.filter(s=>s.id[0]!='n'&&(s.cur||s.rec)).map(s=>[[...s.id].reduce((a,c)=>(a*31+c.charCodeAt())%9973,7),s]).sort((a,b)=>a[0]-b[0]);return L.length?L[APP.hoy()%L.length][1]:null}
let ya='';
function pintaDia(s,u){
  const e=APP.esc,x=s.cur||s.rec,c=x.length>210?x.slice(0,210).replace(/\s\S*$/,'')+'…':x,h=`<button data-hoy="${e(s.id)}">${u?`<img src="${e(u.replace(/(inaturalist[^?]*)\/medium\./,'$1/large.'))}" alt="">`:''}<div><small>Ficha del día</small><h2>${e(s.c.split(',')[0])}</h2><p>${APP.esBio(s)?`<i>${e(s.n)}</i>`:e(s.n)}</p><p>${e(c)}</p></div></button>`;
  if(h!=ya){$('#dia').dataset.g=s.g;$('#dia').innerHTML=ya=h}
}
cielo();setInterval(cielo,6e5);
return{ORDEN,corte,dia,pintaDia};
})();
