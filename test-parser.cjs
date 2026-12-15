'use strict';
const assert=require('node:assert/strict');
const {parse,amount}=require('./parser.js');
function record(text){const p=parse(text);assert.equal(p.skipped.length,0,text);assert.equal(p.rows.length,1,text);return p.rows[0];}
function matches(text,expected){const actual=record(text);for(const [k,v] of Object.entries(expected))assert.equal(actual[k],v,text+' '+k);}
matches('gaste 500 pesos en la verduleria y pague con efectivo',{cents:50000,kind:'expense',method:'cash',category:'Supermercado'});
matches('pague 500 lucas de tarjeta visa con la plata en cuenta de santander',{cents:50000000,concept:'Visa',kind:'cardPayment',method:'account',account:'Santander',uncertain:false});
matches('Pagué quinientas lucas de la tarjeta Visa con la plata en cuenta de Santander',{cents:50000000,kind:'cardPayment',account:'Santander'});
matches('Pagué la Visa 500 lucas desde mi cuenta de Santander',{cents:50000000,kind:'cardPayment',account:'Santander'});
matches('Pagué 500 en comida con Visa',{cents:50000,kind:'expense',method:'card',account:'Visa'});
matches('Pagué 12000 de resumen de Mastercard por transferencia',{concept:'Mastercard',kind:'cardPayment',method:'transfer'});
matches('8.500,50 en farmacia con débito Santander',{cents:850050,method:'debit',account:'Santander',category:'Salud'});
matches('Gasté 1,5 lucas en el kiosco con débito',{cents:150000,method:'debit'});
matches('Compré una tarjeta de regalo por 5000',{kind:'expense',cents:500000});
matches('Gasté 2000 en el súper con Mastercard terminada en 1234',{cents:200000,method:'card',account:'Mastercard',uncertain:false});
matches('Pagué 500 de tarjeta Visa con plata en cuenta de Banco del Sol',{account:'Banco del Sol',method:'account'});
matches('2 cafés 500 pesos en el bar con efectivo',{cents:50000,uncertain:true});
for(const [s,expected] of [
 ['Gasté 8.500 en café y 2.300 en bondi',[850000,230000]],
 ['gasté 500 en verdulería, y pagué con efectivo y pagué 500 lucas de tarjeta Visa con la plata en cuenta de Santander',[50000,50000000]],
 ['gasté 500 en verdulería con efectivo y 3000 en el súper con Mercado Pago',[50000,300000]],
 ['almuerzo 500 y bondi 200',[50000,20000]],
 ['8000 en bar; 1400 de subte; 12 dólares en café',[800000,140000]]
])assert.deepEqual(parse(s).rows.map(x=>x.cents),expected,s);
assert.equal(amount('1.234,50'),123450);
console.log('Parser: 19 checks passed.');
const opts={today:'2026-01-01',profiles:[
 {name:'Visa Santander',type:'credit'},{name:'Amex Santander',type:'credit'},
 {name:'Lemon',type:'prepaid'},{name:'Velo',type:'debit'}
]};
function testNew(text,expected){
 const result=parse(text,opts);assert.equal(result.rows.length,expected.length,text);
 expected.forEach((r,i)=>Object.entries(r).forEach(([k,v])=>assert.equal(result.rows[i][k],v,text+' '+k)));
}
testNew('ayer compré zapatillas por 120 mil en 3 cuotas con Visa Santander',[{date:'2025-12-31',cents:12000000,card:'Visa Santander',method:'credit',uncertain:true}]);
testNew('pagué 500 lucas de tarjeta Visa de Santander con plata en cuenta de Santander',[{kind:'cardPayment',card:'Visa Santander',account:'Santander',method:'account',cents:50000000}]);
testNew('pagué 1500 en un café con American Express de Santander',[{card:'Amex Santander',method:'credit'}]);
testNew('ayer gasté 2000 en súper con Lemon y hoy 800 en bondi con Velo',[{card:'Lemon',method:'prepaid',date:'2025-12-31'},{card:'Velo',method:'debit',date:'2026-01-01'}]);
testNew('gasté 30 lucas en el súper, 10 en efectivo y 20 con débito',[{cents:3000000,uncertain:true,split:true}]);
testNew('anteayer gasté 2300 en bondi',[{date:'2025-12-30'}]);
testNew('gasté 6000 en almuerzo con la Visa',[{card:'',method:'card'}]);
testNew('gasté 500 en el súper con Lemon y Velo',[{card:'',uncertain:true}]);
testNew('gasté 500 en el súper con débito Visa Santander',[{card:'Visa Santander',method:'debit',uncertain:true}]);
console.log('v3: 9 profile, date and amount scenarios passed.');
