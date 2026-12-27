'use strict';
const APP_VER='v37';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';'),fmt=d=>new Date(d).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),main=$('main'),dlg=$('#hero');
const pages={chars:'Персонажи',profile:'Импорт из игры',events:'События',banner:'Баннеры',codes:'Промокоды',teams:'Команды',tiers:'Тир-лист',farm:'План прокачки',weapons:'Оружие',sets:'Артефакты',pulls:'Молитвы',end:'Эндгейм',map:'Карта',history:'История'};
const tones={Пиро:'#9e4a43',Гидро:'#276798',Электро:'#6b508f',Крио:'#3c8193',Дендро:'#527835',Анемо:'#256c60',Гео:'#9b7332'};
const map='https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=ru-ru',hoyo='https://act.hoyolab.com/app/community-game-records-sea/index.html?lang=ru-ru#/ys';
const link=(url,title)=>'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+title+' ↗</a>';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('ax-gen-'+k))??f}catch{return f}};
const save=(k,v)=>localStorage.setItem('ax-gen-'+k,JSON.stringify(v));
let rank='C0',role='maindps';
let db,page,hero,sub='Сейчас',profile=read('account',null),marks=read('marks',{}),stock=read('stock',{}),q='',el='',weapon='',filter='Все',rare=0,mode='Сейчас',build=0;
const by=s=>db.agents.find(x=>x.slug===s);
const travelerRow=y=>[10000005,10000007].includes(+y.id)||/^traveler_|^путешественни[кц]|^(итэр|люмин|aether|lumine|traveler)$/i.test(y.slug||y.name||'');
const variants=()=>db.agents.filter(travel);
function gameForm(y){
 const k=String(y?.element||'').trim().toLowerCase();
 const alias={wind:'anemo',rock:'geo',elec:'electro',grass:'dendro',water:'hydro',fire:'pyro',ice:'cryo'};
 return variants().find(x=>x.element.toLowerCase()===k||x.slug==='traveler_'+(alias[k]||k)||x.slug===y?.slug||String(y?.name||'').includes('('+x.element+')'))
}
function activeForm(element){
 const forms=variants();
 return forms.find(x=>x.element===element)||gameForm(profile?.list?.find(travelerRow))||by('traveler_anemo')||forms[0]
}
function roster(element){
 const current=activeForm(element);
 return db.agents.filter(x=>!travel(x)||x===current)
}
function mine(x){
 if(!travel(x))return profile?.list?.find(y=>x.id&&x.id===y.id||x.name===y.name);
 const rows=profile?.list?.filter(travelerRow)||[];
 const exact=rows.find(y=>gameForm(y)===x);
 if(exact||!rows.length)return exact;
 // Уровень и экипировка общие. Не переносим статы и созвездия между стихиями.
 const {level,weapon,weaponId,weaponLevel,refine,gear,relics}=rows[0];
 return {level,weapon,weaponId,weaponLevel,refine,gear,relics,preview:true}
}
function travelerTabs(x){
 if(!travel(x))return '';
 const form=gameForm(profile?.list?.find(travelerRow));
 return '<div class="forms" role="group" aria-label="Стихия Путешественника">'+variants().map(v=>'<button data-form="'+esc(v.slug)+'" title="'+esc(v.element)+'" aria-label="'+esc(v.element)+'" aria-pressed="'+(x===v)+'">'+elementIcon(v.element)+'<span>'+esc(v.element)+'</span></button>').join('')+'</div>'+
 '<p class="formNote">'+esc(x.element)+(form?' · В игре — '+esc(form.element):'')+(mine(x)?.preview?' · Общая экипировка. Характеристики и таланты этой стихии не импортированы.':'')+'</p>'
}
const img=x=>'<img alt="" loading="lazy" src="img/'+(travel(x)?'aether_icon.png':esc(x.slug)+'.webp')+'">',tag=s=>'<span class="tag">'+esc(s)+'</span>',empty='<p class="dim">Нет записей по этому фильтру</p>';
const row=(k,v)=>'<div class="line"><span class="dim">'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
const pageBtn=k=>'<button data-page="'+k+'" aria-pressed="'+(page===k)+'">'+pages[k]+'</button>';
const button=(a,k,title,on=false)=>'<button data-'+a+'="'+esc(k)+'" aria-pressed="'+on+'">'+esc(title)+'</button>';
const check=(k,title)=>'<label><input type="checkbox" data-mark="'+esc(k)+'" '+(marks[k]?'checked':'')+'> '+esc(title)+'</label>';
const options=(a,v)=>a.map(n=>'<option '+(n===v?'selected':'')+'>'+esc(n)+'</option>').join('');
const search=()=>'<input type="search" placeholder="Поиск по названию" aria-label="Поиск" id="query" value="'+esc(q)+'">';
const matches=s=>s.toLowerCase().includes(q.trim().toLowerCase());
// Центр лица в процентах ширины исходного арта. Порядок базы меняется при обновлениях.
const faceX={
 valeriy:44, linnea:54, varka:53, illuga:47, zibai:45,
 jahoda:46, nefer:49, ifa:53, iansan:31, lan_yan:66,
 kinich:46, kachina:69, sigewinne:44, clorinde:53, sethos:61,
 chiori:51, xianyun:61, furina:53, wriothesley:54, dehya:58,
 faruzan:46, wanderer:36, collei:46, kuki_shinobu:53, kamisato_ayato:47,
 gorou:66, thoma:47, aloy:45, raiden_shogun:35, sayu:55,
 eula:53, yanfei:31, hu_tao:57, albedo:60, xinyan:61,
 bennett:56, razor:54, xiangling:46
};
function frameArt(x){
 const center=faceX[x.slug];
 return Number.isFinite(center)?' data-framed style="--face-offset:-'+center+'%"':'';
}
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
 const pool=roster(el).filter(x=>matches(x.name+' '+x.slug+(travel(x)?' Итэр Люмин Путешественница Aether Lumine Traveler':'')));
 for(const btn of document.querySelectorAll('.elementFilter')){
  const k=btn.dataset.element,count=pool.filter(x=>travel(x)?variants().some(v=>v.element===k):x.element===k).length;
  btn.querySelector('span').textContent=count;
  btn.setAttribute('aria-label',k+' · '+count);
 }
 const ranks=bestRanks(db.tiers['Общий']);
 const arr=pool.filter(x=>!el||el===x.element);
 arr.sort((a,b)=>b.rare-a.rare||(ranks.get(a.slug)??Infinity)-(ranks.get(b.slug)??Infinity)||a.name.localeCompare(b.name,'ru'));
 $('#num').textContent=arr.length+' / '+roster().length;
 const card=x=>'<div class="charCell"><button class="char '+(profile&&!profile.partial&&!mine(x)?'absent':'')+'" data-hero="'+x.slug+'" style="--tone:'+tones[x.element]+'"><img class="tileArt"'+frameArt(x)+' alt="" loading="lazy" decoding="async" src="img/'+esc(x.art||x.slug+'.webp')+'"><span class="star">'+elementIcon(x.element)+x.rare+' ★</span>'+'<span class="nameplate"><b>'+esc(x.name.replace(/ \(.*\)$/,''))+'</b><small>'+esc(x.element)+' · '+esc(x.weapon)+'</small>'+(mine(x)?'<span class="lv">Ур. '+esc(mine(x).level)+' · C'+esc(mine(x).rank??'—')+'</span>':'')+'</span></button><button class="favMark" data-fav="'+x.slug+'" aria-label="Избранное · '+esc(x.name)+'" aria-pressed="'+!!marks['fav'+farmId(x)]+'">'+'★'+'</button></div>';
 const groups=[[],[],[]];
 for(const x of arr)groups[profile&&!mine(x)?2:marks['fav'+farmId(x)]?0:1].push(x);
 $('#grid').innerHTML=groups.map((g,i)=>!g.length?'':(i===1&&!profile&&!groups[0].length?'':'<h2 class="group">'+['★ Избранные',profile?'Мои персонажи':'Персонажи',profile?.partial?'Вне витрины':'Не получены'][i]+' <small>'+g.length+'</small></h2>')+g.map(card).join('')).join('')||empty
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
// Предел эффекта из текста таланта не равен обязательной цели сборки.
// Применяем правило, только если в текущей базе остались его коэффициенты.
function passiveLimit(x){
 const atk='Сила атаки',def='Защита',em='Мастерство стихий',hp='Макс. HP',er='Восстановление энергии';
 const rule={
  flins:[atk,2000,5,'0,7%|14%','Лунный заряд · +14% к базовому урону'],
  ineffa:[atk,2000,5,'0,7%|14%','Лунный заряд · +14% к базовому урону'],
  linnea:[def,2000,5,'0,7%|14%','Лунный кристалл · +14% к базовому урону'],
  zibai:[def,2000,5,'0,7%|14%','Лунный кристалл · +14% к базовому урону'],
  columbina:[hp,35000,5,'0,2%|7%','Лунные реакции · +7% к базовому урону'],
  nefer:[em,800,5,'0,0175%|14%','Лунная бутонизация · +14% к базовому урону'],
  lauma:[em,800,5,'0,0175%|14%','Лунная бутонизация · +14% к базовому урону'],
  anastasya:[atk,2000,5,'0,7%|14%','Звёздные реакции таланта · +14% к базовому урону'],
  danica:[atk,2000,5,'0,7%|14%','Звёздный проводник · +14% к базовому урону'],
  vesna:[atk,2000,5,'0,7%|14%','Звёздное рассеивание · +14% к базовому урону'],
  sandrone:[atk,2000,5,'0,7%|14%','Звёздные реакции таланта · +14% к базовому урону'],
  traveler_cryo:[atk,2000,5,'0,35%|7%','Звёздные реакции таланта · +7% к базовому урону'],
  odette:[atk,2000,5,'0,7%|14%','Звёздные реакции таланта · +14% к базовому урону'],
  alyosha:[er,200,4,'0,35%|70%','Навык и взрыв стихии · +70% урона'],
  durin:[atk,2500,4,'3%|100 ед.|75%','Первозданное слияние · до +75% от исходного урона'],
  prune:[atk,4000,4,'0,025%|2000|50%','Вдохновение колоколов · до +50% урона союзников'],
  emilie:[atk,2400,4,'15%|1000|36%','По противникам со статусом Горение · +36% урона'],
  clorinde:[atk,3000,3,'20%|3 раз|1800','После Электро реакций · +1 800 ед. урона при трёх уровнях эффекта'],
  arlecchino:[atk,3000,4,'1000|1%|20%','Сопротивление всем видам урона · +20%'],
  sigewinne:[hp,65000,3,'30 000|80 ед.|2800','Выздоровление · +2 800 ед. урона навыка союзника вне поля'],
  dori:[er,300,4,'5 ед.|100%|15 ед.','Попадание навыком · до 15 ед. энергии для Дори'],
  varka:[atk,2500,3,'1000|10%|25%','С Пиро, Гидро, Электро или Крио в отряде · +25% к Анемо и выбранному элементу']
 }[x.slug];
 if(!rule)return null;
 const [key,min,index,tokens,effect]=rule;
 const [name,text]=x.skills?.[index]||[];
 if(!text||!tokens.split('|').every(t=>(' '+text).includes(' '+t)))return null;
 return {key,min,name,effect,unit:key===er?'%':''}
}
// Сценарии KQM. Профиль сообщает оружие и созвездия, но не ротацию.
const energyTables={
 yae_miko:["yae", "", [["Райдэн · C0", 140, 150], ["Райдэн · C1+", 100, 100], ["Фишль · Яэ вне поля · C0", 130, 130], ["Фишль · Яэ вне поля · C1+", 100, 100], ["Фишль · Яэ на поле · C0", 100, 110], ["Фишль · Яэ на поле · C1+", 100, 100], ["Инеффа · Яэ на поле · C0", 160, 160], ["Инеффа · Яэ на поле · C1+", 120, 120]]],
 sangonomiya_kokomi:["kokomi", "Кокоми на поле.", [["1 Гидро · Без возврата", 195, 245], ["1 Гидро · Янтарь R1", 160, 205], ["1 Гидро · Янтарь R5", 145, 180], ["2 Гидро · Без возврата", 185, 220], ["2 Гидро · Янтарь R1", 150, 170], ["2 Гидро · Янтарь R5", 135, 150], ["2 Гидро с Фуриной · Без возврата", 135, 175], ["2 Гидро с Фуриной · Янтарь R1", 110, 145], ["2 Гидро с Фуриной · Янтарь R5", 100, 130]]],
 xiao:["xiao", "Фарузан с Фавонием.", [["Сахароза или Сянь Юнь C1+ · Фарузан C6", 100, 100], ["Сахароза или Сянь Юнь C1+ · Фарузан до C6", 120, 130], ["Сахароза или Сянь Юнь C1+ · Без Фарузан", 130, 140]]],
 venti:["venti", "Поддержка вне поля.", [["1 Анемо · 1 навык", 175, 210], ["1 Анемо · 2 навыка · короткая ротация", 145, 165], ["3 Анемо · 1 навык", 125, 160], ["3 Анемо · 2 навыка · короткая ротация", 110, 135]]],
 layla:["layla", "Взрыв раз в 20 секунд или реже.", [["1 Крио · До C2", 220, null], ["1 Крио · C2+", 150, 200], ["2 Крио · До C2", 120, 140], ["2 Крио · C2+", 100, 100]]],
 shenhe:["shenhe", "", [["2 Крио · Фавоний", 165, 175], ["2 Крио · Прочее", 180, 200], ["3 Крио · Фавоний", 145, 155], ["3 Крио · Прочее", 160, 175]]],
 jean:["jean", "", [["1 Анемо", 160, 200], ["2 Анемо или Райдэн", 140, 160]]],
 qiqi:["qiqi", "Вблизи вестник стужи регулярно попадает по цели.", [["Сандроне · C0", 240, 285], ["Сандроне · C1+ вблизи", 150, 170], ["Сандроне · C1+ издалека", 190, 220], ["Сандроне и ещё один Крио · C0", 220, 245], ["Сандроне и ещё один Крио · C1+ вблизи", 135, 155], ["Сандроне и ещё один Крио · C1+ издалека", 170, 190]]],
 thoma:["thoma", "Китаин R3. Один Пиро и два союзника с Фавонием.", [["До C4 · 1 навык", 240, 240], ["До C4 · 2 навыка", 210, 210], ["C4+ · 1 навык", 190, 190], ["C4+ · 2 навыка", 165, 165]]],
 charlotte:["charlotte", "", [["1 Крио · Янтарь R5", 185, 185], ["1 Крио · Прочее", 230, null], ["2 Крио · Янтарь R5", 160, 160], ["2 Крио · Прочее", 200, 200], ["3 Крио · Янтарь R5", 150, 150], ["3 Крио · Прочее", 180, 180]]],
 wanderer:["wanderer", "", [["1 Анемо · Каждая ротация", 210, 230], ["1 Анемо · Через одну", 105, 115], ["2 Электро с Фишль · Каждая ротация", 170, 190], ["2 Электро с Фишль · Через одну", 100, 110], ["Фарузан до C6 · Каждая ротация", 180, 220], ["Фарузан до C6 · Через одну", 100, 110], ["Фарузан C6 · Каждая ротация", 115, 135], ["Фарузан C6 · Через одну", 100, 100]]],
 arataki_itto:["itto", "Одно срабатывание Фавония.", [["2 Гео · Шилонен 2 навыка", 120, 130], ["2 Гео · Шилонен 1 навык", 140, 150], ["2 Гео · Альбедо или Тиори", 135, 145], ["2 Гео · Другие Гео", 150, 160], ["3 Гео · Шилонен 2 навыка", 100, 120], ["3 Гео · Шилонен 1 навык", 120, 130], ["3 Гео · Альбедо или Тиори", 120, 140], ["3 Гео · Другие Гео", 135, 145], ["4 Гео · Альбедо или Тиори", 115, 125], ["4 Гео · Другие Гео", 120, 130]]],
 chevreuse:["chevreuse", "", [["По готовности", 100, 100], ["Каждая ротация", 175, 205], ["Каждая ротация с Райдэн на поле", 105, 135]]],
 collei:["collei", "Ротация 20 секунд.", [["Стандарт", 200, 200], ["2 Дендро", 180, 180], ["Лук Фавония", 170, 170]]],
 emilie:["emilie", "Один Дендро.", [["Каждая ротация · Без возврата", 180, 255], ["Каждая ротация · Элегия Люмидус", 135, 195], ["Через одну · Без возврата", 100, 120], ["Через одну · Элегия Люмидус", 100, 100]]],
 beidou:["beidou", "", [["1 Электро · Идеальная контратака и нажатие", 185, 250], ["1 Электро · Два нажатия", 220, null], ["Фишль C6 · один Оз · Идеальная контратака и нажатие", 140, 160], ["Фишль C6 · один Оз · Два нажатия", 155, 185], ["Фишль C6 · два Оза · Идеальная контратака и нажатие", 110, 130], ["Фишль C6 · два Оза · Два нажатия", 120, 145]]],
 diluc:["diluc", "", [["Без Беннета", 120, 130], ["С Беннетом", 100, 115]]],
 klee:["klee", "", [["2 Пиро · Без Фавония", 125, 140], ["2 Пиро · Фавоний союзника", 110, 130], ["3 Пиро · Без Фавония", 115, 130], ["3 Пиро · Фавоний союзника", 100, 120], ["1 Пиро · Без Фавония", 140, 160], ["1 Пиро · Фавоний союзника", 115, 130]]],
 clorinde:["clorinde", "Частота взрыва относительно серий навыка.", [["1 Электро · Каждая серия", 200, null], ["1 Электро · Через одну", 110, 130], ["2 Электро · Каждая серия", 120, 140], ["2 Электро · Через одну", 100, 100]]],
 albedo:["albedo", "", [["2 и более Гео · C0", 120, 140], ["2 и более Гео · C1+", 100, 100], ["1 Гео · C0", 130, 150], ["1 Гео · C1+", 100, 110]]],
 tighnari:["tighnari", "Одно срабатывание Фавония.", [["2 навыка на взрыв", 100, 110], ["1 навык · один Дендро", 150, 160], ["1 навык · два Дендро", 130, 140]]],
 kaveh:["kaveh", "Союзник активирует Фавоний один раз.", [["1 Дендро · Прочее", 210, 285], ["1 Дендро · Фавоний", 160, 200], ["2 Дендро · Прочее", 210, 245], ["2 Дендро · Фавоний", 160, 180]]],
 dori:["dori", "Дори C6 на поле.", [["1 Электро · Фавоний", 160, 180], ["1 Электро · Без Фавония", 190, 220], ["2 Электро · Фавоний", 120, 140], ["2 Электро · Без Фавония", 140, 160]]],
 arlecchino:["arlecchino", "Для взрыва каждую ротацию. KQM не рекомендует эту цель по умолчанию.", [["1 Пиро", 150, null], ["2 Пиро", 140, 150], ["3 Пиро", 120, 120]]],
 wriothesley:["wriothesley", "", [["Через одну · 1 Крио", 100, 125], ["Через одну · 2 Крио", 100, 115], ["Через одну · 3 Крио", 100, 100], ["Каждая ротация · 1 Крио", 220, null], ["Каждая ротация · 2 Крио", 150, 180], ["Каждая ротация · 3 Крио", 130, 150]]],
 ororon:["ororon", "Навыки за один взрыв.", [["1 Электро · 1 навык", 160, 195], ["1 Электро · 2 навыка", 100, 120], ["2 Электро · 1 навык", 100, 120], ["2 Электро · 2 навыка", 100, 100], ["Нёвиллет · 1 навык", 130, 145]]],
 sigewinne:["sigewinne", "С Фавонием Сиджвин ловит частицы одного срабатывания.", [["3 Гидро · Без возврата", 115, 160], ["3 Гидро · Фавоний", 105, 140], ["2 Гидро · Без возврата", 155, 190], ["2 Гидро · Фавоний", 135, 160], ["1 Гидро и 2 Электро · Без возврата", 145, 195], ["1 Гидро и 2 Электро · Фавоний", 130, 160]]],
 shikanoin_heizou:["heizou", "Поддержка с быстрым переключением.", [["1 навык · До C4", 200, null], ["1 навык · C4+", 160, 170], ["2 навыка · До C4", 120, 130], ["2 навыка · C4+", 100, 100]]],
 yanfei:["yanfei", "Пиро ДД.", [["Через одну ротацию · 1 Пиро", 120, 130], ["Через одну ротацию · С Беннетом", 100, 120]]],
 kujou_sara:["sara", "Взрыв каждую ротацию.", [["3 Электро", 140, 160], ["С Райдэн", 180, 180], ["Заряжен", 200, 200], ["1 Электро", 230, 230]]],
 razor:["razor", "", [["2 Электро с Фишль", 100, 100], ["2 Электро", 100, 130], ["1 Электро", 140, 180]]],
 cyno:["cyno", "", [["1 Электро · Громогласный рёв ярости ×4", 140, 160], ["1 Электро · Другой набор", 180, 200], ["Фишль · Громогласный рёв ярости ×4", 100, 110], ["Фишль · Другой набор", 115, 130], ["Куки Синобу · Громогласный рёв ярости ×4", 110, 120], ["Куки Синобу · Другой набор", 125, 140], ["Другой Электро · Громогласный рёв ярости ×4", 120, 140], ["Другой Электро · Другой набор", 140, 160]]],
 noelle:["noelle", "", [["Без Гео или с Альбедо или Тиори", 200, null], ["Шилонен или Гео Итэр", 115, 135], ["Линнея или Иллуги", 165, 185]]],
 yun_jin:["yunjin", "", [["Частицы Шилонен · Без Фавония", 160, 200], ["Частицы Шилонен · Фавоний", 135, 165], ["Чжун Ли · 75% попаданий · Без Фавония", 210, 265], ["Чжун Ли · 75% попаданий · Фавоний", 170, 210], ["Другой Гео · Без Фавония", 180, 225], ["Другой Гео · Фавоний", 155, 185], ["1 Гео · Без Фавония", 240, 270], ["1 Гео · Фавоний", 195, 210]]],
 mika:["mika", "До C4.", [["Диалоги пустынных мудрецов R5", 105, 140], ["Справедливая награда R3", 160, 210], ["Фавоний · 1 срабатывание", 175, 230], ["Другое оружие", 190, 250]]],
 aloy:["aloy", "", [["1 Крио", 140, 165], ["2 Крио или Венти или Фавоний или Церемониальный лук", 100, 125]]],
 gaming:["gaming", "Таяние.", [["Николь · До C4", 150, 165], ["Николь · C4+", 115, 130], ["Беннет · До C4", 170, 180], ["Беннет · C4+", 130, 135]]],
};
function energyGuide(x,a){
 const slug=x.slug,w=a?.weapon||db.weaponIds?.[a?.weaponId],r=Number(a?.refine),c=a?.rank==null?NaN:Number(a.rank);
 const rows=[];
 let note='',adjust=0;
 const add=(name,range)=>rows.push([name,...range]);
 switch(slug){
  case 'mona':{
   const i=w==='Кодекс Фавония'?1:w==='Прототип: Янтарь'?2:0;
   add('Единственный Гидро',[[260,350],[210,270],[150,180]][i]);
   add('Один Гидро · ловит свои частицы',[[230,265],[190,210],[140,150]][i]);
   add('Второй Гидро',[[180,300],[150,230],[120,160]][i]);
   note='Мона в поддержке. '+['Без возврата от оружия.','Кодекс Фавония.','Прототип: Янтарь.'][i]+' По условиям KQM часть союзников носит Фавоний.';
   break
  }
  case 'rosaria':
   add('Один Крио · 2 навыка',c>=4?[180,190]:[200,210]);
   add('Один Крио · 3 навыка',c>=4?[120,130]:[155,165]);
   note='Обратное таяние. '+(c>=4?'Учтено C4.':'Без возврата от C4.');break
  case 'zhongli':
   add('Взрыв через ротацию',[100,110]);
   add('Каждую ротацию · второй Гео',[120,140]);
   add('Каждую ротацию · один Гео',[175,220]);
   note='Частота взрыва стихии и число Гео в отряде.';break
  case 'diona':{
   const i=w==='Церемониальный лук'?0:w==='Боевой лук Фавония'?1:2;
   add('Второй Крио',(c>=1?[[120,135],[130,150],[145,175]]:[[145,165],[160,180],[180,220]])[i]);
   if(c>=6){
    add('Сандроне · два Электро',[[130,150],[145,165],[170,200]][i]);
    add('Сандроне · Эскофье или Ци Ци',[[140,160],[160,180],[190,210]][i]);
    add('Мавуика или Ка Мин · Ситлали и Беннет',[[170,180],[190,200],[230,240]][i]);
   }
   note=['Церемониальный лук.','Боевой лук Фавония.','Другой лук.'][i]+(c>=1?' Учтено C1.':' Без возврата от C1.');break
  }
  case 'furina':
   add('Единственный Гидро',[200,null]);
   add('Второй Гидро · 1 навык',[180,210]);
   add('Второй Гидро · 2 навыка',[150,170]);
   add('С Нёвиллетом',[130,150]);
   add('Три Гидро',[130,140]);
   note='Взрыв стихии каждую ротацию. Считаются навыки второго Гидро. Срабатывания Фавония могут снизить цель.';
   break;
  case 'neuvillette':{
   const col=w==='Прототип: Янтарь'&&r===5?0:w==='Обряд вечного течения'&&r===1?1:2;
   ['С Фуриной','С Коломбиной','С Фишль или Оророном','Другой второй Гидро','Единственный Гидро'].forEach((label,i)=>
    add(label,col===0?[100]:col===1?[100,i<3?100:105]:[[100,130],[110,125],[100,135],[100,135],[115,135]][i]));
   note=(col===0?'Янтарь R5':col===1?'Обряд вечного течения R1':'Базовый расчёт без возврата энергии оружием')+'. Два навыка на взрыв стихии. Учтены срабатывания Фавония в отряде.';
   break
  }
  case 'flins':{
   const plus=c>=1;
   add('Электро Путешественник',plus?[105,125]:[100,105]);
   add('Фишль, Оророн или Куки',plus?[115,135]:[110,120]);
   add('Другой Электро',plus?[130,145]:[120,135]);
   if(w==='Окровавленные руины'&&r===1)adjust=30;
   note=(plus?'C1+ · три':Number.isFinite(c)?'C0 · два':'Пример C0 · два')+' коротких взрыва за выход. У союзников учтён Фавоний по условиям KQM.'+(adjust?' Окровавленные руины R1 · ориентировочно −30 п. п.':'');
   break
  }
  case 'kamisato_ayaka':
   add('Два Крио · 1 Фавоний',[130,150]);add('Два Крио · 2 Фавония',[120,140]);
   add('Три Крио · 1 Фавоний',[130,140]);add('Три Крио · 2 Фавония',[120,130]);
   note='Указано число срабатываний Фавония за ротацию. Возврат энергии другим оружием не включён.';
   break;
  case 'xingqiu':{
   const i=w==='Меч Фавония'?0:w==='Церемониальный меч'&&r>=3?1:w==='Амэнома Кагэути'&&r===3?2:3;
   const six=c===6;
   add('Вне поля',(six?[[150,180],[130,150],[160,190],[180,220]]:[[190,220],[150,180],[190,230],[220,260]])[i]);
   if(i===3)add('Вне поля с Райдэн',six?[140,145]:[180,185]);
   note=(six?'C6':Number.isFinite(c)?'C0–C5':'Пример C0–C5')+' · '+['Меч Фавония','Церемониальный меч R3+ с повторным навыком','Амэнома Кагэути R3','без возврата энергии оружием'][i]+'.';
   break
  }
  case 'yelan':{
   const fav=w==='Боевой лук Фавония';
   const ranges=fav?[[215,260],[160,165],[150],[115],[185,195],[110,140],[120,130],[100,110],[105,125]]:
    [[265,335],[185,230],[185],[160],[220,230],[135,180],[140,155],[115,125],[125,160]];
   ['Один Гидро','Один Гидро с Райдэн','Два Гидро','Два Гидро с Райдэн'].forEach((name,i)=>{
    add(name+' · 1 навык',ranges[2*i]);add(name+' · 2 навыка',ranges[2*i+1])
   });
   add('Моно Гидро · 2 навыка',ranges[8]);
   note=fav?'Боевой лук Фавония · одно срабатывание за навык. Два навыка подряд при C1 могут дать только одно срабатывание.':'Без Боевого лука Фавония. Укажи число навыков Е Лань за ротацию.';
   break
  }
  case 'bennett':
   add('Один Пиро',[195,255]);add('Два Пиро',[175,220]);add('Три Пиро',[160,190]);
   add('С Райдэн',[145,210]);add('На поле · 4+ навыка',[100,135]);
   note='Ротация 20 с. В зависимости от состава учтены 1–2 срабатывания Фавония у союзников.';
   break;
  case 'kirara':
   add('Одна Дендро',[160]);add('Одна Дендро · два Электро',[120,140]);add('Два Дендро',[100,120]);
   note='Вне поля, два коротких удержания навыка за ротацию. Для щита можно использовать взрыв через ротацию и отдать приоритет HP.';
   break;
  case 'fischl':
   add('Вне поля · каждый цикл',[120,140]);add('Вне поля · через цикл',[100]);add('На поле с Озом',[110,130]);
   note='Для игры вне поля выбери частоту взрыва стихии. Время Оза на поле зависит от созвездий.';
   break;
  case 'raiden_shogun':
   add('На поле · одна Электро',[200,220]);add('На поле · два Электро',[130,190]);
   note='Для Райдэн на поле. Генерация частиц непостоянна, оставь запас. Для игры через Вегетацию эти пороги не применяются.';
   break;
  case 'alhaitham':
   add('Нахида, Фишль и Электро или Дендро',[105,115]);add('С Нахидой',[120,130]);
   add('Фишль и Электро или Дендро',[130,140]);add('Яо Яо, Кирара или Бай Чжу',[130,140]);add('Один Дендро',[175,220]);
   note='Ротации 21–26 с с Фавонием у подходящих союзников. В отрядах Разрастания взрыв стихии может требоваться реже.';
   break;
  case 'nahida':
   add('Вне поля · два Электро',[100,120]);add('На поле · два Электро',[100,120]);
   add('Вне поля · два Дендро',[120,140]);add('На поле · два Дендро',[110,130]);
   add('На поле · Нилу, одна Дендро',[120,140]);
   add('Вне поля · Вегетация',[130,140]);add('На поле · Вегетация',[100,120]);
   add('Вне поля · Цветение',[140,160]);add('На поле · Цветение',[130,140]);
   note='Укажи, где Нахида проводит основную часть ротации. Второй Дендро и персонажи, дающие много энергии, снижают потребность в ВЭ.';
   break;
  case 'ganyu':
   add('На поле · два Крио',[115,130]);add('На поле · три Крио',[110,115]);
   add('Вне поля · два Крио, много частиц',[115,125]);add('Вне поля · три Крио, много частиц',[105,110]);
   add('Вне поля · два Крио, мало частиц',[160,170]);add('Вне поля · три Крио, мало частиц',[150,160]);
   note='Заморозка или моно Крио. Два срабатывания Фавония за ротацию. Применять к Таянию эти значения нельзя.';
   break;
  case 'kaedehara_kazuha':{
   const i=w==='Меч Фавония'?1:w==='Церемониальный меч'||c>=1?2:0;
   add('Один Анемо · удержание',[[220,280],[180,220],[180,220]][i]);
   add('Один Анемо · 2 навыка',[[160,200],[125,150],[135,165]][i]);
   add('Три Анемо · 2 навыка',[[145,150],[115,120],[125,130]][i]);
   note=['Обычный меч.','Фавоний срабатывает на каждом навыке.','Церемониальный меч или C1 · дополнительный навык с передачей частиц.'][i]+' Для трёх Анемо предполагается Фарузан C6 с Фавонием. Только для ротаций со взрывом стихии.';
   break
  }
  case 'xiangling':{
   const i=w==='Копьё Фавония'?1:w==='Крест-копьё Китаин'&&r===5?2:0;
   add('Беннет · 2 навыка',[[220,280],[200,260],[185,235]][i]);
   add('Беннет · 3 навыка',[[220,235],[200,210],[170,180]][i]);
   add('Райдэн и Беннет',[[195,205],[175,185],[145,155]][i]);
   add('Гань Юй и Беннет',[[300,310],[280,290],[245,255]][i]);
   add('Нёвиллет · без Беннета',[[270,280],[250,260],[180,190]][i]);
   add('Аято и Беннет',[[195,210],[180,195],[130,140]][i]);
   add('Тарталья и Беннет',[[190,200],[180,190],[125,135]][i]);
   note=['Без энергии от оружия.','Копьё Фавония · одно срабатывание.','Китаин R5 · взрыв перед навыком.'][i]+' Гоба попадает трижды. Беннет передаёт частицы Сян Лин. С Нёвиллетом, Аято и Тартальей — два вызова Гобы за ротацию, иначе один.';
   break
  }
  case 'baizhu':{
   const i=w==='Великолепие лазурного свода'&&r===1?0:w==='Прототип: Янтарь'&&r===5?1:w==='Кодекс Фавония'&&r===5?2:3;
   const pair=(team,one,two)=>{
    add(team+' · 1 навык',one[i]);add(team+' · 2 навыка',two[i])
   };
   pair('Один Дендро',[[210,250],[250,290],[250,290],[320,370]],[[135,155],[160,180],[155,175],[205,230]]);
   pair('Два Электро с Фишль',[[145,170],[170,200],[195,220],[220,250]],[[115,130],[135,155],[140,160],[175,200]]);
   pair('Другой Дендро',[[145,160],[170,190],[180,200],[220,240]],[[120,150],[140,170],[140,170],[175,225]]);
   pair('С Нахидой',[[125,140],[145,160],[160,180],[180,200]],[[110,120],[130,140],[130,145],[165,180]]);
   add('Райдэн на поле · 1 навык',[[100,105],[110,130],[135,165],[155,190]][i]);
   note=['Великолепие лазурного свода R1.','Янтарь R5.','Кодекс Фавония R5 срабатывает на каждом навыке.','Без возврата от оружия.'][i]+' Укажи число навыков Бай Чжу. В соответствующих отрядах учтены Фишль C6 или возврат 22 ед. энергии от Райдэн.';
   break
  }
  default:{
   const preset=energyTables[slug];
   if(!preset)return null;
   const [id,note,rows]=preset;
   return {rows,note,adjust,url:'https://keqingmains.com/q/'+id+'-quickguide/'}
  }
 }
 const id=({kamisato_ayaka:'ayaka',kaedehara_kazuha:'kazuha',raiden_shogun:'raiden'})[slug]||slug;
 return {rows,note,adjust,url:'https://keqingmains.com/q/'+id+'-quickguide/'}
}
function scenarioKey(x){return wishKey('scenario-'+x.slug)}
function scenarioSelect(field,label,items,value){
 return '<label class="line">'+label+'<select data-scenario="'+field+'">'+options(items,value)+'</select></label>'
}
dlg.addEventListener('change',e=>{
 const field=e.target.dataset.scenario;
 if(!hero||!['team','buff','cryo','resonance','rateBuff','damageBuff','cost','particles','flat'].includes(field))return;
 const key=scenarioKey(hero),top=e.target.getBoundingClientRect().top;
 save(key,{...read(key,{}),[field]:e.target.value});
 show(hero);
 const next=dlg.querySelector('[data-scenario="'+field+'"]');
 if(!next)return;
 for(let el=next;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
 next.focus({preventScroll:true});
 for(let el=next.parentElement;el;el=el.parentElement){
  if(el.scrollHeight>el.clientHeight&&/auto|scroll/.test(getComputedStyle(el).overflowY)){
   el.scrollTop+=next.getBoundingClientRect().top-top;break
  }
 }
});
function goals(x,b,review=null){
 const a=mine(x),rows=[],notes=[],refs=[],limit=passiveLimit(x);
 const energy=energyGuide(x,a),scenario=read(scenarioKey(x),{})||{};
 const input=(key,label,max=200)=>{
  const raw=Number(scenario[key]);
  const v=Number.isFinite(raw)&&raw>0&&raw<=max?raw:0;
  return [v,'<label class="line">'+label+'<input style="width:6em" type="number" step="0.1" min="0" max="'+max+'" placeholder="0" data-scenario="'+key+'" value="'+(v||'')+'"></label>']
 };
 const [cost,costField]=input('cost','Цена взрыва стихии');
 const [particles,particleField]=input('particles','От частиц при 100% ВЭ');
 const [flat,flatField]=input('flat','Прямой возврат энергии');
 const manual=cost>0&&particles>0;
 const custom=manual?Math.max(100,Math.ceil(100*(cost-flat)/particles)):0;
 let controls='',excess='';
 function goal(key,title,min,max=min,unit='%',optional=false){
  if(limit?.key===key&&!optional&&!(manual&&key==='Восстановление энергии'))return;
  const current=a?.stats?.find(([n])=>n===key)?.[1];
  const val=parseFloat(String(current).replace(/\s/g,'').replace(',','.'));
  const num=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});
  const gap=Number.isFinite(val)?Math.max(0,min-val):null;
  if(review)review.push({key,title,min,val,gap,unit,optional});
  rows.push('<div class="goal"><span>'+title+'</span><b>'+num(min)+(max>min?'–'+num(max):'')+unit+(max===null?'+':'')+'</b>'+(gap==null?'':'<small>'+'Сейчас '+num(val)+unit+'<br>'+(gap>.04?(optional?'До предела ':'Нужно ещё ')+num(gap)+(unit?' п. п.':''):'Достигнуто')+'</small>')+'</div>')
 }
 const sets=new Map();
 for(const g of a?.gear?.length?a.gear:(a?.relics||[]).map(name=>({name}))){const n=relicSet(g)?.name;if(n)sets.set(n,(sets.get(n)||0)+1)}
 const crit=/CRIT DMG|Крит\. урон/i.test((b.stats.circlet||[]).join(' '))||(!b.stats.circlet&&b.priority.some(v=>/крит|crit/i.test(v)));
 const support=['chevreuse','baizhu','dahlia','nilou'].includes(x.slug)&&b.stats.circlet?.[0]?.startsWith('HP');
 if(crit&&!support){
  const buffs={'Охотник Сумеречного двора':[36,'при трёх изменениях HP за 5 с'],'Обсидиановый фолиант':[40,'после расхода очков Ночного духа'],'Заблудший в метели':[40,'по замороженной цели'],'Эпохальное пришествие':[20,'для Крио урона со Звёздной искрой']};
  const active=Object.keys(buffs).find(k=>sets.get(k)>=4);
  const proposed=b.sets[0]?.length===1&&buffs[b.sets[0][0]]?b.sets[0][0]:null;
  {
   let bonus=active?buffs[active][0]:0;
   const moon=sets.get('Ночь открытия неба')>=4;
   const blizzard=active==='Заблудший в метели';
   const modes=blizzard?[]:moon?[['Без бонуса',0],['Зарождающееся сияние',15],['Высшее сияние',30]]:
    active?[['Без бонуса',0],...(active==='Заблудший в метели'?[['Крио на цели',20]]:[]),[buffs[active][1],bonus]]:[];
   bonus=modes.find(([name])=>name===scenario.buff)?.[1]||0;
   if(modes.length){
    controls+=scenarioSelect('buff','Бонус сета',modes.map(m=>m[0]),scenario.buff);
    notes.push((moon?'Ночь открытия неба':active)+' · +'+bonus+' п. п. шанса крита в бою. Предел вне боя · '+(100-bonus)+'%.')
   }
   const resonance=scenario.resonance==="Два Крио";
   if(resonance||blizzard){
    const choices=['Нет статуса','Крио на цели','Заморозка'];
    const status=Math.max(0,choices.indexOf(scenario.cryo));
    const setBonus=blizzard?status*20:0;
    bonus+=setBonus+(status&&resonance?15:0);
    controls+=scenarioSelect('cryo','Статус цели',choices,scenario.cryo);
    notes.push('Крио резонанс · +'+(status&&resonance?15:0)+' п. п.'+(blizzard?' Заблудший в метели · +'+setBonus+' п. п.':'')+' Предел шанса вне боя · '+(100-bonus)+'%.');
    refs.push(link('https://library.keqingmains.com/combat-mechanics/elemental-effects/elemental-resonance','KQM · Крио резонанс'))
   }
   const [rateBuff,rateField]=input('rateBuff','Доп. шанс крита, п. п.',100);
   const [damageBuff,damageField]=input('damageBuff','Доп. крит. урон, п. п.',300);
   controls+=fold('Бонусы отряда'+(resonance||rateBuff||damageBuff?' · учтены настройки':''),scenarioSelect('resonance','Резонанс',['Нет','Два Крио'],scenario.resonance)+rateField+damageField+'<small>Только прибавки в бою сверх снимка, выбранного набора и резонанса. Очисти поля для сброса.</small>');
   bonus+=rateBuff;
   const value=k=>parseFloat(String(a?.stats?.find(([n])=>n===k)?.[1]).replace(',','.'));
   const rate=value('Шанс крит. попадания'),damage=value('Крит. урон');
   const known=Number.isFinite(rate)&&Number.isFinite(damage);
   const budget=known?Math.max(280,2*(rate+bonus)+damage+damageBuff):280;
   const balanced=Math.min(100,budget/4);
   goal('Шанс крит. попадания','Шанс крита',Math.round(Math.max(5,balanced-bonus)*10)/10);
   goal('Крит. урон','Крит. урон',Math.round(Math.max(50,budget-2*balanced-damageBuff)*10)/10);
   notes.push('Расчёт AlexTask · баланс 1 к 2 в бою, старт 70% / 140%.'+(known?' Учтены криты снимка, включая статы оружия.':' Без полных статов показан стартовый ориентир.')+' Остальные боевые бонусы не включены.');
   if(known&&rate+bonus>100)excess='<small class="gold">Сверх 100% шанса в бою · '+fmtGen(rate+bonus-100)+' п. п. Можно перенести в крит. урон.</small>'
  }
  if(!active&&proposed){
   const set=proposed,[extra,when]=buffs[set];
   notes.push(set+' · '+(sets.get(set)||0)+'/4. '+'При четырёх предметах прибавка '+extra+'% к шансу крита '+when+'. Для 100% в бою хватит '+(100-extra)+'% вне боя.')
  }
  refs.push(link('https://www.hoyolab.com/article/3387747','Ориентир по критам'))
 }
 if(energy&&!manual){
  const {rows:cases,note,adjust,url}=energy;
  const selected=cases.find(t=>t[0]===scenario.team)||cases[x.slug==='neuvillette'?4:x.slug==='flins'?2:0];
  const [name,lo,hi=lo]=selected;
  controls=scenarioSelect('team',scenario.team===name?'Ротация · ВЭ':'Ротация · пример ВЭ',cases.map(t=>t[0]),name)+controls;
  goal('Восстановление энергии','Восст. энергии',Math.max(100,lo-adjust),hi===null?null:Math.max(100,hi-adjust));
  notes.unshift('ВЭ · '+(scenario.team===name?'':'Пример, выбери свой отряд. ')+note+' Для плана берётся нижняя граница.');
  refs.push(link(url,'KQM · восстановление энергии'))
 }
 if(x.slug==='yelan')goal('Макс. HP','HP',30000,30000,'');
 if(x.slug==='neuvillette'){
  goal('Макс. HP','HP',30000,35000,'');
  refs.push(link('https://wotpack.ru/nevillet-v-genshin-impact-luchshij-bild/','Wotpack'))
 }
 if(x.slug==='chevreuse'||x.slug==='furina'){
  goal('Макс. HP','HP для пассивного навыка',40000,40000,'');
  refs.push(link(x.slug==='chevreuse'?'https://keqingmains.com/ru/q/chevreuse/':'https://keqingmains.com/q/furina-quickguide/','KQM'))
 }
 if(x.slug==='nahida'&&!scenario.team?.startsWith?.('На поле')){
  goal('Мастерство стихий','Мастерство стихий',900,1000,'');
  notes.push('Для Нахиды вне поля, если у неё самое высокое мастерство в отряде.');
  refs.push(link('https://keqingmains.com/q/nahida-quickguide/','KQM'))
 }
 if(x.slug==='baizhu'||x.slug==='dahlia'||x.slug==='nilou'){
  const threshold={baizhu:50000,dahlia:40000,nilou:74445}[x.slug];
  goal('Макс. HP','HP · предел бонуса',threshold,threshold,'',true);
  notes.push('Верхний предел пассивного навыка. Прибавки команды могут закрыть часть цели.');
  refs.push(button('sub','Таланты и созвездия','Таланты'))
 }
 if((!rows.length||(['kirara','kaedehara_kazuha','bennett'].includes(x.slug)&&!crit))&&x.base90){
  const before=rows.length;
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
  if(!manual&&!energy&&n('Восст. энергии'))target('Восстановление энергии','Восст. энергии',100+bonus('CHARGE_EFFICIENCY')*100+51.8+extra('Восст. энергии'),'%');
  if(n('Шанс крита')||n('Шанс крит. попадания'))goal('Шанс крит. попадания','Шанс крита',Math.round((5+bonus('CRITICAL')*100+31.1+extra('Шанс крит. попадания'))*10)/10);
  if(n('Бонус лечения'))goal('Бонус лечения','Бонус лечения',35.9,35.9);
  if(rows.length>before){
  notes.push('Расчёт AlexTask · '+(w?w.name+' ур. 90, ':'')+'первый вариант каждого основного стата 5★ +20. Без доп. статов, эффектов оружия и наборов.');
  refs.push(link('https://genshin-impact.pro/artefakty/','Статы артефактов'))
  }
 }

 if(limit){
  const {key,min,unit,name,effect}=limit;
  goal(key,key+' · предел бонуса',min,min,unit,true);
  const extra=x.slug==='flins'&&x.skills[4]?.[1]?.includes('8% от его силы атаки')&&x.skills[4][1].includes('160 ед.')?' При той же атаке «'+x.skills[4][0]+'» даёт 160 ед. мастерства стихий.':'';
  notes.unshift('«'+name+'». '+effect+'.'+extra+' Учти усиления в бою. Достигать предела за счёт других статов необязательно.');
  refs.push(button('sub','Таланты и созвездия','К талантам'))
 }
 const formula=manual?'Цель ВЭ · '+custom+'%. Расчёт заменяет ориентир гайда.':cost||particles||flat?'Заполни цену и энергию от частиц. Пока действует гайд.':'Укажи цену и приход за одну ротацию, чтобы заменить ориентир гайда.';
 controls+=fold('Своя ротация ВЭ'+(manual?' · '+custom+'%':''),costField+particleField+flatField+'<small>'+formula+' Вводи единицы энергии, не число частиц. Прямой возврат не умножается на ВЭ. Очисти цену для сброса.</small>'+link('https://library.keqingmains.com/combat-mechanics/energy','KQM · энергия'));
 if(manual)goal('Восстановление энергии','Восст. энергии',custom);
 const explanation=notes.map(t=>'<small>'+esc(t)+'</small>').join('');
 const details=energy?fold('Как рассчитано · источники',explanation+refs.join(' ')):explanation+fold('Источники',refs.join(' '));
 return controls?'<section class="panel goals"><h2>Цели вне боя · ур. 90</h2><small>Расчёт AlexTask по сборке</small>'+controls+'<div class="goalGrid">'+rows.join('')+'</div>'+excess+details+'</section>':''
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
  section('Оружие · по приоритету',weaponDps(x,pryd,ws)||ws.map((n,i)=>weaponInfo(n,null,(i+1)+'. ')).join(''),!b.weapons.length)+
 section('Артефакты',sets.map(a=>'<div class="combo">'+(a.length>2?'<small>Выбери два бонуса</small>':'')+a.map(n=>setInfo(n,a.length===1&&!n.endsWith(' set')?'4 предмета':'2 предмета')).join('')+'</div>').join(''),!b.sets.length)+
 '<div class="row">'+(b.pryd?pryd+(additional||!b.weapons.length||!b.sets.length?gb:''):gb)+'</div>'
}


function render(syncFile=true){
 document.body.dataset.page=page;
 document.body.classList.remove('hideNav');
 $('#menu').setAttribute('aria-expanded',String(innerWidth>1100&&!['chars','map'].includes(page)));
 $('nav').innerHTML=Object.keys(pages).map(pageBtn).join('');
 window.axGameBar?.(Object.entries(pages),page,go);
 updateBar();
 let h='<div class="line"><h1>'+pages[page]+'</h1><small id="num"></small></div>';
 if(page==='chars')h+='<div class="filters">'+search()+Object.keys(tones).map(elementFilter).join('')+'</div>'+regions()+'<div class="grid" id="grid"></div>';
 if(page==='tiers'){
  const roles={maindps:'Основной урон',subdps:rank==='Общий'?'Поддержка уроном':'Вторичный урон',support:rank==='Общий'?'Поддержка и выживание':'Поддержка'};
  h+='<div class="row">'+Object.entries(roles).map(([k,v])=>button('role',k,v,k===role)).join('')+Object.keys(db.tiers).reverse().map(k=>button('rank',k,k,k===rank)).join('')+(rank==='Общий'?link('https://www.prydwen.gg/genshin-impact/tier-list','Prydwen · '+db.prydDate):link('https://genshin-builds.com/ru/tier-list','Genshin Builds'))+'</div><div class="filters">'+button('te','all','Все',!tierEl)+Object.keys(tones).map(k=>'<button data-te="'+k+'" title="'+k+'" aria-label="'+k+'" aria-pressed="'+(k===tierEl)+'">'+elementIcon(k)+'</button>').join('')+'</div>';
  for(const [i,ids] of Object.entries(db.tiers[rank][role])){
   const groups=Object.keys(tones).filter(k=>!tierEl||k===tierEl).map(k=>{
    const people=ids.map(by).filter(x=>x?.element===k&&(!travel(x)||x===activeForm(tierEl)));
    return people.length?'<div class="tierGroup"><span title="'+k+'">'+elementIcon(k)+'</span><div class="tiers">'+people.map(x=>'<button data-hero="'+x.slug+'">'+img(x)+esc(x.name)+'</button>').join('')+'</div></div>':''
   }).join('');
   if(groups)h+='<div class="panel"><h2 class="gold">'+(rank==='Общий'?esc(i):['SS','S','A','B','C','D'][i])+'</h2>'+groups+'</div>'
  }
 }
 if(page==='teams')h+=picker()+'<div class="filters">'+search()+button('own',1,'Только мои',filter==='Мои')+'</div><div class="items" id="teams"></div>';
 if(['weapons','sets'].includes(page))h+=picker()+'<div class="filters">'+search()+'</div><div class="items" id="catalog"></div>';
 if(page==='farm')h+=picker()+'<div id="farmResult">'+farmPage()+'</div>';
 updateMapView();
 if(page==='events')h+=events();
 if(page==='banner')h+=(Date.parse(db.banner.end)>Date.now()?'<div class="items">'+db.banner.name.split(' и ').map(n=>{const x=db.agents.find(x=>x.name===n);return x?'<button class="banner" data-hero="'+x.slug+'">'+feature(x)+'<small>До '+fmt(db.banner.end)+'</small></button>':esc(n)}).join('')+'</div>':'<p>Ожидаем новый состав.</p>')+(Date.parse(db.banner.end)>Date.now()?'<h2>Воплощение божества</h2><div class="items">'+(db.banner.weapons||[]).map(n=>'<article class="item">'+weaponInfo(n)+'<small>До '+fmt(db.banner.end)+'</small></article>').join('')+'</div>':'')+'<div class="row">'+pageBtn('pulls')+link('https://gachafans.com/ru/genshin/banners','Все баннеры')+'</div>';
 if(page==='codes')h+='<p class="dim">По данным Ennead. Доступность проверяет HoYoverse при активации.</p><div class="items">'+db.codes.map(x=>'<article class="item"><h2>'+esc(x.code)+'</h2>'+x.rewards.map(t=>{const [key,v]=t.split(' ×');return material(db.rewards?.[key]||key,v)}).join('')+'<div class="row">'+link('https://genshin.hoyoverse.com/ru/gift?code='+x.code,'Активировать')+check(x.code,'Забрал')+'</div></article>').join('')+'</div>';
 if(page==='profile')h+=account();if(page==='end')h+=endgame();
 if(page==='history')h+=historyPage();
 if(page==='pulls')h+=wishView();
 main.innerHTML=h;dragCalendar();if(page==='chars')grid();if($('#catalog'))catalog();if($('#teams'))teams();if($('#calc')){calc();if(syncFile)syncWish()}
}
function teams(){
 const used=new Set(),a=db.agents.flatMap(x=>heroTeams(x)).filter(t=>{
 const k=t.slice().sort().join();if(used.has(k))return false;used.add(k);
 return (!selection.size||t.some(s=>selection.has(s)||s.startsWith('traveler_')&&selection.has(activeForm()?.slug)))&&t.every(s=>by(s))&&matches(t.map(s=>by(s).name+' '+s).join(' '))&&(filter!=='Мои'||t.every(s=>mine(by(s))))
 });$('#num').textContent=a.length;$('#teams').innerHTML=a.map(team).join('')||empty
}
function wishKey(k){return (profile?.uid?profile.uid+'-':'')+k}
function wishView(){
 const h=read(wishKey('wish'),{}),end=Date.parse(db.banner.end);

 return '<div class="items"><section class="panel"><h2>Молитвы персонажей</h2><p>'+esc(end>Date.now()?db.banner.name+' · до '+fmt(db.banner.end):'Текущий баннер не указан')+'</p>'+
 '<div id="calc"></div></section>'+
 '<section class="panel"><h2>История молитв</h2>'+fold('Как получить файл UIGF','<ol><li>В игре открой «Молитва → История». Дождись появления последних попыток.</li><li>На ПК в экспортёре, например Snap Hutao, открой историю молитв и обнови записи нужного UID.</li><li>Выбери экспорт UIGF → JSON и сохрани файл.</li><li>Здесь выбери JSON для разового импорта или свяжи его для обновлений. Файл персонажей из HoYoLAB не подходит.</li></ol><div class="row">'+link('https://snaphutaorp.org/en/features/wish-export','Инструкция экспортёра')+'</div>')+'<input style="max-width:100%" type="file" accept=".json" id="uigf">'+

 (profile?.uid&&window.showOpenFilePicker&&window.indexedDB?'<p><button id="bindWish">Связать файл UIGF</button> <button id="unlinkWish" hidden>Отвязать</button></p><small>При открытии раздела проверяем выбранный файл, пока браузер разрешает чтение. Обновляет файл твой экспортёр.</small>':'')+
 '<p id="wishStatus" role="status"></p>'+(h.last?row('Последний 5 ★',h.last)+row('Молитв в файле',h.n):'')+
 (h.note?'<p id="wishNote">'+esc(h.note)+'</p>':'')+(h.history?.length?fold('Выпадения 5 ★ · '+h.history.length,h.history.map(t=>row(t[0]+(t[1]?' · '+t[1]:''),t[2]?'На '+t[2]+'-й':'Начало неизвестно')).join('')):'')+'</section></div>'
}
function calc(){
 const h=read(wishKey('wish'),{}),days=Math.floor((Date.parse(db.banner.end)-Date.now())/86400000);
 const pity=h.pity??read(wishKey('pity'),null);
 $('#calc').innerHTML=(h.last&&Number.isInteger(pity)?row('После 5 ★',pity)+row('До мягкого гаранта ≈',Math.max(0,74-pity))+row('До 5 ★ максимум',90-pity)+(typeof h.guaranteed==='boolean'?row('До баннерного максимум',(h.guaranteed?90:180)-pity):''):'<small>Импортируй историю для расчёта гаранта.</small>')+
 (days>0?'<h3>До конца баннера · '+days+' сут.</h3>'+row('Ежедневные поручения','+'+fmtGen(days*60)+' камней')+row('Дополнительно',Math.floor(days*60/160)+' молитв · '+days*60%160+' камней')+'<small>При полном выполнении за полные сутки EU. Баланс аккаунта не учтён.</small>':'')

}
let wishRequest=0;
function wishNotice(t){if($('#wishStatus'))$('#wishStatus').textContent=t}
function parseWishes(u,uid){
 const accounts=u.hk4e??[{uid:u.info?.uid,list:u.list}];
 const matches=accounts.filter(p=>!uid||String(p.uid)===String(uid)),p=matches[0];
 if(matches.length!==1||!/^[1-9]\d{8,9}$/.test(String(p.uid))||!Array.isArray(p.list))throw Error('Проверь UID и раздел Genshin в UIGF.');
 const unique=new Map();
 for(const x of p.list){
  if(!['301','400'].includes(String(x.gacha_type)))continue;
  const id=String(x.id),item=String(x.item_id||'');
  if(!/^\d{1,20}$/.test(id)||typeof x.id==='number'&&!Number.isSafeInteger(x.id))throw Error('Нет точного ID молитвы.');
  const name=db.heroIds[item]||db.weaponIds[item]||x.name;
  const hero=db.agents.find(t=>t.id===+item||t.name===name);
  const rarity=hero?.rare??db.weapons.find(t=>t.name===name)?.rare;
  const rank=Number(x.rank_type||rarity);
  if(![3,4,5].includes(rank)||rarity&&+rarity!==rank||rank===5&&db.weaponIds[item])throw Error('Не удалось проверить редкость предмета. Счётчик сохранён.');
  const entry={id,rank,hero:hero?.id,name:typeof name==='string'?name.slice(0,90):'Неизвестно',date:/^\d{4}-\d\d-\d\d/.test(x.time)?x.time.slice(0,10):''};
  if(unique.has(id)&&JSON.stringify(unique.get(id))!==JSON.stringify(entry))throw Error('Конфликт записей с одинаковым ID.');
  unique.set(id,entry)
 }
 const rows=[...unique.values()].sort((a,b)=>a.id.length-b.id.length||a.id.localeCompare(b.id));
 const history=[];
 let last=-1;
 rows.forEach((t,i)=>{
  if(t.rank!==5)return;
  if(last>=0&&i-last>90)throw Error('Нарушена последовательность выпадений 5 ★.');
  history.push([t.name,t.date,last<0?null:i-last]);last=i
 });
 const pity=rows.length-1-last;
 if(last<0||pity>89)throw Error('Нет последнего 5 ★ или история неполная. Счётчик сохранён.');
 const star=rows[last],standard=[10000003,10000016,10000035,10000041,10000042,10000069,10000079,10000109].includes(star.hero);
 // Не определять исход по текущей афише для старых баннеров.
 const featured=db.banner.name.split(' и ').includes(star.name);
 const guaranteed=standard&&star.date>='2025-04-01'?true:star.hero&&!standard&&(star.hero<=10000109||featured)?false:null;
 const note=guaranteed===null?'Исход не подтверждён.':guaranteed?'Выпал стандартный герой. Следующий 5 ★ — баннерный.':'Выпал баннерный герой. Обычный гарант сброшен.';
 return {ids:unique,pity,guaranteed,summary:{pity,guaranteed,uid:String(p.uid),n:rows.length,last:star.name,star:star.id,tail:rows.at(-1).id,history:history.reverse(),note}}
}
async function pullsFile(f,automatic=false){
 const request=++wishRequest,uid=profile?.uid,key=wishKey('wish');
 if(!f||!f.size||f.size>16e6)return wishNotice('Нужен файл UIGF до 16 МБ.');
 try{
  const data=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
  if(request!==wishRequest||key!==wishKey('wish')||page!=='pulls')return;
  const {summary,pity,guaranteed,ids}=parseWishes(data,uid);
  const old=read(key,{});
  if(old.uid&&String(old.uid)!==summary.uid)throw Error('Выбран другой аккаунт. Сначала переключи профиль.');
  if(old.tail&&(!ids.has(old.tail)||old.n>summary.n)){
   if(automatic)throw Error('Связанный файл короче или без пересечения. Проверь вручную.');
   if(!confirm('История короче или не содержит последнюю сохранённую молитву. Заменить её?'))return
  }
  if(automatic&&old.tail===summary.tail&&old.n===summary.n)return;
  if(automatic&&old.tail&&old.tail===summary.tail&&old.star===summary.star&&old.n>0&&old.n!==summary.n&&old.n<summary.n&&pity!==read(wishKey('pity'),0))throw Error('Проверь изменённую историю вручную.');

  save(key,summary);save(wishKey('pity'),pity);
  if(page==='pulls'){render(false);if($('#unlinkWish')){const btn=$('#unlinkWish');btn.hidden=!await wishHandle(wishKey('uigf')).catch(()=>null)}}
  wishNotice('Загружено · '+summary.n+' молитв персонажей.');
  return true
 }catch(e){wishNotice(e instanceof SyntaxError||e instanceof TypeError?'Проверь формат UIGF.':e.message)}
}
async function wishHandle(key,value){
 const conn=await new Promise((ok,fail)=>{
  const req=indexedDB.open('gen-wish-files',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('files');
  req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)
 });
 try{return await new Promise((ok,fail)=>{
  const tx=conn.transaction('files',value===undefined?'readonly':'readwrite'),store=tx.objectStore('files');
  const op=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key);
  tx.oncomplete=()=>ok(op.result);tx.onabort=()=>fail(tx.error)
 })}finally{conn.close()}
}
let linkEpoch=0;
async function syncWish(mode='auto'){
 if(!$('#bindWish'))return;
 const epoch=++linkEpoch,key=wishKey('uigf'),valid=()=>epoch===linkEpoch&&key===wishKey('uigf')&&!!$('#bindWish');
 try{
  if(mode==='remove'){
   wishRequest++;
   await wishHandle(key,null);
   if(valid()){$('#unlinkWish').hidden=true;wishNotice('Файл отвязан. История сохранена.')}
   return
  }
  const file=mode==='pick'?(await showOpenFilePicker({multiple:false,types:[{description:'UIGF',accept:{'application/json':['.json']}}]}))[0]:await wishHandle(key);
  if(!file||!valid())return;
  if(mode==='auto')$('#unlinkWish').hidden=false;
  if(await file.queryPermission({mode:'read'})!=='granted'){
   if(valid())wishNotice('Выбери файл повторно, чтобы разрешить чтение.');return
  }
  const f=await file.getFile();
  if(!valid())return;
  const applied=await pullsFile(f,mode==='auto');
  if(applied&&mode==='pick'&&key===wishKey('uigf')){
   await wishHandle(key,file);
   if($('#unlinkWish')&&key===wishKey('uigf')){$('#unlinkWish').hidden=false;wishNotice('Файл связан. Проверка при открытии раздела.')}
  }
 }catch(e){if(e.name!=='AbortError'&&key===wishKey('uigf'))wishNotice('Нет доступа к связанному файлу. Выбери JSON вручную.')}
}
document.addEventListener('click',e=>{
 if(e.target.id==='bindWish')syncWish('pick');
 if(e.target.id==='unlinkWish')syncWish('remove')
});
let pendingFile=null,fileRequest=0;
function coverage(p){
 const gaps=GenSnapshot.issues(p);
 return '<div class="coverage">'+GenSnapshot.summary(p).map(([k,v])=>row(k,v)).join('')+'</div>'+
 (gaps.length?fold('Пробелы в данных · '+gaps.length,'<ul>'+gaps.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>','importGaps'):'')
}
function fileWarnings(p){
 if(!profile)return [];
 if(String(profile.uid)!==p.uid)return ['Будет заменён текущий профиль и сброшена история изменений.'];
 const warnings=[];
 if(p.at<profile.at)warnings.push('Файл старше текущего снимка.');
 if(p.partial&&!profile.partial)warnings.push('В файле только публичная витрина.');
 const incoming=new Set(p.list.map(a=>String(a.id||a.name)));
 const lost=profile.list.filter(a=>!incoming.has(String(a.id||a.name))).length;
 if(lost)warnings.push('В новом снимке нет '+lost+' персонажей из текущего профиля.');
 const before=GenSnapshot.summary(profile);
 const fewer=GenSnapshot.summary(p).filter(([k,v],i)=>typeof before[i][1]==='number'&&before[i][1]>(typeof v==='number'?v:0)).map(([k])=>k.toLowerCase());
 if(profile.resin!=null&&p.resin==null)fewer.push('смола');
 if(fewer.length)warnings.push('Меньше данных · '+fewer.join(', ')+'.');
 return warnings
}
function filePanel(){
 return '<section class="panel transfer"><div class="line"><h2>Снимок аккаунта</h2>'+(profile?'<button id="exportFile">Сохранить JSON</button>':'')+'</div>'+
 '<div id="dropArea"><b>Снимок genshin.json</b><small>Файл с устройства · до 2 МБ</small><button id="import">Выбрать файл</button><input id="file" type="file" accept=".json,application/json" hidden></div>'+
 '<div id="preview"></div><small>Файл обрабатывается на устройстве. Снимок содержит UID и игровой прогресс. Для обновления нужен новый экспорт. Молитвы импортируются отдельно.</small></section>'
}
function fileInstructions(){
 return '<section class="panel instructions"><h2>Как получить genshin.json</h2>'+
 '<p>Если файл уже есть, сразу выбери его на этом устройстве. Для нового экспорта нужен Chrome или Edge на ПК.</p>'+
 '<div class="row"><a class="btn" href="genshin-export.zip?v=1.2.0" download>ZIP для ПК · 1.2.0</a>'+link(hoyo,'Открыть HoYoLAB')+'</div>'+
 fold('Установка · один раз','<ol><li>Распакуй ZIP. В адресной строке Chrome открой <code>chrome://extensions</code>, в Edge — <code>edge://extensions</code>.</li><li>Включи режим разработчика → «Загрузить распакованное расширение». Выбери папку с manifest.json.</li></ol>')+
 '<ol><li>Войди в хронику Genshin в HoYoLAB. На этой вкладке открой расширение «AlexTask · Экспорт Genshin».</li>'+
 '<li>Нажми «Получить данные». При нескольких профилях выбери сервер и проверь UID.</li>'+
 '<li>Скачай genshin.json. Открой импорт в AlexTask, выбери JSON и подтверди сводку.</li></ol>'+
 '<small>Пароль, cookies и токены для импорта не нужны. Не отправляй файл другим людям.</small></section>'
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
  const raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
  const p=GenSnapshot.clean(raw);
  if(request!==fileRequest||!$('#preview'))return;
  const warnings=fileWarnings(p);
  pendingFile=p;
  $('#syncStatus').textContent='';
  $('#preview').innerHTML='<div class="line"><h3>UID '+esc(p.uid)+'</h3><small>'+esc(new Date(p.at).toLocaleString('ru-RU'))+'</small></div>'+
  '<small>'+esc([p.region,p.level?'Ур. '+p.level:'',raw.format==null?'Старый формат без версии':'JSON v'+p.format].filter(Boolean).join(' · '))+'</small>'+coverage(p)+
  warnings.map(w=>'<p class="gold">'+esc(w)+'</p>').join('')+'<div class="row"><button id="applyFile">Импортировать</button><button id="cancelFile">Отмена</button></div>';
  const gaps=$('#preview .importGaps');if(gaps)gaps.open=true;
  $('#preview').scrollIntoView({block:'nearest'})
 }catch(e){if(request===fileRequest)statusText(e instanceof SyntaxError?'В файле некорректный JSON.':e.message)}
}
function applyFile(){
 const p=pendingFile;if(!p)return;
 const warnings=fileWarnings(p);
 if(profile&&String(profile.uid)===p.uid&&warnings.length&&!confirm(warnings.join('\n')+'\nЗаменить текущий снимок?'))return;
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
 const uid='<section class="panel"><h2>Загрузка по UID</h2><p>Введи UID, чтобы загрузить доступных персонажей. Если хроника недоступна, проверим витрину игры.</p><div class="row"><input id="uid" aria-label="UID" inputmode="numeric" placeholder="UID" maxlength="10" value="'+esc(p?.uid)+'"><button id="byUid">Импортировать</button>'+(connected?'<button id="personalUid">Мой UID</button>':'')+'</div>'+
 (connected?'<p><small>'+(local?'«Мой UID» проверяет локальный файл Загрузки / alextask-collect / genshin.json.':'«Мой UID» запрашивает личный профиль через расширение синхронизации.')+'</small></p><button id="sync">Синхронизировать</button>'+(local?'':'<p><label><input id="genAuto" type="checkbox" '+(read('auto',false)?'checked':'')+'> Повторять каждые 6 часов в Chrome</label></p>'):'<small>Для полного состава можно выбрать genshin.json с устройства. ZIP нужен только для экспорта на ПК.</small>')+'</section>';
 return '<p id="syncStatus" role="status"></p><div class="transferGrid"><div class="stack">'+uid+snapshot+'</div><div class="stack">'+filePanel()+fileInstructions()+'</div></div>'
}

let mapRegion='',forgetMap,warmTimer;
const stage=$('#mapStage');
function mapNotice(open){
 $('#mapHelp').setAttribute('aria-expanded',String(open));
 $('#mapStatus').hidden=!open;
 const uid=String(profile?.uid||'');
 const account=/^\d{8,10}$/.test(uid)?'Сверь UID в HoYoLAB с профилем AlexTask · '+uid+'. ':'';
 $('#mapStatus span').textContent=navigator.onLine?
  account+'Ввод UID не даёт доступа к отметкам. Войди в HoYoLAB под нужным аккаунтом. Сохранённые точки ищи в «Моих метках». Для точек из игры открой меню ⋮ рядом с «Игровые метки» и выбери «Импорт». Затем обнови карту. Если вход не сохранился здесь, используй официальное окно.':
  'Нет сети. Для загрузки Тейвата и меток нужна связь с HoYoLAB. При восстановлении сети карта откроется автоматически.';
 $('#officialMap').textContent='Карта HoYoLAB ↗';
 $('#officialMap').referrerPolicy='no-referrer';
}
function mountMap(area,force=false){
 const url=regionUrl(area);
 let frame=stage.querySelector('iframe');
 if(!navigator.onLine){if(area&&frame&&frame.src!==url)frame.remove();return}
 if(frame&&!force&&(!area||frame.src===url))return;
 frame?.remove();
 frame=document.createElement('iframe');
 frame.dataset.area=area;frame.title='Тейват';frame.allowFullscreen=true;frame.src=url;
 stage.append(frame)
}
function updateMapView(){
 const active=page==='map';
 stage.hidden=!active;main.hidden=active;
 clearTimeout(warmTimer);
 if(!active){
  if(stage.querySelector('iframe')&&!forgetMap)releaseMapLater();
  return
 }
 clearTimeout(forgetMap);forgetMap=null;
 const currentArea=mapRegion||stage.querySelector('iframe')?.dataset.area||'';
 $('#openMap').href='./'+(areas.has(currentArea)?'?area='+encodeURIComponent(currentArea):'')+'#map';
 $('#officialMap').href=regionUrl(currentArea);
 mountMap(mapRegion);mapNotice(!navigator.onLine)
}
function releaseMapLater(){
 clearTimeout(forgetMap);
 forgetMap=setTimeout(()=>{if(stage.hidden)stage.querySelector('iframe')?.remove();forgetMap=null},180000)
}
function warmMap(e){
 if(!e.target.closest?.('nav [data-page="map"]')||!stage.hidden||navigator.connection?.saveData||document.hidden)return;
 clearTimeout(warmTimer);
 warmTimer=setTimeout(()=>{if(stage.hidden&&navigator.onLine){mountMap('');releaseMapLater()}},220)
}
for(const type of ['pointerover','focusin'])document.addEventListener(type,warmMap);
for(const type of ['pointerout','focusout'])document.addEventListener(type,e=>{if(e.target.closest?.('nav [data-page="map"]'))clearTimeout(warmTimer)});
$('#mapHelp').onclick=()=>mapNotice($('#mapStatus').hidden);
$('#hideStatus').onclick=()=>mapNotice(false);
$('#retryMap').onclick=()=>{mountMap(mapRegion||stage.querySelector('iframe')?.dataset.area||'',true);mapNotice(!navigator.onLine)};
addEventListener('offline',()=>{if(page==='map')mapNotice(true)});
addEventListener('online',()=>{if(page==='map'){mountMap(mapRegion);mapNotice(false)}});

$('.brand').addEventListener('click',e=>{
 if(!db||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();go('chars')
});
document.addEventListener('keydown',e=>{
 if(e.target.id==='uid'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();loadUID()}
});
function go(k,region=''){if(!Object.hasOwn(pages,k))return;mapRegion=region;discardFile();dlg.close();menu(false);page=k;selection.clear();farmFocus.clear();farmAnchor='';q='';filter='Все';history.replaceState(null,'','#'+k);render();scrollTo(0,0)}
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
 if(d.form&&by(d.form)&&travel(by(d.form))){build=0;show(by(d.form));dlg.querySelector('[data-form][aria-pressed=true]').focus({preventScroll:true});return}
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
  if(!confirm('Удалить локальный профиль и историю изменений?'))return;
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
 if('logfilter'in d){
  let group;
  for(const node of b.parentNode.querySelectorAll(':scope>h3,:scope>.heroLog')){
   if(node.tagName==='H3'){group=node;group.hidden=true;continue}
   node.hidden=!node.querySelector('.logWho b').textContent.toLowerCase().includes(b.value.toLowerCase().trim());
   if(!node.hidden)group.hidden=false
  }
 }
 if('findhero'in d)for(const el of b.closest('.picker').querySelectorAll('[data-choose]'))el.hidden=!el.textContent.toLowerCase().includes(b.value.toLowerCase().trim());
 if(d.model){if(+b.value<0)b.value=0;const key=modelKey(hero);save(key,{...read(key,{}),[d.model]:b.value===''?'':Math.max(0,+b.value)});}

 if(d.stock){
  const have=supplyStock(),box=b.closest('.farmBox');if(+b.value<0)b.value=0;
  have[d.stock]=Math.max(0,Math.floor(+b.value));save(wishKey('supplies'),have);
  b.nextElementSibling.textContent=+d.total?'Нужно '+fmtGen(Math.max(0,d.total-have[d.stock])):'';
  refreshResin(box,have)
 }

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
dlg.onclose=()=>{dlg.classList.remove('open');if(page==='farm'&&$('#farmResult'))updatePool();if(page==='chars')grid()};
function logNumber(v){
 const s=String(v).replace(/\s/g,'').replace(',','.');
 return /^[+-]?\d+(?:\.\d+)?%?$/.test(s)?parseFloat(s):NaN
}
function compareHero(old,a,x,partial){
 const changes=[];
 function add(k,l,r){
  if(l==null||r==null||l===''||r===''||String(l)===String(r))return;
  const delta=logNumber(r)-logNumber(l),pct=String(r).includes('%');
  if(delta===0)return;
  const diff=Number.isFinite(delta)&&pct===String(l).includes('%')?(delta>0?'+':'')+Number(delta.toFixed(3)).toLocaleString('ru-RU')+(pct?' п. п.':''):'';
  changes.push([k,String(l),String(r),diff])
 }
 add('Уровень',old.level,a.level);
 add('Созвездие',old.rank,a.rank);
 const w=v=>v.weapon||db?.weaponIds?.[v.weaponId]||v.weaponId;
 add('Оружие',w(old),w(a));
 add('Уровень оружия',old.weaponLevel,a.weaponLevel);
 add('Пробуждение',old.refine,a.refine);
 const stats=new Map(old.stats||[]);
 for(const [k,v] of a.stats||[])add(k,stats.get(k),v);
 const skills=v=>{
  const m=new Map((v.skills||[]).map(t=>[t.name,t.level]));
  for(const [id,n] of Object.entries(v.talentMap||{})){
   const i=x?.skillIds?.findIndex(t=>String(t)===id);
   m.set(x?.skills?.[i]?.[0]||id,n)
  }
  return m
 };
 const before=skills(old);
 for(const [k,v] of skills(a))add('Талант · '+k,before.get(k),v);
 const slots=['Цветок','Перо','Пески','Кубок','Корона'];
 function items(v){
  const m=new Map();
  for(const g of v.gear?.length?v.gear:v.relics.map(name=>({name}))){
   const part=db&&relicSet(g)?.parts?.find(p=>p[0]===g.name);
   const slot=({4:0,2:1,5:2,1:3,3:4})[g.icon?.match?.(/_(\d)(?:\.png)?$/)?.[1]];
   const k=slots[slot]||slots.find(n=>part?.[1]?.startsWith(n))||g.name;
   if(k)m.set(k,g)
  }
  return m
 }
 const prev=items(old),next=items(a);
 for(const k of new Set([...prev.keys(),...next.keys()])){
  const l=prev.get(k),r=next.get(k);
  if(!l||!r){
   if(!partial&&old.gear&&a.gear)add(k,l?.name||'—',r?.name||'—');
   continue
  }
  add(k,l.name,r.name);add(k+' · уровень',l.level,r.level);
  const props=g=>new Map([g.main,...(g.subs||[])].filter(Boolean).map(s=>{
   const str=relicStat(s),m=str.match(/^(.*?)\s+([+\d.,%]+)$/);
   return m?[m[1],m[2]]:[str,'есть']
  }));
  const p=props(l),q=props(r);
  if(p.size&&q.size)for(const stat of new Set([...p.keys(),...q.keys()]))add(k+' · '+stat,p.get(stat)??'—',q.get(stat)??'—')
 }
 return changes
}
function characterLog(old,p){
 if(!old||String(old.uid)!==String(p.uid)||p.at<=old.at)return [];
 const result=[];
 for(const a of p.list){
  const prev=old.list.find(v=>a.id&&a.id===v.id||v.name===a.name);
  const x=db?.agents.find(c=>c.id&&a.id===c.id||c.name===a.name);
  const changes=prev?compareHero(prev,a,x,old.partial||p.partial):old.partial||p.partial?[]:[['Новый персонаж','—',a.name,'']];
  if(changes.length)result.push({at:p.at,name:a.name,slug:x?.slug,changes})
 }
 return result
}
function historyPage(){
 const logs=read('history',[]).filter(r=>r.uid===String(profile?.uid)&&r.changes?.length);
 if(!logs.length)return '<section class="panel"><h2>Изменения персонажей</h2><p>После следующей синхронизации здесь появятся отличия от предыдущей сборки. Одинаковые снимки пропускаются.</p></section>';
 let day='';
 return '<section class="panel"><h2>Изменения персонажей</h2><p>Локально · время снимка. Учитываются только доступные данные.</p><input type="search" data-logfilter placeholder="Имя персонажа" aria-label="Поиск в истории">'+logs.map(r=>{
  const date=new Date(r.at),d=date.toLocaleDateString('ru-RU'),x=by(r.slug);
  const heading=d===day?'':'<h3>'+esc(d)+'</h3>';day=d;
  return heading+fold('<span class="logWho">'+(x?img(x):'')+'<b>'+esc(r.name)+'</b><small>'+esc(date.toLocaleTimeString('ru-RU'))+' · '+r.changes.length+'</small></span>',
   r.changes.map(([k,l,v,diff])=>'<div class="logChange"><span>'+esc(k)+'</span><b>'+esc(l)+' → '+esc(v)+'</b><strong>'+esc(diff)+'</strong></div>').join('')+(x?button('hero',x.slug,'Открыть персонажа'):''),'heroLog')
 }).join('')+'</section>'
}
function receive(p,manual=false){
 if(p?.error)return statusText(p.error);
 if(!p||p.game!=='genshin'||!/^\d{8,10}$/.test(p.uid)||!Number.isFinite(p.at)||!Array.isArray(p.list)||!p.list.length||!p.list.every(a=>a&&typeof a.name==='string'&&Array.isArray(a.relics)))return statusText('Неполный снимок. Прежние данные сохранены.');
 if(!manual&&profile?.source&&p.uid!==profile.uid)return;
 if(!manual&&(p.at<=read('ignore',0)||p.at<=(profile?.at||0)))return statusText('Более свежего снимка пока нет.');
 if(!Array.isArray(p.fights??[])||!(p.fights||[]).every(f=>Array.isArray(f?.ids))||!Array.isArray(p.world??[])||!(p.world||[]).every(r=>typeof r?.name==='string')||!p.list.every(a=>Array.isArray(a.gear??[])&&(a.gear||[]).every(g=>g&&Array.isArray(g.subs??[]))&&Array.isArray(a.skills??[])&&(a.skills||[]).every(Boolean)&&Array.isArray(a.stats??[])&&(a.stats||[]).every(Array.isArray)))return statusText('Повреждённый файл хроники');
 if(profile?.uid&&p.uid!==profile.uid&&!confirm('Заменить профиль другим UID и сбросить историю изменений?'))return statusText('Профиль сохранён');
 const hist=read('history',[]).filter(r=>r.uid===String(p.uid)&&r.changes?.length);
 const updates=characterLog(profile,p).map(r=>({...r,uid:String(p.uid)}));
 try{save('account',p)}catch{return statusText('Недостаточно места в браузере. Текущий профиль сохранён.')}
 profile=p;
 discardFile();
 let message=snapshotOrigin(p)+' · '+fmt(p.at)+' · '+(p.partial?'Загружена только часть персонажей · ':'Снимок обновлён · Персонажей ')+p.list.length;
 const log=[...updates,...hist.filter(h=>!updates.some(r=>r.at===h.at&&r.name===h.name))].slice(0,400);
 try{save('history',log);if(updates.length)message+=' · Изменений у героев '+updates.length}
 catch{message+=' · История не сохранилась'}
 if(db){render();statusText(message)}
 return true
}
addEventListener('ax-gen-result',e=>{try{receive(JSON.parse(e.detail))}catch{statusText('Ошибка импорта')}});
if(window.chrome?.webview){
 chrome.webview.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data.startsWith('ax-gen:'))try{const data=JSON.parse(e.data.slice(7));if(personalRequest)finishPersonal(personalRequest.uid,data);else receive(data)}catch{statusText('Не удалось прочитать снимок')}});
 chrome.webview.postMessage('ax-gen?')
}
let worker='…',busy=false,tierEl='',clock;
const icon=(n,size=36)=>{const i=db.icons?.[n];return i==null?'':'<i aria-hidden="true" class="pic" style="width:'+size+'px;height:'+size+'px;background-image:url(img/atlas'+(i>>8)+'.webp?v='+APP_VER+');background-position:'+((i%16)*100/15)+'% '+((i>>4)%16*100/15)+'%"></i>'};
const external=u=>{try{let a=new URL(u);return a.protocol==='https:'&&/\.(hoyolab|hoyoverse|mihoyo)\.com$/.test(a.hostname)?'<img alt="" loading="lazy" src="'+esc(a.href)+'">':''}catch{return ''}};
const countdown=t=>{let m=Math.max(0,Math.ceil(t/60000)),h=Math.floor(m/60);return h>=24?Math.floor(h/24)+' д. '+h%24+' ч.':h+' ч. '+m%60+' мин.'};
function updateBar(){
 if(!db)return;
 const p=profile,now=Date.now(),a=db.events.filter(x=>Date.parse(x.start)<=now&&Date.parse(x.end)>now&&!marks['ev'+x.name+x.start]).sort((a,b)=>Date.parse(a.end)-Date.parse(b.end));
 $('#urgent').textContent='События · '+a.length+(a.length?'   '+countdown(Date.parse(a[0].end)-now)+' →':'');
 $('#account').textContent=p?(matchMedia('(max-width:475px)').matches?'':p.partial?'Витрина · ':'↻ ')+p.uid:'Ввести UID';
 $('#account').title=p?(p.partial?'Витрина · ':'Обновить · ')+p.uid:'Ввести UID';
 $('#ver').textContent=APP_VER+' · W'+worker;
 $('#back').hidden=page==='chars';
 const dot=$('#dot'),age=now-(p?.at||0);
 dot.className=busy?'busy':!p?'':age>86400000||p.partial?'old':'ok';
 dot.title=busy?'Обновление…':p?'Последний снимок · '+fmt(p.at)+(p.partial?' · неполный профиль':''):'Профиль не подключён';
 let r=$('#resin');r.hidden=p?.resin==null;
 if(!r.hidden){
 const full=Number(p.at)+(Number(p.recovery)||Math.max(0,200-p.resin)*480)*1000;
 const v=Math.max(+p.resin,Math.min(200,200-Math.ceil((full-now)/480000)));
 r.innerHTML='<span class="moon" style="--pct:'+v/2+'%">'+icon('Первородная смола',26).repeat(2)+'</span>'+v+'<span class="resin-max"> / 200</span>';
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
 if(e.target.matches?.('.regions img,.eventCard img'))e.target.remove()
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
function weaponInfo(n,a=null,prefix='',badge='',extra=''){
 const w=db.weapons.find(t=>t.name===n);
 const hint=[a?.weaponLevel?'Ур. '+a.weaponLevel:'',a?.refine?'Пробуждение '+a.refine:'',w?.rare?w.rare+' ★':'',w?.weapon,w?.stat].filter(Boolean).join(' · ');
 const label=titleItem(prefix+n,hint,icon(n,48))+badge;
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
 (w.desc&&w.desc!==ranks[0]?'<p class="dim">'+esc(w.desc)+'</p>':'')+extra,'weaponInfo')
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
function artifacts(gear,editing=false){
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
  blocks.push('<div class="relicDetail" hidden id="piece'+index+'">'+(editing&&index<5?'<div data-gallery="'+esc(items[index]?.set?.name)+'"></div>':'')+detail+'</div>');
  return '<button class="piece" data-piece="'+index+'" aria-expanded="false" aria-controls="piece'+index+'" title="'+esc(label)+'">'+body+'</button>'
 };
 const tiles=items.map((entry,i)=>{
  const item=entry||unsorted.shift();
  if(!item&&editing)return tile(i,slots[i]+'<small>Выбрать</small>','',slots[i]);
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
function talentLevel(x,a,i){
 const n=x.skills[i][0],list=a?.skills||[];
 const level=Number(a?.talentMap?.[x.skillIds?.[i]]??list.find(t=>t.name===n)?.level??(!list[i]?.name?list[i]?.level:null));
 return Number.isInteger(level)&&level>0?level:null
}
function growthRows(changes,from,to){
 return changes.map(([line,values])=>{
  const [name,template]=line.split('|');
  function value(level){
   let i=0;
   return template.replace(/\{param\d+:(F\dP?|I|P)\}/g,(_,format)=>{
    const pct=format.endsWith('P'),v=values[level-1][i++]*(pct?100:1);
    return v.toLocaleString('ru-RU',{maximumFractionDigits:format==='I'?0:2})+(pct?'%':'')
   })
  }
  const a=value(from),b=value(to);
  return a===b?'':row(name,a+' → '+b)
 }).join('')||'<small>На этих уровнях значения совпадают.</small>'
}
function growthPanel(x,a,i){
 const changes=x.growth?.[i];if(!changes?.length)return '';
 const known=talentLevel(x,a,i);
 const from=Math.min(12,known||1),to=from+1;
 const levels=Array.from({length:13},(_,k)=>k+1);
 return '<div class="growth" data-growth="'+i+'"><div class="row"><label>С уровня <select>'+options(levels.slice(0,-1),from)+'</select></label><label>До уровня <select>'+options(levels.slice(from),to)+'</select></label></div>'+
 '<small>Коэффициенты навыка. Уровни 11–13 учитывают бонусы. Сравнение не меняет цели фарма.</small><div class="growthRows">'+growthRows(changes,from,to)+'</div></div>'
}
dlg.addEventListener('change',e=>{
 const panel=e.target.closest('[data-growth]');
 if(!panel)return;
 const [start,end]=panel.querySelectorAll('select'),from=+start.value;
 if(e.target===start)end.innerHTML=options(Array.from({length:13-from},(_,i)=>from+i+1),Math.max(from+1,+end.value));
 panel.querySelector('.growthRows').innerHTML=growthRows(hero.growth[+panel.dataset.growth],from,+end.value)
});
function heroBases(x,level){
 const data=x.levelData;
 if(!data||!Number.isInteger(level)||level<1||level>90)return [];
 const step=data.steps.findIndex(t=>t[0]>=level);
 if(step<0)return [];
 const rows=data.steps.slice(step,step+(data.steps[step][0]===level?2:1));
 return rows.map(t=>Object.fromEntries(['hp','attack','defense'].map((key,i)=>[key,data.base[i]*db.levelCurves[data.curve[i]][level-1]+t[i+1]])))
}
function compareGuide(x,a,b,weapon,gear){
 if(!b)return '';
 const goalsNow=[],actions=[];
 const bases=heroBases(x,+a.level);
 if(bases.length&&a.level<90&&x.base90){
  const values=[['hp','HP'],['attack','АТК'],['defense','Защита']].map(([key,title])=>{
   const range=[...new Set(bases.map(t=>Math.round(x.base90[key])-Math.round(t[key])))].reverse();
   return title+' +'+range.map(fmtGen).join('…')
  });
  actions.push('<div class="auditLine"><span>Персонаж: ур. '+Number(a.level)+' → 90 · база <strong>'+values.join(' · ')+'</strong>'+(bases.length>1?'<small>Диапазон зависит от возвышения.</small>':'')+'</span></div>')
 }
 const note=(title,value,pic='',suffix='')=>'<div class="auditLine"><span>'+esc(title)+': '+pic+esc(suffix)+'<strong>'+esc(value)+'</strong></span></div>';
 goals(x,b,goalsNow);
 const gaps=goalsNow.filter(t=>!t.optional&&t.gap>.04);
 const w=db.weapons.find(t=>t.name===weapon);
 const top=w?.levels?.at(-1),now=w?.levels?.find(t=>t[0]===+a.weaponLevel);
 if(top&&a.weaponLevel&&a.weaponLevel<top[0]){
  const msg=now?'Базовая атака оружия '+now[1]+' → '+top[1]+' (+'+(top[1]-now[1])+', +'+fmtGen(100*(top[1]/now[1]-1))+'%)':'Базовая атака оружия до '+top[1];
  actions.push(note(weapon,msg+(top[2]&&w.stat?' · '+w.stat+' '+(now?.[2]?now[2]+' → ':'')+top[2]:'') ,icon(weapon,28),' ур. '+a.weaponLevel+' → '+top[0]+' · '))
 }

 for(const g of gear){
  if(g.level==null||!g.main)continue;
  if(g.level>=20)continue;
  const main=relicStat(g.main),label=main.replace(/\s+[\d.,]+%?$/,'');
  const key=main.endsWith('%')?({'HP':'Процент от HP','Сила атаки':'Процент от силы атаки','Защита':'Процент от защиты','Восст. энергии':'Восстановление энергии','Шанс крита':'Шанс крит. попадания','Лечение':'Бонус лечения'})[label]||label:label;
  const end=({'HP':'4 780','Сила атаки':'311','Крит. урон':'62,2%','Шанс крит. попадания':'31,1%','Мастерство стихий':'187','Восстановление энергии':'51,8%','Процент от силы атаки':'46,6%','Процент от HP':'46,6%','Процент от защиты':'58,3%','Бонус лечения':'35,9%','Физ. урон':'58,3%','Бонус физического урона':'58,3%'})[key]||
    (Object.keys(tones).some(el=>key===el||key==='Бонус '+el+' урона')?'46,6%':null);
  if(end&&Number.isFinite(+g.level))actions.push(note(g.name+' (артефакт 5★)',main+' → '+end,icon(g.name,28),' +'+g.level+' → +20 · '))
 }
 const issues=gaps.map(t=>'<div class="auditLine"><span>'+esc(t.key)+': <b>'+fmtGen(t.val)+t.unit+'</b> из <strong>'+fmtGen(t.min)+t.unit+'</strong> — не хватает <em>'+fmtGen(t.gap)+t.unit+'</em></span></div>');
 if(b.weapons?.length&&weapon&&!b.weapons.includes(weapon))issues.unshift(note('Оружие вне гайда. Рекомендация',b.weapons[0],icon(b.weapons[0],28)));
 if(gear.length<5)issues.push(note('Артефакты',gear.length+' из 5'));
 const worn=gear.map(g=>relicSet(g)?.name).filter(Boolean);
 if(worn.length&&b.sets?.length&&!b.sets.some(ss=>ss.filter(n=>worn.filter(k=>k===n).length>=(ss.length===1?4:2)).length>=Math.min(2,ss.length)))issues.push('<div class="auditLine"><span>Рекомендуемый набор: '+b.sets[0].map(n=>icon(n,28)+' <strong>'+esc(n)+'</strong>').join(' + ')+'</span></div>');

 return fold('Сверка с гайдом · '+issues.length,issues.join('')||'<small>'+(a.stats?.length?'По доступным данным замечаний нет':'Нет характеристик в снимке')+'</small>')+
  (actions.length?fold('Что даст апгрейд · '+actions.length,actions.join('')):'')

}
function current(x,a){
 if(!a)return '<section class="panel"><p>'+(profile&&!profile.partial?'Персонажа нет на аккаунте.':profile?'Героя нет в открытой витрине.':'Подключи профиль для просмотра сборки.')+'</p><div class="row">'+pageBtn('profile')+button('sub','Гайд','Открыть гайд')+'</div></section>'+guide(x);
 const w=a.weapon||db.weaponIds?.[a.weaponId],gear=a.gear?.length?a.gear:(a.relics||[]).map(name=>({name}));
 const b=effectiveBuild(x,x.builds.find(t=>t.pryd)||x.builds[build]||x.builds[0]);
 return (a.preview?guide(x):'')+(a.stats?.length?'<section class="panel"><h2>Характеристики</h2><div class="props">'+a.stats.map(([n,v])=>statRow(n,v,recommended(n,b))).join('')+'</div></section>':'')+
 (a.preview?'':compareGuide(x,a,b,w,gear))+'<section class="panel"><h2>Оружие</h2>'+(w?weaponInfo(w,a):'Нет данных')+'</section><section class="panel relics"><h2>Артефакты</h2>'+artifacts(gear)+'</section>'+
 '<section class="panel"><h2>Таланты · C'+esc(a.rank??'—')+'</h2>'+x.skills.slice(0,3).map(([n,s],i)=>fold(titleItem(n,'Ур. '+(talentLevel(x,a,i)??'—'),icon(n,32)),growthPanel(x,a,i)+esc(s))).join('')+'</section>'
}

const statNames=Object.fromEntries(Object.entries({ATTACK:'Сила атаки',HP:'HP',DEFENSE:'Защита',ATTACK_PERCENT:'Сила атаки %',HP_PERCENT:'HP %',DEFENSE_PERCENT:'Защита %',CHARGE_EFFICIENCY:'Восст. энергии %',CRITICAL:'Шанс крита %',CRITICAL_HURT:'Крит. урон %',ELEMENT_MASTERY:'Мастерство стихий',HEAL_ADD:'Лечение %',FIRE_ADD_HURT:'Пиро %',WATER_ADD_HURT:'Гидро %',ELEC_ADD_HURT:'Электро %',GRASS_ADD_HURT:'Дендро %',ICE_ADD_HURT:'Крио %',ROCK_ADD_HURT:'Гео %',WIND_ADD_HURT:'Анемо %',PHYSICAL_ADD_HURT:'Физ. урон %'}).map(([k,v])=>['FIGHT_PROP_'+k,v]));
function skills(x){
 return ['Таланты','Созвездия'].map((h,j)=>'<section class="panel"><h2>'+h+'</h2>'+(j?x.cons:x.skills).map(([n,s],i)=>'<details><summary>'+icon(n,32)+(j?'C'+(i+1)+(mine(x)?.rank>i?' ✓':'')+' · ':'')+esc(n)+'</summary>'+(!j&&i<3?growthPanel(x,mine(x),i):'')+'<p>'+esc(s)+'</p></details>').join('')+'</section>').join('')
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
 const content=[()=>current(x,own),()=>plan(x),()=>guide(x),()=>'<div class="squads">'+(heroTeams(x).map(team).join('')||empty)+'</div>',()=>skills(x),()=>farm([x])][tabs.indexOf(sub)]();
 const color={Пиро:'#ff9176',Гидро:'#65baff',Электро:'#cd90ff',Крио:'#87e0f6',Дендро:'#b4e970',Гео:'#f7c468',Анемо:'#63e8be'}[x.element]||'#ffdfa1';
 const art='img/'+esc(x.fullArt||x.art||x.slug+'.webp');
 const star=!!marks['fav'+farmId(x)];
 const level=Number(own?.level);
 const portrait='<div class="hart'+(travel(x)?' aether':'')+'"><img class="hbg" alt="" src="'+art+'"><div class="hfig '+(!x.art?'headOnly':'')+'"><img'+frameArt(x)+' alt="" fetchpriority="high" src="'+art+'"></div>'+
 (level?'<div class="ring" style="--pct:'+Math.min(100,level/90*100)+'%"><b>'+level+'</b><small>уровень</small></div>':'')+
 '<div class="who">'+elementIcon(x.element)+'<b class="gold">'+x.rare+' ★</b> · '+esc(x.weapon)+(own?.rank!=null?' · C'+Number(own.rank):'')+'<h1>'+esc(x.name)+'</h1>'+esc([x.element,x.region,own?'Ур. '+own.level:''].filter(Boolean).join(' · '))+'</div></div>';
 dlg.innerHTML='<div id="sheet" style="--el:'+color+'"><div class="hero">'+portrait+'<div class="hbody"><div class="hhead"><div class="tabs">'+tabs.map(t=>button('sub',t,t.startsWith('Таланты')?'Таланты':t,t===sub)).join('')+'</div><button class="favorite" aria-label="В избранное" title="В избранное" aria-pressed="'+star+'" data-fav="'+x.slug+'">'+(star?'★':'☆')+'</button></div><div class="stack">'+travelerTabs(x)+content+'</div></div></div><div class="foot2">'+(x.builds.some(b=>b.pryd)?link('https://www.prydwen.gg/genshin-impact/characters/'+x.slug.replaceAll('_','-'),'Prydwen'):link('https://genshin-builds.com/ru/character/'+x.slug,'Гайд'))+link(hoyo,'HoYoLAB')+'<button data-close>Закрыть</button></div></div>';
 if(!dlg.open)dlg.showModal();
 dlg.classList.add('open')
}
function elementIcon(k){
 return db.elements?.[k]?'<img class="elementIcon" alt="" src="'+db.elements[k]+'">':''
}

function planRows(x){
 const stats=mine(x)?.stats||[];
 const keys=stats.length?stats.map(t=>t[0]):['Макс. HP','Сила атаки','Защита','Мастерство стихий','Шанс крит. попадания','Крит. урон','Восстановление энергии'];
 return keys.map((key,i)=>{
  const raw=String(stats[i]?.[1]??'');
  return {key,title:key,val:parseFloat(raw.replace(/\s/g,'').replace(',','.')),unit:/%/.test(raw)||!raw&&/Шанс|Крит|энергии|Бонус/.test(key)?'%':''}
 })








}
function modelKey(x){return wishKey('model-'+x.slug)}
function weaponChange(x,choice){
 const a=mine(x),before=a?.weapon||db.weaponIds?.[a?.weaponId];
 const old=db.weapons.find(t=>t.name===before),next=db.weapons.find(t=>t.name===choice);
 if(!old||!next||before===choice||old.weapon!==next.weapon)return null;
 const src=old.levels?.find(t=>t[0]===Number(a.weaponLevel)),dest=next.levels?.at(-1);
 if(!src||!dest)return null;
 const delta={};
 for(const [w,r,sign] of [[old,src,-1],[next,dest,1]]){
  const key=({'Восст. энергии':'Восстановление энергии','Сила атаки%':'Сила атаки'})[w.stat]||w.stat;
  if(!key)continue;
  const n=parseFloat(String(r[2]).replace(',','.'));
  if(!Number.isFinite(n))continue;
  const label=key+(/%/.test(r[2])?' %':'');
  delta[label]=(delta[label]||0)+sign*n
 }
 return {src,dest,delta}
}
function slotIndex(g){
 const part=relicSet(g)?.parts?.find(p=>p[0]===g.name);
 return ({4:0,2:1,5:2,1:3,3:4})[g.icon?.match?.(/_([1-5])(?:\.png)?$/)?.[1]]??['Цветок','Перо','Пески','Кубок','Корона'].findIndex(v=>part?.[1]?.startsWith(v))
}
const slotTypes=['Цветок','Перо','Пески','Кубок','Корона'];
function pieceOf(set,i){return set.parts?.find(t=>t[1]?.startsWith(slotTypes[i]))}
function piecePicker(i,current){
 const sets=db.sets.filter(set=>pieceOf(set,i)).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 return '<div class="piecePicker"><select aria-label="Комплект" data-catalog="slot'+i+'"><option value="">Как сейчас</option>'+sets.map(t=>'<option '+(t===current?'selected':'')+'>'+esc(t.name)+'</option>').join('')+'</select><div class="gallery">'+sets.map(t=>'<button data-equip="slot'+i+'" data-value="'+esc(t.name)+'" title="'+esc(t.name)+'" aria-label="'+esc(t.name)+'" aria-pressed="'+(t===current)+'">'+(icon(pieceOf(t,i)[0],46)||icon(t.name,46)||esc(t.name))+'</button>').join('')+'</div></div>'
}
function passiveStats(gear){
 const counts=new Map();
 for(const g of gear){const set=relicSet(g);if(set)counts.set(set,(counts.get(set)||0)+1)}
 const values=[];
 for(const [set,n] of counts){
  if(n<2)continue;
  const effect=set.effect2Pc||'';
  const damage=effect.match(/^Даёт 15% бонус (.+) урона/);
  if(damage)values.push('Бонус '+damage[1]+' урона 15%');
  else for(const [test,label] of [[/сил[ау] атаки.*18%/i,'Сила атаки 18%'],[/защиту на 30%/,'Защита 30%'],[/защиту на 100 ед/,'Защита 100'],[/(НР|HP) на 20%/,'HP 20%'],[/HP на 1000/,'HP 1000'],[/шанс крит.*12%/,'Шанс крит. попадания 12%'],[/восстановления энергии на 20%/,'Восстановление энергии 20%'],[/мастерство стихий на 80/,'Мастерство стихий 80'],[/(бонус|эффективность) лечения на 15%/,'Бонус лечения 15%']])if(test.test(effect))values.push(label)
 }
 return {subs:values}
}
function plan(x){
 const m=read(modelKey(x),{}),a=mine(x)||{},source=a.weapon||db.weaponIds?.[a.weaponId];
 const alternatives=db.weapons.filter(w=>w.weapon===x.weapon).map(w=>w.name);
 const choice=alternatives.includes(m.weapon)?m.weapon:source;
 const baseNow=heroBases(x,+a.level)[0];
 const change=weaponChange(x,choice),delta={};
 const adjust=(k,v)=>{delta[k]=(delta[k]||0)+v};
 const normalize=k=>({'Процент от HP':'Макс. HP','Процент от силы атаки':'Сила атаки','Процент от защиты':'Защита','Шанс крита':'Шанс крит. попадания','Восст. энергии':'Восстановление энергии','Лечение':'Бонус лечения','HP':'Макс. HP'})[k]||k;
 if(change){
  adjust('Сила атаки',change.dest[1]-change.src[1]);
  for(const [k,v] of Object.entries(change.delta)){
   const key=normalize(k.replace(/ %$/,''));
   if(!['Сила атаки','Защита','Макс. HP'].includes(key))adjust(key,v);
   else if(baseNow){
    const base=key==='Сила атаки'?baseNow.attack+change.dest[1]:key==='Защита'?baseNow.defense:baseNow.hp;
    adjust(key,base*v/100)
   }
  }
 }
 const gear=[...(a.gear?.length?a.gear:(a.relics||[]).map(name=>({name})))];
 const original=gear.slice();
 function apply(g,sign){
  if(!g)return;
  for(const v of [g.main,...(g.subs||[])]){
   const parts=relicStat(v).match(/^(.+?)\s+\+?([\d.,]+)(%?)$/);if(!parts)continue;
   const key=normalize(parts[1]);
   if(parts[3]&&['Сила атаки','Защита','Макс. HP'].includes(key)){
    const base=key==='Сила атаки'?baseNow?.attack+(change?.dest?.[1]??db.weapons.find(w=>w.name===source)?.levels?.find(z=>z[0]===a.weaponLevel)?.[1]):key==='Защита'?baseNow?.defense:baseNow?.hp;
    if(Number.isFinite(base))adjust(key,sign*base*Number(parts[2].replace(',','.'))/100);
    continue
   }
   adjust(key,sign*Number(parts[2].replace(',','.')))
  }
 }
 for(let i=0;i<5;i++){
  const set=db.sets.find(t=>t.name===m['slot'+i]);
  const part=set&&pieceOf(set,i);if(!part)continue;
  const j=gear.findIndex(g=>slotIndex(g)===i);
  const {icon:oldIcon,...same}=gear[j]||{};
  gear[j<0?gear.length:j]={...same,name:part[0],set:set.name}
 }
 if(change){
  const oldWeapon=db.weapons.find(t=>t.name===source);
  let percent=/^Сила атаки/.test(oldWeapon?.stat||'')?parseFloat(String(change.src[2]).replace(',','.'))||0:0;
  if(x.base90?.bonus==='FIGHT_PROP_ATTACK_PERCENT'){
   const stage=x.levelData?.steps.find(t=>t[0]>=a.level);
   if(stage)percent+=stage[4]*100
  }
  for(const g of [...original,passiveStats(original)])for(const stat of [g.main,...(g.subs||[])]){
   const match=relicStat(stat).match(/^(?:Сила атаки|Процент от силы атаки)\s+\+?([\d.,]+)%$/);
   if(match)percent+=Number(match[1].replace(',','.'))
  }
  adjust('Сила атаки',(change.dest[1]-change.src[1])*percent/100)
 }
 apply(passiveStats(original),-1);apply(passiveStats(gear),1);

 const b=effectiveBuild(x,x.builds.find(t=>t.pryd)||x.builds[0]);
 const rows=planRows(x);
 const fields=rows.filter((t,i)=>rows.findIndex(o=>o.key===t.key)===i).map(({key,title,min,val,unit})=>{
  const result=Number.isFinite(val)?Math.max(0,Number((val+(delta[key]||0)).toFixed(1))):null;
  const target='<input type="number" step="any" min="0" placeholder="Цель" data-model="t'+esc(key)+'" aria-label="'+esc(title+' · цель')+'" value="'+esc(m['t'+key]??'')+'">';
  return statRow(key,result==null?'—':fmtGen(result)+unit,recommended(key,b)).replace('</div>',target+'</div>')

 }).join('');
 const weapon=choice===source?a:{weaponLevel:db.weapons.find(t=>t.name===choice)?.levels?.at(-1)?.[0],refine:1};
 const gallery=fold('Изменить оружие','<div class="gallery weapons">'+alternatives.map(n=>'<button data-equip="weapon" data-value="'+esc(n)+'" aria-pressed="'+(n===choice)+'">'+icon(n,46)+'<span>'+esc(n)+'</span></button>').join('')+'</div>');
 return '<section class="panel"><div class="planHeading"><h2>Характеристики</h2>'+button('modelreset',1,'Сбросить')+'</div><div class="props planned">'+fields+'</div></section>'+
 '<section class="panel">'+(choice&&alternatives.includes(choice)?weaponInfo(choice,weapon,'','',gallery):gallery)+'</section>'+
 '<section class="panel relics"><h2>Артефакты</h2>'+artifacts(gear,true)+'<small>Замена комплекта сохраняет статы слота. Учтены прямые бонусы двух предметов. Процентные АТК, HP и защита — по базе уровня. '+(!baseNow?'Нет базы уровня, проценты пропущены.':heroBases(x,+a.level).length>1?'До возвышения.':'')+'</small></section>'+


 '<section class="panel"><h2>Таланты · C'+esc(a.rank??'—')+'</h2>'+x.skills.slice(0,3).map(([n,s],i)=>fold(titleItem(n,'Ур. '+(talentLevel(x,a,i)??'—'),icon(n,32)),growthPanel(x,a,i)+esc(s))).join('')+'</section>'
}

function equipPlan(key,value){
 if(!hero||sub!=='План'||!(/^(weapon|slot[0-4])$/).test(key))return;
 const k=modelKey(hero);save(k,{...read(k,{}),[key]:value});show(hero);
 if(key==='weapon'){const w=dlg.querySelector('.weaponInfo');if(w)w.open=true}
 else dlg.querySelector('[data-piece="'+key.slice(-1)+'"]')?.click()
}

function weaponDps(x,source,ws){
 const rows=x.dps,base=rows?.findIndex(r=>r[2]===100&&r[3]===100);
 if(!(base>=0))return '';
 const a=mine(x),weapon=a?.weapon||db.weaponIds[a?.weaponId];
 const equipped=([id,r])=>weapon===db.weaponIds[id]&&+a?.refine===r;
 const label=([id,r],i)=>db.weaponIds[id]+' R'+r+(equipped(rows[i])?' · Надето':'');
 const choices=rows.map((r,i)=>'<option value="'+i+'" '+(i===base?'selected':'')+'>'+esc(label(r,i)+(x.dpsNotes?.[i]?' · '+x.dpsNotes[i]:''))+'</option>').join('');
 const names=[...new Set([...ws,...rows.map(r=>db.weaponIds[r[0]]).filter(Boolean)])];
 return '<div class="dpsTable"><label class="line">База · 100%<select data-dps-base>'+choices+'</select></label>'+names.map((n,j)=>{
  const badge=rows.map((r,i)=>db.weaponIds[r[0]]===n?'<span class="damage" data-dps="'+i+'" data-base="'+(i===base)+'">R'+r[1]+' · Отряд <b>'+dpsPercent(r[2],100)+'</b> · Герой <b>'+dpsPercent(r[3],100)+'</b></span>':'').join('');
  const notes=rows.map((r,i)=>db.weaponIds[r[0]]===n&&x.dpsNotes?.[i]?'<p>R'+r[1]+' · '+esc(x.dpsNotes[i])+'</p>':'').join('');
  return weaponInfo(n,null,(j+1)+'. ','<span class="metrics">'+(n===weapon?'<small>Надето'+(a.refine?' · R'+Number(a.refine):'')+'</small>':'')+badge+'</span>',notes)
 }).join('')+'<small>'+source+' · '+esc(x.dpsTeam||x.dpsDate)+'</small></div>'

}
function dpsPercent(value,base){
 return (value*100/base).toLocaleString('ru-RU',{maximumFractionDigits:2})+'%'
}
dlg.addEventListener('change',e=>{
 if(!e.target.matches('[data-dps-base]'))return;
 const rows=hero.dps,index=Number(e.target.value),base=rows[index];
 for(const line of e.target.closest('.dpsTable').querySelectorAll('[data-dps]')){
  const i=Number(line.dataset.dps);
  line.dataset.base=String(i===index);
  line.querySelectorAll('b').forEach((b,j)=>b.textContent=dpsPercent(rows[i][j+2],base[j+2]))
 }
});
// Примеры KQM только для стихий без отрядов в основной базе.
const travelerExamples={
 traveler_anemo:['anemo-traveler',['kaedehara_kazuha','traveler_anemo','xiangling','bennett'],['beidou','fischl','xingqiu','traveler_anemo']],
 traveler_electro:['electro-traveler',['tartaglia','beidou','traveler_electro','bennett']],
 traveler_hydro:['q/hydro-traveler-quickguide',['traveler_hydro','furina','xiangling','bennett'],['traveler_hydro','nilou','nahida','baizhu'],['traveler_hydro','ganyu','shenhe','venti']]
};
function heroTeams(x){
 if(!travel(x)||x.teams.length)return x.teams;
 const fromOther=db.agents.flatMap(c=>c.teams).filter(t=>t.includes(x.slug)&&t.every(by));
 if(!fromOther.length)return (travelerExamples[x.slug]||[]).slice(1).filter(t=>t.every(by));
 return [...new Map(fromOther.map(t=>[t.slice().sort().join(','),t])).values()]
}
function team(t,index){
 const example=Object.values(travelerExamples).find(group=>group.includes(t));
 const credit=example?link('https://keqingmains.com/'+example[0]+'/','Пример KQM'):'';
 const a=t.map(by).filter(Boolean);if(a.length!==4)return '';
 const els=[...new Set(a.map(x=>x.element))];
 const kind=[['Гидро','Дендро','Электро','Вегетация'],['Гидро','Дендро','Пиро','Цветение'],['Гидро','Крио','Заморозка'],['Крио','Пиро','Таяние'],['Гидро','Пиро','Пар'],['Электро','Дендро','Стимуляция'],['Электро','Пиро','Перегрузка'],['Электро','Гидро','Заряжен'],['Гидро','Дендро','Бутонизация']].find(arr=>arr.slice(0,-1).every(v=>els.includes(v)))?.at(-1)||a[0].element+' · '+a[0].name;
 return '<article class="squad"><header><b>'+esc(kind)+'</b><small>Отряд '+(index+1)+(profile?' · '+a.filter(mine).length+' из 4':'')+'</small>'+credit+'</header><div>'+a.map(x=>'<button data-hero="'+x.slug+'" style="--tone:'+tones[x.element]+'">'+img(x)+'<span>'+esc(x.name)+'</span></button>').join('')+'</div></article>'
}
const levelXp=[0,1000,2325,4025,6175,8800,11950,15675,20025,25025,30725,37175,44400,52450,61375,71200,81950,93675,106400,120175,135050,151850,169850,189100,209650,231525,254775,279425,305525,333100,362200,392850,425100,458975,494525,531775,570750,611500,654075,698500,744800,795425,848125,902900,959800,1018875,1080150,1143675,1209475,1277600,1348075,1424575,1503625,1585275,1669550,1756500,1846150,1938550,2033725,2131725,2232600,2341550,2453600,2568775,2687100,2808625,2933400,3061475,3192875,3327650,3465825,3614525,3766900,3922975,4082800,4246400,4413825,4585125,4760350,4939525,5122700,5338925,5581950,5855050,6161850,6506450,6893400,7327825,7815450,8362650];
const fmtGen=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});
const travel=x=>x.slug.startsWith('traveler_');
const farmId=x=>travel(x)?'traveler':x.slug;
const breaks=[20,40,50,60,70,80,90];
const startLevel=x=>Math.min(90,Math.max(1,Math.trunc(+mine(x)?.level)||1));
// Накопленный опыт оружия по редкости. https://wiki.biligame.com/ys/武器
const weaponXp=[null,
[0,125,325,600,950,1425,2000,2700,3550,4550,5700,7000,8475,10125,11975,14025,16275,18725,21400,24325,27475,31050,34875,38975,43375,48075,53075,58375,63975,69900,76175,82775,89725,97050,104725,112775,121200,130025,139250,148875,158900,169875,181300,193175,205525,218350,231650,245425,259700,274500,289800,306425,323600,341325,359625,378500,397975,418050,438725,460025,481950,505625,529975,555000,580700,607100,634225,662050,690600,719875],
[0,175,450,850,1400,2100,2975,4025,5275,6750,8450,10400,12625,15100,17875,20925,24300,28000,32025,36400,41125,46475,52225,58400,65000,72025,79500,87450,95875,104775,114175,124075,134525,145500,157025,169100,181750,194975,208800,223225,238275,254725,271850,289675,308200,327425,347375,368050,389475,411650,434600,459525,485275,511875,539325,567650,596875,626975,658000,689950,722825,758325,794825,832350,870925,910525,951200,992950,1035775,1079675],
[0,275,700,1300,2100,3125,4400,5950,7800,9975,12475,15350,18600,22250,26300,30800,35750,41150,47050,53475,60400,68250,76675,85725,95400,105725,116700,128350,140700,153750,167550,182075,197375,213475,230375,248075,266625,286025,306300,327475,349525,373675,398800,424925,452075,480275,509525,539850,571275,603825,637475,674025,711800,750800,791075,832625,875475,919625,965125,1011975,1060200,1112275,1165825,1220875,1277425,1335525,1395175,1456400,1519200,1583600,1649625,1720700,1793525,1868100,1944450,2022600,2102600,2184450,2268150,2353725,2441225,2544500,2660575,2791000,2937500,3102050,3286825,3494225,3727000,3988200],
[0,400,1025,1925,3125,4675,6625,8975,11775,15075,18875,23225,28150,33675,39825,46625,54125,62325,71275,81000,91500,103400,116175,129875,144525,160150,176775,194425,213125,232900,253800,275825,299025,323400,349000,375825,403925,433325,464050,496125,529550,566125,604200,643800,684950,727675,772000,817950,865550,914850,965850,1021225,1078450,1137550,1198575,1261525,1326450,1393350,1462275,1533250,1606300,1685200,1766325,1849725,1935425,2023450,2113825,2206575,2301725,2399300,2499350,2607025,2717350,2830350,2946050,3064475,3185675,3309675,3436500,3566175,3698750,3855225,4031100,4228700,4450675,4699975,4979925,5294175,5646875,6042650],
[0,600,1550,2900,4700,7025,9950,13475,17675,22625,28325,34850,42250,50550,59775,69975,81225,93525,106950,121550,137300,155150,174325,194875,216850,240300,265250,291725,319775,349450,380800,413850,448650,485225,523625,563875,606025,650125,696225,744350,794500,849375,906500,965900,1027625,1091725,1158225,1227150,1298550,1372500,1449000,1532075,1617925,1706575,1798125,1892550,1989950,2090300,2193700,2300175,2409750,2528100,2649800,2774900,2903450,3035500,3171075,3310200,3452925,3599300,3749375,3910900,4076400,4245900,4419450,4597100,4778900,4964900,5155150,5349675,5548550,5783275,6047100,6343500,6676475,7050425,7470350,7941725,8470775,9064450]
];
// Восстанавливаем этапы только при однозначном совпадении по каждому материалу.
function recoverStages(weapons){
 for(const w of weapons){
  if(w.stages?.length||!w.costs||w.rare!==5||Object.keys(w.costs).length!==11)continue;
  const stages=Array.from({length:6},()=>({}));
  const complete=Object.entries(w.costs).every(([name,total])=>{
   const patterns=new Set();
   for(const t of weapons){
    if(t.rare!==w.rare||t.inferredStages||t.costs?.[name]!==total||t.stages?.length!==6)continue;
    const counts=t.stages.map(s=>s[name]||0);
    if(counts.reduce((sum,n)=>sum+n,0)===total)patterns.add(counts.join(','))
   }
   if(patterns.size!==1)return false;
   [...patterns][0].split(',').forEach((n,i)=>{if(+n)stages[i][name]=+n});
   return true
  });
  if(complete&&stages.every(s=>Object.keys(s).length===4&&s['Мора']>0)){
   w.stages=stages;w.inferredStages=true
  }
 }
}
function levelCost(table,from,to,unit,price){
 let xp=0;
 for(const cap of breaks){
  if(from>=to)break;
  if(cap<=from)continue;
  const end=Math.min(to,cap);
  xp+=Math.ceil((table[end-1]-table[from-1])/unit)*unit;
  from=end
 }
 return {xp,mora:xp/price}
}
function talentGate(level){
 return level<=1?0:breaks[Math.ceil(level/2)]
}
function farmSpec(x){
 const a=mine(x),id=farmId(x),from=startLevel(x);
 const w=db.weapons.find(t=>t.name===(a?.weapon||db.weaponIds?.[a?.weaponId]));
 const cap=w?.levels?.at(-1)?.[0]||90;
 const wf=Math.min(cap,Math.max(1,Math.trunc(+a?.weaponLevel)||1));
 const get=(k,base,limit)=>Math.max(base,Math.min(limit,Number(read(wishKey('farm-'+k),limit))||limit));
 const to=get(id,from,90),wt=get('w-'+id+w?.name,wf,cap);
 const priority=(x.builds.find(b=>b.pryd&&b.talents?.length)||x.builds.find(b=>b.talents?.length))?.talents.join(' > ').replaceAll('&gt;','>')||'';
 const names=['Normal Attack','Skill','Burst'];
 const order=priority.split(/>+/).map(t=>t.trim()).filter(t=>names.some(k=>t.includes(k)));
 const skill=x.skills.slice(0,3).map(([name],i)=>{
  const raw=talentLevel(x,a,i)||1;
  const bonus=!a?.talentMap&&[2,4].some(j=>a?.rank>j&&x.cons?.[j]?.[1]?.includes(name));
  return Math.max(1,Math.min(10,raw-(raw>10||bonus?3:0)))
 });
 const ts=skill.map((v,i)=>{
  const rank=order.findIndex(t=>t.includes(names[i]));
  const goal=!order.length?8:rank===0?10:rank===1?9:6;
  return Math.max(v,Math.min(goal,to>=80?10:to>=70?8:to>=60?6:to>=50?4:to>=40?2:1))
 });
 const gate=Math.max(0,...ts.map((v,i)=>v>skill[i]?talentGate(v):0));
 const raised=skill.some(v=>talentGate(v)===from)||read(wishKey('farm-up-'+id),0)===from;
 const wRaised=read(wishKey('farm-wup-'+id+w?.name),0)===wf;
 return {from,to,raised,w,wf,wt,wRaised,skill,ts,gate}
}
function farmControls(x){
 const {from,to,w,wf,wt}=farmSpec(x);
 const select=(key,n,start,target,end)=>'<label>'+esc(n)+': ур. '+start+' → <select data-cost="'+esc(key)+'">'+options([...new Set([start,...breaks.filter(t=>t>start&&t<=end)])],target)+'</select></label>';
 return '<div class="row farmTargets">'+select(farmId(x),'Персонаж',from,to,90)+(w&&mine(x)?.weaponLevel?select('w-'+farmId(x)+w.name,'Оружие',wf,wt,w.levels.at(-1)[0]):'')+'</div>'
}
function farmSteps(chars){
 const rows=[],seen=new Set(),done=read(wishKey('finished'),{});
 for(const x of chars){
  const {from,to,raised,w,wf,wt,wRaised,skill,ts,gate}=farmSpec(x),id=farmId(x);
  function stage(key,label,source){
   const cost={};
   for(const chunk of source)for(const [n,v] of Object.entries(chunk))if(v>0)cost[n]=(cost[n]||0)+v;
   if(!Object.keys(cost).length)return;
   rows.push({key,label,cost,done:!!done[key],x})
  }
  if(!seen.has(id)){
   seen.add(id);
   const c=levelCost(levelXp,from,to,1000,5);
   const up=to===gate&&to>0;
   stage([id,from,to,raised,up].join(':'),'Уровень · '+from+' → '+to,[{'Мора':c.mora,'Опыт персонажа':c.xp},...(x.stages||[]).filter((_,i)=>breaks[i]>=from+Number(raised)&&(breaks[i]<to||breaks[i]===gate))]);
   if(w&&mine(x)?.weaponLevel&&wt>wf){
    const wc=levelCost(weaponXp[w.rare],wf,wt,400,10);
    stage([id,w.name,wf,wt,wRaised].join(':'),w.name+' · '+wf+' → '+wt,[{'Мора':wc.mora,'Опыт оружия':wc.xp},...(w.stages||[]).filter((_,i)=>breaks[i]>=wf+Number(wRaised)&&breaks[i]<wt)])
   }
  }
  skill.map((v,i)=>({v,i,t:ts[i]})).sort((a,b)=>b.t-a.t).forEach(({v,i,t})=>stage([x.slug,i,v,t].join(':'),['Атака','Навык','Взрыв стихии'][i]+' · '+v+' → '+t,(x.talentCosts?.[i]||x.books||[]).slice(v-1,t-1)))
 }
 return rows
}
function stepSum(rows){
 const sum={};
 for(const r of rows)if(!r.done)for(const [n,v] of Object.entries(r.cost))sum[n]=(sum[n]||0)+v;
 return sum
}
function totals(chars){return stepSum(farmSteps(chars))}

const supplyStock=()=>read(wishKey('supplies'),profile?.uid?{}:stock);
// Средний выход в единицах 2★ на 20 смолы, максимальное подземелье.
// https://news.bittopup.com/news/genshin-impact-loot-scaling-guide-ar45-drop-rates
const resinDefaults={boss:3,weekly:1,books:10.18,weapon:17.05,discount:3};

function resinPlan(sum,have,rates){
 const need=k=>Math.max(0,(sum[k]||0)-(have[k]||0));
 const xp=need('Опыт персонажа'),m=need('Мора');
 const ley=n=>20*(Math.ceil(m/60000)+Math.ceil(xp/n));
 const parts=[],extras=new Set();
 for(const [k,groups] of Object.entries(db.resinSources||{})){
  for(const entry of groups){
   const series=Array.isArray(entry)?entry:[entry];
   let missing=0;
   // Крафт возможен только вверх. Сначала резервируем запасы для каждой ступени.
   for(let i=series.length-1;i>=0;i--){
    const n=series[i];
    if(missing&&!(n in sum))extras.add(n);
    missing=Math.max(0,missing*3+(sum[n]||0)-(have[n]||0))
   }
   if(!missing)continue;
   const runs=Math.ceil(missing/rates[k]);
   parts.push({k,name:series[0],missing,runs,cost:runs*(k==='boss'?40:k==='weekly'?60:20)})
  }
 }
 // Одна награда с босса за неделю. Разные предметы этого босса делят недельный лимит.
 const schedule=new Map();
 for(const t of parts.filter(t=>t.k==='weekly')){
  const source=db.materials[t.name]?.sources?.[0]||t.name;
  schedule.set(source,(schedule.get(source)||0)+t.runs)
 }
 const weeks=[...schedule.values()].sort((a,b)=>b-a);
 // После первой недели скидки получают три самых длинных оставшихся серии.
 const saving=30*(Math.min(weeks.length,rates.discount)+weeks.slice(0,3).reduce((s,n)=>s+n-1,0));
 const fixed=parts.reduce((s,p)=>s+p.cost,0)-saving;
 return {parts,extras,xp,m,low:ley(135000),high:ley(110000),fixed,saving,weeks:weeks[0]||0}
}
const book='Опыт героя',ore='Волшебная руда усиления';
function pieces(sum){
 const out={...sum};
 for(const [k,n,count] of [['Опыт персонажа',book,20000],['Опыт оружия',ore,10000]]){
  if(out[k])out[n]=Math.ceil(out[k]/count);
  delete out[k]
 }
 return out
}
function resin(sum,have){
 const p=resinPlan(sum,{...have,'Опыт персонажа':ownedItems(have)[book]*20000},resinDefaults);
 const cost=p.fixed+20*(Math.ceil(p.m/60000)+Math.ceil(p.xp/122500));
 return '<div>'+icon('Первородная смола',28)+'<strong>≈ '+fmtGen(cost)+'</strong><small>Смола на фарм</small></div><div><strong>'+Math.ceil(cost/180)+'</strong><small>Дней по 180</small></div>'+(p.weeks?'<div><strong>'+p.weeks+'</strong><small>Недель с боссами</small></div>':'')
}
function ownedItems(have){
 return {...have,[book]:(have[book]||0)+(have['Опыт искателя приключений']||0)/4+(have['Совет странника']||0)/20,[ore]:(have[ore]||0)+(have['Превосходная руда усиления']||0)/5+(have['Руда усиления']||0)/25}
}
function refreshResin(box,have){
 const stock=ownedItems(have);
 for(const b of box.querySelectorAll('[data-need]')){
  const left=Math.max(0,Math.ceil(+b.dataset.amount-(stock[b.dataset.need]||0)));
  b.textContent=fmtGen(left);b.parentElement.hidden=!left;
  const field=[...box.querySelectorAll('[data-stock]')].find(t=>t.dataset.stock===b.dataset.need);
  if(field)field.nextElementSibling.textContent='Нужно '+fmtGen(left)
 }
 box.querySelector('.resin').innerHTML=resin(JSON.parse(box.dataset.sum),have)
}
function farm(chars,personal=true){
 if(!chars.length)return empty;
 const rows=farmSteps(chars),sum=stepSum(rows),have=supplyStock();
 const items=(cost,subtract=false)=>'<div class="drops">'+Object.entries(pieces(cost)).map(([n,v])=>'<span title="'+esc(n)+'">'+(icon(n,34)||esc(n))+'<b data-need="'+esc(n)+'" data-amount="'+v+'">'+fmtGen(subtract?Math.max(0,Math.ceil(v-(ownedItems(have)[n]||0))):v)+'</b></span>').join('')+'</div>';
 const stockItems=pieces(sum);
 if(stockItems[book])Object.assign(stockItems,{'Опыт искателя приключений':0,'Совет странника':0});
 if(stockItems[ore])Object.assign(stockItems,{'Превосходная руда усиления':0,'Руда усиления':0});
 const stockRows=Object.entries(stockItems).map(([k,v])=>'<label class="line">'+icon(k,28)+'<span>'+esc(k)+'</span><input type="number" min="0" placeholder="Есть" data-stock="'+esc(k)+'" data-total="'+v+'" value="'+esc(have[k]??'')+'"><small>'+(v?'Нужно '+fmtGen(Math.max(0,v-(have[k]||0))):'')+'</small></label>').join('');
 const stage=r=>'<div class="stage"><label><input type="checkbox" data-stage="'+esc(r.key)+'" '+(r.done?'checked':'')+'>'+esc(r.label)+'</label>'+(r.done?'':items(r.cost))+'</div>';
 const active=chars.filter(x=>farmFocus.has(x.slug));
 const groups=active.map(x=>rows.filter(r=>r.x===x));
 const costs=groups.map(stepSum);
 const shared=Object.fromEntries(Object.entries(stepSum(groups.flat())).filter(([n])=>costs.filter(c=>c[n]>0).length>1));
 const compare=active.length?'<div id="farmSteps">'+(Object.keys(shared).length?'<div class="sharedCost"><b>Общие материалы · всего на выбранных</b>'+items(shared)+'</div>':'')+'<div class="compareHeroes">'+active.map((x,i)=>'<section><h3>'+img(x)+esc(x.name)+'<button data-farmhero="'+x.slug+'" aria-label="Убрать из сравнения · '+esc(x.name)+'">×</button></h3>'+(groups[i].map(stage).join('')||'<small>Цели достигнуты</small>')+'</section>').join('')+'</div></div>':'';
 const details=personal?rows.map(stage).join(''):'<div class="farmRoster">'+chars.map((x,i)=>(!i||farmGroup(x)!==farmGroup(chars[i-1])?'<h3 class="group">'+farmGroup(x)+'</h3>':'')+'<button data-farmhero="'+x.slug+'" aria-pressed="'+farmFocus.has(x.slug)+'" title="'+esc(x.name)+'">'+img(x)+esc(x.name)+'</button>').join('')+compare+'</div>';
 const totalsView=personal?items(sum,true):'<div class="cropDrops">'+items(sum,true)+'</div><button class="moreDrops" data-drops aria-expanded="false">Все ресурсы</button>';
 return (personal?farmControls(chars[0]):'')+'<section class="panel farmBox" data-sum="'+esc(JSON.stringify(sum))+'"><h2>Всего до целей</h2>'+(stockRows?totalsView+'<div class="resin">'+resin(sum,have)+'</div>'+fold('Запасы',stockRows):'Цели достигнуты')+'</section>'+details
}
document.addEventListener('change',e=>{
 const k=e.target.dataset.stage;if(!k)return;
 const key=wishKey('finished');save(key,{...read(key,{}),[k]:e.target.checked});
 const owner=e.target.closest('details')?.querySelector('summary')?.textContent.split(' · ')[0];
 if(dlg.open)show(hero);else updatePool();
 const target=[...document.querySelectorAll('[data-stage]')].find(t=>t.dataset.stage===k);
 if(owner&&target?.closest('details'))target.closest('details').open=true;
 target?.focus({preventScroll:true})
});

let selection=new Set();
const farmFocus=new Set();
let farmAnchor='';
function placeCompare(){
 const panel=$('#farmSteps');
 if(!panel)return;
 const list=[...panel.parentNode.querySelectorAll(':scope > button')];
 const anchor=list.find(t=>t.dataset.farmhero===farmAnchor)||list.find(t=>farmFocus.has(t.dataset.farmhero));
 if(!anchor)return;
 const top=anchor.offsetTop;
 let last=anchor;
 while(last.nextElementSibling?.matches('button')&&last.nextElementSibling.offsetTop===top)last=last.nextElementSibling;
 if(last.nextElementSibling!==panel)last.after(panel)
}
function farmGroup(x){return profile&&!mine(x)?(profile.partial?'Вне витрины':'Не получены'):marks['fav'+farmId(x)]?'Избранные':profile?'Мои персонажи':'Персонажи'}
function farmOrder(){
 const rank=x=>profile&&!mine(x)?2:marks['fav'+farmId(x)]?0:1;
 return roster().sort((a,b)=>rank(a)-rank(b)||b.rare-a.rare)
}
function picker(){
 return fold('Персонажи · <span class="pickCount">'+(selection.size||'Все')+'</span>','<div class="filters"><input type="search" data-findhero placeholder="Имя персонажа" aria-label="Имя персонажа">'+button('pool','all','Все')+(page==='farm'&&profile?.list?.length?button('pool','mine','Мои'):'')+'</div><div class="pickGrid">'+(page==='farm'?farmOrder():roster()).map(x=>'<button data-choose="'+x.slug+'" aria-pressed="'+selection.has(x.slug)+'">'+img(x)+esc(x.name)+'</button>').join('')+'</div>','picker')
}
function farmPage(){
 // Общая прокачка и оружие считаются один раз, таланты — по всем заданным целям.
 const chars=farmOrder().filter(c=>!selection.size||selection.has(c.slug));
 return farm(chars,false)
}
function updatePool(){
 for(const el of document.querySelectorAll('[data-choose]'))el.setAttribute('aria-pressed',String(selection.has(el.dataset.choose)));
 $('.pickCount').textContent=selection.size||'Все';
 if(page==='farm'){
  const box=$('#farmResult'),expanded=box.querySelector('.cropDrops.all'),stockOpen=box.querySelector('.farmBox details[open]');
  box.innerHTML=farmPage();placeCompare();
  if(expanded)box.querySelector('[data-drops]')?.click();
  if(stockOpen)box.querySelector('.farmBox details')?.setAttribute('open','')
 }else if(page==='teams')teams();else catalog()
}
function catalog(){
 const a=db[page].filter(x=>matches([x.name,x.weapon,x.stat,x.effect2Pc,x.effect4Pc].join(' ')));
 $('#catalog').innerHTML=a.map(x=>{
 const candidates=db.agents.filter(c=>c.builds.some(b=>x.weapon?b.weapons.includes(x.name):b.sets.some(g=>g.includes(x.name))));
 const users=[...new Map(candidates.map(c=>[farmId(c),c])).values()];
 const selected=c=>selection.has(travel(c)?activeForm().slug:c.slug);
 const sig=db.agents.find(c=>c.signature===x.name);
 if(selection.size&&!selection.has(sig?.slug)&&!users.some(selected))return '';
 const faces=(sig?[sig,...users.filter(u=>u!==sig)]:users).sort((a,b)=>Number(selected(b))-Number(selected(a))).map(c=>'<button data-hero="'+c.slug+'" title="'+esc(c.name)+'" aria-label="'+esc(c.name)+'">'+img(c)+'</button>');
 return '<article class="item equipment">'+(page==='weapons'?weaponInfo(x.name):setInfo(x.name))+(sig?'<b class="gold">Сигнатурное · '+esc(sig.name)+'</b>':'')+(faces.length?'<div class="faces"><small>В сборках</small>'+faces.slice(0,6).join('')+(faces.length>6?'<details><summary>+'+(faces.length-6)+'</summary>'+faces.slice(6).join('')+'</details>':'')+'</div>':'')+'</article>'
 }).join('')||empty
}
function eventCard(x){
 const key='ev'+x.name+x.start,loot=x.loot||[];
 const pic=(file,alt,cls)=>/^event_[a-f0-9]{16}\.webp$/.test(file)?'<img loading="lazy" decoding="async" class="'+cls+'" src="img/'+file+'" alt="'+esc(alt)+'">':'';
 const rewardIcon=(r,size=30)=>icon(r.name,size)||pic(r.art,'','eventIcon');
 const title=({event:'Событие',endgame:'Эндгейм',web:'В браузере'})[x.kind]||'Событие';
 const heroArt=pic(x.art,x.name,'eventCover');
 const rewardStrip=loot.length?'':pic(x.rewardArt,'Награды из анонса HoYoLAB','eventPrizes');
 const amount=x.gem?'<b class="eventGem">'+icon('Камень Истока',25)+'До '+fmtGen(x.gem)+' камней Истока</b>':'';
 const list=loot.map(r=>{
  const label=titleItem(r.name,r.amount?'× '+fmtGen(r.amount):'',rewardIcon(r));
  const m=db.materials?.[r.name];
  return m?.desc?fold(label,'<p>'+esc(m.desc)+'</p>'):'<div class="prize">'+label+'</div>'
 }).join('');
 const post=/^[0-9]{1,14}$/.test(x.post)?link('https://www.hoyolab.com/article/'+x.post,'Анонс HoYoLAB'):'';
 return '<article id="ev'+db.events.indexOf(x)+'" class="item eventCard '+(marks[key]?'done':'')+'">'+heroArt+
 '<small>'+esc(title)+' · '+fmt(x.start)+' — '+fmt(x.end)+'</small><h2>'+esc(x.name)+'</h2>'+
 amount+(loot.length?fold('Другие награды · '+loot.length,list+'<small>'+(loot.some(r=>!r.amount)?'Количество части наград не указано':'За полное прохождение')+' · Ennead</small>','eventLoot'):rewardStrip)+
  (!amount&&!loot.length&&!rewardStrip&&!x.info?'<small>Награды уточняются</small>':'')+
 (x.info||x.req?fold(x.req?'Условия участия':'Описание события',(x.req?'<p>'+esc(x.req)+'</p>':'')+(x.info?'<p>'+esc(x.info)+'</p>':'')):'')+
 '<div class="row">'+check(key,'Завершено')+post+'</div></article>'
}
function events(){
 const now=Date.now(),day=86400000,start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7);
 const range=x=>Date.parse(x.start)>now?'Скоро':'Сейчас',list=db.events.filter(x=>Date.parse(x.end)>now&&Date.parse(x.start)<+start+49*day).sort((a,b)=>Date.parse(a.end)-Date.parse(b.end));
 const a=db.events.filter(x=>Date.parse(x.end)>now&&mode===range(x)).sort((a,b)=>a.end.localeCompare(b.end));
 const coord=d=>Math.min(49,Math.max(0,(Date.parse(d)-start)/day))*36;
 const tl='<div class="timeline"><div><div class="weeks">'+Array.from({length:7},(_,i)=>'<b>'+new Date(+start+i*7*day).toLocaleDateString('ru',{month:'short',day:'numeric'})+' — '+new Date(+start+(i*7+6)*day).toLocaleDateString('ru',{month:'short',day:'numeric'})+'</b>').join('')+'</div><i style="left:'+(now-start)/day*36+'px"></i>'+list.map(x=>'<button data-event="'+db.events.indexOf(x)+'" title="'+esc(x.name)+'" style="margin-left:'+coord(x.start)+'px;width:'+Math.max(20,coord(x.end)-coord(x.start))+'px">'+(marks['ev'+x.name+x.start]?'✓ ':'')+esc(x.name)+'</button>').join('')+'</div></div>';
 const done=a.filter(x=>marks['ev'+x.name+x.start]).length;
 return '<div class="line"><b>Календарь · 7 недель</b>'+link('https://gachafans.com/ru/genshin/events','Календарь EU')+'</div>'+tl+'<div class="row">'+['Сейчас','Скоро'].map(k=>button('mode',k,k,k===mode)).join('')+'<span id="completed">'+done+' / '+a.length+'</span><progress id="done" value="'+done+'" max="'+Math.max(1,a.length)+'"></progress></div><div class="eventColumns">'+(a.map(eventCard).join('')||empty)+'</div>'
}
function battleRoster(ids){return '<div class="team">'+ids.map(id=>{
  const x=db.agents.find(t=>t.id===id)||([10000005,10000007].includes(id)?activeForm():null);
  return x?'<button data-hero="'+esc(x.slug)+'">'+img(x)+esc(x.name)+'</button>':'<small>Герой '+esc(id)+'</small>'
 }).join('')+'</div>';}
function battleSeasons(entries,theater){
 if(!entries?.length)return '<p>'+(!profile?'Подключи профиль.':entries==null?'В снимке нет данных режима.':'Нет записанных боёв за доступные периоды.')+'</p>';
 const groups=new Map();
 for(const r of entries){
  if(!groups.has(r.start))groups.set(r.start,[]);
  groups.get(r.start).push(r)
 }
 return [...groups].sort(([a],[b])=>b-a).map(([start,rows],i)=>{
  const heading='С '+esc(fmt(start*1000))+' · '+(theater?rows.filter(r=>r.medal).length+' ★ из '+rows.length:'Боёв '+rows.length);
  return '<details class="item" '+(i?'':'open')+'><summary>'+heading+'</summary><div class="items">'+rows.map(r=>{
   const name=theater?'Акт '+r.act+(r.medal?' ★':''):esc(r.enemy)+' · '+r.seconds+' с';
   const mode=theater?'':'<p>'+(r.coop?'Совместно':'Соло')+(r.difficulty?' · Сложность '+r.difficulty:'')+'</p>';
   return '<article class="item"><b>'+name+'</b>'+mode+battleRoster(r.ids)+'</article>'
  }).join('')+'</div></details>'
 }).join('')
}
function recurringTeams(){
 const teams=new Map();
 for(const a of db.agents)for(const t of a.teams||[]){
  if(t.length!==4||!t.every(by))continue;
  const key=t.slice().sort().join(',');
  if(!teams.has(key))teams.set(key,{t,heroes:new Set()});
  teams.get(key).heroes.add(a.slug)
 }
 const top=[...teams.values()].filter(x=>x.heroes.size>1).sort((a,b)=>b.heroes.size-a.heroes.size).slice(0,6);
 return top.length?'<h2>Частые отряды в гайдах</h2><div class="items">'+top.map((x,i)=>'<div>'+team(x.t,i)+'<small>В гайдах персонажей · '+x.heroes.size+'</small></div>').join('')+'</div>':''
}
function abyssReport(p){
 if(!p?.fights?.length)return '<p>'+(!p?'Для личных боёв подключи профиль.':p.missing?.includes('abyss')||p.fights==null?'В этом импорте нет данных о боях.':'В снимке за этот период нет записанных боёв.')+'</p>';
 const rooms=new Map(),teams=new Map();
 for(const b of p.fights){
  const k=Number(b.floor)+'-'+Number(b.chamber);
  if(!rooms.has(k))rooms.set(k,{floor:+b.floor,chamber:+b.chamber,stars:null,sides:new Map()});
  const room=rooms.get(k);
  if(b.stars!=null&&Number.isInteger(+b.stars)&&+b.stars>=0&&+b.stars<=3)room.stars=Math.max(room.stars??0,+b.stars);
  room.sides.set(+b.side,b.ids)
 }
 const blocks=[...rooms.values()].sort((a,b)=>b.floor-a.floor||a.chamber-b.chamber).map(r=>{
  const halves=[...r.sides].sort(([a],[b])=>a-b).map(([side,ids])=>{
   const key=[...ids].sort().join(',');
   if(key){const t=teams.get(key)||{ids,n:0};t.n++;teams.set(key,t)}
   return '<small>Половина '+side+'</small>'+battleRoster(ids)
  }).join('');
  return '<article class="item"><b>Этаж '+r.floor+' · Зал '+r.chamber+(r.stars==null?'':' · '+r.stars+' ★')+'</b>'+halves+'</article>'
 }).join('');
 return fold('Мои отряды · '+teams.size,[...teams.values()].sort((a,b)=>b.n-a.n).map(t=>'<div class="item"><small>Половин пройдено · '+t.n+'</small>'+battleRoster(t.ids)+'</div>').join(''))+'<div class="items">'+blocks+'</div>'
}
function endgame(){
 const p=profile;
 return '<div class="items">'+['Витая Бездна','Мрачный натиск','Театр'].map(n=>{
  const e=db.events.find(e=>(n==='Театр'?e.name.startsWith('Театр'):e.name===n)&&Date.parse(e.start)<=Date.now()&&Date.parse(e.end)>Date.now());
  return '<article class="item"><h2>'+n+'</h2>'+(e?'<p>До '+fmt(e.end)+'</p>'+(e.gem?'<div class="line"><span role="img" aria-label="Камни Истока" title="Камни Истока">'+(icon('Камень Истока',25)||'Камни Истока')+'</span><b>до '+esc(e.gem)+'</b></div>':'')+check(n+e.start,'Пройдено'):'Нет данных о текущем периоде')+'</article>'
 }).join('')+'</div><h2>Мои бои · Витая Бездна</h2>'+(p?.at?'<small>Снимок от '+esc(fmt(p.at))+'</small>':'')+(p?.abyss?row('Этаж',p.abyss):'')+(p?.stars!=null?row('Звёзды',p.stars):'')+(p?.damage?row('Максимальный урон · '+(db.heroIds[p.damage.avatar_id]||''),p.damage.value):'')+abyssReport(p)+
 '<h2>Театр воображариум</h2>'+battleSeasons(p?.theater,true)+
 '<h2>Мрачный натиск</h2>'+battleSeasons(p?.onslaught,false)+recurringTeams()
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
function snapshotOrigin(p){return p.source==='enka'?'витрина':p.source?'открытая хроника':'личный профиль'}
function localUID(uid,message){
 if(profile?.uid===uid){
  statusText('Сохранён снимок · '+snapshotOrigin(profile)+' от '+fmt(profile.at)+' · '+profile.list.length+' персонажей. '+message)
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
 if(busy)return;
 if(navigator.onLine===false)return localUID(uid,'Нет сети. Для импорта без сети выбери genshin.json.');
 busy=true;updateBar();$('#syncStatus').textContent='Запрашиваю открытую хронику…';
 const controller=new AbortController();
 const notify=setTimeout(()=>{if($('#syncStatus'))$('#syncStatus').textContent='Жду ответ хроники или витрины…'},8000);
 const timer=setTimeout(()=>controller.abort(),38000);
 let response,p;
 try{
  response=await fetch(apiRoot+'gen/uid/'+uid,{signal:controller.signal});
  p=await response.json();
 }catch(e){
  const reason=controller.signal.aborted?'За 38 секунд ответ не получен. Повтори позже.':
   response?'Не удалось прочитать ответ сервера (HTTP '+response.status+').':'Не удалось подключиться к серверу. Проверь сеть и повтори.';
  return localUID(uid,reason);
 }finally{clearTimeout(timer);clearTimeout(notify)}
 if(!response.ok||p?.error||!Array.isArray(p?.list)||!p.list.length){
  const reason=/нет открытых героев/i.test(p?.error)||response.ok&&Array.isArray(p?.list)&&!p.list.length&&!p.error
   ? 'Витрина не вернула героев. В игре открой профиль → редактирование → витрина персонажей. Добавь героев и включи показ характеристик. Настройки HoYoLAB относятся к хронике.'
   : response.status===429?'Слишком много запросов. Повтори позже.':
     response.status>=500?'Сервис временно недоступен (HTTP '+response.status+').':
     'Не удалось получить данные. '+String(p?.error||'Неполный ответ сервера').slice(0,120);
  return localUID(uid,reason+($('#personalUid')?' Для своего профиля попробуй «Мой UID».':' Можно выбрать готовый genshin.json.'))
 }
 if(p.uid!==uid)return localUID(uid,'Ответ не соответствует UID');
 if(profile?.uid===uid&&!profile.source)return localUID(uid,'Открытые данные не заменяют личный снимок. '+($('#personalUid')?'Для обновления нажми «Мой UID».':'Для обновления выбери новый genshin.json.'));
 if(profile?.uid===uid&&!profile.partial&&p.partial)return localUID(uid,'Получена только витрина. Полный профиль сохранён.');
 if(profile?.uid===uid&&profile.at>=p.at)return localUID(uid,'Более свежего снимка нет.');
 if(!p.list.every(h=>h&&typeof h==='object'))return localUID(uid,'Неполный ответ сервера.');
 for(const h of p.list)if(!h.name)h.name=db.heroIds[h.id]||'Герой '+h.id;
 receive(p,true)
}
function interact(b,d){
 if(d.equip){equipPlan(d.equip,d.value);return true}
 if('drops'in d){const expanded=b.previousElementSibling.classList.toggle('all');b.setAttribute('aria-expanded',expanded);b.textContent=expanded?'Свернуть':'Все ресурсы';return true}
 if(d.farmhero){
  const y=b.getBoundingClientRect().top,remove=farmFocus.delete(d.farmhero);
  if(!remove)farmFocus.add(d.farmhero);
  if(!b.closest('#farmSteps'))farmAnchor=d.farmhero;
  updatePool();
  const next=main.querySelector('.farmRoster > [data-farmhero="'+CSS.escape(d.farmhero)+'"]');
  if(next&&!remove){next.focus({preventScroll:true});window.scrollBy(0,next.getBoundingClientRect().top-y)}
  return true
 }
 if(d.choose||d.pool){
  if(d.pool)selection=new Set(d.pool==='mine'?roster().filter(mine).map(x=>x.slug):[]);
  else if(!selection.delete(d.choose))selection.add(d.choose);
  updatePool();return true
 }

 if(d.modelreset){save(modelKey(hero),{});show(hero);return true}
 if(d.piece!=null){
  const area=b.closest('.relics'),open=b.getAttribute('aria-expanded')!=='true';
  for(const entry of area.querySelectorAll('button[data-piece]')){
   const active=open&&entry===b;
   if(active){
    const mount=area.querySelector('#'+entry.getAttribute('aria-controls')+' [data-gallery]');
    if(mount&&!mount.childElementCount)mount.innerHTML=piecePicker(+entry.dataset.piece,db.sets.find(t=>t.name===mount.dataset.gallery))
   }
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
 if('fav'in d){const k='fav'+farmId(by(d.fav));marks[k]=!marks[k];save('marks',marks);b.setAttribute('aria-pressed',String(marks[k]));b.textContent=marks[k]?'★':'☆';
  if(page==='chars'){grid();if(!dlg.open)$('#grid').querySelector('[data-fav="'+CSS.escape(d.fav)+'"]')?.focus({preventScroll:true})}
  return true}
 if(d.te){tierEl=d.te==='all'?'':d.te;render();return true}
 if(d.event!=null){
 const x=db.events[d.event],now=Date.now(),pos=$('.timeline').scrollLeft;mode=Date.parse(x.start)>now?'Скоро':'Сейчас';render();$('.timeline').scrollLeft=pos;
 const node=$('#ev'+d.event);node.scrollIntoView({block:'center',behavior:'smooth'});node.classList.add('flash');return true
 }
 return false
}
document.addEventListener('change',e=>{
 const b=e.target;
 if(b.dataset.cost){
  const key=b.dataset.cost;
  save(wishKey('farm-'+key),b.type==='checkbox'&&!b.checked||b.value==='Авто'?0:+b.value);
  show(hero);

  dlg.querySelector('[data-cost="'+CSS.escape(key)+'"]')?.focus({preventScroll:true})
 }
 if(b.dataset.catalog)equipPlan(b.dataset.catalog,b.value);

 if(b.id==='uigf'){linkEpoch++;pullsFile(b.files[0]);b.value=''}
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
 db=data;
 recoverStages(db.weapons);
 for(const k of ['fav','plan']){
  const key=k+'traveler';
  if(!(key in marks)&&variants().some(x=>marks[k+x.slug])){marks[key]=true;save('marks',marks)}
 }
 if(db.tiers['Общий'])rank='Общий';$('#date').textContent=APP_VER+' · База · '+db.built;
 if(profile?.uid&&!read('migratedWishes',false)&&String(read('wish',{})?.uid||profile.uid)===String(profile.uid)){for(const k of ['pity','gems','fates','wish'])if(read(k,null)!==null&&read(wishKey(k),null)===null)save(wishKey(k),read(k,null));if(marks.guarantee&&!(wishKey('guarantee') in marks)){marks[wishKey('guarantee')]=true;save('marks',marks)}save('migratedWishes',true)}
 const first=location.hash.slice(1),area=new URLSearchParams(location.search).get('area');
 go(Object.hasOwn(pages,first)?first:'chars',first==='map'&&areas.has(area)?area:'');
}).catch(e=>{console.error(e);main.innerHTML='<p>Справочник недоступен. Проверь соединение.</p><a href="">Повторить</a>'})


addEventListener('hashchange',()=>{if(db)go(location.hash.slice(1))});

