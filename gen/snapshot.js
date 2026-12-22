/* Формат переносимого снимка. Сохраняем только игровые поля. */
const GenSnapshot=(()=>{
 const bad=()=>{throw Error('Повреждены данные хроники. Выбери исходный файл genshin.json.')};
 const text=v=>typeof v==='string'&&v.length<=500?v:bad();
 const number=v=>typeof v==='number'&&Number.isFinite(v)?v:bad();
 const scalar=v=>typeof v==='number'?number(v):text(v);
 const list=(a,fn)=>Array.isArray(a)?a.map(fn):bad();
 function fields(obj,keys){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))bad();
  const out={};
  for(const k of keys.split(' '))if(obj[k]!=null)out[k]=scalar(obj[k]);
  return out
 }
 function image(v){
  if(!v)return '';
  if(/^UI_[a-zA-Z0-9_]+$/.test(v))return v;
  try{
   const u=new URL(text(v));
   if(u.protocol==='https:'&&/\.(hoyolab|hoyoverse|mihoyo)\.com$/.test(u.hostname))return u.origin+u.pathname
  }catch{}
  return ''
 }
 const prop=v=>typeof v==='object'?fields(v,'appendPropId mainPropId statValue'):scalar(v);
 function character(a){
  const h=fields(a,'id name level element rank weapon weaponId weaponLevel refine');
  if(!text(h.name)||!Array.isArray(a.relics))bad();
  if(h.id!=null)h.id=number(+h.id);
  h.relics=list(a.relics,text);
  if(a.gear!=null)h.gear=list(a.gear,g=>({...fields(g,'name level set'),icon:image(g.icon),main:g.main==null?'':prop(g.main),subs:list(g.subs??[],prop)}));
  if(a.skills!=null)h.skills=list(a.skills,s=>fields(s,'name level'));
  if(a.talentMap)h.talentMap=Object.fromEntries(Object.entries(a.talentMap).filter(([k])=>/^\d+$/.test(k)).map(([k,v])=>[k,number(v)]));
  if(a.stats!=null)h.stats=list(a.stats,s=>Array.isArray(s)?[scalar(s[0]),scalar(s[1])]:bad());
  return h
 }
 function clean(p){
  if(p?.game!=='genshin')throw Error('Нужен снимок Genshin в формате AlexTask. Историю молитв загружай в разделе «Молитвы».');
  if(Object.hasOwn(p,'format')&&p.format!==1)throw Error('Неподдерживаемая версия снимка. Нужен формат AlexTask v1. Обнови приложение или создай новый экспорт.');
  if(!Array.isArray(p.list)||!p.list.length||p.list.length>500)throw Error('В файле нет корректного списка персонажей. Проверь сервер и повтори экспорт.');
  if(p.list.some(h=>!h||typeof h.name!=='string'||!h.name.trim()||!Array.isArray(h.relics)))throw Error('У персонажа отсутствует имя или список артефактов. Повтори экспорт из хроники.');
  if(p.partial!=null&&typeof p.partial!=='boolean')bad();
  const out=fields(p,'game at level region resin recovery achievements abyss stars source');
  out.format=1;
  out.uid=String(scalar(p.uid));
  if(!/^[1-9]\d{8,9}$/.test(out.uid))throw Error('В снимке неверный UID. Ожидается 9 или 10 цифр.');
  if(!Number.isSafeInteger(p.at)||p.at<1500000000000||p.at>Date.now()+600000)throw Error('Некорректная дата снимка. Проверь время на устройстве и повтори экспорт.');
  if(out.resin!=null){out.resin=number(+out.resin);if(out.resin<0||out.resin>200)bad()}
  if(out.recovery!=null)out.recovery=number(+out.recovery);
  if(p.partial)out.partial=true;
  if(p.damage)out.damage=fields(p.damage,'avatar_id value');
  if(p.world!=null)out.world=list(p.world,r=>({name:text(r.name),percent:number(+r.percent),icon:image(r.icon)}));
  if(p.fights!=null)out.fights=list(p.fights,b=>({...fields(b,'floor chamber side stars'),ids:list(b.ids,number)}));
  for(const mode of ['theater','onslaught'])if(p[mode]!=null){
   const uint=v=>Number.isSafeInteger(v)&&v>=0?v:bad();
   out[mode]=list(p[mode],r=>{
    const result={start:uint(r.start),ids:list(r.ids,uint)};
    if(mode==='theater')return {...result,act:uint(r.act),medal:uint(r.medal)};
    if(r.difficulty!=null)result.difficulty=uint(r.difficulty);
    return {...result,seconds:uint(r.seconds),coop:uint(r.coop),enemy:text(r.enemy)};
   });
  }
  out.list=list(p.list,character);
  const ids=out.list.filter(h=>h.id>0).map(h=>h.id);
  if(new Set(ids).size!==ids.length)throw Error('В снимке повторяются ID персонажей. Повтори экспорт из хроники.');
  if(p.missing!=null)out.missing=list(p.missing,text).filter(k=>['details','world','resin','abyss'].includes(k));
  return out
 }
 const hasTalents=a=>a.skills?.some(t=>Number(t.level)>0)||Object.values(a.talentMap||{}).some(v=>v>0);
 function issues(p){
  const missing=new Set(p.missing||[]),out=[];
  if(p.partial)out.push('Только открытая витрина');
  if(missing.has('details'))out.push('Хроника вернула часть данных персонажей');
  for(const [name,test] of [['оружие',a=>a.weapon||a.weaponId],['таланты',hasTalents],['характеристики',a=>a.stats?.length],['созвездия',a=>a.rank!=null]]){
   const n=p.list.filter(a=>!test(a)).length;
   if(n)out.push('Не указаны '+name+' · '+n+' из '+p.list.length)
  }
  if(missing.has('world')||!p.world?.length)out.push('Нет исследования регионов');
  if(missing.has('resin')||p.resin==null)out.push('Нет данных о смоле');
  if(missing.has('abyss')||p.fights==null)out.push('Нет данных Витой Бездны');
  return out
 }
 function summary(p){
  const count=fn=>p.list.filter(fn).length;
  return [
   ['Персонажи',p.list.length+(p.partial?' · витрина':'')],
   ['С оружием',count(a=>a.weapon||a.weaponId)],
   ['Артефакты',p.list.reduce((s,a)=>s+(a.gear?.length||a.relics?.length||0),0)],
   ['С талантами',count(hasTalents)],
   ['С характеристиками',count(a=>a.stats?.length)],
   ['С данными о созвездиях',count(a=>a.rank!=null)],
   ['Регионы',p.world?.length||'Нет данных'],
   ['Смола на момент снимка',p.resin==null?'Нет данных':p.resin+' / 200'],
   ['Бои Витой Бездны',p.fights?.length??'Нет данных'],
   ['Акты театра',p.theater?.length??'Нет данных'],
   ['Бои Мрачного натиска',p.onslaught?.length??'Нет данных']
  ]
 }
 function download(p){
  const blob=new Blob([JSON.stringify(clean(p))],{type:'application/json'});
  const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download='genshin.json';
  document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(el.href),30000)
 }
 return {clean,summary,issues,download}
})();

