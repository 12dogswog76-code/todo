'use strict'
const levelCosts=[[1,0,0],[20,93650,22480],[30,234150,56200],[40,560150,134440],[50,1150150,276040],[60,1978900,474940],[70,3136400,752740],[80,4771400,1145140]]
function levelBudget(id){
 const [a,b]=ranges(id)[0].map(i=>parseInt(levels[i],10))
 if(a===b)return [0,0,0,0]
 const lo=n=>levelCosts.filter(v=>v[0]<=n).at(-1)
 const hi=n=>levelCosts.find(v=>v[0]>=n)
 return [1,2].flatMap(k=>[Math.max(0,lo(b)[k]-hi(a)[k]),hi(b)[k]-lo(a)[k]])
}
function experience(ids){
 const box=block('Опыт персонажей')
 const totals=[0,0,0,0]
 let books=0
 for(const id of ids){
  const values=levelBudget(id)
  values.forEach((v,i)=>totals[i]+=v)
  books+=Math.ceil(values[1]/10000)
 }
 const show=(a,b)=>a===b?fmt(a):fmt(a)+' – '+fmt(b)
 const [low,high,min,max]=totals
 box.append(node('h4','',show(low,high)+' опыта'),node('p','spEffect','Плата за уровни · '+show(min,max)+' унций'))
 if(min===max){
  box.append(node('p','spHint','Если использовать только том III · '+fmt(books)+' шт. по 10 000 опыта. Округление для каждого героя отдельно.'))
 }else box.append(node('p','spHint','Диапазон по соседним известным ступеням. Точные значения на уровнях 1, 20, 30, 40, 50, 60, 70 и 80.'))
 box.append(node('p','spHint','Плата за уровни указана отдельно от прорывов и склада. Считаем от начала текущего уровня.'))
 const a=node('a','spSource','Таблица опыта')
 a.href='https://tooltip.gg/silver-palace/guides/leveling/';a.rel='noopener noreferrer';a.target='_blank';box.append(a)
 return box
}
function heroSelect(id,title){
 const sel=node('select','')
 sel.setAttribute('aria-label',title)
 for(const c of characters)sel.add(new Option(c.ru,c.id))
 sel.value=id
 return sel
}
function comparison(list){
 const box=block('Базовые характеристики'),pick=node('div','spChoices')
 const left=heroSelect(characters[0].id,'Первый герой'),right=heroSelect(characters[1].id,'Второй герой')
 const level=node('select','')
 level.setAttribute('aria-label','Уровень сравнения')
 levelCosts.forEach(([n],i)=>level.add(new Option('Ур. '+n,i)))
 level.value='7'
 pick.append(left,right,level)
 const table=node('table','spStats'),faces=node('div','spPair')
 function draw(){
  const ids=[left.value,right.value]
  faces.replaceChildren(...ids.map(id=>face(roster.get(id))))
  table.replaceChildren()
  function line(label,values,numeric=false){
   const tr=table.insertRow()
   tr.append(node('th','',label))
   values.forEach((v,i)=>tr.append(node('td',numeric&&v>values[1-i]?'spBest':'',v)))
  }
  line('Герой',ids.map(id=>roster.get(id).ru))
  line('Стихия',ids.map(id=>elements[roster.get(id).element]))
  line('Роль',ids.map(id=>roles[roster.get(id).identity]))
  line('Тир',ids.map(id=>roster.get(id).tier))
  ;['Здоровье','Атака','Защита'].forEach((label,i)=>line(label,ids.map(id=>spRef.heroes[id].stats[level.value][1+i]),true))
  line('Мотив',ids.map(id=>spRef.gear[builds[id].motives[0][0]].ru))
  line('Первый навык',ids.map(id=>labels[builds[id].skills[0]]))
 }
 for(const s of [left,right,level])s.onchange=()=>{
  if(left.value===right.value){
   const other=s===right?left:right
   other.selectedIndex=(s.selectedIndex+1)%characters.length
  }
  draw()
 }
 draw()
 box.append(pick,faces,table,node('p','spHint','Без предметов и отрядных бонусов. Цветом отмечено большее значение.'))
 list.append(box)
}
function priorityList(list,q){
 const mine=characters.filter(c=>owned.has(c.id))
 const pool=mine.length?mine:characters
 const ranked=pool.map(c=>{
  const id=c.id
  const teams=spRef.heroes[id].teams.filter(team=>team.every(([x])=>owned.has(x))).length
  const ready=ranges(id).every(([a,b])=>a===b)
  return {c,teams,ready,plan:planned.has(id),fav:favorites.has(id)}
 }).sort((a,b)=>a.ready-b.ready||b.plan-a.plan||b.teams-a.teams||['SS','S','A','B','C'].indexOf(a.c.tier)-['SS','S','A','B','C'].indexOf(b.c.tier)||b.fav-a.fav)
 list.append(node('div','spNote',(mine.length?'Только твоя коллекция. ':'Показаны все герои. Отметь своих в «Персонажи → Есть у меня». ')+'Сначала незавершённые цели, затем план, готовые составы из гайда, тир и избранное.'))
 for(const {c,teams,ready,plan,fav} of ranked){
  if(!(c.ru+' '+c.name).toLowerCase().includes(q))continue
  const box=node('section','spBlock spAdvice'),body=node('div','')
  const [a,b]=ranges(c.id)[0]
  body.append(node('b','',c.ru+' · '+c.tier),node('p','spHint',[ready?'Цель достигнута':'Ур. '+levels[a]+' → '+levels[b],plan?'В плане':'',teams?'Полных отрядов · '+teams:'',fav?'В избранном':''].filter(Boolean).join(' · ')))
  const next=builds[c.id].skills.map(key=>labels[key]).find(title=>{
   const range=ranges(c.id)[skillNames.indexOf(title)+1]
   return range&&range[0]<range[1]
  })
  if(next)body.append(node('p','spHint','Следующий навык · '+next))
  const btn=node('button','chip',plan?'Убрать из плана':'В план')
  btn.onclick=()=>{toggleSet(planned,c.id,'plan');render()}
  body.append(btn);box.append(face(c),body);list.append(box)
 }
}
const pools=[['Лимитный персонаж',100],['Лимитный мотив',80],['Стандарт · персонаж',80],['Стандарт · мотив',80],['Новичок',50]]
const pullsKey='alextask.silver-palace.pulls.v1'
function tally(rows,i){
 let total=0,since=0,won=false
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==3)throw Error()
  const [n,result,title]=row
  if(!Number.isInteger(n)||n<1||!['none','other','hit'].includes(result)||result==='other'&&i>=2||typeof title!=='string'||title.length>64)throw Error()
  total+=n;since+=n
  if(i===4&&total>50||since>pools[i][1]||since===pools[i][1]&&result!=='hit'&&!(i===4&&won))throw Error()
  if(result==='hit'){since=0;won=true}
 }
 return {total,since,left:i===4&&won?0:pools[i][1]-since}
}
let selectedPool=0
function pullHistory(list){
 const i=selectedPool,[label,limit]=pools[i]
 let all
 try{
  all=JSON.parse(localStorage.getItem(pullsKey)||'null')??pools.map(()=>[])
  if(!Array.isArray(all)||all.length!==pools.length)throw Error()
  all.forEach((rows,j)=>tally(rows,j))
 }catch{list.append(node('p','spNote','История недоступна. Данные не перезаписаны.'));return}
 const rows=all[i],state=tally(rows,i)
 const box=block(label),select=node('select','')
 select.setAttribute('aria-label','Тип баннера')
 pools.forEach(([name],idx)=>select.add(new Option(name,idx)))
 select.value=i;select.onchange=()=>{selectedPool=Number(select.value);render()}
 const meter=node('progress','');meter.max=limit;meter.value=limit-state.left
 const form=node('form','spPullForm'),count=node('input',''),result=node('select',''),name=node('input','')
 count.type='number';count.min=1;count.max=limit;count.required=true;count.value=1;count.setAttribute('aria-label','Количество круток')
 name.maxLength=64;name.placeholder='Что выпало (необязательно)';name.setAttribute('aria-label',name.placeholder)
 result.setAttribute('aria-label','Последняя крутка')
 result.add(new Option('Без 5★','none'))
 if(i<2)result.add(new Option('Другая 5★','other'))
 result.add(new Option(i<2?'Баннерная 5★':'Выпала 5★','hit'))
 const status=node('p','spHint');status.setAttribute('role','status')
 function save(next){
  try{tally(next,i)}catch{status.textContent='Проверь количество и выпадение на гаранте. Раздели запись по каждой 5★.';return}
  try{
   const stored=localStorage.getItem(pullsKey)
   if(stored&&JSON.stringify(JSON.parse(stored))!==JSON.stringify(all)){status.textContent='История обновилась в другой вкладке. Открой раздел заново.';return}
   const updated=all.slice();updated[i]=next
   localStorage.setItem(pullsKey,JSON.stringify(updated))
  }catch{status.textContent='Запись не сохранена';return}
  render()
 }
 form.onsubmit=e=>{e.preventDefault();save([...rows,[Number(count.value),result.value,name.value.trim()]])}
 form.append(count,result,name,node('button','chip on','Записать'))
 box.append(select,node('h4','',state.left?'До гаранта · не более '+state.left:'Гарантия получена'),meter,node('p','spHint','Записано круток · '+state.total+' · Лимит '+limit),node('p','spEffect',i<2?'Прогресс переносится внутри типа баннера. Сбрасывает только баннерная 5★.':i===4?'Один гарант на первые 50 круток.':'Сбрасывает любая 5★ этого баннера.'))
 box.append(node('p','spHint','Вноси по порядку от последнего сброса. Укажи число круток до выпадения включительно. Расчёт верен при полной записи.'),form,status)
 if(rows.length){
  const undo=node('button','chip','Отменить последнюю запись')
  undo.onclick=()=>save(rows.slice(0,-1))
  box.append(undo)
  for(const [n,r,t] of rows.slice().reverse())box.append(node('p','spHint','+'+n+' · '+({none:'Без 5★',other:'Другая 5★',hit:i<2?'Баннерная 5★':'5★'})[r]+(t?' · '+t:'')))
 }
 list.append(box)
}
function mapView(list){
 const box=block('Сильверния')
 const actions=node('div','names')
 const load=node('button','chip on','Загрузить карту')
 const link=reference('map','Открыть отдельно ↗')
 const panel=node('div','spMap')
 load.onclick=()=>{
  if(panel.firstChild){panel.replaceChildren();load.textContent='Загрузить карту';return}
  const frame=node('iframe','')
  frame.title='Интерактивная карта Сильвернии'
  frame.referrerPolicy='no-referrer'
  frame.setAttribute('sandbox','allow-scripts allow-same-origin')
  frame.src=link.href
  panel.append(frame)
  load.textContent='Закрыть карту'
 }
 actions.append(load,link)
 box.append(node('p','spHint','Онлайн-карта Silver Palace Build. Если источник ограничит показ внутри приложения, открой отдельно. Метками управляет сайт карты.'),actions,panel)
 list.append(box)
 const mine=block('Что искать для продвижения')
 const entries=required(planned,{'ascension':true}).filter(r=>r.item!=='ounce'&&r.count>(stock[r.item]||0))
 if(!entries.length)mine.append(node('p','spHint','Нет недостающих материалов в плане.'))
 for(const row of entries){
  const line=matLine({...row,count:row.count-(stock[row.item]||0)},false)
  line.children[1].append(node('small','',materials.names[row.item]))
  mine.append(line)
 }
 list.append(mine)
}
function initSPPat(){
 const box=el('portrait').parentElement,art=el('portrait')
 let player,loading,enabled=false,epoch=0
 const stop=()=>{epoch++;player?.stop()}
 const row=node('div','motionRow'),toggle=node('button','')
 toggle.id='spPat';toggle.type='button';toggle.setAttribute('aria-label','Pat Pat в Silver Palace')
 row.append(node('span','','Pat Pat · Silver Palace'),toggle)
 el('density').parentElement.after(row)
 function set(on){
  enabled=on
  toggle.textContent=on?'Вкл.':'Выкл.'
  toggle.setAttribute('aria-pressed',String(on))
  art.style.cursor=on?'pointer':''
  art.title=on?'Нажми на голову персонажа':''
  if(!on)stop()
  else if(!player)loading??=import('../pat-player.js').then(m=>player=m).catch(()=>{loading=null;set(false);toggle.title='Модуль недоступен'})
 }
 toggle.onclick=()=>{
  set(!enabled)
  try{localStorage.setItem('ax-sp-pat',enabled?'1':'0')}catch{}
 }
 try{set(localStorage.getItem('ax-sp-pat')==='1')}catch{set(false)}
 art.onpointerdown=()=>{if(enabled)player?.prepare()}
 art.onclick=async e=>{
  if(!enabled)return
  const r=art.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  if(y>.55)return
  const request=++epoch
  if(!player)await loading
  if(enabled&&player&&request===epoch&&el('profile').open)player.play(box,box,{x,y})
 }
 el('profile').addEventListener('close',stop)
 return stop
}
