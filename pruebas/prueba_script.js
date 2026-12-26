// Prueba del script de la hoja con una hoja de cálculo simulada: node pruebas/prueba_script.js
const fs=require('fs'),assert=require('assert');
class Hoja{constructor(n){this.n=n;this.d=[];this.mc=26;this.mr=1000}
 getLastRow(){for(let i=this.d.length;i--;)if((this.d[i]||[]).some(x=>x!==''&&x!==undefined))return i+1;return 0}getLastColumn(){return Math.max(0,...this.d.map(f=>{let k=(f||[]).length;while(k&&(f[k-1]===''||f[k-1]===undefined))k--;return k}))}
 getMaxRows(){return this.mr}getMaxColumns(){return this.mc}insertRowsAfter(a,n){this.mr+=n}insertColumnsAfter(a,n){this.mc+=n}deleteRow(i){this.d.splice(i-1,1)}setFrozenRows(){}copyTo(l){const h=new Hoja('x');h.d=this.d.map(f=>[...f]);l.h.push(h);return h}setName(n){this.n=n;return this}hideSheet(){this.oculta=1}
 getRange(r,c,R=1,C=1){const s=this;assert(r>0&&c>0&&R>0&&C>0&&r+R-1<=s.mr&&c+C-1<=s.mc,'rango '+[r,c,R,C]);const o={getValues:()=>Array.from({length:R},(_,i)=>Array.from({length:C},(_,j)=>s.d[r-1+i]?.[c-1+j]??'')),getDisplayValues:()=>o.getValues().map(f=>f.map(String)),setValues:v=>{assert(v.length==R&&v.every(f=>f.length==C));v.forEach((f,i)=>f.forEach((x,j)=>{assert(String(x).length<=50000);(s.d[r-1+i]??=[])[c-1+j]=x}));return o}};for(const k of['setNumberFormat','setFontWeight','setVerticalAlignment','setWrapStrategy'])o[k]=()=>o;return o}}
const L={h:[],getSheetByName:n=>L.h.find(h=>h.n==n)||null,insertSheet(n){const h=new Hoja(n);L.h.push(h);return h}},P={};
global.SpreadsheetApp={getActive:()=>L,flush(){},WrapStrategy:{CLIP:1}};global.PropertiesService={getScriptProperties:()=>({getProperty:k=>P[k]||null,setProperty:(k,v)=>P[k]=v})};
global.Utilities={getUuid:()=>'12345678-1234-1234-1234-123456789012',formatDate:()=>'2026-12-26 16.00'};global.LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})};global.ContentService={MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>JSON.parse(t)})};
const S=new Function(fs.readFileSync(__dirname+'/../script/Codigo.gs','utf8')+';return{preparar,doPost,COL}')();
// Hoja con el formato anterior, sin las columnas nuevas y con una columna añadida por el usuario.
const v=L.insertSheet('Especies'),ti=Object.values(S.COL).slice(0,15);v.d=[[...ti,'Mía'],['76764','h','Echium','Viborera',...Array(11).fill(''),'conservar']];
S.preparar();S.preparar();assert(L.h.filter(h=>h.oculta).length==1);assert.equal(v.d[0].length,18);assert.equal(v.d[1][15],'conservar');
const pide=(op,x)=>S.doPost({postData:{contents:JSON.stringify({k:P.CLAVE,op,...x})}});
assert.equal(S.doPost({postData:{contents:'{"k":"no","op":"todo"}'}}).error,'clave');
assert.equal(pide('todo').r[0].n,'Echium');
assert(pide('lote',{c:[{id:'76764',d:{id:'76764',g:'h',n:'Echium p.',xy:'37.1,-5.9'}}]}).ok);assert.equal(v.d[1][15],'conservar');
assert(pide('lote',{h:'observaciones',c:[{id:'o1',d:{id:'o1',lat:'37.1',lng:'-5.98',nota:'=1+1',fotos:'p1'}},{id:'mal id',d:{}}]}).ok);
let r=pide('completo').r;assert.equal(r.especies[0].xy,'37.1,-5.9');assert.deepEqual([r.observaciones.length,r.observaciones[0].lng,r.observaciones[0].nota],[1,'-5.98','=1+1']);
const b='A'.repeat(44999)+'+=/9'+'B'.repeat(150000);assert(pide('foto',{id:'p1',b}).ok);assert.equal(pide('foto',{id:'p1'}).r,b);assert(pide('foto',{id:'p1',b:'QUJD'}).ok);assert.equal(pide('foto',{id:'p1'}).r,'QUJD');
assert(!pide('foto',{id:'p2',b:'<script>'}).ok);assert(pide('foto',{id:'p1',b:''}).ok);assert.equal(pide('foto',{id:'p1'}).r,'');assert(!pide('lote',{h:'Fotos',c:[]}).ok);assert(!pide('lote',{h:'constructor',c:[]}).ok);
assert(pide('lote',{h:'observaciones',c:[{id:'o1',d:null}]}).ok);assert.equal(pide('completo').r.observaciones.length,0);console.log('script correcto');
