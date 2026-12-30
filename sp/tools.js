'use strict'
function levelBudget(id){
 const [a,b]=ranges(id)[0].map(i=>spRef.levels[parseInt(levels[i],10)-1])
 return b.map((v,i)=>v-a[i])
}
function experience(ids){
 const box=block('Опыт персонажей')
 let xp=0,money=0,books=0
 for(const id of ids){
  const [exp,fee]=levelBudget(id)
  xp+=exp;money+=fee;books+=Math.ceil(exp/10000)
 }
 box.append(node('h4','',fmt(xp)+' опыта'),node('p','spEffect','Плата за уровни · '+fmt(money)+' унций'))
 box.append(node('p','spHint','Если использовать только том III · '+fmt(books)+' шт. по 10 000 опыта. Округление для каждого героя отдельно.'))
 box.append(node('p','spHint','Плата за уровни указана отдельно от прорывов и склада. Считаем от начала текущего уровня.'))
 const a=node('a','spSource','Таблица опыта')
 a.href='https://silverpalace.life/ru/tools/level-calculator/';a.rel='noopener noreferrer';a.target='_blank';box.append(a)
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
 spRef.heroes[characters[0].id].stats.forEach(([n],i)=>level.add(new Option('Ур. '+n,i)))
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
 box.append(pullTransfer(i,rows,save))
 if(rows.length){
  const undo=node('button','chip','Отменить последнюю запись')
  undo.onclick=()=>save(rows.slice(0,-1))
  box.append(undo)
  for(const [n,r,t] of rows.slice().reverse())box.append(node('p','spHint','+'+n+' · '+({none:'Без 5★',other:'Другая 5★',hit:i<2?'Баннерная 5★':'5★'})[r]+(t?' · '+t:'')))
 }
 list.append(box)
}
// Silver Palace Lab exports newest first. Never concatenate overlapping logs.
function labRows(data,i){
 const key=['limited','motive','standard',null,'novice'][i]
 const pool=data?.pools?.[key]
 if(!key||!pool||pool.archivedTotal!==0||!Array.isArray(pool.entries)||!pool.entries.length||pool.entries.length>5000)throw Error()
 let since=0
 const rows=pool.entries.slice().reverse().map(e=>{
  const result=({batch:'none',featured:'hit',offbanner:'other'})[e.kind]
  if(!result||!Number.isInteger(e.count)||e.count<1||e.count>10)throw Error()
  since+=e.count
  if(result!=='none'&&(e.hitAtPity!==since||e.count!==1))throw Error()
  if(result==='hit')since=0
  if(since!==e.pityAfter)throw Error()
  return [e.count,result,'']
 })
 const state=tally(rows,i)
 if(state.total!==pool.total||state.since!==pool.pity||pool.featured!==rows.filter(r=>r[1]==='hit').length||pool.offbanner!==rows.filter(r=>r[1]==='other').length)throw Error()
 return rows
}
function pullTransfer(i,rows,save){
 const block=node('details','spTransfer'),title=node('summary','','Перенос истории')
 block.append(title)
 if(rows.length){
  const exportBtn=node('button','chip','Скачать JSON')
  exportBtn.onclick=()=>{
   const a=node('a','')
   a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'AlexTask.SP.1',pool:i,rows})],{type:'application/json'}))
   a.download='silver-palace-'+i+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  block.append(exportBtn)
 }
 const picker=node('input',''),preview=node('div','spHint')
 picker.type='file';picker.accept='.json';picker.setAttribute('aria-label','Файл истории круток')
 let ticket=0
 picker.onchange=async()=>{
  const id=++ticket,file=picker.files[0]
  preview.replaceChildren()
  if(!file)return
  try{
   if(file.size>2000000)throw Error()
   const data=JSON.parse(await file.text())
   if(ticket!==id)return
   const incoming=data.format==='AlexTask.SP.1'&&data.pool===i?data.rows:labRows(data,i)
   if(!Array.isArray(incoming)||!incoming.length||incoming.length>5000)throw Error()
   const state=tally(incoming,i)
   if(JSON.stringify(rows)===JSON.stringify(incoming)){preview.textContent='История уже совпадает.';return}
   const apply=node('button','chip on',rows.length?'Заменить историю этого баннера':'Импортировать')
   preview.append(node('p','',pools[i][0]+' · '+state.total+' круток. '+(rows.length?'Текущие записи будут заменены. Сначала скачай копию.':'')),apply)
   apply.onclick=()=>save(incoming)
  }catch{if(id===ticket)preview.textContent='Нужна полная история выбранного баннера без архива и пропусков. Ничего не изменено.'}
 }
 block.append(node('p','spHint','Загрузи JSON для выбранного баннера из AlexTask'+(i===3?'':' или Silver Palace Lab')+'. Файл обрабатывается на устройстве.'),picker,preview)
 return block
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
