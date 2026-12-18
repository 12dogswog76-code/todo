'use strict';
const APP_VER='v1';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';'),fmt=d=>new Date(d).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),main=$('main'),dlg=$('#hero');
const pages={chars:'Персонажи',profile:'Мой аккаунт',events:'События',banner:'Баннеры',codes:'Промокоды',teams:'Команды',tiers:'Тир-лист',farm:'План прокачки',weapons:'Оружие',sets:'Артефакты',pulls:'Молитвы',end:'Эндгейм',map:'Карта',history:'История'};
const tones={Пиро:'#9e4a43',Гидро:'#276798',Электро:'#6b508f',Крио:'#3c8193',Дендро:'#527835',Анемо:'#256c60',Гео:'#9b7332'};
const map='https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=ru-ru',hoyo='https://act.hoyolab.com/app/community-game-records-sea/index.html?lang=ru-ru#/ys';
const link=(url,title)=>'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+title+' ↗</a>';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('ax-gen-'+k))??f}catch{return f}};
const save=(k,v)=>localStorage.setItem('ax-gen-'+k,JSON.stringify(v));
let rank='C0',role='maindps';
let db,page,hero,sub='Гайд',profile=read('account',null),marks=read('marks',{}),stock=read('stock',{}),q='',el='',weapon='',filter='Все',rare=0,mode='Сейчас',build=0;
const by=s=>db.agents.find(x=>x.slug===s),mine=x=>profile?.list?.find(y=>x.id&&x.id===y.id||x.name===y.name||x.slug==='traveler_'+String(y.element).toLowerCase()&&[10000005,10000007].includes(y.id));
const img=x=>'<img alt="" loading="lazy" src="img/'+esc(x.slug)+'.webp">',tag=s=>'<span class="tag">'+esc(s)+'</span>',empty='<p class="dim">Нет записей по этому фильтру</p>';
const row=(k,v)=>'<div class="line"><span class="dim">'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
const pageBtn=k=>'<button data-page="'+k+'" aria-pressed="'+(page===k)+'">'+pages[k]+'</button>';
const button=(a,k,title,on=false)=>'<button data-'+a+'="'+esc(k)+'" aria-pressed="'+on+'">'+esc(title)+'</button>';
const check=(k,title)=>'<label><input type="checkbox" data-mark="'+esc(k)+'" '+(marks[k]?'checked':'')+'> '+esc(title)+'</label>';
const options=(a,v)=>a.map(n=>'<option '+(n===v?'selected':'')+'>'+esc(n)+'</option>').join('');
const search=()=>'<input type="search" placeholder="Поиск по названию" aria-label="Поиск" id="query" value="'+esc(q)+'">';
const matches=s=>s.toLowerCase().includes(q.trim().toLowerCase());
function grid(){
 const arr=db.agents.filter(x=>(!el||el===x.element)&&(!weapon||weapon===x.weapon)&&(!rare||rare===x.rare)&&matches(x.name+' '+x.slug+' '+x.region)&&(filter==='Все'||(filter==='Мои'?mine(x):marks['plan'+x.slug])));
 $('#num').textContent=arr.length+' / '+db.agents.length;
 $('#grid').innerHTML=arr.map(x=>'<button class="char" data-hero="'+x.slug+'" style="--tone:'+tones[x.element]+'">'+img(x)+'<span class="star">'+x.rare+' ★</span>'+(mine(x)?'<span class="lv">Ур. '+esc(mine(x).level)+'</span>':'')+'<small>'+x.element+' · '+esc(x.weapon)+'</small><b>'+esc(x.name)+'</b></button>').join('')||(filter==='Мои'&&!profile?pageBtn('profile'):empty)
}
function team(t){return '<div class="team">'+t.map(s=>{const x=by(s);return x?'<button data-hero="'+s+'" style="background:linear-gradient('+tones[x.element]+',#101d30)">'+img(x)+esc(x.name)+'</button>':'<span>'+esc(s)+'</span>'}).join('')+'</div>'}
function farm(chars){
 const sum={};for(const x of chars)for(const [n,c] of Object.entries(x.farm))sum[n]=(sum[n]||0)+c;
 return '<section class="panel"><h2>Возвышение · все этапы</h2><p class="dim">Без опыта и талантов. Введи запасы, чтобы увидеть остаток на всю группу.</p>'+Object.entries(sum).map(([k,v])=>'<label class="line"><span>'+esc(k)+' × '+v+'</span><span><input type="number" min="0" aria-label="В наличии" placeholder="Есть" data-stock="'+esc(k)+'" data-total="'+v+'" value="'+esc(stock[k])+'"> <output>Нужно '+Math.max(0,v-(stock[k]||0))+'</output></span></label>').join('')+'</section>'
}
function ru(s){return String(s).replaceAll('Crit DMG','Крит. урон').replaceAll('Crit Rate','Шанс крита').replaceAll('Normal Attack','Обычная атака').replaceAll('Burst','Взрыв стихии').replaceAll('Skill','Элементальный навык').replaceAll('Elemental Mastery','Мастерство стихий').replaceAll('Energy Recharge','Восст. энергии')}
function guide(x){
 const b=x.builds[build];if(!b)return empty;
 return '<div class="row">'+(x.builds.length>1?x.builds.map((v,i)=>button('build',i,'Сборка '+(i+1),i===build)).join(''):'')+'</div><div class="items"><section class="panel"><h2>Оружие</h2>'+b.weapons.map((n,i)=>row(i+1,n)).join('')+'</section><section class="panel"><h2>Артефакты</h2>'+b.sets.filter(a=>a.length<=2).map(a=>row(a.length===1?'4 шт.':'2 + 2',ru(a.join(' + ')))).join('')+'</section></div>'+
 (Object.keys(b.stats).length?'<section class="panel"><h2>Характеристики</h2>'+Object.entries({sands:'Часы',goblet:'Кубок',circlet:'Корона'}).map(([k,n])=>row(n,ru((b.stats[k]||[]).join(' / ')))).join('')+row('Доп. статы',ru(b.priority.join(' › ')))+row('Таланты',ru(b.talents.join(' › ')))+'</section>':'<small>Приоритеты характеристик пока не опубликованы.</small>')+
 '<div>'+link('https://genshin-builds.com/ru/character/'+x.slug,'Гайд Genshin Builds')+'</div>'
}
function show(x){
 hero=x;const own=mine(x);
 const tabs=['Гайд','Команды','Таланты','Созвездия','Фарм','Моя сборка'];
 let content='';
 if(sub==='Гайд')content=guide(x);
 if(sub==='Команды')content=x.teams.length?'<div class="items">'+x.teams.map(team).join('')+'</div>':'Готовых составов пока нет';
 if(sub==='Фарм')content=farm([x]);
 if(sub==='Моя сборка')content=own?'<section class="panel">'+row('Уровень',own.level)+row('Созвездие',own.rank??'—')+row('Оружие',own.weapon||'Нет данных')+(own.relics||[]).map((a,i)=>row(i+1,a)).join('')+'</section>':pageBtn('profile');
 if(sub==='Таланты'||sub==='Созвездия')content='<section class="panel">'+(sub==='Таланты'?x.skills:x.cons).map(([n,s],i)=>'<details '+(!i?'open':'')+'><summary>'+(sub==='Созвездия'?'C'+(i+1)+' · ':'')+esc(n)+'</summary><p>'+esc(s)+'</p></details>').join('')+'</section>';
 dlg.innerHTML='<div class="dialogtop">'+check('plan'+x.slug,'В план прокачки')+'<button data-close>Закрыть ×</button></div><div class="feature" style="--tone:'+tones[x.element]+'">'+img(x)+'<div>'+tag(x.rare+' ★ · '+x.element)+'<h2>'+esc(x.name)+'</h2><p>'+esc([x.weapon,x.region,own?'Ур. '+own.level:''].filter(Boolean).join(' · '))+'</p></div></div><div class="tabs">'+tabs.map(t=>button('sub',t,t,t===sub)).join('')+'</div><div class="stack">'+content+'</div>';
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function catalog(){
 const a=db[page].filter(x=>matches([x.name,x.weapon,x.stat,x.effect2Pc,x.effect4Pc].join(' ')));
 $('#catalog').innerHTML=a.map(x=>'<article class="item"><h2>'+esc(x.name)+'</h2>'+(x.weapon?'<b class="gold">'+esc(x.weapon)+' · '+x.rare+' ★</b><p>'+esc(x.stat)+'</p><small>'+esc(x.effect)+'</small>':[['2',x.effect2Pc],['4',x.effect4Pc]].filter(a=>a[1]).map(([n,v])=>'<p>'+tag(n)+' '+esc(v)+'</p>').join(''))+'</article>').join('')||empty
}
function events(){
 const now=Date.now(),a=db.events.filter(x=>mode===(Date.parse(x.end)<now?'Архив':Date.parse(x.start)>now?'Скоро':'Сейчас')).sort((a,b)=>a.end.localeCompare(b.end));
 return '<div class="row">'+['Сейчас','Скоро','Архив'].map(k=>button('mode',k,k,k===mode)).join('')+link('https://gachafans.com/ru/genshin/events','Календарь EU')+'</div><div class="items">'+(a.map(x=>{const id='ev'+x.name+x.start;return '<article class="item '+(marks[id]?'done':'')+'"><small>'+fmt(x.start)+' — '+fmt(x.end)+'</small><h2>'+esc(x.name)+'</h2><div class="line">'+(x.gem?tag('До '+x.gem+' камней Истока'):'')+check(id,'Завершено')+'</div></article>'}).join('')||empty)+'</div>'
}
function roster(){return db.agents.filter(x=>marks['plan'+x.slug])}
function render(){
 $('nav').innerHTML=Object.keys(pages).map(pageBtn).join('');
 $('#account').textContent=profile?.resin!=null?'Смола · '+profile.resin:'HoYoLAB';
 let h='<div class="line"><h1>'+pages[page]+'</h1><small id="num"></small></div>';
 if(page==='chars')h+='<div class="filters">'+search()+['Все','Мои','В плане'].map(k=>button('filter',k,k,filter===k)).join('')+'<select id="weapon" aria-label="Оружие">'+options(['Оружие',...new Set(db.agents.map(x=>x.weapon))],weapon)+'</select></div><div class="filters">'+Object.keys(tones).map(k=>button('element',k,k,el===k)).join('')+[5,4].map(n=>button('rare',n,n+' ★',rare===n)).join('')+'<button data-reset>Сбросить</button></div><div class="grid" id="grid"></div>';
 if(page==='tiers'){
  const roles={maindps:'Основной урон',subdps:'Второй урон',support:'Поддержка'};
  h+='<div class="row">'+Object.entries(roles).map(([k,v])=>button('role',k,v,k===role)).join('')+['C0','C6'].map(k=>button('rank',k,k,k===rank)).join('')+link('https://genshin-builds.com/ru/tier-list','Genshin Builds')+'</div>';
  for(const [i,ids] of Object.entries(db.tiers[rank][role]))h+='<div class="panel"><h2 class="gold">'+['SS','S','A','B','C','D'][i]+'</h2><div class="tiers">'+ids.map(by).filter(Boolean).map(x=>'<button data-hero="'+x.slug+'">'+img(x)+esc(x.name)+'</button>').join('')+'</div></div>'
 }
 if(page==='teams')h+='<div class="filters">'+search()+button('own',1,'Только мои',filter==='Мои')+'</div><div class="items" id="teams"></div>';
 if(['weapons','sets'].includes(page))h+='<div class="filters">'+search()+'</div><div class="items" id="catalog"></div>';
 if(page==='farm')h+=roster().length?'<div class="row">'+roster().map(x=>button('hero',x.slug,x.name)).join('')+'</div>'+farm(roster()):'<p>Открой карточку персонажа и отметь «В план прокачки».</p><div>'+pageBtn('chars')+'</div>';
 if(page==='map')h+='<div class="line">'+link(map,'Карта HoYoLAB на весь экран')+'<small>Тейват · интерактивная карта</small></div><iframe title="Тейват" src="'+map+'" allowfullscreen></iframe>';
 if(page==='events')h+=events();
 if(page==='banner')h+=(Date.parse(db.banner.end)>Date.now()?'<div class="items">'+db.banner.name.split(' и ').map(n=>{const x=db.agents.find(x=>x.name===n);return x?'<button class="feature" data-hero="'+x.slug+'" style="--tone:'+tones[x.element]+'">'+img(x)+'<div><h2>'+esc(n)+'</h2><p>До '+fmt(db.banner.end)+'</p></div></button>':esc(n)}).join('')+'</div>':'<p>Ожидаем новый состав.</p>')+'<div class="row">'+pageBtn('pulls')+link('https://gachafans.com/ru/genshin/banners','Все баннеры')+'</div>';
 if(page==='codes')h+='<p class="dim">По данным Ennead. Доступность проверяет HoYoverse при активации.</p><div class="items">'+db.codes.map(x=>'<article class="item"><h2>'+esc(x.code)+'</h2><small>'+esc(x.rewards.join(' · ').replaceAll('Primogem','Камни Истока').replaceAll("Adventurer\'s Experience",'Опыт искателя приключений').replaceAll('Mora','Мора'))+'</small><div class="row">'+link('https://genshin.hoyoverse.com/ru/gift?code='+x.code,'Активировать')+check(x.code,'Забрал')+'</div></article>').join('')+'</div>';
 if(page==='profile'||page==='end')h+=account();
 if(page==='history')h+='<section class="panel"><h2>Снимки HoYoLAB</h2>'+read('history',[]).map(x=>row(fmt(x.at),x.count+' персонажей · смола '+(x.resin??'—'))).join('')+'<p class="dim">Снимки сохраняются на этом устройстве при синхронизации.</p></section>';
 if(page==='pulls')h+='<section class="panel"><h2>Молитва события персонажа</h2><p class="dim">Ручной расчёт для одной копии. История молитв в снимок хроники не входит.</p>'+[['gems','Камни Истока'],['fates','Переплетающиеся судьбы'],['pity','После последнего 5 ★']].map(([k,n])=>'<label class="line">'+n+'<input min="0" type="number" data-pull="'+k+'" value="'+Number(read(k,0))+'"></label>').join('')+'<p>'+check('guarantee','Следующий 5 ★ гарантированно баннерный')+'</p><div id="calc"></div></section>';
 main.innerHTML=h;if(page==='chars')grid();if($('#catalog'))catalog();if($('#teams'))teams();if($('#calc'))calc()
}
function teams(){
 const used=new Set(),a=db.agents.flatMap(x=>x.teams).filter(t=>{
 const k=t.slice().sort().join();if(used.has(k))return false;used.add(k);
 return t.every(s=>by(s))&&matches(t.map(s=>by(s).name+' '+s).join(' '))&&(filter!=='Мои'||t.every(s=>mine(by(s))))
 });$('#num').textContent=a.length;$('#teams').innerHTML=a.map(team).join('')||empty
}
function calc(){
 const total=Math.floor(read('gems',0)/160)+read('fates',0),n=90-read('pity',0);
 $('#calc').innerHTML=row('В наличии',total)+row('До следующего 5 ★ максимум',n)+row('До гарантии выбранного героя максимум',n+(marks.guarantee?0:90))+row('Не хватает до гарантии',Math.max(0,n+(marks.guarantee?0:90)-total))
}
function account(){
 const p=profile;
 let s='<section class="panel"><div class="line"><h2>Боевая хроника</h2>'+link(hoyo,'Открыть HoYoLAB')+'</div>';
 if(p)s+=row('Последний снимок',fmt(p.at))+row('Персонажи',p.list.length)+row('Смола на момент снимка',p.resin??'—')+row('Ранг приключений',p.level??'—')+row('Достижения',p.achievements??'—')+row('Витая Бездна',p.abyss||'—')+(p.world||[]).map(x=>row(x.name,x.percent+'%')).join('');
 else s+='<p>Войди в HoYoLAB в Chrome. На странице AlexTask /gen нажми «Синхронизировать» с расширением 2.6.0.</p>';
 return s+'<div class="row"><button id="sync">Синхронизировать</button><button id="import">Импорт JSON</button><input id="file" type="file" accept=".json" hidden>'+(p?'<button id="forget">Отвязать</button>':'')+'</div>'+(window.chrome?.webview?'':'<p><label><input id="genAuto" type="checkbox" '+(read('auto',false)?'checked':'')+'> Повторять каждые 6 часов, пока работает Chrome</label><br><small>Изменения применятся при синхронизации. По умолчанию выбран активный профиль HoYoLAB, затем Европа.</small></p>')+'<p id="syncStatus"  role="status" class="dim"></p><small>Профиль хранится локально. Для переноса на другое устройство выбери файл Загрузки / alextask-collect / genshin.json.</small></section>'+(page==='end'?'<div class="items">'+['Витая Бездна','Мрачный натиск','Театр'].map(n=>{const e=db.events.find(e=>e.name.includes(n)&&Date.parse(e.start)<=Date.now()&&Date.parse(e.end)>Date.now());return '<article class="item"><h2>'+n+'</h2>'+(e?'<p>До '+fmt(e.end)+'</p>'+check(n+e.start,'Пройдено'):'Нет данных о текущем периоде')+'</article>'}).join('')+'</div>':'')
}
function go(k){if(!Object.hasOwn(pages,k))return;dlg.close();$('aside').classList.remove('open');page=k;q='';filter='Все';history.replaceState(null,'','#'+k);render();scrollTo(0,0)}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!db||b.closest('#weather'))return;
 const d=b.dataset;
 if(d.page)return go(d.page);
 if(b.id==='menu')return $('aside').classList.toggle('open');
 if('close'in d)return dlg.close();
 if(d.hero){sub='Гайд';build=0;return show(by(d.hero))}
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
 else if(b.id==='forget'){
  if(!confirm('Удалить локальный профиль и историю снимков?'))return;
  profile=null;save('auto',false);save('account',null);save('history',[]);save('ignore',Date.now())
 }else if(b.id==='sync'){
  if(window.chrome?.webview){window.chrome.webview.postMessage('ax-gen?');return statusText('Читаю последний файл расширения. Для свежего снимка запусти синхронизацию в Chrome.')}
  return statusText(document.documentElement.dataset.genExtension?'Запрос в HoYoLAB…':'Нужно расширение AlexTask 2.6.0 в Chrome. После его перезагрузки обнови страницу.')
 }else return;
 render()
});
document.addEventListener('input',e=>{
 const b=e.target,d=b.dataset;
 if(b.id==='query'){q=b.value;if($('#grid'))grid();else if($('#teams'))teams();else catalog()}
 if(d.stock){stock[d.stock]=Math.max(0,Math.floor(+b.value));save('stock',stock);b.nextElementSibling.textContent='Нужно '+Math.max(0,d.total-stock[d.stock])}
 if(d.pull){const v=Math.max(0,Math.min(d.pull==='pity'?89:99999999,Math.floor(+b.value)));if(b.value&&+b.value!==v)b.value=v;save(d.pull,v);calc()}
});
document.addEventListener('change',async e=>{
 const b=e.target,d=b.dataset;
 if(b.id==='genAuto')save('auto',b.checked);
 if(b.id==='weapon'){weapon=b.selectedIndex?b.value:'';grid()}
 if(d.mark){marks[d.mark]=b.checked;save('marks',marks);if(page==='events')b.closest('article').classList.toggle('done',b.checked);if(page==='pulls')calc()}
 if(b.id==='file'&&b.files[0]){try{if(b.files[0].size>2000000)throw Error();receive(JSON.parse(await b.files[0].text()),true)}catch{statusText('Не удалось прочитать файл Genshin')}}
});
dlg.onclose=()=>{if(page==='farm')render();if(page==='chars')grid()};
function statusText(t){if($('#syncStatus'))$('#syncStatus').textContent=t}
function receive(p,manual=false){
 if(p.error)return statusText(p.error);
 if(p.game!=='genshin'||!/^\d{8,10}$/.test(p.uid)||!Number.isFinite(p.at)||!Array.isArray(p.list)||!p.list.length||!p.list.every(a=>a&&typeof a.name==='string'&&Array.isArray(a.relics)))return statusText('Неполный снимок. Прежние данные сохранены.');
 if(!manual&&(p.at<=read('ignore',0)||p.at<=(profile?.at||0)))return statusText('Более свежего снимка пока нет.');
 if(profile?.uid&&p.uid!==profile.uid&&!confirm('Заменить профиль другим UID и сбросить историю снимков?'))return;
 const hist=profile?.uid===p.uid?read('history',[]):[];
 save('history',[{at:p.at,count:p.list.length,resin:p.resin},...hist.filter(x=>x.at!==p.at)].slice(0,60));
 profile=p;save('account',p);if(db){render();statusText('Снимок обновлён · '+p.list.length+' персонажей')}
}
addEventListener('ax-gen-result',e=>{try{receive(JSON.parse(e.detail))}catch{statusText('Ошибка импорта')}});
if(window.chrome?.webview){
 chrome.webview.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data.startsWith('ax-gen:'))try{receive(JSON.parse(e.data.slice(7)))}catch{statusText('Не удалось прочитать снимок')}});
 chrome.webview.postMessage('ax-gen?')
}
fetch('db.json?v='+APP_VER).then(r=>r.json()).then(data=>{
 db=data;$('#date').textContent=APP_VER+' · База · '+db.built;
 go(Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'chars');
}).catch(e=>{console.error(e);main.innerHTML='<p>Справочник недоступен. Проверь соединение.</p><a href="">Повторить</a>'})

