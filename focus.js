(()=>{
'use strict';
const by=id=>document.getElementById(id), home=by('today'), panel=by('eventsPanel'), now=()=>Date.now()/1000,
raw=(k,d={})=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},save=(k,d)=>localStorage.setItem(k,JSON.stringify(d)),
e=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),
get=async u=>{try{const r=await fetch(u,{cache:'no-cache',signal:AbortSignal.timeout(10000)});if(r.ok)return await r.json()}catch{}return {}},
pending=new Map(),
api=path=>{
 if(pending.has(path))return pending.get(path);
 const result=Promise.any(['https://api.alextask.ru','https://alextask-push.12dogswog76.workers.dev'].map(async root=>{
 const d=await get(root+'/api/'+path);
 if(d.error||!Object.keys(d).length)throw Error('offline');return d
 })).catch(()=>({})).finally(()=>pending.delete(path));
 pending.set(path,result);return result
},
date=t=>new Date(t*1000).toLocaleString('ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),
left=t=>{let m=Math.ceil((t-now())/60);return m<=0?'завершено':m>=1440?Math.floor(m/1440)+' дн. '+Math.floor(m%1440/60)+' ч.':Math.floor(m/60)+' ч. '+m%60+' мин.'},
key='alexey_zzz_v1', uid=localStorage.getItem(key+'_uid')||'', id=x=>x.n+'@'+x.start,
mark='ax-events-'+uid, done=raw(mark),norm=n=>n.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,''),
completed=x=>done[id(x)]||x.all>0&&x.got>=x.all;
let priorities={},rows=[],tab=0,loaded=false;
function events(){
 const list=rows.map(x=>({...x})), personal=panel?PLAN:raw(key+'_plan');
 for(const a of uid&&(!personal?.uid||personal.uid===uid)&&personal?.acts||[]){
 if(!a.n||!a.to)continue;
 let x=list.find(z=>(norm(z.n)===norm(a.n)||[norm(z.n),norm(a.n)].every(n=>n.startsWith('особ')&&n.includes('посетител')))&&Math.abs(z.end-a.to)<86400*3);
 if(!x)list.push(x={n:a.n,start:a.from||0,end:a.to});
 Object.assign(x,{got:+a.got||0,all:+a.all||0})
 }
 return list.sort((a,b)=>a.end-b.end)
}
const status=x=>x.end<=now()||completed(x)?2:x.start>now()?1:0;
let category='Все',scrollX=0,scrollY=0;
const day=86400, meta=[
 [/опасный штурм/i,'Эндгейм','Победи боссов этапа и набери очки.','до 300 полихромов'],
 [/оборона ши/i,'Эндгейм','Закрой критический узел с максимальными оценками.','до 780 полихромов'],
 [/локальный патруль/i,'Фарм','Пройди патруль до исчерпания дневных попыток.','Двойные награды'],
 [/twitch/i,'Внешние','Смотри трансляции на Twitch с привязанным аккаунтом.','Twitch Drops'],
 [/возвращение в риду/i,'Внешние','Приглашай возвращающихся друзей через веб-событие.','до 340 полихромов'],
 [/фонд риду/i,'Пропуск','Повышай уровень пропуска за недельные задания.','По уровню пропуска'],
 [/чай без церемоний/i,'Мини-игры','Выполни пять заказов на чаепитии.','300 полихромов · визитка',1601],
 [/невероятная сила/i,'Событие','С 20-го уровня Интернота после интермедии главы 1.',''],
 [/без места/i,'Коллаборация','Сними фильм с Кафкой и Зарянкой.','Пом-Пом · полихромы · пропуск',1651],
 [/новая поставка/i,'Вход','Зайди в игру 7 дней.','10 шифрокопий',0,7],
 [/эн-ноты/i,'Вход','Отмечай вход в игру.','10 банбулетов',0,7],
 [/звёздная встреча/i,'Вход','Собери отметки за семь дней.','240 полихромов · аксессуар',1661,7],
 [/особый посетитель|особая посетительница/i,'Вход','Зайди в игру и забери агента.','Зарянка · материалы до ур. 40',1661],
 [/рык и перья/i,'Испытание','Сыграй пробные этапы Рассвет и Зарянки.','Разовая награда за этапы',1601],
 [/энигма/i,'Эндгейм','Пройди испытание в Энигме лабиринта.',''],
 [/чик-щёлк/i,'Мини-игры','Проверь задания Чик-Щёлка в игре.',''],
 [/проба|зрителей/i,'Испытание','',''],
 [/децибелы|сюрприз/i,'Событие','','']
];
const facts=x=>meta.find(m=>m[0].test(x.n))||[null,x.kind==='Веб-событие'?'Внешние':x.kind||'Событие','',''];
const cat=x=>facts(x)[1],colors={'Вход':'#65dcb0','Фарм':'#e9c063','Внешние':'#a5a8b8','Эндгейм':'#f99983','Пропуск':'#cc9df9','Коллаборация':'#f5a1c7','Мини-игры':'#7bc6fc'};
const hue=x=>colors[cat(x)]||'#91affe';
const fmtDay=t=>new Date(t*1000).toLocaleDateString('ru',{day:'numeric',month:'short'});
const dailyKey=mark+'-daily',checks=raw(dailyKey),todayEU=()=>new Date((now()-10800)*1000).toISOString().slice(0,10);
function calendar(all){
 const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);
 const start=d.getTime()/1000,dates=Array.from({length:7},(_,i)=>start+i*7*day);
 const list=all.filter(x=>x.end>start&&x.start<start+49*day&&(category==='Все'?cat(x)!=='Внешние':cat(x)===category));
 return '<section id="axRoad"><header>Календарь на 7 недель · '+list.length+' <small>Потяни влево, чтобы увидеть следующие недели</small></header><div id="axTrack"><div class="roadGrid"><div class="roadHead">'+dates.map(t=>'<span>'+fmtDay(t)+' — '+fmtDay(t+6*day)+'</span>').join('')+'</div>'+
 list.map(x=>{
 const a=Math.max(0,(x.start-start)/day),b=Math.min(49,(x.end-start)/day);
 return '<div class="roadRow"><div><i style="left:'+((now()-start)/day*24)+'px"></i><button title="'+e(x.n)+' · '+date(x.end)+'" data-evt="'+all.indexOf(x)+'" style="--h:'+hue(x)+';left:'+a*24+'px;width:'+Math.max(3,(b-a)*24)+'px">'+'<span>'+(completed(x)?'✓ ': '')+e(x.n)+'</span></button></div></div>'
 }).join('')+'</div></div></section>'
}
function eventCard(x,i){
 const [,kind,info,loot,pic,days]=facts(x),active=x.start<=now()&&x.end>now();
 const count=checks[id(x)]||[],reward=x.all?x.got+' / '+x.all+' полихромов':loot;
 const official=/^https:\/\/zenless\.hoyoverse\.com\/ru-ru\/news\/\d+$/.test(x.article)&&/^https:\/\/fastcdn\.hoyoverse\.com\/content-v2\/nap\/[\w./%-]+$/.test(x.cover);
 const cover=official?'<a href="'+e(x.article)+'" target="_blank" rel="noopener noreferrer" title="Открыть анонс HoYoverse" style="float:right;margin:0 0 2px 6px"><img width="74" height="36" loading="lazy" referrerpolicy="no-referrer" style="border-radius:6px;object-fit:cover" src="'+e(x.cover)+'" alt="Анонс ↗"></a>':'';
 return '<article class="evZ" id="evt'+i+'" style="--h:'+hue(x)+'">'+
 (pic?'<img loading="lazy" src="img/zzz/agents/'+pic+'.png" alt="">':'')+
 '<div class="rowx"><strong>'+e(kind)+'</strong><span class="'+(active&&x.end-now()<day*3?'hotx':'')+'">'+(completed(x)?'Готово':status(x)===1?'Старт через '+left(x.start):left(x.end))+'</span></div><h3>'+cover+e(x.n)+'</h3>'+
 '<small>'+(x.start?fmtDay(x.start)+' — ':'до ')+date(x.end)+'</small><p>'+e(info)+'</p>'+
  (x.url?.startsWith('https://www.twitch.tv/')?'<a target="_blank" rel="noopener" href="'+e(x.url)+'">Забрать на Twitch ↗</a>':'')+
  (!x.all&&x.rewards?.length?'<div class="loot items">'+x.rewards.map(r=>'<span title="'+e(r.name)+'">'+(r.img?'<img loading="lazy" src="'+e(r.img)+'" alt="'+e(r.name)+'">':e(r.name)+' ')+e(r.amount)+'</span>').join('')+'</div>':'<div class="loot">'+(reward?'<i class="'+(/полихром/.test(reward)?'poly':'boxZ')+'"></i>'+e(reward):'<small>Награды не подтверждены</small>')+'</div>')+
 (x.all?'<progress value="'+x.got+'" max="'+x.all+'"></progress>':'')+
 (active?'<div class="rowx">'+(days?'<button data-day="'+i+'" '+(count.length>=days&&!count.includes(todayEU())?'disabled':'')+'>'+(count.includes(todayEU())?'Снять отметку':'Вход сегодня')+' · '+count.length+'/'+days+'</button>':'')+
 (x.all&&x.got>=x.all?'По данным хроники':'<label><input data-done="'+i+'" type="checkbox" '+(done[id(x)]?'checked':'')+'> Забрал награды</label>')+'</div>':'')+'</article>'
}
function refresh(){
 const all=events(),live=all.filter(x=>!status(x)&&cat(x)!=='Внешние'),urgent=live[0];
 if(home){
 sources[0]=loaded?(rows.length?"live":"missing"):"loading";
 agendas[0]=all.filter(x=>!status(x)).map(x=>({...x,g:0,pic:/^https:\/\/fastcdn\.hoyoverse\.com\//.test(x.cover)?x.cover:''}));
 drawAgenda();put('events','ZZZ · события',urgent?urgent.n:loaded?'Нет открытых':'Загрузка…',urgent?'До конца '+left(urgent.end)+' · всего '+live.length:'Календарь EU','zzz.html#events');return}
 by('urgentZ').innerHTML=urgent?'<button id="evQuick">События · '+live.length+' <b>'+left(urgent.end)+' →</b></button>':'';
 if(by('evQuick'))by('evQuick').onclick=()=>menuOpen('events',true);
 if(by('axTrack')?.clientWidth){scrollX=by('axTrack').scrollLeft;scrollY=by('axTrack').scrollTop}
 const groups=['Все',...new Set(all.filter(x=>x.end>now()).map(cat))];
 if(!groups.includes(category))category='Все';
 const valid=x=>category==='Все'?cat(x)!=='Внешние':cat(x)===category;
 panel.classList.add('ax');
 panel.innerHTML='<div class="rowx"><strong>Европа · время устройства</strong><a href="https://gachafans.com/ru/zzz/events" target="_blank" rel="noopener">GachaFans · календарь ↗</a><a href="https://avenshop.ru/blog/sobytiya-zenless-zone-zero-3-4" target="_blank" rel="noopener">AvenShop · обзор 3.4 ↗</a></div>'+
 '<div class="rowx">'+groups.map((g,i)=>'<button data-gr="'+i+'" class="'+(category===g?'sel':'')+'">'+e(i?g:'В игре')+'</button>').join('')+'</div>'+calendar(all)+
 '<div class="rowx">'+['Сейчас','Скоро','Завершены'].map((t,i)=>'<button data-tab="'+i+'" class="'+(tab===i?'sel':'')+'">'+t+' · '+all.filter(x=>valid(x)&&status(x)===i).length+'</button>').join('')+'</div><div class="evGrid">'+
 (all.map((x,i)=>status(x)===tab&&valid(x)?eventCard(x,i):'').join('')||(loaded?'В этой группе нет событий.':'Загрузка…'))+'</div>';
 const track=by("axTrack");
 track.scrollLeft=scrollX;track.scrollTop=scrollY;
 let drag=null,moved=false;
 track.onpointerdown=v=>{if(v.pointerType==='mouse'&&v.button===0){moved=false;drag=[v.clientX,track.scrollLeft]}};
 track.onpointermove=v=>{if(drag&&Math.abs(v.clientX-drag[0])>4){track.setPointerCapture(v.pointerId);moved=true;track.scrollLeft=drag[1]+drag[0]-v.clientX}};
 track.onpointerup=track.onpointercancel=()=>drag=null;
 panel.onclick=v=>{
 const t=(v.target.closest('button')||v.target).dataset;
 if(t.tab!=null){tab=+t.tab;refresh()}
 if(t.gr!=null){category=groups[t.gr];const subset=all.filter(valid);tab=[0,1,2].find(i=>subset.some(x=>status(x)===i))??0;refresh()}
 if(t.evt!=null&&!moved){const key=id(all[t.evt]);tab=status(all[t.evt]);refresh();const card=by('evt'+events().findIndex(x=>id(x)===key));if(card){card.scrollIntoView({block:'center'});card.classList.add('evtBlink')}}
 if(t.day!=null){const k=id(all[t.day]),day=todayEU(),a=checks[k]||[];checks[k]=a.includes(day)?a.filter(x=>x!==day):[...a,day];save(dailyKey,checks);refresh()}
 };
 panel.onchange=v=>{const x=all[v.target.dataset.done];if(x){done[id(x)]=v.target.checked;save(mark,done);refresh()}}
}

window.refreshFocus=refresh;
get('zzz-events.json').then(d=>{window.axPatch=d.patch;rows=d.events||[];priorities=d.priority||{};loaded=true;refresh();if(panel&&menuCur==='pull')drawPulls()});
setInterval(()=>{if(!document.hidden)refresh()},60000);

if(panel){
 let sessionUid='';
 const planKey=()=>'ax-save-'+(localStorage.getItem(key+'_uid')||sessionUid);
 let lastRead='',lastKey='';
 const channels=['2001','3001'];
 const latest=d=>Math.max(...channels.map(k=>+d['at'+k]||0));
 function receiveSignals(text){
   let data;
   try{data=JSON.parse(text)}catch{return}
   const active=localStorage.getItem(key+'_uid');
   if(!/^\d{8,12}$/.test(data?.uid)||(active&&String(data.uid)!==active)||!Number.isSafeInteger(data.at)||data.at>Date.now()+60000)return;
   if(!active)sessionUid=String(data.uid);
   const fk=planKey(),d=raw(fk);let changed=false;
   for(const [i,k] of channels.entries()){
     const x=data.channels?.[k],cap=90-i*10;
     if(!x||!Number.isInteger(x.remaining)||x.remaining<1||x.remaining>cap||data.at<=Math.max(d['at'+k]||0,d['edited'+k]||0))continue;
     d['partial'+k]=data.incomplete?.includes(k)===true;
     if(d['partial'+k]&&!d['backup'+k])d['backup'+k]=d['series'+k]||[];
     if(!d['partial'+k])delete d['backup'+k];
     d[k]=x.remaining;d['at'+k]=data.at;delete d['manual'+k];
     d['series'+k]=(Array.isArray(x.series)?x.series:[]).filter(z=>Number.isInteger(z?.count)&&z.count>0&&z.count<=cap&&typeof z.up==='boolean').slice(0,500).map(z=>({count:z.count,up:z.up,name:typeof z.name==='string'?z.name.slice(0,70):''}));
     d['g'+k]=typeof x.guaranteed==='boolean'?x.guaranteed:null;
     changed=true
   }
   if(data.schema===3&&data.archive&&data.at>(d.archiveAt||0)){
     d.archive??={};d.archiveAt=data.at;
     for(const k of ['1001','5001','special','sound']){
       const list=data.archive[k],cap=k==='5001'||k==='sound'?80:90;
       if(!Array.isArray(list))continue;
       const next=list.filter(x=>x&&Number.isInteger(x.count)&&x.count>0&&x.count<=cap&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=70).slice(0,500).map(({name,count,up})=>({name,count,up:up===true}));
       const old=d.archive[k]||[];
       const obs=data.observed?.[k],total=obs?.total;
       const valid=Number.isSafeInteger(total)&&total>=0&&Number.isSafeInteger(obs.named)&&obs.named>=0;
       const partial=data.incomplete?.includes(k)===true||next.length<old.length||next.length<list.length||(valid&&next.length!==total);
       d['partial'+k]=partial;
       if(next.length>old.length||!partial)d.archive[k]=next;
       delete d['observed'+k];
       if(valid)d['observed'+k]={named:obs.named,total,joined:!partial&&obs.joined===true&&obs.named<total};
     }
     changed=true
   }
   if(data.schema===3&&Number.isInteger(data.tapes)&&data.tapes>=0&&data.tapes<=9999999&&data.at>(d.tapeAt||0)){
     d.tapes=data.tapes;d.tapeAt=data.at;d.walletSchema=3;d.tapeSource='HoYoLAB';changed=true
   }
   if(data.schema===3&&Number.isInteger(data.poly)&&data.poly>=0&&data.poly<=9999999&&data.at>(d.polyAt||0)){
     d.poly=data.poly;d.polyAt=data.at;d.polySource='HoYoLAB';changed=true
   }
   if(changed)save(fk,d);
   if(window.drawForecast&&menuCur==='pull'&&(changed||lastKey!==fk))window.drawForecast()
 }
 window.addEventListener('ax-signals',ev=>receiveSignals(ev.detail));
 const incoming=()=>{try{receiveSignals(sessionStorage.getItem('ax-hoyo-in'))}catch{}};
 window.addEventListener('ax-hoyo-in',incoming);
 queueMicrotask(incoming);
 const nativeBridge=window.chrome?.webview;
 if(nativeBridge){
   nativeBridge.addEventListener('message',ev=>{if(typeof ev.data==='string'&&ev.data.startsWith('ax-signals:'))receiveSignals(ev.data.slice(11))});
   const readNative=()=>nativeBridge.postMessage('ax-signals?');
   readNative();window.addEventListener('focus',readNative);setInterval(()=>{if(!document.hidden&&menuCur==='pull')readNative()},60000)
 }
 function odds(k,remain,guar,budget){
   const weapon=k==='3001',cap=weapon?80:90,soft=weapon?65:74,win=weapon?.75:.5,base=weapon?.01:.006;
   // Распределение до следующего S для текущего счётчика и для нового цикла.
   function pmf(n){
     const result=[0];let alive=1;
     for(let j=1;j<=n;j++){
       const pull=cap-n+j,p=pull===cap?1:Math.min(1,base+Math.max(0,pull-soft+1)*(weapon?.07:.06));
       result.push(alive*p);alive*=1-p
     }
     return result
   }
   const first=pmf(remain),next=pmf(cap),dist=new Array(remain+cap+1).fill(0);
   first.forEach((v,i)=>{dist[i]+=v*(guar?1:win);if(!guar)next.forEach((u,j)=>dist[i+j]+=v*(1-win)*u)});
   let sum=0,median=0,p90=0;
   dist.forEach((v,i)=>{sum+=v;if(!median&&sum>=.5)median=i;if(!p90&&sum>=.9)p90=i});
   const chance=dist.slice(0,budget+1).reduce((a,b)=>a+b,0);
   return {median,p90,chance:budget>=remain+(guar?0:cap)?100:Math.min(99.9,Math.round(chance*1000)/10)}
 }

 window.drawForecast=()=>{
 const box=by('pullBox');if(!box)return;
 by('forecast')?.remove();
 const fk=planKey(),d=raw(fk),end=new Date(Date.now()+21*86400000).toISOString().slice(0,10);
 if(d.tapeSource==='HoYoLAB'&&d.walletSchema!==3){
   delete d.tapes;delete d.tapeSource;delete d.tapeAt
 }
 channels.forEach((k,i)=>{
   const st=pullStat(k),at=+d['at'+k]||0;
   if(d['manual'+k])return;
   if(st.s.length&&(!at||PULLS.at>at)&&(!sessionUid||localStorage.getItem(key+'_uid'))){
     d[k]=Math.max(1,90-i*10-st.pity);d['g'+k]=st.guar;
     d['history'+k]=true;delete d['at'+k];
   }else if(at){
     delete d['history'+k];
     if(d['g'+k]==null&&st.s.length&&90-i*10-st.pity===+d[k])d['g'+k]=st.guar
   }else if(d['history'+k]){delete d[k];delete d['history'+k];delete d['g'+k]}
 });
 box.insertAdjacentHTML('afterbegin','<section class="ax" id="forecast"><div id="axReceipt" role="status" aria-live="polite"></div><div class="tilex"><div class="rowx"><strong>Цель на баннер</strong><a target="_blank" rel="noopener" href="https://act.hoyolab.com/zzz/event/gacha-record/index.html?lang=ru-ru">История HoYoLAB ↗</a></div><div class="rowx"><input class="fillx" id="axName" placeholder="Кого коплю" value="'+e(d.name)+'"><label>До <input type="date" id="axUntil" value="'+e(d.until||end)+'"></label></div><div class="rowx"><label>Полихромы в наличии <small id="polySrc"></small> <input id="axPoly" style="width:95px" type="number" min="0" value="'+(+d.poly||0)+'"></label><label>Шифрокопии в наличии <small id="tapeSrc"></small> <input id="axTapes" style="width:75px" type="number" min="0" value="'+(+d.tapes||0)+'"></label></div><div id="axTotal"></div><details><summary>Настройки гаранта и расчёт прогноза</summary><p>При сборе расширение читает статистику HoYoLAB по UID. Для ввода вручную укажи остаток до S. Для возврата к истории очисти поле.</p>'+['2001','3001'].map((k,i)=>'<div class="rowx">'+(i?'Амплификатор':'Агент')+' <input style="width:80px" type="number" min="1" max="'+(90-i*10)+'" id="rem'+k+'" value="'+e(d[k]??'')+'" placeholder="до S"><label><input type="checkbox" id="gu'+k+'" '+(d['g'+k]?'checked':'')+'> Гарант лимитки</label></div>').join('')+'<p>Бюджет целиком направлен в один из двух каналов. Модель учитывает текущий счётчик, проигрыш и повторный S. Рост шанса оценочный с 74-й крутки для агента и 65-й для оружия. Показаны крутки от текущей позиции. История нужна для счётчика и гаранта, прошлое везение не меняет вероятность. Если данных нет, считаем с нуля. <a href="https://signalsearch.moe/guides/pity-model/" target="_blank" rel="noopener">Модель ↗</a></p><small>План при полном выполнении ежедневок и эндгейма. Учтены настройки магазина и пропуска. Из хроники учтены только активные события, заканчивающиеся до цели. Будущие подарки не заложены.</small></details></div></section>');
 const opts=(GUIDE?.banners?.list||[]).filter(b=>b.to>=new Date().toLocaleDateString('sv-SE')&&DB?.byId?.[b.id]?.rarity==='S');
 if(opts.length){
 const pick=document.createElement('select');pick.setAttribute('aria-label','Выбор баннера');pick.style.maxWidth='100%';
 pick.add(new Option('Выбрать из расписания…',''));
 opts.forEach((b,i)=>pick.add(new Option(DB.byId[b.id].ru+' · до '+b.to,i)));
 const chosen=opts.findIndex(b=>DB.byId[b.id].ru===by('axName').value);
 if(chosen>=0)pick.value=String(chosen);
 by('axName').before(pick);
 pick.onchange=()=>{const b=opts[pick.value];if(!b)return;by('axName').value=DB.byId[b.id].ru;by('axUntil').value=b.to;calc()}
 }
 by('forecast').lastElementChild.insertAdjacentHTML('beforeend','<section class="tilex" style="margin-top:12px"><small>Приоритет улучшений</small><div id="axPriority"></div></section>');
 const advice={
  1601:['sunbringer','Сигнатурное оружие повышает шанс критического попадания на 20 процентных пунктов в бою. Это снижает требование к дискам. M1 оставь следующим шагом.'],
  1661:['robin','Сигнатурное оружие помогает набрать HP и усиливает команду вне поля. Сначала забери бесплатную Зарянку за вход.'],
  1401:['alice','Сигнатурное оружие даёт больший личный прирост. M1 полезна для более стабильной ротации и снижения защиты врага.'],
  1651:['kafka','Предварительно. Если нет команды под аномалию, сначала закрой её состав. Затем рассматривай сигнатурное оружие, дубликат отложи.']
 };
 function recommend(){
   const b=opts.find(b=>DB.byId[b.id].ru.toLowerCase()===d.name.trim().toLowerCase());
   if(!b)return '<small>Выбери агента из расписания для сравнения M1 и оружия.</small>';
   const a=DB.byId[b.id],x=prog[b.id],w=engByName(b.eng||'')||DB.engById[14000+Number(b.id)],sig=!!w&&+x?.w?.id===+w.id,mind=x?.mind>=1;
   const pick=priorities[b.id],g=GUIDE?.agents?.[b.id],hand=advice[b.id],slug=hand?.[0]||b.slug;
   const url=pick?.source||(slug==='kafka'?'https://www.youtube.com/watch?v=uQ6MKtC9evs':hand?'https://www.tldrgacha.com/zzz/characters/'+slug:'https://www.prydwen.gg/zenless/characters/'+encodeURIComponent(slug));
   const best=g?.engines?.find(v=>v.r==='S1'&&engByName(v.n)?.id===w?.id),alt=g?.engines?.find(v=>v.r==='S1'&&engByName(v.n)?.id!==w?.id&&v.pct>0);
   const gap=best?.pct&&alt?.pct?Math.round((best.pct/alt.pct-1)*100):null;
   const lineup=squadIds(),wearer=Object.keys(prog).find(id=>+id!==+b.id&&w&&+prog[id]?.w?.id===+w.id&&prog[id]?.have);
   const shared=wearer&&DB.byId[wearer],teammate=shared&&lineup.some(id=>+id===+wearer)&&lineup.some(id=>+id===+b.id);
   const m1=sig||(!mind&&pick?.first==='m1');
   const head=shared&&!sig?(teammate?'Сигнатура занята в отряде':'Проверь имеющуюся сигнатуру'):sig&&mind?'Обе цели закрыты':m1?'Сначала M1':mind||hand||pick||gap>=10?'Сначала сигнатурное оружие':'Сохрани крутки до сравнения';
   const why=shared&&!sig?'Оружие экипировано у '+shared.ru+'. '+(teammate?'Для одновременной игры нужен второй амплификатор.':'Перед крутками проверь возможность перестановки.')+(mind?' M1 уже открыта.':''):sig?(mind?'Копи на следующего агента.':'Сигнатурное оружие уже экипировано. Повтор пока не нужен.'):mind?'M1 уже открыта. Следующее улучшение — оружие.':m1?'Гайд ставит первое усиление агента выше покупки оружия.':hand?.[1]||(pick?'В гайде оружие приоритетнее первой копии.':gap>=10?'Оценка по гайду. Прирост к альтернативе S1 около '+gap+'%. Прямого сравнения с M1 нет.':'Пока нет подтверждённого сравнения M1 с оружием.');
   return '<div class="priorityArt"><div><small>'+e(a.ru)+' · после M0</small><h3>'+head+'</h3><p>'+e(why)+'</p><a target="_blank" rel="noopener" href="'+e(url)+'">Открыть разбор ↗</a></div><aside><img src="'+e(imgUrl('agents',a.icon))+'" alt="'+e(a.ru)+'">'+(w?.icon?'<img src="'+e(imgUrl('engines',w.icon))+'" alt="'+e(w.ru)+'">':'')+'</aside></div>'
 }
 function receipt(){
   const stamp=latest(d);
   const html=channels.map((k,i)=>{
     const cap=i?80:90,num=+d[k],at=+d['at'+k]||0;
     if(!Number.isInteger(num)||num<1||num>cap)return '';
     const source=at?'HoYoLAB · '+new Date(at).toLocaleString('ru-RU'):d['history'+k]?'История из игры':'Введено вручную';
     return '<div class="tilex" style="border-color:var(--acc,#49bb84)"><small>'+(i?'Амплификатор':'Выделенный канал')+' · '+e(source)+'</small><b>До S осталось '+num+' '+plural(num,'крутка','крутки','круток')+'</b><progress value="'+(cap-num)+'" max="'+cap+'"></progress><small>После S · '+(cap-num)+' из '+cap+'</small></div>'
   }).join('');
   const seriesNames={'2001':'Агенты','3001':'Амплификаторы','1001':'Стабильный канал','5001':'Банбу',special:'Эксклюзивный показ',sound:'Звук на полную'};
   const series=[...channels,'1001','5001','special','sound'].map((k,i)=>{
     const items=i<2?d['series'+k]||[]:d.archive?.[k]||[];
     if(!items.length)return '';
     const obs=d['observed'+k];
     const detail=obs&&Number.isSafeInteger(obs.named)&&Number.isSafeInteger(obs.total)&&obs.named!==obs.total?
      '<p class="subx">HoYoLAB показал '+obs.named+' из '+obs.total+'. '+(obs.joined?'Из архива добавлено '+(obs.total-obs.named)+'.':'Сохранено '+items.length+'. Совпадение не подтверждено.')+'</p>':'';
     return '<section><b>'+seriesNames[k]+' · '+items.length+(d['partial'+k]?' · неполный архив':'')+'</b>'+detail+items.map(x=>'<div class="rowx"><span class="fillx">'+e(x.name||'Выпадение S')+'</span><strong>'+e(x.count)+'</strong><small>'+(i<2?(x.up?'Лимитный':'Стандартный'):'')+'</small></div>').join('')+'</section>';
   }).join('');
   const previous=!!by('axReceipt').querySelector('details[open]');
   by('axReceipt').innerHTML=html?'<div class="rowx"><strong>'+(stamp?'Получено из HoYoLAB':'Остаток до S')+'</strong></div><div class="gridx">'+html+'</div><p class="subx">При выпадении стандартного S следующий S этого канала гарантированно лимитный. При смене баннера счётчик сохраняется.</p>'+(series?'<details '+(previous?'open':'')+'><summary>История S из HoYoLAB</summary><small>'+(channels.some(k=>d['partial'+k])?'История загрузилась частично. ':'')+'Сначала новые. Число справа — сколько круток ушло на выпадение S. Отдельные A и B в этот список не входят.</small><div class="gridx">'+series+'</div></details>':''):'';

   lastKey=fk;lastRead=localStorage.getItem(fk)||'';
 }
 const calc=(ev)=>{
 if(planKey()!==fk)return window.drawForecast();
 for(const k of channels){
   const id=ev?.target?.id;
   if(id==='rem'+k||id==='gu'+k){
      d['manual'+k]=!!by('rem'+k).value;d['edited'+k]=Date.now();
      if(id==='rem'+k){delete d['at'+k];delete d['history'+k]}
      d['g'+k]=by('gu'+k).checked;
   }
   d[k]=by('rem'+k).value
 }

 const n=id=>Math.max(0,Math.floor(+by(id).value||0));
 if(ev?.target?.id==='axPoly'){d.polySource='';d.polyAt=Date.now()}
 by('polySrc').textContent=d.polySource?'· HoYoLAB':'· вручную';
 if(ev?.target?.id==='axTapes'){d.tapeSource='';d.tapeAt=Date.now()}
 Object.assign(d,{name:by('axName').value,until:by('axUntil').value,poly:n('axPoly'),tapes:n('axTapes')});
 const deadline=new Date(d.until+'T23:59:59').getTime()/1000;
 save(fk,d);receipt();by('tapeSrc').textContent=d.tapeSource?'· HoYoLAB':'';
 by('axPriority').innerHTML=recommend();
 if(!(deadline>now())){by('axTotal').textContent='Выбери будущую дату';return}
 const c=planCalc(deadline),total=Math.floor((d.poly+c.poly)/160)+d.tapes;
 const options=channels.map((k,i)=>{
   const st=pullStat(k),cap=90-i*10;
   if(d[k]&&!by('rem'+k).checkValidity())return 'Проверь остаток до S';
   const rem=+d[k]||Math.max(1,cap-st.pity),guar=!!d['g'+k],stats=odds(k,rem,guar,total);
   const sample=d['series'+k]?.length&&d['at'+k]?d['series'+k]:st.s.slice(1).reverse().map(z=>({count:z.pity,up:!z.std,name:z.n}));
   const mean=sample.length?Math.round(sample.reduce((s,x)=>s+x.count,0)/sample.length):null;
   const hist=mean?'<details><summary>Твои S · '+sample.length+' · в среднем за '+mean+'</summary><div class="signalChips">'+sample.slice(0,50).map(z=>'<span class="'+(z.up?'won':'')+'">'+(z.name?e(z.name)+' · ':'')+z.count+(z.up?' UP':' стандарт')+'</span>').join('')+'</div></details>':'';
   const split=i?'75/25':'50/50';
   return '<section><small>'+(i?'Оружие':'Агент · одна копия')+' · '+(guar?'гарант':split+(d['g'+k]==null?' по умолчанию':''))+'</small><strong>'+stats.chance.toLocaleString('ru')+'% <small>шанс получить</small></strong><div>50% за '+stats.median+' · 90% за '+stats.p90+'</div><small>'+(cap-rem>=st.kind.soft-1?'Шанс S уже повышен':'Рост шанса S через '+(st.kind.soft-(cap-rem))+' '+plural(st.kind.soft-(cap-rem),'крутку','крутки','круток'))+'</small>'+hist+'</section>'
 });
 by('axTotal').innerHTML='<div class="budgetLine"><strong>К '+e(new Date(deadline*1000).toLocaleDateString('ru'))+' ≈ '+total+' '+plural(total,'крутка','крутки','круток')+'</strong><span>Сейчас '+(Math.floor(d.poly/160)+d.tapes)+' · заработаешь ещё ≈ '+c.pulls+'</span></div><div class="signalOdds">'+options.join('')+'</div>'
 };by('forecast').oninput=calc;calc();
 };
 function transferred(){
   const d=raw(planKey());
   if(!latest(d))return;
   if(menuCur!=='pull')menuOpen('pull',true);else window.drawForecast();
   requestAnimationFrame(()=>by('axReceipt')?.scrollIntoView({block:'start'}))
 }
 window.addEventListener('ax-pity',transferred);
 function syncTransfer(){
   const k=planKey();
   if(menuCur==='pull'&&(lastKey!==k||lastRead!==(localStorage.getItem(k)||''))){
     if(latest(raw(k)))transferred();else window.drawForecast()
   }
 }
 window.addEventListener('focus',syncTransfer);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncTransfer()});
 window.addEventListener('storage',v=>{if(v.key===planKey())syncTransfer()});
 if(by('pullBox')?.children.length)window.drawForecast();
 return
}
const labels={energy:'Батарея ZZZ',resin:'Смола Genshin',genProfile:'Профиль Genshin',pulls:'Крутки ZZZ',deadlines:'Ближайшие сроки',codes:'Промокоды',banner:'Баннеры',events:'События ZZZ',nte:'События NTE',ef:'События Endfield',gen:'События Genshin'},
prefs=raw('ax-home'),cards={},games=['zzz','nte','ef'],titles=['ZZZ','NTE','Endfield','Genshin'],paths=['zzz.html','nte/','ef/'];
for(const k of ['events','nte','ef','banner'])prefs[k]??=true;
prefs.genProfile??=true;
prefs.art??=true;
const order=[...new Set([...(prefs.order||[]),...Object.keys(labels)])].filter(k=>Object.hasOwn(labels,k));
home.className='ax';home.innerHTML='<div class="rowx"><strong>Сегодня</strong><button id="axGo">Поиск · Ctrl K</button><button id="axEdit">Настроить</button></div><div id="axSetup" hidden></div><div id="axGrid" class="gridx"></div>';
let paintFrame=0;
function paint(){
 if(paintFrame)return;
 paintFrame=requestAnimationFrame(()=>{
   paintFrame=0;
   const grid=by('axGrid');
   if(!grid)return;
   by('homeEvents').hidden=!!prefs.hideAgenda;
   by('feed').hidden=!!prefs.hideFeed;
   const items=order.filter(k=>!prefs[k]&&cards[k]);
   for(const node of [...grid.children])if(!items.includes(node.dataset.widget))node.remove();
   items.forEach((k,i)=>{
     let node=grid.querySelector('[data-widget="'+k+'"]');
     if(!node||node._html!==cards[k]){
       const t=document.createElement('template');t.innerHTML=cards[k];
       const fresh=t.content.firstElementChild;
       fresh.dataset.widget=k;fresh._html=cards[k];
       if(node)node.replaceWith(fresh);
       node=fresh;
     }
     if(grid.children[i]!==node)grid.insertBefore(node,grid.children[i]||null);
   });
 })
}
function put(k,t,b,s,url){cards[k]='<a class="tilex" href="'+url+'"><small>'+e(t)+'</small><b>'+e(b)+'</b><small>'+e(s)+'</small></a>';paint()}
// Подогреть текущие версии каталога и скриптов, пока открыта главная.
async function warmGame(game){
 if(!navigator.serviceWorker?.controller||document.hidden||navigator.connection?.saveData)return;
 try{
  const path=game+'/',opt={priority:'low',signal:AbortSignal.timeout(15000)};
  const html=await (await fetch(path+'index.html',opt)).text();
  const version=html.match(/src="(?:boot-)?app\.js\?v=(\d+)"/)?.[1];
  if(!version)return;
  for(const name of [(game==='ef'?'boot-app':'app')+'.js?v='+version,(game==='nte'?'start.json':'data/ef-db.json')+'?v=v'+version]){
    if(document.hidden)return;
    const r=await fetch(path+name,{priority:'low',signal:AbortSignal.timeout(15000)});
    if(r.ok)await r.arrayBuffer()
  }
 }catch{}
}
if(home)setTimeout(async()=>{await warmGame('nte');await warmGame('ef')},1800);
const covers=raw('ax-art-cache');
for(const k of games)if(!/^(?:img\/zzz\/agents|nte\/img\/art|ef\/img\/art)\/[\w.-]+$/.test(covers[k]))delete covers[k];
bannersArt();
function bannersArt(){
 save('ax-art-cache',covers);
 for(const game of [...games,'gen']){
 const img=document.querySelector('.gt-'+game+' .gt-art');if(!img)continue;
 img.dataset.default??=img.src;
 const to=prefs.art&&covers[game]?covers[game]:img.dataset.default;
 img.classList.toggle('bannerHero',to!==img.dataset.default);
 img.onerror=()=>{img.classList.remove('bannerHero');img.onerror=null;img.src=img.dataset.default};
 if(img.getAttribute('src')!==to)img.src=to;
 }
}
function setup(){
 by('axSetup').innerHTML='<button type="button" data-ax-history>История версий</button><hr><label><input id="axArt" type="checkbox" '+(prefs.art?'checked':'')+'> Обложки текущих баннеров</label>'+['hideAgenda','hideFeed'].map((k,i)=>'<label><input type="checkbox" data-show="'+k+'" '+(prefs[k]?'':'checked')+'> '+['События всех игр','Telegram'][i]+'</label>').join('')+'<hr>'+order.map((k,i)=>'<div class="rowx"><strong><label><input type="checkbox" data-show="'+k+'" '+(prefs[k]?'':'checked')+'> '+labels[k]+'</label></strong>'+(i?'<button data-up="'+i+'">Выше</button>':'')+'</div>').join('');
 prefs.order=order;save('ax-home',prefs);paint()
}
by('axSetup').onclick=v=>{let i=+v.target.dataset.up;if(i){order.splice(i-1,0,order.splice(i,1)[0]);setup()}};
by('axSetup').onchange=v=>{if(v.target.id==='axArt'){prefs.art=v.target.checked;bannersArt();setup();return}prefs[v.target.dataset.show]=!v.target.checked;setup()};
by('axEdit').onclick=()=>{setup();by('axSetup').hidden=!by('axSetup').hidden};

let today=new Date().toLocaleDateString('sv-SE');
const agendas=[[],[],[],[]],links=['zzz.html#events','nte/#ban','ef/#cal','gen/#events'],popup=by('eventInfo'),content=popup.querySelector('div');
const sources=["loading","loading","loading","loading"];
let gameFilter=-1,expanded=raw("ax-agenda-expanded",false),agenda=[],groupHTML={};
const shortDate=t=>new Date(t*1000).toLocaleDateString('ru',{day:'numeric',month:'short'});
const until=x=>x.dayOnly?'До '+shortDate(x.end-1):left(x.end);
function meter(v){
 return Number.isFinite(v)?'<div class="meter"><i style="width:'+Math.min(100,Math.max(0,100*v))+'%"></i></div>':''
}
function tile(k,title,value,sub,ratio,url){
 const tag=url?'a':'button';
 cards[k]='<'+tag+' class="tilex" '+(url?'href="'+url+'"':'data-open="'+k+'"')+'><small>'+e(title)+'</small><b>'+e(value)+'</b>'+meter(ratio)+'<small title="'+e(sub)+'">'+e(sub)+'</small></'+tag+'>';
 paint()
}
function pullTile(){
 const owner=localStorage.getItem(key+'_uid'),d=owner?raw('ax-save-'+owner):{},n=+d[2001];
 const ok=n>=1&&n<=90;
 tile('pulls','Крутки ZZZ',ok?n+' до S':'Открыть крутки',ok?'Выделенный канал'+(d.g2001?' · гарант':''):'Нет данных о счётчике',ok?1-n/90:null,'zzz.html#pull')
}
function showInfo(title,html){
 content.innerHTML='<h2>'+e(title)+'</h2>'+html;popup.scrollTop=0;
 if(!popup.open)popup.showModal()
}
function details(x){
 const rewards=x.all?x.got+' / '+x.all+' полихромов':x.rewards?.map(y=>y.amount+' '+y.name).join(' · ');
 const source=[x.article,x.url].find(u=>/^https:\/\/(?:zenless\.hoyoverse\.com|endfield\.wiki\.gg|www\.twitch\.tv)\//.test(u));
 const info=x.g===0?facts(x):[];
 showInfo(x.n,'<p>'+titles[x.g]+' · '+(x.start?shortDate(x.start)+' — ':'до ')+(x.dayOnly?shortDate(x.end-1):date(x.end))+'</p>'+
 (x.pic?'<img alt="" src="'+e(x.pic)+'">':'')+(info[2]?'<p>'+e(info[2])+'</p>':'')+
 (rewards||info[3]?'<p>'+e(rewards||info[3])+'</p>':'')+
 '<a href="'+links[x.g]+'">События '+titles[x.g]+' →</a>'+(source?'<a target="_blank" rel="noopener noreferrer" href="'+e(source)+'">Открыть источник ↗</a>':''))
}
function drawAgenda(){
 agenda=agendas.flat().filter(x=>x.end>now()&&(!x.start||x.start<=now())).sort((a,b)=>a.end-b.end);
 const first=agenda[0];
 tile('deadlines','Ближайшие сроки',first?until(first):'Нет данных',first?titles[first.g]+' · '+first.n:'Календари игр',first?.start?(now()-first.start)/(first.end-first.start):null);
 const selected=agenda.filter(x=>gameFilter<0||x.g===gameFilter);
 const list=selected;
 const more=by('moreEvents'),grid=by('homeEvents').querySelector('.agenda');
 const short=selected.length<=(matchMedia('(max-width:760px)').matches?2:6);
 more.hidden=short;
 more.textContent=expanded?'Свернуть':'Развернуть';
 more.setAttribute('aria-expanded',String(expanded||short));
 grid.classList.toggle('compact',!expanded&&!short);
 const filters=by('homeEvents').querySelector('.filters');
 if(!filters.children.length)filters.innerHTML=['Все',...titles].map((t,i)=>'<button data-game="'+(i-1)+'"></button>').join('');
 for(const b of filters.children){
   const g=+b.dataset.game;
   b.textContent=(g<0?'Все':titles[g])+' · '+(g<0?agenda.length:agenda.filter(x=>x.g===g).length);
   b.classList.toggle('selected',g===gameFilter);b.setAttribute('aria-pressed',String(g===gameFilter))
 }
 const note=by('agendaStatus');
 const groups=[['backup','Резервная копия'],['missing','Нет связи'],['loading','Загрузка']];
 note.textContent=groups.map(([state,title])=>{
   const names=titles.filter((_,i)=>(gameFilter<0||gameFilter===i)&&sources[i]===state);
   return names.length?title+' · '+names.join(', '):''
 }).filter(Boolean).join('  /  ');
 note.hidden=!note.textContent;
 const html=list.map(x=>'<button class="event card g'+x.g+'" data-detail="'+agenda.indexOf(x)+'">'+
 (x.pic?'<img loading="lazy" alt="" referrerpolicy="no-referrer" src="'+e(x.pic)+'">':'<div class="calendar"><em>'+new Date((x.end-1)*1000).getDate()+'</em>'+new Date((x.end-1)*1000).toLocaleDateString('ru',{month:'short'})+'</div>')+
 '<span><b>'+titles[x.g]+'</b><strong>'+e(x.n)+'</strong><small>'+until(x)+'</small></span><i>›</i></button>').join('')||(sources.some((v,i)=>v==='loading'&&(gameFilter<0||gameFilter===i))?'':'<span>Нет доступных событий</span>');
 if(grid._last!==html){grid.innerHTML=html;grid._last=html}
}
function rowsList(xs){
 return xs.map(x=>'<button data-detail="'+agenda.indexOf(x)+'">'+titles[x.g]+' · '+e(x.n)+'<small>'+until(x)+'</small></button>').join('')
}
by('homeEvents').onclick=v=>{
 const b=v.target.closest('button');if(!b)return;
 if(b.dataset.detail!=null)return details(agenda[b.dataset.detail]);
 if(b.dataset.game!=null){gameFilter=+b.dataset.game;by('homeEvents').querySelector('.agenda').scrollTop=0}
 else if(b.id==='moreEvents'){expanded=!expanded;save('ax-agenda-expanded',expanded)}
 drawAgenda()
};
by('axGrid').onclick=v=>{
 const k=v.target.closest('[data-open]')?.dataset.open;if(!k)return;
 if(k==='deadlines'){
  const snapshot=agenda.slice();
  showInfo('Ближайшие сроки',rowsList(snapshot)||links.map((u,i)=>'<a href="'+u+'">'+titles[i]+'</a>').join(''));
  content.onclick=ev=>{const b=ev.target.closest('[data-detail]');if(b)details(snapshot[b.dataset.detail])}
 }else if(k==='banner'){genAgenda.then(d=>showInfo(labels[k],(groupHTML[k]||'')+'<a href="gen/#banner">Genshin · '+e(Date.parse(d.banner?.end)>Date.now()?d.banner.name:'Расписание')+'</a>'))}
 else showInfo(labels[k],groupHTML[k]||'Данные загружаются…')
};
pullTile();window.addEventListener('focus',pullTile);window.addEventListener('storage',pullTile);
async function energy(){
 let a=/^\d+$/.test(uid)?await api('zzz/hoyo/'+uid+'/note'):{},x=a.energy;
 const cached=raw('ax-note-'+uid);
 if(!x&&cached.energy&&Date.now()-cached.at<600000)x=cached.energy;
 tile('energy','Батарея ZZZ',x?x.cur+' / '+x.max:uid?'К хронике':'Войти в ZZZ',x?x.cur>=x.max?'Полная':'До полной '+left((a.energy?now():cached.at/1000)+x.restore):'Энергия и ежедневки',x?x.cur/x.max:null,'zzz.html')
}
energy();setInterval(()=>{if(!document.hidden)energy()},600000);
function genWidgets(){
 const p=raw('ax-gen-account',null);
 const hasAccount=p?.game==='genshin'&&Array.isArray(p.list);
 const valid=hasAccount&&Number.isFinite(p.at)&&p.resin!=null&&Number.isFinite(+p.resin)&&p.resin>=0&&p.resin<=200;
 if(valid){
  const full=p.at+(Number(p.recovery)>0?Number(p.recovery):Math.max(0,200-p.resin)*480)*1000;
  const amount=Math.max(+p.resin,Math.min(200,200-Math.ceil((full-Date.now())/480000)));
  const when=amount>=200?'Полная':'До полной '+left(full/1000);
  tile('resin',labels.resin,amount+' / 200',when+' · прогноз по снимку '+new Date(p.at).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),amount/200,'gen/#profile')
 }else tile('resin',labels.resin,'К импорту','Нужен снимок со смолой',null,'gen/#profile');
 const stats=hasAccount?[p.partial?'Витрина':'Персонажей '+p.list.length,p.achievements!=null?'Достижений '+p.achievements:'',p.stars!=null?'Бездна · '+p.stars+' ★':''].filter(Boolean).join(' · '):'Подключить профиль';
 tile('genProfile',labels.genProfile,hasAccount?(p.level?'Ранг '+p.level:'Героев '+p.list.length):'К импорту',stats,null,hasAccount?'gen/':'gen/#profile')
}
genWidgets();
setInterval(()=>{if(!document.hidden)genWidgets()},60000);
addEventListener('storage',e=>{if(e.key==='ax-gen-account'||!e.key)genWidgets()});
addEventListener('pageshow',genWidgets);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)genWidgets()});
delete covers.gen;
const genAgenda=get('gen/agenda.json');
genAgenda.then(data=>{
 if(/^[a-z0-9_]+$/.test(data.cover)&&Date.parse(data.banner.end)>Date.now())covers.gen='gen/img/'+(data.art?'art_':'')+data.cover+'.webp';else delete covers.gen;
 bannersArt();
 const completed=raw('ax-gen-marks',{});
 agendas[3]=data.events.filter(x=>!completed['ev'+x.name+x.start]).map(x=>({g:3,n:x.name,start:Date.parse(x.start)/1000,end:Date.parse(x.end)/1000,rewards:x.gem?[{name:'камней Истока',amount:x.gem}]:[]}));
 sources[3]='loaded';
 const live=agendas[3].filter(x=>x.start<=now()&&x.end>now()).sort((a,b)=>a.end-b.end);
 tile('gen','События Genshin',live.length+' сейчас',live.length?until(live[0]):'Календарь',null,links[3]);
 if(Date.parse(data.banner.end)>Date.now())document.querySelector('.gt-gen div span').textContent='Баннер · '+data.banner.name;
 drawAgenda()
}).catch(()=>{sources[3]='missing';drawAgenda()});
const jumps=[['Genshin Impact','gen/'],['Genshin · карта','gen/#map'],['Genshin · события','gen/#events'],['Мои дела','index.html'],['Деньги','money.html'],['Новости','#news'],['ZZZ · события','zzz.html#events'],['ZZZ · прогноз круток','zzz.html#pull'],['NTE · карта','nte/#map'],['Endfield · фабрика','ef/#fac']];
games.forEach((g,i)=>{jumps.push([titles[i],paths[i]],[titles[i]+' · коды',paths[i]+'#codes'],[titles[i]+' · баннеры',paths[i]+'#'+['banner','ban','cal'][i]])});
const palette=document.createElement('dialog');palette.className='ax';document.body.append(palette);
palette.innerHTML='<div class="rowx"><input class="fillx" placeholder="Поиск раздела" aria-label="Поиск раздела"><button>Закрыть</button></div><div></div>';
const q=palette.querySelector('input'),recent=raw('ax-recent',[]),fav=raw('ax-fav',[]);
function search(){
 palette.lastChild.innerHTML=jumps.map(([n,u],i)=>({n,u,i,rank:fav.includes(u)?-2:recent.includes(u)?recent.indexOf(u):10})).filter(x=>x.n.toLowerCase().includes(q.value.toLowerCase())).sort((a,b)=>a.rank-b.rank).map(({n,u,i})=>'<div class="rowx"><button data-star="'+i+'">'+(fav.includes(u)?'★':'☆')+'</button><a class="fillx" href="'+u+'">'+e(n)+'</a></div>').join('')
}
palette.onclick=v=>{const t=v.target;if(t.tagName==='A'){save('ax-recent',[t.getAttribute('href'),...recent.filter(x=>x!==t.getAttribute('href'))].slice(0,5));palette.close()}else if(t.dataset.star){let u=jumps[t.dataset.star][1];fav.includes(u)?fav.splice(fav.indexOf(u),1):fav.push(u);save('ax-fav',fav);search()}else if(t.tagName==='BUTTON')palette.close()};
q.oninput=search;q.onkeydown=v=>{if(v.key==='Enter')palette.querySelector('a')?.click()};
by('axGo').onclick=()=>{q.value='';search();palette.showModal();q.focus()};
document.addEventListener('keydown',v=>{if(v.ctrlKey&&v.code==='KeyK'){v.preventDefault();by('axGo').click()}});
function group(k,t,html){
 groupHTML[k]=html;
 tile(k,t,'По играм','Открыть список',null)
}
for(const k of ['energy','codes','deadlines'])if(!cards[k])tile(k,labels[k],'Загрузка…','',null,k==='energy'?'zzz.html':null);
Promise.all([...games,'gen'].map(async(g,i)=>{
 if(g==='gen'){const a=(await genAgenda).codes,marks=raw('ax-gen-marks'),n=a?.filter(k=>!marks[k]).length;return {total:a?.length,remaining:n,html:'<a href="gen/#codes">Genshin · '+(n??'нет связи')+'</a>'}}
 const d=await api(g+'/codes'),used=raw(i?g+'-codes-used':key+'_codes'),all=Array.isArray(d.list)?d.list:null,list=all?.filter(a=>!used[a.code]);
 return {total:all?.length,remaining:list?.length,html:'<a href="'+paths[i]+'#codes">'+titles[i]+' · '+(list?list.length+' '+e(list[0]?.code):'нет связи')+'</a>'}
})).then(xs=>{
 groupHTML.codes=xs.map(x=>x.html).join('');
 const total=xs.reduce((s,x)=>s+(x.total||0),0),remaining=xs.reduce((s,x)=>s+(x.remaining||0),0),partial=xs.some(x=>x.total==null);
 tile('codes','Промокоды',total?(total-remaining)+' из '+total:partial?'Нет связи':'Нет активных',partial?'Данные неполные':'Без отметки · '+remaining,total?(total-remaining)/total:null)
});
const active=x=>(x.to?.length>10?Date.parse(x.to)>Date.now():x.to>=today)&&(!x.from||(x.from.length>10?Date.parse(x.from)<=Date.now():x.from<=today)),decode=x=>String(x).replace(/&#x27;|&#39;/g,"'").replace(/&amp;/g,'&');
Promise.all([get('zzz-guide.json'),get('zzz-db.json'),get('nte/nte-guide.json'),get('nte/nte-db.json'),api('ef/events'),get('ef/data/ef-names.json')]).then(([z,zd,n,nd,f,fd])=>{
 const za=z.banners?.list?.find(active),na=n.banners?.find(x=>x.kind==='esper'&&active(x));
 if(za?.id)covers.zzz='img/zzz/agents/hero_'+encodeURIComponent(za.id)+'.webp';
 const art=nd.agents?.find(x=>x.slug===na?.slug)?.art;
 if(art)covers.nte='nte/img/art/'+encodeURIComponent(art);
 bannersArt();
 if(f.banners?.length)get('ef/data/ef-db.json').then(db=>{
 const hero=db.персонажи?.find(p=>p.имя===f.banners.find(active)?.name);
 if(hero?.арт){covers.ef='ef/'+hero.арт;bannersArt()}
 });
 const names=[x=>zd.agents?.find(y=>y.id==x.id)?.ru,x=>nd.agents?.find(y=>y.slug===x.slug)?.ru,x=>fd.оп?.[x.name]||fd.ор?.[x.name]||fd.банн?.[x.name]];
 group('banner','Баннеры · сейчас',[z.banners?.list,n.banners,f.banners].map((xs,i)=>{
 let list=[...new Set((xs||[]).filter(x=>active(x)&&(i!==0||zd.agents?.find(y=>y.id==x.id)?.rarity==='S')).map(x=>names[i](x)||decode(x.name)))];
 const caption=document.querySelector('[data-banner="'+games[i]+'"]');
 caption.textContent=list.length?'Баннер · '+list.slice(0,2).join(', '):'Открыть раздел';
 return '<a style="display:block;margin:4px 0" href="'+paths[i]+'#'+['banner','ban','cal'][i]+'">'+titles[i]+' · '+(e(list.slice(0,2).join(', '))||'Расписание')+(list.length>2?' +'+(list.length-2):'')+'</a>'
 }).join(''))
});
const stamp=(str,end=false)=>str?.length===10?new Date(str+(end?'T23:59:59.999':'T00:00:00')).getTime()/1000:Date.parse(str)/1000;
let loadingCalendars=false,calendarAt=0;
async function updateCalendars(){
 if(loadingCalendars)return;
 loadingCalendars=true;calendarAt=Date.now();
 today=new Date().toLocaleDateString('sv-SE');
 const backup=get('home-events.json');
 try{
  await Promise.all(['nte','ef'].map(async g=>{
   const i=games.indexOf(g),live=api(g+'/events');
   const ru=(await get(g+'/'+(g==='nte'?'nte-ev-ru.json':'data/ef-ev-ru.json'))).ev||{};
   function use(items,source){
    if(!Array.isArray(items))return false;
    const valid=items.filter(x=>x?.name&&!x.perm&&Number.isFinite(stamp(x.to,true)));
    if(!valid.length)return false;
    const rows=valid.map(row=>({g:i,n:ru[row.slug]||ru[row.name]||decode(row.name),start:stamp(row.from),end:stamp(row.to,true),dayOnly:row.to.length===10,url:row.url}));
    const current=rows.filter(x=>x.end>now()&&(!x.start||x.start<=now())).sort((a,b)=>a.end-b.end);
    if(source==='backup'&&!current.length)return false;
    agendas[i]=rows;
    sources[i]=source;
    const x=current[0];
    put(g,labels[g],x?x.n:'Нет срочных',x?until(x)+' · всего '+current.length:'Календарь',links[i]);
    drawAgenda();return true
   }
   const cached=backup.then(d=>{if(sources[i]==='loading')use(d[g],'backup')});
   const data=await live;
   if(!data.error&&use(data.events||data.list,'live'))return;
   await cached;
   sources[i]=agendas[i].some(x=>x.end>now()&&(!x.start||x.start<=now()))?'backup':'missing';
   if(sources[i]==='missing')put(g,labels[g],'Нет связи','Проверить сроки',links[i]);
   drawAgenda()
  }))
 }finally{loadingCalendars=false}
}
updateCalendars();
matchMedia('(max-width:760px)').addEventListener('change',drawAgenda);
window.addEventListener('online',()=>{calendarAt=0;checkCalendars()});
function checkCalendars(){
 if(document.hidden||Date.now()-calendarAt<(sources.some(v=>v!=='live')?60000:1800000)&&today===new Date().toLocaleDateString('sv-SE'))return;
 calendarAt=Date.now();updateCalendars();
 get('zzz-events.json').then(d=>{if(d.events?.length){rows=d.events;loaded=true;refresh()}})
}
document.addEventListener('visibilitychange',checkCalendars);
setInterval(checkCalendars,60000);
})();

