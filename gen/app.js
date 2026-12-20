'use strict';
const APP_VER='v10';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';'),fmt=d=>new Date(d).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),main=$('main'),dlg=$('#hero');
const pages={chars:'Персонажи',profile:'Импорт из игры',events:'События',banner:'Баннеры',codes:'Промокоды',teams:'Команды',tiers:'Тир-лист',farm:'План прокачки',weapons:'Оружие',sets:'Артефакты',pulls:'Молитвы',end:'Эндгейм',map:'Карта',history:'История'};
const tones={Пиро:'#9e4a43',Гидро:'#276798',Электро:'#6b508f',Крио:'#3c8193',Дендро:'#527835',Анемо:'#256c60',Гео:'#9b7332'};
const map='https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=ru-ru',hoyo='https://act.hoyolab.com/app/community-game-records-sea/index.html?lang=ru-ru#/ys';
const link=(url,title)=>'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+title+' ↗</a>';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('ax-gen-'+k))??f}catch{return f}};
const save=(k,v)=>localStorage.setItem('ax-gen-'+k,JSON.stringify(v));
let rank='C0',role='maindps';
let db,page,hero,sub='Сейчас',profile=read('account',null),marks=read('marks',{}),stock=read('stock',{}),q='',el='',weapon='',filter='Все',rare=0,mode='Сейчас',build=0;
const by=s=>db.agents.find(x=>x.slug===s),mine=x=>profile?.list?.find(y=>x.id&&x.id===y.id||x.name===y.name||x.slug==='traveler_'+String(y.element).toLowerCase()&&[10000005,10000007].includes(y.id));
const img=x=>'<img alt="" loading="lazy" src="img/'+esc(x.slug)+'.webp">',tag=s=>'<span class="tag">'+esc(s)+'</span>',empty='<p class="dim">Нет записей по этому фильтру</p>';
const row=(k,v)=>'<div class="line"><span class="dim">'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
const pageBtn=k=>'<button data-page="'+k+'" aria-pressed="'+(page===k)+'">'+pages[k]+'</button>';
const button=(a,k,title,on=false)=>'<button data-'+a+'="'+esc(k)+'" aria-pressed="'+on+'">'+esc(title)+'</button>';
const check=(k,title)=>'<label><input type="checkbox" data-mark="'+esc(k)+'" '+(marks[k]?'checked':'')+'> '+esc(title)+'</label>';
const options=(a,v)=>a.map(n=>'<option '+(n===v?'selected':'')+'>'+esc(n)+'</option>').join('');
const search=()=>'<input type="search" placeholder="Поиск по названию" aria-label="Поиск" id="query" value="'+esc(q)+'">';
const matches=s=>s.toLowerCase().includes(q.trim().toLowerCase());
function bestRanks(roles){
 const ranks=new Map();
 for(const role of Object.values(roles||{})){
  for(const [tier,ids] of Object.entries(role)){
   const value=Number(tier.replace(/^T/,''));
   if(!Number.isFinite(value))continue;
   for(const slug of ids)ranks.set(slug,Math.min(value,ranks.get(slug)??Infinity));
  }
 }
 return ranks
}
function elementFilter(k){
 return '<button class="elementFilter" data-element="'+k+'" title="'+k+'" aria-pressed="'+(el===k)+'">'+(elementIcon(k)||k)+'<span></span></button>'
}
function grid(){
 const pool=db.agents.filter(x=>(!weapon||weapon===x.weapon)&&(!rare||rare===x.rare)&&matches(x.name+' '+x.slug+' '+x.region)&&(filter==='Все'||(filter==='Мои'?mine(x):filter==='Избранное'?marks['fav'+x.slug]:marks['plan'+x.slug])));
 for(const btn of document.querySelectorAll('.elementFilter')){
  const k=btn.dataset.element,count=pool.filter(x=>x.element===k).length;
  btn.querySelector('span').textContent=count;
  btn.setAttribute('aria-label',k+' · '+count);
 }
 const ranks=bestRanks(db.tiers['Общий']);
 const arr=pool.filter(x=>!el||el===x.element);
 arr.sort((a,b)=>b.rare-a.rare||(ranks.get(a.slug)??Infinity)-(ranks.get(b.slug)??Infinity)||a.name.localeCompare(b.name,'ru'));
 $('#num').textContent=arr.length+' / '+db.agents.length;
 $('#grid').innerHTML=arr.map(x=>'<div class="charCell"><button class="char '+(profile&&!profile.partial&&!mine(x)?'absent':'')+'" data-hero="'+x.slug+'" style="--tone:'+tones[x.element]+'"><img class="tileArt" alt="" loading="lazy" decoding="async" src="img/'+esc(x.art||x.slug+'.webp')+'"><span class="star">'+elementIcon(x.element)+x.rare+' ★</span>'+'<span class="nameplate"><b>'+esc(x.name.replace(/ \(.*\)$/,''))+'</b><small>'+esc(x.element)+' · '+esc(x.weapon)+'</small>'+(mine(x)?'<span class="lv">Ур. '+esc(mine(x).level)+' · C'+esc(mine(x).rank??'—')+'</span>':'')+'</span></button><button class="favMark" data-fav="'+x.slug+'" aria-label="Избранное · '+esc(x.name)+'" aria-pressed="'+!!marks['fav'+x.slug]+'">'+(marks['fav'+x.slug]?'★':'☆')+'</button></div>').join('')||(filter==='Мои'&&!profile?pageBtn('profile'):empty)
}
function ru(s){return String(s).replaceAll('&gt;','›').replaceAll('Anything','Любой').replaceAll('Level','Уровень').replaceAll(' or ',' или ').replaceAll('CRIT Rate','Шанс крита').replaceAll('CRIT DMG','Крит. урон').replaceAll('ATK','Сила атаки').replaceAll('DEF','Защита').replaceAll(' DMG Bonus',' урон').replaceAll(' DMG',' урон').replaceAll('Healing Bonus','Бонус лечения').replace(/\bEM\b/g,'Мастерство стихий').replaceAll('ER%','Восст. энергии %').replace(/Pyro|Hydro|Geo|Electro|Dendro|Anemo|Cryo/g,k=>({Pyro:'Пиро',Hydro:'Гидро',Geo:'Гео',Electro:'Электро',Dendro:'Дендро',Anemo:'Анемо',Cryo:'Крио'})[k]).replaceAll('Crit DMG','Крит. урон').replaceAll('Crit Rate','Шанс крита').replaceAll('Normal Attack','Обычная атака').replaceAll('Burst','Взрыв стихии').replaceAll('Skill','Элементальный навык').replaceAll('Elemental Mastery','Мастерство стихий').replaceAll('Energy Recharge','Восст. энергии')}
// Справочник 5★ +20. https://genshin-impact.pro/artefakty/
function mainValue(v){
 return ru(v).replaceAll('Healing%','Бонус лечения').replaceAll('DMG%','Бонус урона').replace(/Шанс крит\. попадания|Шанс крита|Крит\. урон|Бонус лечения|Восст\. энергии|Мастерство стихий|Бонус физ\. урона|Бонус \S+ урона|(?:Анемо|Гео|Гидро|Пиро|Крио|Электро|Дендро) урон%?|Бонус урона|Сила атаки%?|Защита%?|HP%?/g,k=>{
  const label=k.replace(/%$/,'');
  const value=({'Шанс крита':'31,1%','Шанс крит. попадания':'31,1%','Крит. урон':'62,2%','Бонус лечения':'35,9%','Восст. энергии':'51,8%','Мастерство стихий':'187','Бонус физ. урона':'58,3%','Защита':'58,3%'})[label]||'46,6%';
  return label+' '+value
 })
}
function goals(x,b,review=null){
 const a=mine(x),rows=[],notes=[],refs=[];
 function goal(key,title,min,max=min,unit='%'){
  const current=a?.stats?.find(([n])=>n===key)?.[1];
  const val=parseFloat(String(current).replace(/\s/g,'').replace(',','.'));
  const num=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});
  const gap=Number.isFinite(val)?Math.max(0,min-val):null;
  if(review)review.push({title,min,val,gap,unit});
  rows.push('<div class="goal"><span>'+title+'</span><b>'+num(min)+(max>min?'–'+num(max):'')+unit+'</b>'+(gap==null?'':'<small>'+'Сейчас '+num(val)+unit+'<br>'+(gap>.04?'Нужно ещё '+num(gap)+(unit?' п. п.':''):'Достигнуто')+'</small>')+'</div>')
 }
 const sets=new Map();
 for(const g of a?.gear||[]){const n=relicSet(g)?.name;if(n)sets.set(n,(sets.get(n)||0)+1)}
 const crit=/CRIT DMG|Крит\. урон/i.test((b.stats.circlet||[]).join(' '))||(!b.stats.circlet&&b.priority.some(v=>/крит|crit/i.test(v)));
 const support=['chevreuse','baizhu','dahlia','nilou'].includes(x.slug)&&b.stats.circlet?.[0]?.startsWith('HP');
 if(crit&&!support){
  const buffs={'Охотник Сумеречного двора':[36,'при трёх изменениях HP за 5 с'],'Обсидиановый фолиант':[40,'после расхода очков Ночного духа'],'Заблудший в метели':[40,'по замороженной цели'],'Эпохальное пришествие':[20,'для Крио урона со Звёздной искрой']};
  const active=Object.keys(buffs).find(k=>sets.get(k)>=4);
  const proposed=b.sets[0]?.length===1&&buffs[b.sets[0][0]]?b.sets[0][0]:null;
  const bonus=active?buffs[active][0]:0;
  goal('Шанс крит. попадания','Шанс крита',Math.min(70,100-bonus));
  goal('Крит. урон','Крит. урон',140);
  notes.push('Стартовый ориентир для крит-сборки · 70% / 140%. Бонусы оружия и команды в бою не учтены.');
  if(active||proposed){
   const set=active||proposed,[extra,when]=buffs[set];
   notes.push(set+' · '+(sets.get(set)||0)+'/4. '+(active?'Прибавка ':'При четырёх предметах прибавка ')+extra+'% к шансу крита '+when+'. Для 100% в бою хватит '+(100-extra)+'% вне боя.')
  }
  refs.push(link('https://www.hoyolab.com/article/3387747','Ориентир по критам'))
 }
 if(x.slug==='neuvillette'){
  goal('Макс. HP','HP',30000,35000,'');
  const amber=a?.weapon==='Прототип: Янтарь'&&Number(a.refine)===5;
  const tome=a?.weapon==='Обряд вечного течения'&&Number(a.refine)===1;
  if(amber||tome){
   goal('Восстановление энергии','Восст. энергии',100,amber?125:130);
   notes.push('Восстановление с '+(amber?'«Янтарём» R5':'«Обрядом» R1')+' · два навыка за ротацию, без Фишль и Фурины.');
   refs.push(link('https://keqingmains.com/ru/q/neuvillette/','KQM'))
  }else{
   goal('Восстановление энергии','Восст. энергии',130,145);
   notes.push('Со вторым Гидро ориентир по восстановлению снижается до 120–130%.')
  }
  refs.push(link('https://wotpack.ru/nevillet-v-genshin-impact-luchshij-bild/','Wotpack'))
 }
 if(x.slug==='chevreuse'||x.slug==='furina'){
  goal('Макс. HP','HP для пассивного навыка',40000,40000,'');
  refs.push(link(x.slug==='chevreuse'?'https://keqingmains.com/ru/q/chevreuse/':'https://keqingmains.com/q/furina-quickguide/','KQM'))
 }
 if(x.slug==='nahida'){
  goal('Мастерство стихий','Мастерство стихий',900,1000,'');
  notes.push('Для Нахиды вне поля, если у неё самое высокое мастерство в отряде.');
  refs.push(link('https://keqingmains.com/q/nahida-quickguide/','KQM'))
 }
 if(x.slug==='baizhu'||x.slug==='dahlia'||x.slug==='nilou'){
  const threshold={baizhu:50000,dahlia:40000,nilou:74445}[x.slug];
  goal('Макс. HP','HP · предел бонуса',threshold,threshold,'');
  notes.push('Верхний предел пассивного навыка. Прибавки команды могут закрыть часть цели.');
  refs.push(button('sub','Таланты и созвездия','Таланты'))
 }
 if(!rows.length&&x.base90){
  const base=x.base90;
  const w=db.weapons.find(t=>t.name===b.weapons[0]);
  const top=w?.levels?.at(-1);
  const bonus=k=>base.bonus==='FIGHT_PROP_'+k?base.value:0;
  const extra=k=>w?.stat?.replace(/%$/,'')===k?parseFloat(String(top?.[2]).replace(',','.'))||0:0;
  const mains=['sands','goblet','circlet'].map(k=>ru(b.stats[k]?.[0]||'').split(/ \/ | › | или | = /)[0]);
  const n=k=>mains.filter(t=>t.replace(' (Любой)','')===k).length;
  const target=(key,label,value,unit='')=>{value=Math.round(value);goal(key,label,value,value,unit)};
  if(n('Защита%'))target('Защита','Защита',base.defense*(1+bonus('DEFENSE_PERCENT')+.583*n('Защита%')+extra('Защита')/100));
  if(n('HP%'))target('Макс. HP','HP',base.hp*(1+bonus('HP_PERCENT')+(.466*n('HP%'))+extra('HP')/100)+4780);
  if(n('Сила атаки%')&&top)target('Сила атаки','Сила атаки',(base.attack+top[1])*(1+bonus('ATTACK_PERCENT')+.466*n('Сила атаки%')+extra('Сила атаки')/100)+311);
  if(n('Мастерство стихий'))target('Мастерство стихий','Мастерство стихий',bonus('ELEMENT_MASTERY')+187*n('Мастерство стихий')+extra('Мастерство стихий'));
  if(n('Восст. энергии'))target('Восстановление энергии','Восст. энергии',100+bonus('CHARGE_EFFICIENCY')*100+51.8+extra('Восст. энергии'),'%');
  if(n('Шанс крита')||n('Шанс крит. попадания'))goal('Шанс крит. попадания','Шанс крита',Math.round((5+bonus('CRITICAL')*100+31.1+extra('Шанс крит. попадания'))*10)/10);
  if(n('Бонус лечения'))goal('Бонус лечения','Бонус лечения',35.9,35.9);
  notes.push('Расчёт AlexTask · '+(w?w.name+' ур. 90, ':'')+'первый вариант каждого основного стата 5★ +20. Без доп. статов, эффектов оружия и наборов.');
  refs.push(link('https://genshin-impact.pro/artefakty/','Статы артефактов'))
 }

 return rows.length?'<section class="panel goals"><h2>Ориентиры вне боя · ур. 90</h2><div class="goalGrid">'+rows.join('')+'</div>'+notes.map(t=>'<small>'+esc(t)+'</small>').join('')+fold('Источники',refs.join(' '))+'</section>':''
}

function effectiveBuild(x,b){
 if(!b?.pryd)return b;
 const alt=x.builds.find(t=>!t.pryd);
 if(!alt)return b;
 const result={...b,stats:{...b.stats}};
 for(const [k,v] of Object.entries(alt.stats))if(!b.stats[k]?.length)result.stats[k]=v;
 for(const k of ['weapons','sets','priority','talents'])if(!b[k]?.length)result[k]=alt[k];
 return result
}
function guide(x){
 const b=x.builds.find(t=>t.pryd)||x.builds[build]||x.builds[0];if(!b)return empty;
 const alt=b.pryd?x.builds.find(v=>!v.pryd):null;
 const pryd=link('https://www.prydwen.gg/genshin-impact/characters/'+x.slug.replaceAll('_','-'),'Prydwen');
 const gb=link('https://genshin-builds.com/ru/character/'+x.slug,'Genshin Builds');
 const section=(name,body,backup=false)=>body?'<section class="panel"><h2>'+name+(backup?' · Genshin Builds':'')+'</h2>'+body+'</section>':'';
 const list=(name,v)=>v?.length?row(name,ru(v.join(' › ')).replaceAll('››','›')):'';
 const secondary=v=>v.map(t=>{
  const label=ru(t),value={'Крит. урон':'7,8%','Шанс крит. попадания':'3,9%','Мастерство стихий':'23','Восст. энергии':'6,5%','Сила атаки%':'5,8%','Сила атаки':'19','HP%':'5,8%','HP':'299','Защита%':'7,3%','Защита':'23'}[label];
  return value?label+' +'+value:label
 }).join(' › ');
 const attrs=v=>Object.entries({sands:'Часы',goblet:'Кубок',circlet:'Корона'}).map(([k,n])=>v.stats?.[k]?.length?row(n,mainValue(v.stats[k].join(' / '))):'').join('')+(v.priority?.length?row('Доп. статы · максимум за одно усиление',secondary(v.priority)):'')+list('Таланты',v.talents);
 const ws=b.weapons.length?b.weapons:alt?.weapons||[],sets=b.sets.length?b.sets:alt?.sets||[];
 const supplement=alt?{stats:Object.fromEntries(Object.entries(alt.stats).filter(([k])=>!b.stats?.[k]?.length)),priority:b.priority.length?[]:alt.priority,talents:b.talents.length?[]:alt.talents}:null;
 const combined=effectiveBuild(x,b);
 const buttons=b.pryd?'<b>Сборка · Prydwen</b>':x.builds.length===1?'<b>Сборка · Genshin Builds</b>':x.builds.map((v,i)=>button('build',i,'Genshin Builds · '+(i+1),i===build)).join('');
 const additional=supplement?attrs(supplement):'';
 return '<div class="row">'+buttons+'</div>'+
 goals(x,combined)+section('Основные статы · артефакты 5★ +20','<div class="guideSlots">'+attrs(b)+'</div>')+
 section('Дополнительные ориентиры',additional,true)+
 section('Оружие · по приоритету',ws.map((n,i)=>weaponInfo(n,null,(i+1)+'. ')).join(''),!b.weapons.length)+
 section('Артефакты',sets.map(a=>'<div class="combo">'+(a.length>2?'<small>Выбери два бонуса</small>':'')+a.map(n=>setInfo(n,a.length===1&&!n.endsWith(' set')?'4 предмета':'2 предмета')).join('')+'</div>').join(''),!b.sets.length)+
 '<div class="row">'+(b.pryd?pryd+(additional||!b.weapons.length||!b.sets.length?gb:''):gb)+'</div>'
}

function roster(){return db.agents.filter(x=>marks['plan'+x.slug])}
function render(){
 document.body.dataset.page=page;
 document.body.classList.remove('hideNav');
 $('#menu').setAttribute('aria-expanded',String(innerWidth>1100&&!['chars','map'].includes(page)));
 $('nav').innerHTML=Object.keys(pages).map(pageBtn).join('');
 updateBar();
 let h='<div class="line"><h1>'+pages[page]+'</h1><small id="num"></small></div>';
 if(page==='chars')h+='<div class="filters">'+search()+['Все','Мои','Избранное','В плане'].map(k=>button('filter',k,k,filter===k)).join('')+'<select id="weapon" aria-label="Оружие">'+options(['Оружие',...new Set(db.agents.map(x=>x.weapon))],weapon)+'</select></div><div class="filters">'+Object.keys(tones).map(elementFilter).join('')+[5,4].map(n=>button('rare',n,n+' ★',rare===n)).join('')+'<button data-reset>Сбросить</button></div>'+regions()+'<div class="grid" id="grid"></div>';
 if(page==='tiers'){
  const roles={maindps:'Основной урон',subdps:rank==='Общий'?'Поддержка уроном':'Вторичный урон',support:rank==='Общий'?'Поддержка и выживание':'Поддержка'};
  h+='<div class="row">'+Object.entries(roles).map(([k,v])=>button('role',k,v,k===role)).join('')+Object.keys(db.tiers).reverse().map(k=>button('rank',k,k,k===rank)).join('')+(rank==='Общий'?link('https://www.prydwen.gg/genshin-impact/tier-list','Prydwen · '+db.prydDate):link('https://genshin-builds.com/ru/tier-list','Genshin Builds'))+'</div><div class="filters">'+button('te','all','Все',!tierEl)+Object.keys(tones).map(k=>button('te',k,k,k===tierEl)).join('')+'</div>';
  for(const [i,ids] of Object.entries(db.tiers[rank][role]))h+='<div class="panel"><h2 class="gold">'+(rank==='Общий'?esc(i):['SS','S','A','B','C','D'][i])+'</h2><div class="tiers">'+ids.map(by).filter(x=>x&&(!tierEl||x.element===tierEl)).map(x=>'<button data-hero="'+x.slug+'">'+img(x)+esc(x.name)+'</button>').join('')+'</div></div>'
 }
 if(page==='teams')h+='<div class="filters">'+search()+'<select id="teamHero" aria-label="Персонаж"><option value="">Все персонажи</option>'+[...db.agents].sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(x=>'<option value="'+x.slug+'" '+(x.slug===teamHero?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>'+button('own',1,'Только мои',filter==='Мои')+'</div><div class="items" id="teams"></div>';
 if(['weapons','sets'].includes(page))h+='<div class="filters">'+search()+'</div><div class="items" id="catalog"></div>';
 if(page==='farm')h+=roster().length?'<div class="row">'+roster().map(x=>button('hero',x.slug,x.name)).join('')+'</div>'+farm(roster()):'<p>Открой карточку персонажа и отметь «В план прокачки».</p><div>'+pageBtn('chars')+'</div>';
 if(page==='map')h='<iframe title="Тейват" src="'+regionUrl(mapRegion)+'" allowfullscreen></iframe>';
 if(page==='events')h+=events();
 if(page==='banner')h+=(Date.parse(db.banner.end)>Date.now()?'<div class="items">'+db.banner.name.split(' и ').map(n=>{const x=db.agents.find(x=>x.name===n);return x?'<button class="banner" data-hero="'+x.slug+'">'+feature(x)+'<small>До '+fmt(db.banner.end)+'</small></button>':esc(n)}).join('')+'</div>':'<p>Ожидаем новый состав.</p>')+(Date.parse(db.banner.end)>Date.now()?'<h2>Воплощение божества</h2><div class="items">'+(db.banner.weapons||[]).map(n=>'<article class="item">'+weaponInfo(n)+'<small>До '+fmt(db.banner.end)+'</small></article>').join('')+'</div>':'')+'<div class="row">'+pageBtn('pulls')+link('https://gachafans.com/ru/genshin/banners','Все баннеры')+'</div>';
 if(page==='codes')h+='<p class="dim">По данным Ennead. Доступность проверяет HoYoverse при активации.</p><div class="items">'+db.codes.map(x=>'<article class="item"><h2>'+esc(x.code)+'</h2>'+x.rewards.map(t=>{const [key,v]=t.split(' ×');return material(db.rewards?.[key]||key,v)}).join('')+'<div class="row">'+link('https://genshin.hoyoverse.com/ru/gift?code='+x.code,'Активировать')+check(x.code,'Забрал')+'</div></article>').join('')+'</div>';
 if(page==='profile')h+=account();if(page==='end')h+=endgame();
 if(page==='history')h+='<section class="panel"><h2>Снимки HoYoLAB</h2>'+read('history',[]).map(x=>row(fmt(x.at),x.count+' персонажей · смола '+(x.resin??'—'))).join('')+'<p class="dim">Снимки сохраняются на этом устройстве при синхронизации.</p></section>';
 if(page==='pulls')h+='<section class="panel"><h2>Молитва события персонажа</h2><p class="dim">История молитв загружается из файла UIGF. Учитываются оба баннера персонажей. Проверь полноту истории.</p><input type="file" accept=".json" id="uigf"><p>'+esc(read(wishKey('wish'),{}).last||'')+'</p>'+[['gems','Камни Истока'],['fates','Переплетающиеся судьбы'],['pity','После последнего 5 ★']].map(([k,n])=>'<label class="line">'+n+'<input min="0" type="number" data-pull="'+k+'" value="'+Number(read(wishKey(k),0))+'"></label>').join('')+'<p>'+check(wishKey('guarantee'),'Следующий 5 ★ гарантированно баннерный')+'</p><div id="calc"></div></section>';
 main.innerHTML=h;dragCalendar();if(page==='chars')grid();if($('#catalog'))catalog();if($('#teams'))teams();if($('#calc'))calc()
}
function teams(){
 const used=new Set(),a=db.agents.flatMap(x=>x.teams).filter(t=>{
 const k=t.slice().sort().join();if(used.has(k))return false;used.add(k);
 return (!teamHero||t.includes(teamHero))&&t.every(s=>by(s))&&matches(t.map(s=>by(s).name+' '+s).join(' '))&&(filter!=='Мои'||t.every(s=>mine(by(s))))
 });$('#num').textContent=a.length;$('#teams').innerHTML=a.map(team).join('')||empty
}
function wishKey(k){return (profile?.uid?profile.uid+'-':'')+k}
function calc(){
 const total=Math.floor(read(wishKey('gems'),0)/160)+read(wishKey('fates'),0),n=90-read(wishKey('pity'),0);
 $('#calc').innerHTML=row('В наличии',total)+row('До следующего 5 ★ максимум',n)+row('До гарантии выбранного героя максимум',n+(marks[wishKey('guarantee')]?0:90))+row('Не хватает до гарантии',Math.max(0,n+(marks.guarantee?0:90)-total))
}
let pendingFile=null,fileRequest=0;
function coverage(p){
 const missing={details:'экипировка и таланты',world:'регионы',resin:'смола',abyss:'Витая Бездна'};
 const gaps=(p.missing||[]).map(k=>missing[k]).filter(Boolean);
 return '<div class="coverage">'+GenSnapshot.summary(p).map(([k,v])=>row(k,v)).join('')+'</div>'+
 (gaps.length?'<p class="gold">HoYoLAB вернул неполные данные · '+esc(gaps.join(', '))+'</p>':'')
}
function filePanel(){
 return '<section class="panel transfer"><div class="line"><h2>Снимок аккаунта</h2>'+(profile?'<button id="exportFile">Сохранить JSON</button>':'')+'</div>'+
 '<div id="dropArea"><b>Перетащи genshin.json сюда</b><small>Файл с устройства · до 2 МБ</small><button id="import">Выбрать файл</button><input id="file" type="file" accept=".json,application/json" hidden></div>'+
 '<div id="preview"></div><small>Файл обрабатывается на устройстве. Снимок содержит UID и игровой прогресс. Для обновления нужен новый экспорт. Молитвы импортируются отдельно.</small></section>'
}
function fileInstructions(){
 return '<section class="panel instructions"><h2>Как получить genshin.json</h2>'+
 '<p>Для первого экспорта нужен Chrome или Edge на компьютере. Готовый JSON можно открыть на другом устройстве без расширения.</p>'+
 '<div class="row"><a class="btn" href="genshin-export.zip" download>Скачать экспортёр · ZIP</a>'+link(hoyo,'Открыть HoYoLAB')+'</div>'+
 '<ol><li>Распакуй ZIP. В Chrome открой <code>chrome://extensions</code>, в Edge — <code>edge://extensions</code>.</li>'+
 '<li>Включи режим разработчика, нажми «Загрузить распакованное расширение» и выбери папку с manifest.json.</li>'+
 '<li>Войди в боевую хронику Genshin в HoYoLAB. На этой вкладке открой «AlexTask · Экспорт Genshin» в меню расширений.</li>'+
 '<li>Если играешь на нескольких серверах, укажи UID. Нажми «Получить данные», проверь профиль и скачай genshin.json.</li>'+
 '<li>Выбери файл здесь, проверь сводку и нажми «Импортировать».</li></ol>'+
 '<small>Экспортёр работает по клику на вкладке хроники. Для импорта не нужны cookies, пароль или токен.</small></section>'
}
function discardFile(){
 pendingFile=null;fileRequest++;
 if($('#preview'))$('#preview').replaceChildren()
}
async function previewFile(file){
 discardFile();
 const request=fileRequest;
 try{
  if(!file||!file.name.toLowerCase().endsWith('.json'))throw Error('Выбери файл genshin.json. Архив ZIP содержит экспортёр.');
  if(!file.size||file.size>2000000)throw Error('Файл пуст или больше 2 МБ.');
  const p=GenSnapshot.clean(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
  if(request!==fileRequest||!$('#preview'))return;
  const same=profile?.uid===p.uid;
  const warning=!profile?'':!same?'Будет заменён текущий профиль и сброшена история его снимков.':p.at<profile.at?'Этот файл старше текущего снимка.':p.partial&&!profile.partial?'В файле только публичная витрина.':'';
  pendingFile=p;
  $('#preview').innerHTML='<div class="line"><h3>UID '+esc(p.uid)+'</h3><small>'+esc(new Date(p.at).toLocaleString('ru-RU'))+'</small></div>'+coverage(p)+
  (warning?'<p class="gold">'+warning+'</p>':'')+'<div class="row"><button id="applyFile">Импортировать</button><button id="cancelFile">Отмена</button></div>';
  $('#preview').scrollIntoView({block:'nearest'})
 }catch(e){if(request===fileRequest)statusText(e instanceof SyntaxError?'В файле некорректный JSON.':e.message)}
}
function applyFile(){
 const p=pendingFile;if(!p)return;
 if(profile?.uid===p.uid&&(p.at<profile.at||(!profile.partial&&p.partial))&&!confirm('Заменить текущий снимок более старым или неполным?'))return;
 receive(p,true)
}
for(const type of ['dragenter','dragover','dragleave','drop'])document.addEventListener(type,e=>{
 const area=e.target.closest?.('#dropArea');if(!area)return;
 e.preventDefault();area.classList.toggle('drag',type==='dragenter'||type==='dragover');
 if(type==='drop')previewFile(e.dataTransfer.files[0])
});
function account(){
 const p=profile,local=!!window.chrome?.webview,ext=!!document.documentElement.dataset.genExtension;
 const connected=local||ext;
 const snapshot=p?'<section class="panel"><div class="line"><h2>UID '+esc(p.uid)+'</h2>'+pageBtn('chars')+'</div><p class="dim">'+(p.partial?'Витрина':p.source?'Открытый профиль':'Личный снимок')+' · '+esc(new Date(p.at).toLocaleString('ru-RU'))+'</p>'+coverage(p)+
 row('Ранг приключений',p.level??'—')+row('Достижения',p.achievements??'—')+row('Витая Бездна',p.abyss||'—')+'<button id="forget">Отвязать</button></section>':'';
 const uid='<section class="panel"><h2>Загрузка по UID</h2><p>Открытый профиль доступен через HoYoLAB или витрину Enka. Для витрины добавь героев в профиль игры и включи показ характеристик.</p><div class="row"><input id="uid" aria-label="UID" inputmode="numeric" placeholder="UID" maxlength="10" value="'+esc(p?.uid)+'"><button id="byUid">Открытый профиль</button>'+(connected?'<button id="personalUid">Мой UID</button>':'')+'</div>'+
 (connected?'<p><small>'+(local?'«Мой UID» проверяет локальный файл Загрузки / alextask-collect / genshin.json.':'«Мой UID» запрашивает личный профиль через расширение синхронизации.')+'</small></p><button id="sync">Синхронизировать</button>'+(local?'':'<p><label><input id="genAuto" type="checkbox" '+(read('auto',false)?'checked':'')+'> Повторять каждые 6 часов в Chrome</label></p>'):'<small>Закрытые данные доступны через импорт личного файла.</small>')+'</section>';
 return '<p id="syncStatus" role="status"></p><div class="transferGrid"><div class="stack">'+filePanel()+snapshot+'</div><div class="stack">'+uid+fileInstructions()+'</div></div>'
}

let mapRegion='';
function go(k,region=''){if(!Object.hasOwn(pages,k))return;mapRegion=region;discardFile();dlg.close();menu(false);page=k;teamHero='';q='';filter='Все';history.replaceState(null,'','#'+k);render();scrollTo(0,0)}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!db||b.closest('#weather'))return;
 const d=b.dataset;
 if(interact(b,d))return;
 if('region'in d)return go('map',d.region);
 if(d.page)return go(d.page);
 if(b.id==='menu'&&matchMedia('(min-width:1101px)').matches&&!['chars','map'].includes(page)){
  document.body.classList.toggle('hideNav');b.setAttribute('aria-expanded',String(!document.body.classList.contains('hideNav')));return
 }
 if(b.id==='menu')return menu(!$('aside').classList.contains('open'));
 if('close'in d)return dlg.close();
 if(d.hero){sub='Сейчас';build=0;return show(by(d.hero))}
 if(d.sub){sub=d.sub;return show(hero)}
 if(d.build){build=+d.build;return show(hero)}
 if(d.rank){rank=d.rank;return render()}
 if(d.role){role=d.role;return render()}
 if(d.element)el=el===d.element?'':d.element;
 else if(d.rare)rare=rare===+d.rare?0:+d.rare;
 else if(d.filter)filter=d.filter;
 else if(d.own)filter=filter==='Мои'?'Все':'Мои';
 else if('reset'in d){q=el=weapon='';rare=0;filter='Все'}
 else if(d.mode)mode=d.mode;
 else if(b.id==='import')return $('#file').click();
 else if(b.id==='cancelFile')return discardFile();
 else if(b.id==='applyFile')return applyFile();
 else if(b.id==='exportFile'){
  try{GenSnapshot.download(profile)}catch(e){statusText(e.message)}
  return
 }
 else if(b.id==='forget'){
  if(!confirm('Удалить локальный профиль и историю снимков?'))return;
  if(personalRequest){clearTimeout(personalRequest.timer);personalRequest=null;busy=false}
  profile=null;save('auto',false);save('account',null);save('history',[]);save('ignore',Date.now())
 }else if(b.id==='sync'){
  if(window.chrome?.webview){window.chrome.webview.postMessage('ax-gen?');return statusText('Читаю последний файл расширения. Для свежего снимка запусти синхронизацию в Chrome.')}
  return statusText(document.documentElement.dataset.genExtension?'Запрос в HoYoLAB…':'Нужно расширение AlexTask 2.7.5 в Chrome. После его перезагрузки обнови страницу.')
 }else return;
 render()
});
document.addEventListener('input',e=>{
 const b=e.target,d=b.dataset;
 if(b.id==='query'){q=b.value;if($('#grid'))grid();else if($('#teams'))teams();else catalog()}
 if(d.stock){stock[d.stock]=Math.max(0,Math.floor(+b.value));save('stock',stock);b.nextElementSibling.textContent='Нужно '+Math.max(0,d.total-stock[d.stock])}
 if(d.pull){const v=Math.max(0,Math.min(d.pull==='pity'?89:99999999,Math.floor(+b.value)));if(b.value&&+b.value!==v)b.value=v;save(wishKey(d.pull),v);calc()}
});
document.addEventListener('change',async e=>{
 const b=e.target,d=b.dataset;
 if(b.id==='genAuto')save('auto',b.checked);
 if(b.id==='weapon'){weapon=b.selectedIndex?b.value:'';grid()}
 if(d.mark){marks[d.mark]=b.checked;save('marks',marks);if(d.mark.startsWith('ev')&&page==='events')b.closest('article').classList.toggle('done',b.checked);if(page==='pulls')calc()}
 if(b.id==='file'&&b.files[0]){const f=b.files[0];b.value='';await previewFile(f)}
});
let backdropStart=false;
function onBackdrop(e){
 const r=dlg.getBoundingClientRect();
 return e.target===dlg&&(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom)
}
dlg.addEventListener('pointerdown',e=>{backdropStart=onBackdrop(e)});
dlg.addEventListener('click',e=>{if(backdropStart&&onBackdrop(e))dlg.close();backdropStart=false});
dlg.onclose=()=>{dlg.classList.remove('open');if(page==='farm')render();if(page==='chars')grid()};
function receive(p,manual=false){
 if(p?.error)return statusText(p.error);
 if(!p||p.game!=='genshin'||!/^\d{8,10}$/.test(p.uid)||!Number.isFinite(p.at)||!Array.isArray(p.list)||!p.list.length||!p.list.every(a=>a&&typeof a.name==='string'&&Array.isArray(a.relics)))return statusText('Неполный снимок. Прежние данные сохранены.');
 if(!manual&&profile?.source&&p.uid!==profile.uid)return;
 if(!manual&&(p.at<=read('ignore',0)||p.at<=(profile?.at||0)))return statusText('Более свежего снимка пока нет.');
 if(!Array.isArray(p.fights??[])||!(p.fights||[]).every(f=>Array.isArray(f?.ids))||!Array.isArray(p.world??[])||!(p.world||[]).every(r=>typeof r?.name==='string')||!p.list.every(a=>Array.isArray(a.gear??[])&&(a.gear||[]).every(g=>g&&Array.isArray(g.subs??[]))&&Array.isArray(a.skills??[])&&(a.skills||[]).every(Boolean)&&Array.isArray(a.stats??[])&&(a.stats||[]).every(Array.isArray)))return statusText('Повреждённый файл хроники');
 if(profile?.uid&&p.uid!==profile.uid&&!confirm('Заменить профиль другим UID и сбросить историю снимков?'))return statusText('Профиль сохранён');
 const hist=profile?.uid===p.uid?read('history',[]):[];
 try{save('account',p)}catch{return statusText('Недостаточно места в браузере. Текущий профиль сохранён.')}
 profile=p;
 discardFile();
 let message='Снимок обновлён · Персонажей '+p.list.length;
 try{save('history',[{at:p.at,count:p.list.length,resin:p.resin},...hist.filter(x=>x.at!==p.at)].slice(0,60))}
 catch{localStorage.removeItem('ax-gen-history');message+=' · История не сохранилась'}
 if(db){render();statusText(message)}
 return true
}
addEventListener('ax-gen-result',e=>{try{receive(JSON.parse(e.detail))}catch{statusText('Ошибка импорта')}});
if(window.chrome?.webview){
 chrome.webview.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data.startsWith('ax-gen:'))try{const data=JSON.parse(e.data.slice(7));if(personalRequest)finishPersonal(personalRequest.uid,data);else receive(data)}catch{statusText('Не удалось прочитать снимок')}});
 chrome.webview.postMessage('ax-gen?')
}
let worker='…',busy=false,teamHero='',tierEl='',clock;
const icon=(n,size=36)=>{const i=db.icons?.[n];return i==null?'':'<i aria-hidden="true" class="pic" style="width:'+size+'px;height:'+size+'px;background-image:url(img/atlas'+(i>>8)+'.webp?v='+APP_VER+');background-position:'+((i%16)*100/15)+'% '+((i>>4)%16*100/15)+'%"></i>'};
const external=u=>{try{let a=new URL(u);return a.protocol==='https:'&&/\.(hoyolab|hoyoverse|mihoyo)\.com$/.test(a.hostname)?'<img alt="" loading="lazy" src="'+esc(a.href)+'">':''}catch{return ''}};
const countdown=t=>{let m=Math.max(0,Math.ceil(t/60000)),h=Math.floor(m/60);return h>=24?Math.floor(h/24)+' д. '+h%24+' ч.':h+' ч. '+m%60+' мин.'};
function updateBar(){
 if(!db)return;
 const p=profile,now=Date.now(),a=db.events.filter(x=>Date.parse(x.start)<=now&&Date.parse(x.end)>now&&!marks['ev'+x.name+x.start]).sort((a,b)=>Date.parse(a.end)-Date.parse(b.end));
 $('#urgent').textContent='События · '+a.length+(a.length?'   '+countdown(Date.parse(a[0].end)-now)+' →':'');
 $('#account').textContent=p?(p.partial?'Витрина · ':'↻ ')+p.uid:'Ввести UID';
 $('#ver').textContent=APP_VER+' · W'+worker;
 $('#back').hidden=page==='chars';
 const dot=$('#dot'),age=now-(p?.at||0);
 dot.className=busy?'busy':!p?'':age>86400000||p.partial?'old':'ok';
 dot.title=busy?'Обновление…':p?'Последний снимок · '+fmt(p.at)+(p.partial?' · неполный профиль':''):'Профиль не подключён';
 let r=$('#resin');r.hidden=p?.resin==null;
 if(!r.hidden){
 const full=Number(p.at)+(Number(p.recovery)||Math.max(0,200-p.resin)*480)*1000;
 const v=Math.max(+p.resin,Math.min(200,200-Math.ceil((full-now)/480000)));
 r.innerHTML='<span class="moon" style="--pct:'+v/2+'%">'+icon('Первородная смола',26).repeat(2)+'</span>'+v+' / 200';
 r.title=(v===200?'Заполнено':'До полной · '+countdown(full-now))+' · прогноз по снимку '+fmt(p.at)
 }
}
// HoYoLAB · map_id, центр (lat,lng), zoom. Для отдельных карт без центра нужен их штатный обзор.
const areas=new Map(Object.entries({
 'Мондштадт':[2,0,320,-1], 'Ли Юэ':[2,1990,-1480,-1],
 'Натлан':[2,4146,-9755,-1,'natlan'], 'Нод-Край':[2,-400,-10650,-1,'nod'],
 'Снежная':[2,-6780,-7000,-2], 'Пик ветров':[2,-1374,-342,0,'peak'],
 'Фонтейн':[2,-1190,-5249,-1], 'Сумеру':[2,3010,-4100,-1],
 'Инадзума':[2,5750,2300,-1], 'Разлом':[2,2993,-2518,0],
 'Драконий хребет':[2,1165,0,0], 'Верхнее ущелье Чэньюй':[2,23,-2739,0],
 'Южные холмы Чэньюй':[2,815,-2747,0], 'Гора Лайсинь':[2,817,-3566,0],
 'Долина Чэньюй':[2,450,-2980,-1], 'Энканомия':[7], 'Разлом: Подземные шахты':[9],
 'Море древности':[34,-15,-198,-1], 'Храм пространства':[37,14,82,-1,'temple'],
 'Древняя Священная гора':[36,203,80,-1,'mountain']
}));
function regionUrl(name){
 const area=areas.get(name);
 if(!area)return map;
 const [id,lat,lng,z]=area;
 return map+'#/map/'+id+(lat==null?'':'?center='+lat+','+lng+'&zoom='+z)
}
function regions(){
 const a=profile?.world;if(!a?.length)return '';
 return '<details class="regions panel"><summary>Исследование Тейвата<small>'+a.length+' рег.</small></summary><div>'+a.map(x=>{
  const local=areas.get(x.name)?.[4];
  const art=local?'<img loading="lazy" alt="" src="img/region_'+local+'.webp">':external(x.icon);
  const title=areas.has(x.name)?'Показать на карте · '+x.name:'Открыть карту Тейвата';
  return '<article>'+art+'<b>'+esc(x.name)+'</b><strong>'+esc(x.percent)+'%</strong><progress max="100" value="'+Number(x.percent)+'"></progress><button data-region="'+esc(x.name)+'" aria-label="'+esc(title)+'" title="'+esc(title)+'"></button></article>'
 }).join('')+'</div></details>'
}
main.addEventListener('error',e=>{
 if(e.target.matches?.('.regions img'))e.target.remove()
},true);
function feature(x){
 const a=mine(x);
 return '<div class="feature" style="--tone:'+tones[x.element]+'">'+(x.art?'<img class="splash" src="img/'+esc(x.fullArt||x.art)+'" alt="">':img(x))+'<div>'+tag(x.rare+' ★ · '+x.element)+'<h2>'+esc(x.name)+'</h2><p>'+esc([x.weapon,x.region,a?'Ур. '+a.level+' · C'+(a.rank??'—'):''].filter(Boolean).join(' · '))+'</p></div></div>'
}
function fold(label,body,cls=''){
 return '<details class="fold '+cls+'"><summary>'+label+'</summary><div class="info">'+body+'</div></details>'
}
function titleItem(n,hint='',image=icon(n,42)){
 return image+'<span><b>'+esc(n)+'</b>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</span>'
}
function material(n,v){
 const m=db.materials?.[n],label=titleItem(n+(v?' × '+v:''),m?.kind,icon(n,34));
 return m?fold(label,'<p>'+esc(m.desc)+'</p>'+m.sources.map(t=>'<div class="source">'+esc(t)+'</div>').join(''),'mat'):'<div class="missing">'+label+'<small>Описания пока нет</small></div>'
}
function weaponInfo(n,a=null,prefix=''){
 const w=db.weapons.find(t=>t.name===n);
 const hint=[a?.weaponLevel?'Ур. '+a.weaponLevel:'',a?.refine?'Пробуждение '+a.refine:'',w?.rare?w.rare+' ★':'',w?.weapon,w?.stat].filter(Boolean).join(' · ');
 const label=titleItem(prefix+n,hint,icon(n,48));
 if(!w)return fold(label,'Нет описания в справочнике');
 const ranks=w.ranks?.length?w.ranks:[w.effect||w.desc].filter(Boolean);
 const idx=Math.min(ranks.length,Math.max(1,Number(a?.refine)||1))-1;
 const levels=w.levels||[],last=levels.at(-1);
 return fold(label,(last?row('Базовая атака · ур. '+last[0],last[1])+(last[2]&&w.stat?row(w.stat||'Доп. характеристика',last[2]):''):'')+
 (w.passive?'<h3>'+esc(w.passive)+'</h3>':'')+
 (ranks.length>1?'<div class="refines">'+ranks.map((t,i)=>'<button data-refine="'+i+'" aria-pressed="'+(idx===i)+'">R'+(i+1)+'</button>').join('')+'</div>':'')+
 ranks.map((t,i)=>'<p class="effect" '+(idx===i?'':'hidden')+'>'+esc(t)+'</p>').join('')+
 (levels.length?fold('Характеристики по уровням',levels.map(([l,atk,val])=>row('Ур. '+l,atk+' АТК'+(val&&w.stat?' · '+val:''))).join('')):'')+
 (Object.keys(w.costs||{}).length?fold('Материалы всех возвышений',Object.entries(w.costs).map(([k,v])=>material(k,v)).join('')):'')+
 (w.desc&&w.desc!==ranks[0]?'<p class="dim">'+esc(w.desc)+'</p>':''),'weaponInfo')
}
function bonuses(s,count){
 if(!s)return '<small>Описание комплекта пока недоступно</small>';
 return [1,2,4].map(i=>s['effect'+i+'Pc']?'<p><b class="'+(count>=i?'activeSet':'gold')+'">'+i+' шт.'+(count>=i?' · активно':'')+'</b> '+esc(s['effect'+i+'Pc'])+'</p>':'').join('')+
 (s.domains||[]).map(t=>'<div class="source">'+esc(t)+'</div>').join('')+
 (s.parts?.length?fold('Предметы комплекта',s.parts.map(([n,type,desc])=>fold(titleItem(n,type,icon(n,32)),esc(desc))).join('')):'')
}
function setInfo(n,hint=''){
 const actual=db.sets.find(s=>s.name===n);
 if(actual)return fold(titleItem(n,hint),bonuses(actual));
 const group={
  'ATK +18% set':['Сила атаки +18%',/сил[ау] атаки.*18%/i],
  'HP +20% set':['HP +20%',/(HP|НР).*20%/i],
  'Energy Recharge +20% set':['Восстановление энергии +20%',/восстановления энергии.*20%/i],
  'Elemental Mastery +80 set':['Мастерство стихий +80',/мастерство стихий.*80/i],
  'Бонус Гидро урона +15% set':['Гидро урон +15%',/15% бонус Гидро/i],
  'Anemo DMG Bonus +15% set':['Анемо урон +15%',/15% бонус Анемо/i],
  'Бонус лечения':['Бонус лечения',/(эффективность|бонус) лечения/i],
  'Physical DMG +25% set':['Физический урон +25%',/физ.*урон.*25%/i]
 }[n];
 const matches=group?db.sets.filter(s=>group[1].test(s.effect2Pc)):[];
 return fold(titleItem(group?.[0]||ru(n),hint,icon(matches[0]?.name)),matches.map(s=>setInfo(s.name)).join('')||'Подходящие комплекты пока не найдены')
}
function relicSet(g){
 const id=g.icon?.match?.(/UI_RelicIcon_(\d+)_/)?.[1];
 return db.sets.find(s=>s.name===db.setIds?.[id]||s.name===g.set||s.name===g.name||s.parts?.some(p=>p[0]===g.name))
}
function relicStat(s){
 if(typeof s==='string')return s;
 const key=s?.appendPropId||s?.mainPropId;
 const label=statNames[key]||'Параметр';
 return label.replace(/ %$/,'')+' '+(s?.statValue??'')+(label.endsWith('%')?'%':'')
}
function compactStat(s){
 const t=relicStat(s),m=t.match(/^(.*?)\s+([+\d.,%]+)$/);
 const name=m?.[1]||t;
 const short={'Шанс крит. попадания':'КШ','Крит. урон':'КУ','Мастерство стихий':'МС','Восстановление энергии':'ВЭ','Восст. энергии':'ВЭ','Сила атаки':'АТК','Процент от силы атаки':'АТК','Процент от HP':'HP','Защита':'ЗАЩ','Процент от защиты':'ЗАЩ','Бонус лечения':'Лечение'}[name]||name.replace(/^Бонус (.+) урона$/,'$1');
 return '<span class="relicStat" title="'+esc(t)+'"><span>'+esc(short)+'</span><b>'+esc(m?.[2]?.replace('.',',')||'')+'</b></span>'
}
function artifacts(gear){
 const slots=['Цветок','Перо','Часы','Кубок','Корона'],items=Array(5).fill(null),unsorted=[],counts=new Map();
 for(const g of gear){
  const set=relicSet(g);
  if(set)counts.set(set,(counts.get(set)||0)+1);
  const part=set?.parts?.find(p=>p[0]===g.name);
  const fromIcon=({4:0,2:1,5:2,1:3,3:4})[g.icon?.match?.(/_(\d)$/)?.[1]];
  const i=fromIcon??(part?['Цветок','Перо','Пески','Кубок','Корона'].findIndex(v=>part[1]?.startsWith(v)):-1);
  const item={g,set,part:part||set?.parts?.[i]};
  if(i>=0&&!items[i])items[i]=item;else unsorted.push(item)
 }
 const blocks=[];
 const tile=(index,body,detail,label)=>{
  blocks.push('<div class="relicDetail" hidden id="piece'+index+'">'+detail+'</div>');
  return '<button class="piece" data-piece="'+index+'" aria-expanded="false" aria-controls="piece'+index+'" title="'+esc(label)+'">'+body+'</button>'
 };
 const tiles=items.map((entry,i)=>{
  const item=entry||unsorted.shift();
  if(!item)return '<div class="piece emptySlot">'+slots[i]+'<small>Нет данных</small></div>';
  const {g,set,part}=item;
  const name=part?.[0]||g.name||g.set||set?.name||'Артефакт';
  const picture=icon(g.name,58)||icon(g.icon,58)||icon(name,58)||external(g.icon)||icon(g.set,58);
  const head='<span class="slot">'+(entry?slots[i]:'Предмет')+' <b>'+(g.level!=null?'+'+Number(g.level):'')+'</b></span>';
  const detail='<h3>'+esc(name)+'</h3>'+(g.main?row('Основная характеристика',relicStat(g.main)):'')+(g.subs||[]).map(sub=>{const t=relicStat(sub),k=t.lastIndexOf(' ');return k<0?'<p>'+esc(t)+'</p>':row(t.slice(0,k),t.slice(k+1))}).join('')+
   (set?'<h3>'+esc(set.name)+' · '+counts.get(set)+' шт.</h3>':esc(g.set))+bonuses(set,counts.get(set))+(part?.[2]?'<p class="dim">'+esc(part[2])+'</p>':'');
  return tile(i,head+picture+'<span class="mainStat">'+(g.main?compactStat(g.main):'—')+'</span>'+(g.subs||[]).map(compactStat).join(''),detail,name)
 }).join('');
 const sets=[...counts].sort((a,b)=>b[1]-a[1]);
 const active=sets.filter(([s,n])=>[1,2,4].some(k=>n>=k&&s['effect'+k+'Pc']));
 const sixth=sets.length?tile(5,'<span class="slot">Комплекты</span>'+sets.map(([s,n])=>'<span class="setCount" title="'+esc(s.name)+'">'+icon(s.name,32)+'×'+n+'</span>').join('')+'<small>Активно · '+active.length+'</small>',sets.map(([s,n])=>'<h3>'+esc(s.name)+' · '+n+' шт.</h3>'+bonuses(s,n)).join(''),'Бонусы комплектов'):'<div class="piece emptySlot">Комплекты<small>Нет данных</small></div>';
 return '<div class="artifactRow">'+tiles+sixth+'</div>'+blocks.join('')
}

const symbols={
 'Макс. HP':'M12 20 4 12C-1 6 7 0 12 7C17 0 25 6 20 12Z',
 'Защита':'M12 2 21 6V12Q20 18 12 22Q4 18 3 12V6Z M12 6V18',
 'Сила атаки':'M20 3 19 9 10 18 6 14 15 5Z M4 12 12 20 M7 17 3 21',
 'Шанс крит. попадания':'M12 2V7M12 17V22M2 12H7M17 12H22M12 4A8 8 0 1 1 11.99 4M12 11V13',
 'Крит. урон':'M14 2 12 9 21 6 16 13 22 17 13 16 10 22 9 15 2 16 7 11 4 5 10 8Z',
 'Бонус лечения':'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
 'Бонус получаемого лечения':'M12 3V13M7 9 12 14 17 9M3 15 7 20H17L21 15',
 'Мастерство стихий':'M12 2 19 14H5Z M12 22 5 10H19Z',
 'Восстановление энергии':'M4 13A8 8 0 1 0 6 6L3 9M3 4V9H8M13 8 10 12H14L11 16'
};
function statRow(n,v,priority){
 const element=Object.keys(tones).find(k=>n.includes(k));
 const pic=element&&elementIcon(element)||'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(symbols[n]||'M12 2 21 12 12 22 3 12Z')+'"/></svg>';
 return '<div class="line stat'+(priority?' important':'')+'"'+(priority?' title="Приоритет по сборке"':'')+'>'+pic+'<span>'+esc(n)+'</span><b>'+esc(v)+'</b></div>'
}
function recommended(n,b){
 if(!b)return false;
 const key=n.replace('Макс. HP','HP').replace('Шанс крит. попадания','Шанс крита').replace('Восстановление энергии','Восст. энергии').replace(/^Бонус (.+) урона$/,'$1 урон');
 return ['sands','goblet','circlet'].some(k=>ru(b.stats?.[k]?.[0]||'').replaceAll('Шанс крит. попадания','Шанс крита').includes(key))||
  (b.priority||[]).slice(0,2).some(t=>ru(t).replaceAll('Шанс крит. попадания','Шанс крита').includes(key))
}
function compareGuide(x,a,b,weapon,gear){
 if(!b)return '';
 const goalsNow=[],actions=[];
 const detail=goals(x,b,goalsNow);
 const gaps=goalsNow.filter(t=>t.gap>.04);
 const w=db.weapons.find(t=>t.name===weapon);
 const top=w?.levels?.at(-1),now=w?.levels?.find(t=>t[0]===+a.weaponLevel);
 if(top&&a.weaponLevel&&a.weaponLevel<top[0]){
  const msg=now?'Базовая атака оружия '+now[1]+' → '+top[1]+' (+'+(top[1]-now[1])+')':'Базовая атака оружия до '+top[1];
  actions.push(row(weapon+' · ур. '+a.weaponLevel+' → '+top[0],msg+(top[2]&&w.stat?' · '+w.stat+' '+(now?.[2]?now[2]+' → ':'')+top[2]:'')))
 }
 if(b.weapons?.length&&weapon&&!b.weapons.includes(weapon))actions.push(row('Сравнить оружие с гайдом',b.weapons[0]));
 for(const g of gear){
  if(g.level==null||!g.main)continue;
  if(g.level>=20)continue;
  const main=relicStat(g.main),key=main.replace(/\s+[\d.,]+%?$/,'');
  const end=({'HP':'4 780','Сила атаки':'311','Крит. урон':'62,2%','Шанс крит. попадания':'31,1%','Мастерство стихий':'187','Восстановление энергии':'51,8%','Процент от силы атаки':'46,6%','Процент от HP':'46,6%','Процент от защиты':'58,3%'})[key];
  if(end&&Number.isFinite(+g.level))actions.push(row(g.name+' · +'+g.level+' → 5★ +20',main+' → '+end))
 }
 const advice=b.talents?.length?row('Приоритет талантов',ru(b.talents.join(' › '))):'';
 return fold('Сверка с гайдом · '+(gaps.length+actions.length)+' замечаний',
  (gaps.length?'<h3>В первую очередь</h3>'+gaps.map(t=>row(t.title,'+'+Number(t.gap.toFixed(1)).toLocaleString('ru-RU')+(t.unit==='%'?' п. п.':'')+' до цели')).join(''):'')+
  (actions.length?'<h3>Что даст улучшение</h3>'+actions.join(''):'')+advice+detail+
  (!detail?'<small>В этой сборке нет численных ориентиров.</small>':!goalsNow.some(t=>t.gap!=null)?'<small>В снимке нет значений для сравнения.</small>':''))
}
function current(x,a){
 if(!a)return '<section class="panel"><p>'+(profile&&!profile.partial?'Персонажа нет на аккаунте.':profile?'Героя нет в открытой витрине.':'Подключи профиль для просмотра сборки.')+'</p><div class="row">'+pageBtn('profile')+button('sub','Гайд','Открыть гайд')+'</div></section>'+guide(x);
 const w=a.weapon||db.weaponIds?.[a.weaponId],gear=a.gear?.length?a.gear:(a.relics||[]).map(name=>({name}));
 const b=effectiveBuild(x,x.builds.find(t=>t.pryd)||x.builds[build]||x.builds[0]);
 return (a.stats?.length?'<section class="panel"><h2>Характеристики</h2><div class="props">'+a.stats.map(([n,v])=>statRow(n,v,recommended(n,b))).join('')+'</div></section>':'')+
 compareGuide(x,a,b,w,gear)+'<section class="panel"><h2>Оружие</h2>'+(w?weaponInfo(w,a):'Нет данных')+'</section><section class="panel relics"><h2>Артефакты</h2>'+artifacts(gear)+'</section>'+
 '<section class="panel"><h2>Таланты · C'+esc(a.rank??'—')+'</h2>'+x.skills.slice(0,3).map(([n,s],i)=>fold(titleItem(n,'Ур. '+(a.skills?.find(t=>t.name===n)?.level??a.skills?.[i]?.level??a.talentMap?.[x.skillIds?.[i]]??'—'),icon(n,32)),esc(s))).join('')+'</section>'
}

const statNames=Object.fromEntries(Object.entries({ATTACK:'Сила атаки',HP:'HP',DEFENSE:'Защита',ATTACK_PERCENT:'Сила атаки %',HP_PERCENT:'HP %',DEFENSE_PERCENT:'Защита %',CHARGE_EFFICIENCY:'Восст. энергии %',CRITICAL:'Шанс крита %',CRITICAL_HURT:'Крит. урон %',ELEMENT_MASTERY:'Мастерство стихий',HEAL_ADD:'Лечение %',FIRE_ADD_HURT:'Пиро %',WATER_ADD_HURT:'Гидро %',ELEC_ADD_HURT:'Электро %',GRASS_ADD_HURT:'Дендро %',ICE_ADD_HURT:'Крио %',ROCK_ADD_HURT:'Гео %',WIND_ADD_HURT:'Анемо %',PHYSICAL_ADD_HURT:'Физ. урон %'}).map(([k,v])=>['FIGHT_PROP_'+k,v]));
function skills(x){
 return ['Таланты','Созвездия'].map((h,j)=>'<section class="panel"><h2>'+h+'</h2>'+(j?x.cons:x.skills).map(([n,s],i)=>'<details><summary>'+icon(n,32)+(j?'C'+(i+1)+(mine(x)?.rank>i?' ✓':'')+' · ':'')+esc(n)+'</summary><p>'+esc(s)+'</p></details>').join('')+'</section>').join('')
}
// У старых офлайн-копий есть только превью.
dlg.addEventListener('error',e=>{
 const pic=e.target;
 if(pic instanceof HTMLImageElement && pic.closest('.hart') && pic.getAttribute('src')?.startsWith('img/full_')){
  pic.src=pic.getAttribute('src').replace('img/full_','img/art_')
 }
},true);
function show(x){
 if(!x)return;
 hero=x;const own=mine(x);
 const tabs=['Сейчас','План','Гайд','Команды','Таланты и созвездия','Фарм'];
 const content=[()=>current(x,own),()=>plan(x),()=>guide(x),()=>'<div class="items">'+(x.teams.map(team).join('')||empty)+'</div>',()=>skills(x),()=>farm([x])][tabs.indexOf(sub)]();
 const color={Пиро:'#ff9176',Гидро:'#65baff',Электро:'#cd90ff',Крио:'#87e0f6',Дендро:'#b4e970',Гео:'#f7c468',Анемо:'#63e8be'}[x.element]||'#ffdfa1';
 const art='img/'+esc(x.fullArt||x.art||x.slug+'.webp');
 const star=!!marks['fav'+x.slug];
 const level=Number(own?.level);
 const portrait='<div class="hart"><img class="hbg" alt="" src="'+art+'"><div class="hfig '+(!x.art?'headOnly':'')+'"><img alt="" fetchpriority="high" src="'+art+'"></div>'+
 (level?'<div class="ring" style="--pct:'+Math.min(100,level/90*100)+'%"><b>'+level+'</b><small>уровень</small></div>':'')+
 '<div class="who">'+elementIcon(x.element)+'<b class="gold">'+x.rare+' ★</b> · '+esc(x.weapon)+(own?.rank!=null?' · C'+Number(own.rank):'')+'<h1>'+esc(x.name)+'</h1>'+esc([x.element,x.region,own?'Ур. '+own.level:''].filter(Boolean).join(' · '))+'</div></div>';
 dlg.innerHTML='<div id="sheet" style="--el:'+color+'"><div class="hero">'+portrait+'<div class="hbody"><div class="hhead"><div class="tabs">'+tabs.map(t=>button('sub',t,t.startsWith('Таланты')?'Таланты':t,t===sub)).join('')+'</div><button class="favorite" aria-label="В избранное" title="В избранное" aria-pressed="'+star+'" data-fav="'+x.slug+'">'+(star?'★':'☆')+'</button></div><div class="stack">'+content+'</div></div></div><div class="foot2">'+(x.builds.some(b=>b.pryd)?link('https://www.prydwen.gg/genshin-impact/characters/'+x.slug.replaceAll('_','-'),'Prydwen'):link('https://genshin-builds.com/ru/character/'+x.slug,'Гайд'))+link(hoyo,'HoYoLAB')+check('plan'+x.slug,'В план')+'<button data-close>Закрыть</button></div></div>';
 if(!dlg.open)dlg.showModal();
 dlg.classList.add('open')
}
function elementIcon(k){
 return db.elements?.[k]?'<img class="elementIcon" alt="" src="'+db.elements[k]+'">':''
}

function plan(x){
 const a=mine(x),target=Math.max(read('goal'+x.slug,90),Number(a?.level)||1);
 return '<section class="panel"><h2>Цель прокачки</h2><label class="line">Уровень · '+(Number(a?.level)||1)+' → <select id="target">'+options([20,40,50,60,70,80,90].filter(v=>v>=(a?.level||1)),target)+'</select></label>'+check('plan'+x.slug,'Включить в общий расчёт')+'<p>На границе уровней считаем, что возвышение ещё не выполнено.</p></section>'+farm([x],true)
}
function team(t){
 const a=t.map(by).filter(Boolean);if(a.length!==4)return '';
 const els=[...new Set(a.map(x=>x.element))];
 const kind=[['Гидро','Дендро','Электро','Вегетация'],['Гидро','Дендро','Пиро','Цветение'],['Гидро','Крио','Заморозка'],['Крио','Пиро','Таяние'],['Гидро','Пиро','Пар'],['Электро','Дендро','Стимуляция'],['Электро','Пиро','Перегрузка'],['Электро','Гидро','Заряжен'],['Гидро','Дендро','Бутонизация']].find(arr=>arr.slice(0,-1).every(v=>els.includes(v)))?.at(-1)||a[0].element+' · '+a[0].name;
 return '<article class="item"><div class="line"><b>'+esc(kind)+'</b><small>'+(profile?a.filter(mine).length+' / 4 в профиле':'')+'</small></div><div class="team">'+a.map(x=>'<button data-hero="'+x.slug+'" style="background:linear-gradient('+tones[x.element]+',#101d30)">'+img(x)+esc(x.name)+'</button>').join('')+'</div></article>'
}
function farm(chars,goal=false){
 const sum={};let full=false;
 for(const x of chars){
 const from=Number(mine(x)?.level)||1,to=goal||page==='farm'?Math.max(from,read('goal'+x.slug,90)):90;
 const stages=(goal||page==='farm')&&x.stages?.length===6?x.stages.filter((s,i)=>[20,40,50,60,70,80][i]>=from&&[20,40,50,60,70,80][i]<to):[x.farm];
 if(stages[0]===x.farm)full=true;
 for(const group of stages)for(const [n,c] of Object.entries(group))sum[n]=(sum[n]||0)+c
 }
 const list=obj=>Object.entries(obj).map(([k,v])=>'<div class="supply">'+material(k,v)+'<span><input type="number" min="0" aria-label="В наличии" placeholder="Есть" data-stock="'+esc(k)+'" data-total="'+v+'" value="'+esc(stock[k])+'"> <output>Нужно '+Math.max(0,v-(stock[k]||0))+'</output></span></div>').join('');
 let html='<section class="panel"><h2>Возвышение · '+(full?'все этапы':'до цели')+'</h2><p class="dim">Укажи запасы материалов. Опыт и таланты считаются отдельно.</p>'+(list(sum)||'Больше возвышений не требуется')+'</section>';
 if(!goal&&chars.length===1&&chars[0].books?.length){
 const books={};for(const o of chars[0].books)for(const [k,v] of Object.entries(o))books[k]=(books[k]||0)+v;
 html+='<details class="panel"><summary>Один талант · с 1 до 10</summary>'+Object.entries(books).map(([n,v])=>material(n,v)).join('')+'</details>'
 }return html
}
function catalog(){
 const a=db[page].filter(x=>matches([x.name,x.weapon,x.stat,x.effect2Pc,x.effect4Pc].join(' ')));
 $('#catalog').innerHTML=a.map(x=>{
 const users=db.agents.filter(c=>c.builds.some(b=>x.weapon?b.weapons.includes(x.name):b.sets.some(g=>g.includes(x.name))));
 const sig=db.agents.find(c=>c.signature===x.name);
 const faces=(sig?[sig,...users.filter(u=>u!==sig)]:users).map(c=>'<button data-hero="'+c.slug+'" title="'+esc(c.name)+'" aria-label="'+esc(c.name)+'">'+img(c)+'</button>');
 return '<article class="item equipment">'+(page==='weapons'?weaponInfo(x.name):setInfo(x.name))+(sig?'<b class="gold">Сигнатурное · '+esc(sig.name)+'</b>':'')+(faces.length?'<div class="faces"><small>В сборках</small>'+faces.slice(0,6).join('')+(faces.length>6?'<details><summary>+'+(faces.length-6)+'</summary>'+faces.slice(6).join('')+'</details>':'')+'</div>':'')+'</article>'
 }).join('')||empty
}
function events(){
 const now=Date.now(),day=86400000,start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7);
 const range=x=>Date.parse(x.end)<now?'Архив':Date.parse(x.start)>now?'Скоро':'Сейчас',list=db.events.filter(x=>Date.parse(x.end)>+start&&Date.parse(x.start)<+start+49*day).sort((a,b)=>Date.parse(a.end)-Date.parse(b.end));
 const a=db.events.filter(x=>mode===range(x)).sort((a,b)=>a.end.localeCompare(b.end));
 const coord=d=>Math.min(49,Math.max(0,(Date.parse(d)-start)/day))*36;
 const tl='<div class="timeline"><div><div class="weeks">'+Array.from({length:7},(_,i)=>'<b>'+new Date(+start+i*7*day).toLocaleDateString('ru',{month:'short',day:'numeric'})+' — '+new Date(+start+(i*7+6)*day).toLocaleDateString('ru',{month:'short',day:'numeric'})+'</b>').join('')+'</div><i style="left:'+(now-start)/day*36+'px"></i>'+list.map(x=>'<button data-event="'+db.events.indexOf(x)+'" title="'+esc(x.name)+'" style="margin-left:'+coord(x.start)+'px;width:'+Math.max(20,coord(x.end)-coord(x.start))+'px">'+(marks['ev'+x.name+x.start]?'✓ ':'')+esc(x.name)+'</button>').join('')+'</div></div>';
 const done=a.filter(x=>marks['ev'+x.name+x.start]).length;
 return '<div class="line"><b>Календарь · 7 недель</b>'+link('https://gachafans.com/ru/genshin/events','Календарь EU')+'</div>'+tl+'<div class="row">'+['Сейчас','Скоро','Архив'].map(k=>button('mode',k,k,k===mode)).join('')+'<span id="completed">'+done+' / '+a.length+'</span><progress id="done" value="'+done+'" max="'+Math.max(1,a.length)+'"></progress></div><div class="items">'+(a.map(x=>{const id='ev'+x.name+x.start;return '<article id="ev'+db.events.indexOf(x)+'" class="item '+(marks[id]?'done':'')+'"><small>'+fmt(x.start)+' — '+fmt(x.end)+'</small><h2>'+esc(x.name)+'</h2><div class="line">'+(x.gem?fold(titleItem('До '+x.gem+' камней Истока','',icon('Камень Истока')),esc(db.materials?.['Камень Истока']?.desc)):'')+check(id,'Завершено')+'</div></article>'}).join('')||empty)+'</div>'
}
function endgame(){
 const p=profile;
 return '<div class="items">'+['Витая Бездна','Мрачный натиск','Театр'].map(n=>{const e=db.events.find(e=>e.name.includes(n)&&Date.parse(e.start)<=Date.now()&&Date.parse(e.end)>Date.now());return '<article class="item"><h2>'+n+'</h2>'+(n==='Витая Бездна'&&p?.abyss?row('Этаж',p.abyss)+(p.stars!=null?row('Звёзды',p.stars):''):'')+(e?'<p>До '+fmt(e.end)+'</p>'+check(n+e.start,'Пройдено'):'Нет данных о текущем периоде')+'</article>'}).join('')+'</div><h2>Мои бои · Витая Бездна</h2>'+(p?.damage?row('Максимальный урон · '+(db.heroIds[p.damage.avatar_id]||''),p.damage.value):'')+(p?.fights?.length?'<div class="items">'+p.fights.map(b=>'<article class="item"><b>Этаж '+Number(b.floor)+' · Зал '+Number(b.chamber)+' · Половина '+Number(b.side)+' · '+Number(b.stars)+' ★</b><div class="team">'+b.ids.map(id=>db.agents.find(x=>x.id===id)).filter(Boolean).map(x=>'<button data-hero="'+x.slug+'">'+img(x)+esc(x.name)+'</button>').join('')+'</div></article>').join('')+'</div>':'<p>Бои текущего периода отсутствуют в снимке.</p><div>'+pageBtn('profile')+'</div>')
}
function statusText(t){
 if($('#syncStatus'))$('#syncStatus').textContent=t;
 const toast=$('#toast');toast.textContent=t;toast.hidden=false;clearTimeout(clock);clock=setTimeout(()=>toast.hidden=true,5500);
 busy=false;updateBar()
}
const apiRoot='https://api.alextask.ru/api/';
let personalRequest=null;
function personalUID(){
 const uid=$('#uid').value.trim();
 if(!/^[1-9]\d{8,9}$/.test(uid))return statusText('UID должен содержать 9 или 10 цифр');
 if(busy)return;
 if(!window.chrome?.webview&&document.documentElement.dataset.genPersonal!=='1'){
  return localUID(uid,'Для обновления войди в HoYoLAB с расширением 2.7.5 или импортируй JSON.')
 }
 busy=true;updateBar();$('#syncStatus').textContent='Проверяю личный профиль…';
 personalRequest={uid,timer:setTimeout(()=>finishPersonal(uid,{error:'Хроника не ответила.'}),window.chrome?.webview?8000:115000)};
 if(window.chrome?.webview)window.chrome.webview.postMessage('ax-gen?')
}
function localUID(uid,message){
 if(profile?.uid===uid&&!profile.source){
  statusText('Сохранён личный снимок от '+fmt(profile.at)+' · '+profile.list.length+' персонажей. '+message)
 }else statusText(message)
}
function finishPersonal(uid,data){
 if(!personalRequest||personalRequest.uid!==uid)return;
 clearTimeout(personalRequest.timer);personalRequest=null;
 if(data?.error||data?.uid!==uid)return localUID(uid,data?.error||'UID локального снимка не совпадает. Обнови его через расширение.');
 if(profile?.uid===uid&&!profile.source&&profile.at>=data.at)return localUID(uid,'Более свежего снимка нет.');
 receive(data,true)
}
addEventListener('ax-gen-personal',e=>{
 try{const {uid,data}=JSON.parse(e.detail);finishPersonal(uid,data)}catch{}
});
async function loadUID(){
 const uid=$('#uid').value.trim();if(!/^[1-9]\d{8,9}$/.test(uid))return statusText('UID должен содержать 9 или 10 цифр');
 if(busy)return;busy=true;updateBar();$('#syncStatus').textContent='Запрашиваю открытую хронику…';
 try{
 const p=await (await fetch(apiRoot+'gen/uid/'+uid,{signal:AbortSignal.timeout(32000)})).json();
 if(p.error)return localUID(uid,p.error+' Для своего аккаунта нажми «Мой UID».');
 if(p.uid!==uid)return statusText('Ответ не соответствует UID');
 if(profile?.uid===uid&&!profile.source)return statusText('Доступна личная хроника. Для обновления нажми «Мой UID».');
 if(profile?.uid===uid&&!profile.partial&&p.partial)return statusText('Получена только витрина. Полный профиль сохранён.');
 for(const h of p.list)if(!h.name)h.name=db.heroIds[h.id]||'Герой '+h.id;
 receive(p,true)
 }catch{statusText('Сервер не ответил. Прежняя сборка сохранена.')}
}
function pullsFile(f){
 if(!f||f.size>16e6)return statusText('Нужен файл UIGF до 16 МБ');
 f.text().then(s=>{
 const u=JSON.parse(s),profiles=u.hk4e||[{uid:u.info?.uid,list:u.list}],p=profiles.find(r=>String(r.uid)===profile?.uid)||(!profile&&profiles.length===1?profiles[0]:null);
 if(!p||!Array.isArray(p.list)||!/^\d{9,10}$/.test(String(p.uid)))throw Error();
 const rows=[...new Map(p.list.filter(x=>['301','400'].includes(String(x.gacha_type))&&/^\d+$/.test(x.id)&&[3,4,5].includes(+x.rank_type)).map(x=>[x.id,x])).values()].sort((a,b)=>a.id.length-b.id.length||String(a.id).localeCompare(String(b.id)));
 const i=rows.findLastIndex(x=>+x.rank_type===5);
 if(i<0||rows.length-i>90)return statusText('Нет последнего 5 ★ или история неполная. Счётчик сохранён.');
 save(wishKey('pity'),rows.length-i-1);save(wishKey('wish'),{uid:String(p.uid),n:rows.length,last:rows[i].name||db.heroIds?.[rows[i].item_id]});render();statusText('Импортировано молитв · '+rows.length+'. Проверь гарант вручную.')
 }).catch(()=>statusText('Проверь формат UIGF и UID профиля'))
}
function interact(b,d){
 if(d.piece!=null){
  const area=b.closest('.relics'),open=b.getAttribute('aria-expanded')!=='true';
  for(const entry of area.querySelectorAll('button[data-piece]')){
   const active=open&&entry===b;
   entry.setAttribute('aria-expanded',String(active));
   area.querySelector('#'+entry.getAttribute('aria-controls')).hidden=!active
  }
  return true
 }
 if(d.refine!=null){
  const box=b.closest('.info');
  box.querySelectorAll('[data-refine]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
  box.querySelectorAll('.effect').forEach((t,i)=>t.hidden=i!==Number(d.refine));
  return true
 }
 if(b.id==='personalUid'){personalUID();return true}
 if(b.id==='byUid'){loadUID();return true}
 if('fav'in d){const k='fav'+d.fav;marks[k]=!marks[k];save('marks',marks);b.setAttribute('aria-pressed',String(marks[k]));b.textContent=marks[k]?'★':'☆';
  if(b.classList.contains('favMark')&&filter==='Избранное'&&!marks[k])grid();
  return true}
 if(d.te){tierEl=d.te==='all'?'':d.te;render();return true}
 if(d.event!=null){
 const x=db.events[d.event],now=Date.now(),pos=$('.timeline').scrollLeft;mode=Date.parse(x.end)<now?'Архив':Date.parse(x.start)>now?'Скоро':'Сейчас';render();$('.timeline').scrollLeft=pos;
 const node=$('#ev'+d.event);node.scrollIntoView({block:'center',behavior:'smooth'});node.classList.add('flash');return true
 }
 return false
}
document.addEventListener('change',e=>{
 const b=e.target;
 if(b.id==='teamHero'){teamHero=b.value;teams()}
 if(b.id==='target'){save('goal'+hero.slug,+b.value);show(hero)}
 if(b.id==='uigf')pullsFile(b.files[0]);
 if(b.dataset.mark&&page==='events'&&!dlg.open){
 const count=main.querySelectorAll('article input:checked').length;$('#completed').textContent=count+' / '+main.querySelectorAll('article').length;$('#done').value=count;
 for(const z of main.querySelectorAll('[data-event]')){const a=db.events[z.dataset.event];z.textContent=(marks['ev'+a.name+a.start]?'✓ ':'')+a.name}
 updateBar()
 }
 if(b.dataset.mark?.startsWith('plan'))for(const el of dlg.querySelectorAll('[data-mark]'))if(el.dataset.mark===b.dataset.mark)el.checked=b.checked
});
document.addEventListener('click',e=>{if(!e.target.closest('aside,#menu'))menu(false)});
function menu(open){if(innerWidth>1100&&!['chars','map'].includes(page)&&!$('aside').classList.contains('open'))return;$('aside').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function dragCalendar(){
 const area=$('.timeline');if(!area)return;
 let x,offset,moved;
 area.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button)return;x=e.clientX;offset=area.scrollLeft;moved=false};
 area.onpointermove=e=>{if(x==null||!e.buttons)return;if(Math.abs(e.clientX-x)>5){area.setPointerCapture(e.pointerId);moved=true;area.scrollLeft=offset+x-e.clientX}};
 area.onpointerup=area.onpointercancel=()=>{x=null};
 area.addEventListener('click',e=>{if(moved&&e.detail)e.stopPropagation();moved=false},true)
}
setInterval(updateBar,30000);
fetch(apiRoot+'zzz/ping',{signal:AbortSignal.timeout(8000)}).then(r=>r.json()).then(v=>worker=v.v).catch(()=>worker='—').finally(updateBar);

fetch('db.json?v='+APP_VER).then(r=>r.json()).then(data=>{
 db=data;if(db.tiers['Общий'])rank='Общий';$('#date').textContent=APP_VER+' · База · '+db.built;
 if(profile?.uid&&!read('migratedWishes',false)){for(const k of ['pity','gems','fates','wish'])if(read(k,null)!==null&&read(wishKey(k),null)===null)save(wishKey(k),read(k,null));if(marks.guarantee){marks[wishKey('guarantee')]=true;save('marks',marks)}save('migratedWishes',true)}
 go(Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'chars');
}).catch(e=>{console.error(e);main.innerHTML='<p>Справочник недоступен. Проверь соединение.</p><a href="">Повторить</a>'})


addEventListener('hashchange',()=>{if(db)go(location.hash.slice(1))});

