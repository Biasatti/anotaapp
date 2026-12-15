'use strict';
const $ = id=>document.getElementById(id);
const {parse,amount,categories,methods,normalizeCard}=GastosParser;
const ledgerKey='anota.ledger.v1';
const skinKey='anota.skin.v1';
const cardKey='anota.cards.v1';
const peso=new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:0,maximumFractionDigits:2});
const format=n=>peso.format(n/100);
const dec=new Intl.NumberFormat('es-AR',{maximumFractionDigits:2});
const dateFmt=new Intl.DateTimeFormat('es-AR',{day:'numeric',month:'short'});
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const uid=()=>globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+Math.random().toString(36).slice(2);
const countText=n=>n===1?'1 movimiento':n+' movimientos';
const total=rows=>rows.reduce((sum,r)=>sum+r.cents,0);
const kindOf=r=>r.kind==='cardPayment'?'cardPayment':'expense';
const isPayment=r=>kindOf(r)==='cardPayment';
const expenseTotal=rows=>total(rows.filter(r=>!isPayment(r)));
const cleanRecord=({id,concept,cents,category,date,created,kind,method,account,card})=>({
 id,concept,cents,category,date,created,kind:kind??'expense',method:method??'',account:account??'',card:card??''
});
const palettes=[
 ['#f36851','#a83173','#30135b','#ffb77e'], ['#b3d830','#2d865a','#142f41','#ecf68f'],
 ['#584dff','#7b38a3','#36134f','#b09fff'], ['#ff8a39','#b4314b','#43234f','#ffde7c'],
 ['#18a5c2','#3f56ae','#2c184a','#b0fff1'], ['#ed5fa5','#6c3ab5','#23134d','#ffafbc'],
 ['#cb5842','#6f235e','#272044','#ffc98e'], ['#36a4a0','#3a7256','#202e62','#94efa4'],
 ['#ec495c','#673cbb','#19265b','#ffb575'], ['#b58ee3','#5d56a5','#182548','#fef0bb']
];
let lastSkin=-1, lastHidden=0;
function palette(){
 try {if(lastSkin<0)lastSkin=Number(localStorage.getItem(skinKey)??-1);}catch{}
 const choices=palettes.map((_,i)=>i).filter(i=>i!==lastSkin);
 const sel=choices[Math.floor(Math.random()*choices.length)], colors=palettes[sel];
 for(let i=0;i<4;i++)document.documentElement.style.setProperty('--'+'abcd'[i],colors[i]);
 document.documentElement.style.setProperty('--angle',(95+Math.floor(Math.random()*100))+'deg');
 document.documentElement.style.setProperty('--turn',(-47+Math.floor(Math.random()*93))+'deg');
 lastSkin=sel;try{localStorage.setItem(skinKey,String(sel));}catch{}
}
palette();
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)lastHidden=Date.now();
 else if(lastHidden && Date.now()-lastHidden>900 && !document.querySelector('dialog[open]') && !session)palette();
});
window.addEventListener('pageshow', e=>{if(e.persisted)palette();});
let expenses=[],storageProblem=false,readBlocked=false,profiles=[];
const cardTypes=['credit','debit','prepaid'];
const cardMethods=new Set([...cardTypes,'card']);
const profileNamesMatch=(a,b)=>normalizeCard(a)===normalizeCard(b);
const validName=n=>typeof n==='string'&&n===n.trim()&&n.length<=48&&/[\p{L}]/u.test(n)&&normalizeCard(n).length>=2&&
 n.replace(/\D/g,'').length<12&&!/[\r\n\t]/.test(n);
const validProfile=c=>!!c&&validName(c.name)&&cardTypes.includes(c.type);
let cardsReadBlocked=false;
try{
 const saved=JSON.parse(localStorage.getItem(cardKey)??'[]');
 if(!Array.isArray(saved)||saved.length>40||saved.some(c=>!validProfile(c)))throw new Error();
 profiles=saved;
}catch{cardsReadBlocked=true;}
function persistProfiles(next){
 if(cardsReadBlocked)return false;
 try{localStorage.setItem(cardKey,JSON.stringify(next));profiles=next;return true;}catch{return false;}
}

try{
 const raw=localStorage.getItem(ledgerKey);
 if(raw){
   const saved=JSON.parse(raw);
   if(!Array.isArray(saved)||saved.some(x=>!valid(x)))throw new Error('Invalid stored data');
   expenses=saved.map(cleanRecord);
 }
}catch{storageProblem=true;readBlocked=true;}
function valid(r){
 return r && typeof r.id==='string' && r.id.length>0 && r.id.length<100 && typeof r.concept==='string' &&
 r.concept.trim().length>0 && r.concept.length<=100 && Number.isSafeInteger(r.cents) && r.cents>0 &&
 r.cents<=999999999999 && categories.includes(r.category) && typeof r.date==='string' &&
 /^\d{4}-\d{2}-\d{2}$/.test(r.date) && !isNaN(new Date(r.date+'T12:00:00').getTime()) &&
 Number.isFinite(r.created) && (r.kind===undefined||r.kind==='expense'||r.kind==='cardPayment') &&
 (r.method===undefined||r.method===''||Object.hasOwn(methods,r.method)) &&
 (r.account===undefined||(typeof r.account==='string' && r.account.length<=64)) && (r.card===undefined||r.card===''||validName(r.card));
}
function persist(next){
 try{
   if(readBlocked)throw new Error('Unreadable storage');
   localStorage.setItem(ledgerKey,JSON.stringify(next));
   storageProblem=false;
 }catch{
   storageProblem=true;
   return false;
 }
 expenses=next;
 render();
 return true;
}
let toastTimer;
function toast(msg){const box=$('toast');box.textContent=msg;box.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{box.hidden=true;},3100);}
function addOptions(select, first){
 if(first)select.add(new Option('Todas',''));
 categories.forEach(c=>select.add(new Option(c,c)));
}
function open(id){const el=$(id);if(!el.open)el.showModal();return el;}
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(p=>{
 p.addEventListener('click',e=>{if(e.target===p)p.close();});
 p.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('panel-open');});
 p.addEventListener('focusin',()=>document.body.classList.add('panel-open'));
});
function makeFields(data, target){
 const frag=$('fieldsTemplate').content.cloneNode(true);
 const c=frag.querySelector('[name=concept]'), a=frag.querySelector('[name=amount]'), k=frag.querySelector('[name=category]');
 const kind=frag.querySelector('[name=kind]'), method=frag.querySelector('[name=method]'), account=frag.querySelector('[name=account]');
 const card=frag.querySelector('[name=card]'), cardLabel=frag.querySelector('[data-card-label]');
 const date=frag.querySelector('[name=date]'), reviewed=frag.querySelector('[name=reviewed]'), reviewBox=frag.querySelector('[data-review-box]');
 date.value=data?.date??day();date.max=day();
 if(data?.uncertain){
   reviewBox.hidden=false;
   frag.querySelector('[data-review-message]').textContent=data.review || 'Revisá lo que entendí antes de guardar.';
   reviewed.required=true;
 }
 fillCardSelect(card,data?.card??'');
 const conceptLabel=frag.querySelector('[data-concept-label]'), accountLabel=frag.querySelector('[data-account-label]');
 const categoryLabel=frag.querySelector('[data-category]'), paymentNote=frag.querySelector('[data-payment-note]');
 kind.value=kindOf(data??{});Object.entries(methods).forEach(([v,t])=>method.add(new Option(t,v)));
 method.value=data?.method??'';account.value=data?.account??'';
 function syncKind(){
   const paying=kind.value==='cardPayment';
   conceptLabel.textContent=paying?'Tarjeta que pagaste':'Concepto';
   c.placeholder=paying?'Ej.: Visa':'Ej.: Verdulería';
   accountLabel.textContent=paying?'Cuenta de origen (opcional)':'Cuenta o tarjeta (opcional)';
   account.placeholder=paying?'Ej.: Santander':'Ej.: Santander, Visa';
   categoryLabel.hidden=paying;k.disabled=paying;paymentNote.hidden=!paying;
   cardLabel.hidden=!card.value&&!profiles.length;
   cardLabel.firstChild.textContent=paying?'Tarjeta pagada (guardada)':'Tarjeta guardada';
 }
 kind.onchange=syncKind;syncKind();
 card.onchange=()=>{
   const chosen=profiles.find(x=>x.name===card.value);
   if(kind.value==='expense'&&chosen)method.value=chosen.type;
   if(kind.value==='cardPayment'&&card.value)c.value=card.value;
   c.setCustomValidity('');syncKind();
 };
 method.onchange=()=>{
   if(kind.value==='expense'&&!cardMethods.has(method.value))card.value='';
   syncKind();
 };

 addOptions(k);c.value=data?.concept??'';a.value=data?.cents?dec.format(data.cents/100):'';k.value=data?.category??'Otros';
 c.onchange=()=>{if(kind.value==='expense'&&k.value==='Otros')k.value=GastosParser.category(c.value);};
 a.oninput=()=>a.setCustomValidity('');
 c.oninput=()=>c.setCustomValidity('');
 target.append(frag);
}
function addDraft(data){
 const box=document.createElement('div');box.className='draft';makeFields(data,box);
 const rm=document.createElement('button');rm.type='button';rm.className='remove-draft';rm.textContent='Quitar este movimiento';
 rm.onclick=()=>{box.remove();if(!$('drafts').children.length)addDraft();};box.append(rm);$('drafts').append(box);
}
function readFields(node){
 const c=node.querySelector('[name=concept]'), a=node.querySelector('[name=amount]');
 const concept=c.value.trim(), cents=amount(a.value);
 const date=node.querySelector('[name=date]').value;
 const reviewed=node.querySelector('[name=reviewed]');
 if(reviewed.required&&!reviewed.checked){reviewed.reportValidity();return null;}
 if(!date||date>day()){node.querySelector('[name=date]').reportValidity();return null;}
 if(!concept){c.setCustomValidity('Escribí un concepto.');c.reportValidity();return null;}
 if(cents===null){a.setCustomValidity('Ingresá un monto positivo en pesos. Ejemplo: 8.500,50.');a.reportValidity();return null;}
 const kind=node.querySelector('[name=kind]').value;
 return {concept,cents,kind,category:kind==='cardPayment'?'Otros':node.querySelector('[name=category]').value,
   date,card:node.querySelector('[name=card]').value,method:node.querySelector('[name=method]').value,account:node.querySelector('[name=account]').value.trim()};
}
function detect(){
 const text=$('utterance').value.trim();
 const {rows,skipped}=parse(text,{profiles,today:day()});
 $('drafts').replaceChildren();
 rows.slice(0,20).forEach(addDraft);
 if(!rows.length)addDraft();
 $('parseStatus').textContent=rows.length
  ? (rows.length===1?'Detecté un movimiento.':'Detecté '+Math.min(rows.length,20)+' movimientos.')+' Revisá antes de guardar.'+
    ((skipped.length||rows.some(r=>r.uncertain)||rows.length>20)?' Hay partes sin interpretar o ambiguas. Podés corregirlas o agregar otro movimiento.':'')
  : (text?'No pude detectar un monto en pesos. Completalo abajo.':'Podés completar el movimiento abajo.');
}
function capture(text='', error='', focus=false){
 $('drafts').replaceChildren();$('parseStatus').textContent='';
 $('utterance').value=text;
 $('fallback').textContent=error||'En iPhone también podés tocar el micrófono del teclado.';
 if(text)detect();else addDraft();
 open('capture');
 if(focus)$('utterance').focus(); else $('capture').querySelector('[data-close]').focus();
}
$('typeButton').onclick=()=>{if(session)finish(session,true);capture('','',true);};
$('parseForm').onsubmit=e=>{e.preventDefault();detect();};
$('addRow').onclick=()=>{if($('drafts').children.length<20){addDraft();$('drafts').lastElementChild.querySelector('[name=concept]').focus();}};
$('saveForm').onsubmit=e=>{
 e.preventDefault();
 const data=[...$('drafts').children].map(readFields);
 if(data.some(x=>!x))return;
 const now=Date.now();
 if(!persist(expenses.concat(data.map((x,i)=>({...x,id:uid(),created:now+i}))))){
   $('parseStatus').textContent='No pude guardar en este navegador. No se confirmó ningún movimiento.';return;
 }
 $('capture').close();toast(data.length===1?(isPayment(data[0])?'Pago de tarjeta guardado.':'Gasto guardado.'):data.length+' movimientos guardados.');
};
addOptions($('filter'),true);
const rowsFor=(p,k='',type='')=>expenses.filter(r=>(!type||kindOf(r)===type)&&(!k||(!isPayment(r)&&r.category===k))&&(p==='all'||(p==='today'?r.date===day():r.date.slice(0,7)===day().slice(0,7)))).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
const filteredRows=()=>rowsFor($('period').value,$('filter').disabled?'':$('filter').value,$('kindFilter').value)
 .filter(r=>!$('cardFilter').value||r.card===$('cardFilter').value);
function fillCardSelect(select,old=''){
 const names=new Set(profiles.map(x=>x.name));
 if(old)names.add(old);
 select.replaceChildren(new Option('Sin especificar',''));
 names.forEach(n=>select.add(new Option(n,n)));
 select.value=old;
}
function syncCards(){
 document.querySelectorAll('select[name=card]').forEach(select=>{
   fillCardSelect(select,select.value);select.closest('label').hidden=!profiles.length&&!select.value;
 });
}
function renderCardList(){
 const list=$('cardsList');list.replaceChildren();
 if(!profiles.length){const p=document.createElement('p');p.className='note';p.textContent='Todavía no guardaste tarjetas.';list.append(p);}
 profiles.forEach((c,i)=>{
   const row=document.createElement('div'),txt=document.createElement('span'),b=document.createElement('button');
   row.className='card-row';txt.textContent=c.name+' · '+methods[c.type];b.type='button';b.className='secondary';b.textContent='Quitar';b.setAttribute('aria-label','Quitar '+c.name);
   b.onclick=()=>{
     if(!confirm('¿Quitar '+c.name+' de Mis tarjetas? No cambia los movimientos anteriores.'))return;
     if(!persistProfiles(profiles.filter((_,j)=>j!==i))){$('cardsStatus').textContent='No pude guardar el cambio.';return;}
     renderCardList();syncCards();render();$('cardsStatus').textContent='Tarjeta quitada. Tu historial sigue igual.';
   };
   row.append(txt,b);list.append(row);
 });
}
document.querySelectorAll('[data-cards]').forEach(b=>b.onclick=()=>{
 if(session)finish(session,true);
 $('cardsStatus').textContent=cardsReadBlocked?'No se pudo leer la lista de tarjetas.':'';
 renderCardList();open('cards');
});
$('cardForm').onsubmit=e=>{
 e.preventDefault();
 const input=$('newCardName'),name=input.value.trim().replace(/\s+/g,' '),type=$('newCardType').value;
 if(!validName(name)||!cardTypes.includes(type)){$('cardsStatus').textContent='Usá un nombre corto sin el número de la tarjeta.';return;}
 if(profiles.some(c=>profileNamesMatch(c.name,name))){$('cardsStatus').textContent='Ya existe una tarjeta con ese nombre.';return;}
 if(profiles.length>=40){$('cardsStatus').textContent='Podés guardar hasta 40 tarjetas.';return;}
 if(!persistProfiles([...profiles,{name,type}])){$('cardsStatus').textContent='No pude guardar la tarjeta en este navegador.';return;}
 input.value='';renderCardList();syncCards();render();$('cardsStatus').textContent=name+' guardada.';
};
function render(){
 const onlyPayments=$('kindFilter').value==='cardPayment';
 const cardFilter=$('cardFilter'), lastCard=cardFilter.value;
 const options=[...new Set([...profiles.map(c=>c.name),...expenses.map(r=>r.card).filter(Boolean)])];
 cardFilter.replaceChildren(new Option('Todas',''));options.forEach(n=>cardFilter.add(new Option(n,n)));
 cardFilter.value=options.includes(lastCard)?lastCard:'';
 $('cardFilterGroup').hidden=!options.length;
 $('filter').disabled=onlyPayments;$('categoryFilter').hidden=onlyPayments;
 const month=rowsFor('month'), rows=filteredRows(), payments=rows.filter(isPayment);
 const paymentsLine=$('paymentsSummary');
 $('teaserCount').textContent='Este mes · '+countText(month.length);
 $('teaserTotal').textContent=format(expenseTotal(month));$('teaserTotal').setAttribute('aria-label','Total del mes en gastos: '+format(expenseTotal(month)));
 $('summaryLabel').textContent=onlyPayments?'PAGOS DE TARJETA · PESOS ARGENTINOS':'GASTOS · PESOS ARGENTINOS';
 $('summaryTotal').textContent=format(onlyPayments?total(payments):expenseTotal(rows));$('count').textContent=countText(rows.length);
 paymentsLine.hidden=onlyPayments||!payments.length;
 paymentsLine.textContent=payments.length?'Pagos de tarjeta aparte: '+format(total(payments)):'';

 const buckets=new Map();
 rows.filter(r=>!isPayment(r)).forEach(r=>buckets.set(r.category,(buckets.get(r.category)||0)+r.cents));
 $('breakdown').replaceChildren();
 if(!$('filter').value) [...buckets].sort((a,b)=>b[1]-a[1]).slice(0,4).forEach(([c,n])=>{
   const el=document.createElement('div'), s=document.createElement('span'), b=document.createElement('b');
   s.textContent=c;b.textContent=format(n);el.append(s,b);$('breakdown').append(el);
 });
 const list=$('expenseList');list.replaceChildren();
 if(!rows.length){
   const msg=document.createElement('p');msg.className='empty';
   msg.textContent=storageProblem?'No se pudieron leer los gastos guardados. No se borraron.':'Todavía no hay movimientos con estos filtros.';
   list.append(msg);
 }
 rows.forEach(r=>{
   const b=document.createElement('button');b.type='button';b.className='expense';
   const meta=document.createElement('span'), title=document.createElement('strong'), detail=document.createElement('small'), value=document.createElement('b');
   title.textContent=isPayment(r)?'Pago de tarjeta · '+r.concept:r.concept;
   const paymentDetail=[methods[r.method],!isPayment(r)?r.card:'',r.account].filter(Boolean).join(' · ');
   detail.textContent=[!isPayment(r)?r.category:'',paymentDetail,dateFmt.format(new Date(r.date+'T12:00:00'))].filter(Boolean).join(' · ');
   value.textContent=format(r.cents);meta.append(title,detail);b.append(meta,value);
   b.onclick=()=>editExpense(r);list.append(b);
 });
 $('csv').disabled=!rows.length;
}
$('period').onchange=render;$('filter').onchange=render;$('kindFilter').onchange=render;$('cardFilter').onchange=render;
$('ledgerButton').onclick=()=>{if(session)finish(session,true);render();open('ledger');};
let startY=null;
$('ledgerButton').addEventListener('touchstart',e=>{startY=e.changedTouches[0]?.clientY;},{passive:true});
$('ledgerButton').addEventListener('touchend',e=>{if(startY!==null&&startY-e.changedTouches[0]?.clientY>28)$('ledgerButton').click();startY=null;},{passive:true});
let editing='';
function editExpense(r){
 editing=r.id;$('editFields').replaceChildren();makeFields(r,$('editFields'));open('editor');
}
$('editForm').onsubmit=e=>{
 e.preventDefault();
 const data=readFields($('editFields'));
 if(!data)return;
 if(!persist(expenses.map(r=>r.id===editing?{...r,...data}:r))){alert('No se pudieron guardar los cambios.');return;}
 $('editor').close();toast('Cambios guardados.');
};
$('deleteExpense').onclick=()=>{
 if(!confirm('¿Eliminar este movimiento?'))return;
 if(!persist(expenses.filter(r=>r.id!==editing))){alert('No se pudo eliminar el movimiento.');return;}
 $('editor').close();toast('Movimiento eliminado.');
};
function download(text,mime,name){
 const blob=new Blob([text],{type:mime});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function csvField(s){s=String(s);if(/^[\s]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
$('csv').onclick=()=>{
 const rows=filteredRows();
 const lines=[['Fecha','Concepto','Categoría','Monto ARS','Tipo','Medio de pago','Cuenta de origen / detalle','Tarjeta guardada','Suma al total de gastos'],
   ...rows.map(r=>[r.date,r.concept,isPayment(r)?'':r.category,(r.cents/100).toFixed(2).replace('.',','),
     isPayment(r)?'Pago de tarjeta':'Gasto',methods[r.method]??'',r.account,r.card,isPayment(r)?'No':'Sí'])];
 download('\uFEFF'+lines.map(row=>row.map(csvField).join(';')).join('\r\n'),'text/csv;charset=utf-8','anota-gastos-'+day()+'.csv');
};
$('aboutButton').onclick=()=>{if(session)finish(session,true);$('aboutStatus').textContent=storageProblem?'El almacenamiento no está disponible.':'';open('about');};
$('backup').onclick=()=>{
 if(storageProblem){$('aboutStatus').textContent='No puedo respaldar datos que no se pudieron leer.';return;}
 download(JSON.stringify({format:'anota.v3',expenses,cards:profiles},null,2),'application/json','anota-respaldo-'+day()+'.json');
};
$('restore').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
   if(f.size>3000000)throw new Error();
   const b=JSON.parse(await f.text());
   if(!['anota.v1','anota.v2','anota.v3'].includes(b?.format)||!Array.isArray(b.expenses)||b.expenses.length>20000||b.expenses.some(r=>!valid(r)))throw new Error();
   const imported=b.cards??[];
   if(!Array.isArray(imported)||imported.length>40||imported.some(c=>!validProfile(c)))throw new Error();
   const restoredCards=[...profiles];
   for(const c of imported)if(!restoredCards.some(r=>profileNamesMatch(r.name,c.name)))restoredCards.push({name:c.name,type:c.type});
   if(restoredCards.length>40){$('aboutStatus').textContent='El respaldo supera el límite de 40 tarjetas. No se importó.';return;}
   const map=new Map(expenses.map(r=>[r.id,r]));
   b.expenses.forEach(r=>{if(!map.has(r.id))map.set(r.id,cleanRecord(r));});
   const newCount=map.size-expenses.length;
   if(!persist([...map.values()])){$('aboutStatus').textContent='No pude guardar el respaldo en este navegador. No cambié los datos.';return;}
   const cardsAdded=restoredCards.length-profiles.length;
   if(cardsAdded&&!persistProfiles(restoredCards)){$('aboutStatus').textContent='Se revisaron los movimientos, pero no pude guardar las tarjetas del respaldo.';return;}
   if(cardsAdded){syncCards();render();}
   $('aboutStatus').textContent=(newCount?'Se incorporaron '+countText(newCount)+', sin duplicados.':'No había movimientos nuevos para incorporar.')
    +(cardsAdded?' Tarjetas nuevas: '+cardsAdded+'.':'');
 }catch{$('aboutStatus').textContent='Ese archivo no parece ser un respaldo válido de Anotá.';}
};
let session=null;
const sample='«Gasté 500 en la verdulería y pagué con efectivo»';
function voiceUI(active){
 $('voice').setAttribute('aria-pressed',String(active));
 $('voice').setAttribute('aria-label',active?'Terminar dictado':'Empezar a dictar');
 $('voiceLabel').textContent=active?'Tocá para terminar':'Tocá para hablar';
}
function finish(s,cancel=false){
 if(session!==s)return;
 clearTimeout(s.watch);clearTimeout(s.stopTimer);session=null;
 try{s.r.abort();}catch{}
 voiceUI(false);$('status').textContent=sample;
 if(cancel)return;
 const result=(s.final||s.partial).trim();
 const fallback={
 'not-allowed':'No pude acceder al micrófono. Revisá los permisos de Safari o usá el micrófono del teclado.',
 'service-not-allowed':'El dictado web no está disponible en este modo. Usá el micrófono del teclado.',
 'audio-capture':'No encontré un micrófono activo. Podés dictar con el teclado o escribir.',
 'network':'Falló el servicio de dictado. Probá con el micrófono del teclado.',
 'timeout':'El dictado web no respondió. Probá con el micrófono del teclado.'
 };
 capture(result,result?'':fallback[s.error]||'No llegué a escuchar un gasto. Podés escribirlo o tocar el micrófono del teclado.');
}
$('voice').onclick=()=>{
 if(session){
   const s=session;$('status').textContent='Terminando dictado…';
   if(s.stopping)return;s.stopping=true;
   s.stopTimer=setTimeout(()=>finish(s),1800);
   try{s.r.stop();}catch{finish(s);}
   return;
 }
 const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Rec){capture('','El dictado web no está disponible acá. Tocá el micrófono del teclado del iPhone o escribí el gasto.',true);return;}
 try{
   const r=new Rec();
   const s={r,final:'',partial:'',error:'',watch:null,stopTimer:null,stopping:false};
   r.lang='es-AR';r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
   r.onstart=()=>{if(session===s)$('status').textContent='Escuchando…';};
   r.onresult=e=>{
     if(session!==s)return;let fin=[],part=[];
     for(const result of Array.from(e.results)){(result.isFinal?fin:part).push(result[0]?.transcript||'');}
     s.final=fin.join(' ');s.partial=[...fin,...part].join(' ');$('status').textContent=s.partial||'Escuchando…';
   };
   r.onerror=e=>{if(session===s){s.error=e.error;finish(s);}};
   r.onend=()=>finish(s);
   session=s;voiceUI(true);$('status').textContent='Activando micrófono…';
   r.start();s.watch=setTimeout(()=>{s.error='timeout';finish(s);},45000);
 }catch{
   if(session){session.error='service-not-allowed';finish(session);}
   else capture('','No pude iniciar el dictado. Usá el micrófono del teclado o escribí el gasto.');
 }
};
render();
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
