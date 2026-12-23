// Меню, цены и сроки вымышленной кондитерской «Ярус»
export const SP=[
 {id:'van',n:'Ванильный',adj:'ванильным',c:'#f2cf86',p:0,h:0},
 {id:'choc',n:'Шоколадный',adj:'шоколадным',c:'#6b3a24',p:200,h:0},
 {id:'red',n:'Красный бархат',adj:'красным бархатным',c:'#a5283a',p:300,h:1},
 {id:'honey',n:'Медовый',adj:'медовым',c:'#cf8a3c',p:250,h:4},
 {id:'pist',n:'Фисташковый',adj:'фисташковым',c:'#a3b563',p:500,h:2}];
export const FL=[
 {id:'straw',n:'Клубника',c:'#e2435a',p:200,h:1},
 {id:'caramel',n:'Солёная карамель',c:'#c9771f',p:180,h:2},
 {id:'cherry',n:'Вишня',c:'#8c1235',p:220,h:1},
 {id:'mango',n:'Манго-маракуйя',c:'#f59e1b',p:320,h:3},
 {id:'cream',n:'Маскарпоне',c:'#fff1d6',p:150,h:0}];
export const CO=[
 {id:'milk',n:'Сливочное',adj:'сливочном',c:'#fff3df',p:0,h:0},
 {id:'pink',n:'Розовое',adj:'розовом',c:'#f6a9ba',p:300,h:0},
 {id:'mint',n:'Мятное',adj:'мятном',c:'#a9dcc4',p:300,h:0},
 {id:'blue',n:'Голубое',adj:'голубом',c:'#9cc8ee',p:300,h:0},
 {id:'lil',n:'Сиреневое',adj:'сиреневом',c:'#c8b1ea',p:300,h:0},
 {id:'dark',n:'Шоколадное',adj:'шоколадном',c:'#53291b',p:450,h:1}];
export const DE=[
 {id:'berry',n:'Свежие ягоды',p:900,h:1},
 {id:'flower',n:'Цветы из крема',p:1400,h:5},
 {id:'drip',n:'Подтёки глазури',p:500,h:1},
 {id:'bead',n:'Золотое драже',p:350,h:1}];
export const MIN={1:4,2:12,3:24};
export const by=(l,id)=>l.find(x=>x.id===id)||l[0];
export const rub=n=>Math.round(n).toLocaleString('ru-RU')+'\u00A0\u20BD';
export const pl=(n,a,b,c)=>{const d=n%10,h=n%100;return d===1&&h!==11?a:d>1&&d<5&&(h<12||h>14)?b:c;};
export const dur=h=>{const d=Math.floor(h/24),r=h%24;return (d?d+' '+pl(d,'день','дня','дней'):'')+(d&&r?' ':'')+(r?r+' '+pl(r,'час','часа','часов'):'');};
// когда торт реально можно отдать: выдача с 10:00 до 20:00
export const readyAt=(h,now=Date.now())=>{const d=new Date(now+h*36e5);if(d.getMinutes())d.setHours(d.getHours()+1,0);if(d.getHours()>=20)d.setDate(d.getDate()+1),d.setHours(10);if(d.getHours()<10)d.setHours(10);d.setMinutes(0,0,0);return d;};
export const when=d=>d.toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'long'})+', '+d.getHours()+':00';
export const raw=s=>{
 const L=s.layers||[s.sponge,s.fill,s.sponge,s.fill,s.sponge],kg=Math.max(1,Math.ceil(s.guests*.3)/2);
 const sp=[0,2,4].map(i=>by(SP,L[i])),fl=[1,3].map(i=>by(FL,L[i])),co=by(CO,s.coat),de=DE.filter(d=>s.decor.includes(d.id));
 const avg=(a,k)=>a.reduce((x,y)=>x+y[k],0)/a.length,base=kg*(1900+avg(sp,'p')+avg(fl,'p')),tier=[0,0,1800,4200][s.tiers],dp=de.reduce((x,y)=>x+y.p,0),tx=s.text.trim()?400:0;
 const price=Math.round((base+tier+co.p+dp+tx)/10)*10,cook=[
  {n:'Бисквиты и начинка',h:Math.round(6+kg+Math.max(...sp.map(x=>x.h))+Math.max(...fl.map(x=>x.h)))},
  {n:'Стабилизация в холоде',h:8+(s.tiers-1)*4},
  {n:'Сборка и покрытие',h:2+(s.tiers-1)*2+co.h},
  {n:'Декор',h:1+de.reduce((x,y)=>x+y.h,0)+(tx?1:0)}],hours=cook.reduce((x,y)=>x+y.h,0);
 return {price,hours,kg,cook,base,tier,co,dp,tx};
};
export const calc=s=>{
 const {price,hours,kg,cook,base,tier,co,dp,tx}=raw(s),at=readyAt(hours);
 return {at,price,hours,kg,cook,priceT:rub(price),timeT:dur(hours),readyT:when(at),kgT:String(kg).replace('.',',')+'\u00A0кг',guestsT:s.guests+' '+pl(s.guests,'гость','гостя','гостей'),perT:rub(price/s.guests),
 rows:[{n:'Основа, '+String(kg).replace('.',',')+' кг',v:rub(base)},{n:'Ярусы: '+s.tiers,v:tier?rub(tier):'входит'},{n:'Покрытие',v:co.p?rub(co.p):'входит'},{n:'Декор и надпись',v:dp+tx?rub(dp+tx):'нет'}]};
};

// все варианты торта для того же числа гостей и той же надписи
export const variants=s=>{const out=[],sets=[...Array(16).keys()].map(m=>DE.filter((_,i)=>m>>i&1).map(d=>d.id));
 for(const tiers of [1,2,3])if(MIN[tiers]<=s.guests)for(const a of SP)for(const b of FL)for(const c of CO)for(const decor of sets){const v={...s,tiers,sponge:a.id,fill:b.id,coat:c.id,decor};out.push([v,raw(v)]);}
 return out;};
const far=(a,b)=>(a.tiers!==b.tiers)*3+(a.sponge!==b.sponge)*2+(a.fill!==b.fill)*2+(a.coat!==b.coat)*2+DE.filter(d=>a.decor.includes(d.id)!==b.decor.includes(d.id)).length;
// ближайший к выбранному торт, который проходит по бюджету и успевает к сроку
export const closest=(s,ok)=>{let best=null,d=99;for(const [v,k] of variants(s)){const q=far(s,v);if(q<d&&ok(k)){best=v;d=q;}}return best;};

// готовые идеи на главной
export const IDEAS=[
 {id:'yagoda',n:'Ягодная поляна',d:'Ванильный бисквит с клубникой и свежими ягодами',tiers:1,guests:10,sponge:'van',fill:'straw',coat:'milk',decor:['berry']},
 {id:'mango',n:'Фисташка и манго',d:'Мятное покрытие, манго-маракуйя и цветы из крема',tiers:2,guests:16,sponge:'pist',fill:'mango',coat:'mint',decor:['flower']},
 {id:'zoloto',n:'Шоколад и карамель',d:'Подтёки глазури, золотое драже и солёная карамель',tiers:2,guests:20,sponge:'choc',fill:'caramel',coat:'dark',decor:['drip','bead']},
 {id:'barhat',n:'Большой бархат',d:'Красный бархат с маскарпоне на три яруса',tiers:3,guests:44,sponge:'red',fill:'cream',coat:'lil',decor:['berry','flower']}];
// торт в ссылке: только латинские буквы, цифры и дефисы
export const pack=s=>['tort',s.guests,s.tiers,s.sponge,s.fill,s.coat,'d'+DE.map((d,i)=>s.decor.includes(d.id)?i:'').join(''),'t'+[...s.text.slice(0,18)].map(c=>c.codePointAt(0).toString(16).padStart(5,'0')).join('')].join('-');
export const unpack=h=>{const m=/^tort-(\d+)-([123])-([a-z]+)-([a-z]+)-([a-z]+)-d([0-3]*)-t((?:[0-9a-f]{5})*)$/.exec(h);if(!m)return null;const g=+m[1],t=+m[2],ok=(l,v)=>l.some(x=>x.id===v);
 if(g<MIN[t]||g>60||g%2||!ok(SP,m[3])||!ok(FL,m[4])||!ok(CO,m[5]))return null;
 return {guests:g,tiers:t,sponge:m[3],fill:m[4],coat:m[5],decor:DE.filter((_,i)=>m[6].includes(i)).map(d=>d.id),text:(m[7].match(/.{5}/g)||[]).map(x=>parseInt(x,16)).filter(c=>c>31&&c<0x110000).map(c=>String.fromCodePoint(c)).join('').slice(0,18)};};
