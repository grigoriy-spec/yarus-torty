// node test.mjs — проверка цен, сроков и подбора
import assert from 'assert'; import {raw, readyAt, variants, closest, pack, unpack, IDEAS, MIN} from './src/data.js';
const s={guests:28,tiers:3,sponge:'choc',fill:'cherry',coat:'pink',decor:['berry','flower'],text:'Аня'};
assert.equal(raw(s).price,17640); assert.equal(raw(s).hours,42);
let lo=1e9,hi=0;for(let g=4;g<=60;g+=2)for(const [,k] of variants({...s,guests:g})){lo=Math.min(lo,k.price);hi=Math.max(hi,k.price);} console.log('цены',lo,hi); 
assert(hi<=33000&&lo>=2000);
for(let h=0;h<200;h++){const now=new Date(2026,11,23,h%24,37).getTime(),d=readyAt(h,now);assert(d-now>=h*36e5&&d.getHours()>=10&&d.getHours()<=20,h+' '+d);}
const t=performance.now(),v=closest(s,k=>k.price<=12000&&k.price>=9000);assert(v&&raw(v).price<=12000&&v.guests===28);assert.equal(closest(s,k=>k.price<100),null);assert.deepEqual(closest(s,()=>true),s);
console.log('подбор',v.tiers,v.sponge,v.fill,v.coat,v.decor.join(),raw(v).price,Math.round(performance.now()-t)+' мс — всё верно');

for(const x of [s,{...s,text:'',decor:[]},{...s,text:'С ДР! 🎂 №1'},...IDEAS.map(i=>({...i,text:''}))]){const p=pack(x),u=unpack(p);assert(/^[a-z0-9-]+$/.test(p),p);assert.equal(pack({...u}),p);assert.equal(u.text,x.text);assert.equal(raw(u).price,raw(x).price);}
for(const bad of ['tort','tort-5-9-a','tort-4-3-choc-cherry-pink-d-t','tort-28-3-xxx-cherry-pink-d-t','tort-28-3-choc-cherry-pink-d-t<b>'])assert.equal(unpack(bad),null,bad);
for(const i of IDEAS)assert(i.guests>=MIN[i.tiers]&&i.guests%2===0); console.log('ссылки и готовые идеи — верно', IDEAS.map(i=>raw({...i,text:''}).price).join(' '));
