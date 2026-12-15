(function(root){
'use strict';
const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const categories = ['Comida y bebida','Supermercado','Transporte','Hogar','Salud','Salidas','Compras','Trabajo','Otros'];
const tags = [
  [/\b(supermercado|super|verduleria|almacen|carniceria|mercado|disco|coto|carrefour|dia)\b/,categories[1]],
  [/\b(uber|cabify|sube|subte|bondi|colectivo|tren|taxi|nafta|estacionamiento|peaje|estacione|estacionar)\b/,categories[2]],
  [/\b(alquiler|expensas|luz|gas|internet|agua|mueble|aysa|edenor)\b/,categories[3]],
  [/\b(farmacia|medico|doctor|dentista|consulta|medicamento|osde)\b/,categories[4]],
  [/\b(cine|teatro|recital|show|bar|boliche|cerveza|entradas)\b/,categories[5]],
  [/\b(cafe|cafes|cena|almuerzo|comida|pizza|medialunas?|restaurant|restaurante|merienda|delivery|helado|empanadas?|desayuno|kiosco|panaderia)\b/,categories[0]],
  [/\b(remera|zapatillas|ropa|regalo|libro|compras|auriculares)\b/,categories[6]],
  [/\b(oficina|software|suscripcion|herramientas?|cliente)\b/,categories[7]]
];
const category = s => (tags.find(([pat])=>pat.test(fold(s)))||[null,'Otros'])[1];
const amount = (raw) => {
 let s=String(raw).trim().replace(/^(ars|\$)\s*/i,'');
 if(!/^(?:\d+|\d{1,3}(?:[. ]\d{3})+)(?:,\d{1,2})?$/.test(s) && !/^\d+\.\d{1,2}$/.test(s)) return null;
 s=s.includes(',')?s.replace(/[. ]/g,'').replace(',','.'): /^\d+\.\d{1,2}$/.test(s)?s:s.replace(/[. ]/g,'');
 const v=Math.round(Number(s)*100);
 return Number.isSafeInteger(v)&&v>0&&v<=999999999999 ? v : null;
};
const small = Object.assign(Object.create(null),{cero:0,un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiun:21,veintiuno:21,veintiuna:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,cien:100,ciento:100,doscientos:200,doscientas:200,trescientos:300,trescientas:300,cuatrocientos:400,cuatrocientas:400,quinientos:500,quinientas:500,seiscientos:600,seiscientas:600,setecientos:700,setecientas:700,ochocientos:800,ochocientas:800,novecientos:900,novecientas:900});
function spoken(s){
 const tokens=[...s.matchAll(/[\p{L}]+|(?<![\d.,])\d+(?![\d.,])/gu)], replacements=[];
 for(let i=0;i<tokens.length;i++){
   const w=fold(tokens[i][0]); if(!(w in small) && !['mil','millon','millones'].includes(w) && !/^\d+$/.test(w)) continue;
   let j=i, total=0, part=0,last=null,scale=false,words=false;
   for(;j<tokens.length;j++){
     const item=tokens[j], a=fold(item[0]);
     if(j>i&&!/^\s+$/.test(s.slice(tokens[j-1].index+tokens[j-1][0].length,item.index)))break;
     if(a==='y'){
       const n=tokens[j+1]&&small[fold(tokens[j+1][0])];
       if(last>=30&&last<=90&&last%10===0&&n>=1&&n<=9)continue;
       break;
     }
     if(a==='mil'||a==='millon'||a==='millones'){
       const factor=a==='mil'?1000:1000000;
       total+=(part||1)*factor;part=0;last=null;scale=true;words=true;continue;
     }
     const num=small[a] ?? (/^\d+$/.test(a)?Number(a):null);
     if(num===null || (last!==null && !(last>=100&&num<100) && !(last>=30&&last<=90&&last%10===0&&num<10&&fold(tokens[j-1]?.[0])==='y')))break;
     part+=num;last=num;words||=a in small;
   }
   if(j<=i)continue;
   const tail=tokens[j-1], end=tail.index+tail[0].length, next=s.slice(end);
   if(words && (scale||total+part>=10||/^\s+(?:pesos?|lucas?)\b/i.test(next))){
     replacements.push([tokens[i].index,end,String(total+part)]); i=j-1;
   }
 }
 return replacements.reduceRight((str,[a,b,n])=>str.slice(0,a)+n+str.slice(b),s);
}
const digits = /(?<![\d.,-])(?:\d{1,3}(?:[. ]\d{3})+|\d+)(?:,\d{1,2}(?!\d)|\.\d{1,2}(?!\d))?(?!\d)/g;
function clean(s){
 return s.replace(/^[\s,:;.!¡¿–—-]+|[\s,:;.!¡¿–—-]+$/g,'')
 .replace(/^(?:hoy\s+|ayer\s+|también\s+|además\s+|y\s+|me\s+|gast[ée]\s+|pagu[ée]\s+|compr[ée]\s+|sali[óo]\s+|fueron\s+|en\s+|de\s+|por\s+|para\s+)+/iu,'')
 .replace(/\s+(?:(?:me\s+)?(?:salió|costó)|pagué|gasté|por|fueron|de|en|a)\s*$/iu,'')
 .trim().slice(0,100);
}
const methods={
 cash:'Efectivo', debit:'Débito', credit:'Crédito', prepaid:'Prepaga', card:'Tarjeta',
 account:'Dinero en cuenta', transfer:'Transferencia', wallet:'Billetera / QR', other:'Otro'
};
const cards=[
 [/\bvisa\b/,'Visa'],[/\bmaster\s*card\b|\bmaster\b/,'Mastercard'],
 [/\bamex\b|\bamerican express\b/,'Amex'],[/\bnaranja\s*x\b|\bnaranja\b/,'Naranja X'],
 [/\bcabal\b/,'Cabal']
];
const sources=[
 [/\bsantander(?:\s+rio)?\b/,'Santander'],[/\bmercado\s*pago\b|\bmercadopago\b/,'Mercado Pago'],
 [/\bgalicia\b/,'Galicia'],[/\bbbva\b|\bfrances\b/,'BBVA'],[/\bbrubank\b/,'Brubank'],
 [/\buala\b/,'Ualá'],[/\bmodo\b/,'MODO'],[/\bmacro\b/,'Macro'],
 [/\b(?:banco\s+)?nacion\b/,'Banco Nación'],[/\b(?:banco\s+)?provincia\b|\bcuenta dni\b/,'Cuenta DNI'],
 [/\bicbc\b/,'ICBC'],[/\bhsbc\b/,'HSBC'],[/\bbanco ciudad\b/,'Banco Ciudad']
];
const known=(s,list)=>list.find(([pattern])=>pattern.test(s))?.[1]||'';
function payment(raw, isSettlement){
 const t=fold(raw), card=known(t,cards), source=known(t,sources);
 let method='';
 if(/\b(?:efectivo|cash)\b/.test(t))method='cash';
 else if(/\btransfer(?:encia|i|ir|ido)\b/.test(t))method='transfer';
 else if(/\bdebito\b/.test(t))method='debit';
 else if(/\bcredito\b/.test(t))method='credit';
 else if(/\bprepaga\b/.test(t))method='prepaid';
 else if(/\b(?:(?:dinero|plata|saldo|fondos)\s+(?:en\s+(?:la\s+)?|de\s+(?:la\s+)?)?cuenta|desde\s+(?:mi\s+|la\s+)?cuenta|(?:mi|la)\s+cuenta|cuenta\s+(?:de|del|bancaria)|saldo|caja de ahorro)\b/.test(t))method='account';
 else if(card||/\btarjeta\b/.test(t))method='card';
 else if(/\b(?:qr|billetera)\b/.test(t)||source&&['Mercado Pago','Ualá','MODO','Cuenta DNI'].includes(source))method='wallet';
 // An unrecognized provider can still be reviewed instead of being dropped.
 const free=raw.replace(/^(?:(?:la |mi )?(?:plata|dinero|saldo|fondos)\s+)?(?:en\s+)?(?:la\s+|mi\s+)?cuenta\s*(?:(?:de|del)\s+)?/iu,'').trim();
 const account=method==='cash'?'':[card,source].filter(Boolean).join(' · ') || (
   raw && free && (!method || (method==='account' && free!==raw)) ? free.slice(0,64) : ''
 );
 return {method:method||(account?(isSettlement?'account':'other'):''),account};
}
const cardWord='(?:visa|master\\s*card|master|american express|amex|naranja(?: x)?|cabal)';
const cardTarget=new RegExp('^(?:(?:la|mi|el)\\s+)?(?:(?:resumen|saldo|factura)\\b|tarjeta(?:\\s+(?:de\\s+)?credito)?\\b|'+cardWord+'\\b)');
const paySuffix=/\s+(?:(?:y\s+)?(?:pagu[ée]|abon[ée])\s+(?:con|en)(?=\s)|con(?=\s)|(?:y\s+)?(?:pagu[ée]|abon[ée])\s+desde(?=\s)|desde(?=\s+(?:mi|la|una|cuenta))|en(?=\s+efectivo\b)|por(?=\s+transferencia\b))\s+/iu;
const normalizeCard=s=>fold(s).replace(/\bamerican express\b/g,'amex').replace(/\bmaster\s+card\b/g,'mastercard')
 .replace(/\b(?:de|del|la|el)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
function matchCard(text, profiles){
 const target=' '+normalizeCard(text)+' ';
 const matches=profiles.filter(c=>target.includes(' '+normalizeCard(c.name)+' ')).sort((a,b)=>normalizeCard(b.name).length-normalizeCard(a.name).length);
 if(!matches.length)return {card:null,conflict:false};
 const first=normalizeCard(matches[0].name);
 if(matches.some(c=>!(' '+first+' ').includes(' '+normalizeCard(c.name)+' ')))return {card:null,conflict:true};
 return {card:matches[0],conflict:false};
}
const dateOffset={hoy:0,ayer:-1,anteayer:-2};
function relative(anchor,offset){
 const base=anchor?new Date(anchor+'T12:00:00'):new Date();
 base.setDate(base.getDate()+offset);
 return [base.getFullYear(),String(base.getMonth()+1).padStart(2,'0'),String(base.getDate()).padStart(2,'0')].join('-');
}
function parse(text, {profiles=[], today}={}) {
 const result=[], skipped=[];
 let date=relative(today,0);
 const normalized=spoken(String(text).replace(/[\u00a0\u202f]/g,' ').slice(0,1000));
 const clauses=normalized.split(/\n|;|,\s+|[.!?]\s+|\s+(?:y\s+(?:despu[eé]s\s+)?|despu[eé]s\s+|adem[aá]s\s+)(?!(?:(?:pagu[ée]|abon[ée])\s+)?(?:con|en\s+efectivo|desde|por\s+transferencia)\b)(?=[^,;\n.!?]*(?:\d|\$))/iu);
 for(let i=0;i<clauses.length;i++){
   let clause=clauses[i].trim();
   if(!clause)continue;
   if(/^\s*(?:y\s+)?(?:pagu[ée]\s+|abon[ée]\s+)?(?:con|en\s+efectivo|desde)\b/iu.test(clauses[i+1]||''))clause+=' '+clauses[++i].trim();
   if(/(?:\busd\b|\bus\s*\$|\bu\$s|d[oó]lares?|\beur\b|euros?|€)/i.test(clause)){skipped.push(clause);continue;}
   const timing=[...fold(clause).matchAll(/\b(hoy|ayer|anteayer)\b/g)].map(x=>x[0]);
   if(timing.length)date=relative(today,dateOffset[timing[0]]);
   const marker=paySuffix.exec(clause);
   let subject=marker?clause.slice(0,marker.index):clause;
   const installments=/\b(?:en|a)\s+(?:\d+|una|un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\s+cuotas?\b/giu;
   const hasInstallments=Boolean(subject.match(installments));
   subject=subject.replace(installments,' ').replace(/\b(?:hoy|ayer|anteayer)\b/giu,' ').replace(/\s+/g,' ').trim();
   let source=marker?clause.slice(marker.index+marker[0].length).trim():'';
   source=source.replace(/\b(?:hoy|ayer|anteayer)\s*$/iu,'').trim();
   if(marker && /\bdesde\s+$/i.test(marker[0]))source='desde '+source;
   // A bare amount followed by a payment method after an unlabelled purchase
   // may be one piece of a split payment, not a second purchase.
   const bare=/^\s*(?:\$\s*)?\d(?:[\d., ]*\d)?\s*(?:pesos?|ars|lucas?)?\s*$/iu.test(subject);
   if(bare&&source&&result.length){
     const prev=result[result.length-1];
     if(prev.kind==='expense'&&!prev.method){
       prev.uncertain=true;prev.review='Parece un pago dividido. Confirmá el total y cargá cada parte por separado si querés guardar ambos medios.';
       prev.split=true;continue;
     }
   }
   const m=[...subject.matchAll(digits)];
   if(!m.length){skipped.push(clause);continue;}
   const explicit=m.filter(hit=>/^\s*(?:pesos?|ars|lucas?)\b/i.test(subject.slice(hit.index+hit[0].length)));
   const lead=explicit.length===1?explicit[0]:m[m.length-1];
   let after=subject.slice(lead.index+lead[0].length);
   const slang=/^\s+lucas?\b/i.exec(after);
   const unit=amount(lead[0]);
   const cents=unit!==null?unit*(slang?1000:1):null;
   if(cents===null||!Number.isSafeInteger(cents)||cents>999999999999){skipped.push(clause);continue;}
   if(slang)after=after.slice(slang[0].length);
   const before=subject.slice(0,lead.index).replace(/(?:\bARS|\$)\s*$/i,'');
   const right=clean(after.replace(/^\s*(?:pesos?\b|ars\b)\s*/i,''));
   const left=clean(before.replace(/\babon[ée]\b/iu,'pagué')).replace(/^(?:gast[ée]|pagu[ée]|compr[ée])$/iu,'');
   const f=fold(subject);
   // Recognize "del resumen de Visa", but don't treat a service bill as a card payment.
   const summaryTarget=[right,left].find(t=>/^del\s+resumen\b/i.test(t)
     && (matchCard(t,profiles).card || known(fold(t),cards)))||'';
   const target=summaryTarget||[right,left].find(t=>cardTarget.test(fold(t)))||'';
   const targetMatch=matchCard(target||right||left,profiles);
   const directCard=target&&!/\btarjeta\s+(?:de\s+)?(?:regalo|sube)\b/.test(f);
   const isSettlement=!!(directCard&&(/\b(?:pague|abone|liquide)\b/.test(f)||/\b(?:pago\s+(?:de|del)|resumen|saldo)\b/.test(f))&&!/\b(?:costo|comision|interes|mantenimiento)\b/.test(f));
   const sourceMatch=matchCard(source,profiles);
   const profile=(isSettlement?targetMatch:sourceMatch).card;
   const card=profile?.name||'';
   const concept=isSettlement?(card||known(fold(target),cards)||target||'Tarjeta'):right||left;
   const metadata=payment(source,isSettlement);
   // If an explicit method conflicts, keep it visible but require review.
   const conflict=!isSettlement&&profile&&metadata.method&&methods[metadata.method]&&
     /\b(?:efectivo|transferencia|credito|debito|prepaga)\b/.test(fold(source))&&metadata.method!==profile.type;
   if(profile&&!isSettlement&&!conflict){metadata.method=profile.type;metadata.account='';}
   const unclearSource=source&&[...source.matchAll(digits)].length>0&&!/\b(?:terminada|terminacion|ultimos)\b/.test(fold(source));
   const amountsUnclear=m.length>1||!!unclearSource;
   const review=hasInstallments?'Detecté cuotas. Confirmá el importe total de la compra; no se programan cuotas futuras.'
    :amountsUnclear?'Hay más de un número. Confirmá cuál es el monto antes de guardar.'
    :conflict||targetMatch.conflict||sourceMatch.conflict?'No pude determinar el medio o la tarjeta. Revisá los datos antes de guardar.'
    :timing.length>1?'Hay más de una referencia de fecha. Confirmá el día antes de guardar.':'';
   result.push({concept,cents,category:isSettlement?'Otros':category(concept),kind:isSettlement?'cardPayment':'expense',...metadata,card,date,review,uncertain:!concept||!!review});
 }
 return {rows:result,skipped};
}
const api={amount,parse,category,categories,methods,normalizeCard};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
else root.GastosParser=api;
})(globalThis);
