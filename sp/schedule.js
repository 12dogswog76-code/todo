'use strict'
// Dates without a time refer to calendar days in UTC+8. No guessed countdown.
const events=[["Сгоревшие дотла","2026-12-14",null,"Основной сюжет",null,null,false],["Тайна воскрешения","2026-12-14",null,"Сюжет",null,null,false],["Где увядает любовь","2027-01-04",null,"Сюжет Красной Розы","red-rose",null,false],["Тайна спиритического сеанса","2027-01-25",null,"Сюжет",null,null,false],["Награды за вход","2026-12-14","2027-01-25","Крутки Judgement Shot ×10",null,null,false],["Ночь цветения","2027-01-25",null,"Событие",null,null,false],["Сбор звёздного света","2026-12-14","2027-01-25","Розыгрыш облика Silverium Pegasus: Nightstride и костюма Ashley: Night of Enchantment",null,null,false],["Приключения Анипопа между страниц","2027-01-30",null,"Событие",null,null,false],["Боевой пропуск","2026-12-14","2027-02-17","Бесплатно · Simulation Shot ×5. Платная ветка дополнительно даёт кристаллы реактора ×680, Judgement Shot ×5, Simulation Shot ×2, Mysteries of the Truthfinder ×1. Vision of Truth добавляет 10 уровней, кристаллы ×600 и косметику.",null,null,false],["Twitch Drops","2026-12-14T11:00","2027-01-04T12:00","15 мин — унции ×25 000 · 30 мин — книга опыта III ×5 · 60 мин — материал прокачки ×5 · 90 мин — серебряный предмет ×10 · 120 мин — кристалл реактора ×50",null,null,false],["Путеводитель по коротким поездкам","2026-12-31","2027-01-14","Событие",null,null,false],["Ежедневные закупки","2027-01-17",null,"Событие",null,null,false],["Ежедневные закупки","2027-02-10",null,"Событие",null,null,false],["Мозговой штурм · фаза 1","2026-12-14","2027-01-11","Режим",null,null,false],["Мозговой штурм · фаза 2","2027-01-11","2027-01-25","Режим",null,null,false],["Очищение сознания","2027-01-25","2027-02-08","Режим",null,null,false],["Приливный эффект","2027-02-08",null,"Режим",null,null,false],["Две недели дедукции","2026-12-14",null,"Синтия II 5★ · мотив «Тайна грёз» 5★ на 14-й день · Silverium Pegasus: Zephyr · Judgement Shot ×10 · Simulation Shot ×20",null,null,true],["История роста","2026-12-14",null,"За уровни репутации · кристалл реактора ×1 200 · Simulation Shot ×50",null,null,true],["Путеводитель странника","2026-12-14",null,"Постоянно",null,null,true],["Отель Гильберта","2026-12-14",null,"Постоянно",null,null,true],["Лента Мёбиуса","2027-01-25",null,"Постоянно",null,null,true]];
const banners=[["Золушка · Мстительный муравей", "2026-12-14T11:00", "2027-01-04T11:59", "Персонаж · The Ant's Revenge · гарант 100. Повышенный шанс Бентама, Аргоса и Фирто.", "cinderella"], ["Красная Роза", "2027-01-04T12:00", "2027-01-24T23:59", "Персонаж · The Rose Upon the Rood of Blood · гарант 100", "red-rose"], ["Bunsen", "2027-01-25", null, "Персонаж · Twilight Morningstar · версия 1.1, окончание не подтверждено", null], ["Тайна горящего камня", "2026-12-14T11:00", "2027-01-04T11:59", "Мотив · Her Heart, the Flames Within · гарант 80", "cinderella"], ["Тайна бойни", "2027-01-04T12:00", "2027-01-24T23:59", "Мотив · Wars of the Roses · гарант 80", "red-rose"], ["Bunsen", "2027-01-25", null, "Мотив · Neither Longing nor Belonging · версия 1.1, окончание не подтверждено", null], ["Баннер новичка", "2026-12-14", null, "Персонаж 5★ за первые 50 круток.", null, null, true]];
function dayLabel(raw){
 const [date,time]=raw.split('T')
 return date.split('-').reverse().join('.')+(time?' '+time:'')
}
function phase(row,now=Date.now()){
 const [,start,end,,,,permanent]=row
 const today=new Date(now+8*3600000).toISOString().slice(0,10)
 if(end&&(end.includes('T')?now>=Date.parse(end+':00+08:00')+60000:today>end))return 'Завершено'
 if(start.includes('T')?now<Date.parse(start+':00+08:00'):today<start)return 'Скоро'
 if(permanent)return 'Постоянно'
 if(!end)return 'Дата начала'
 if(start===today||end===today)return 'День смены'
 return 'Идёт'
}
function reference(path,text){
 const a=node('a','spSource',text)
 a.href='https://www.silverpalacebuild.com/'+path
 a.target='_blank';a.rel='noopener noreferrer'
 return a
}
const eventColors={'Эндгейм':'#f99983','События':'#91affe','Мини-игры':'#7bc6fc','Пропуск':'#cc9df9','Вход':'#65dcb0','Коллаборации':'#f5a1c7','Испытания':'#ff8976','Внешнее':'#a5a8b8','Сюжет':'#bbd2e0'}
function kind([title,,,desc]){
 if(title==='Twitch Drops')return 'Внешнее'
 if(/пропуск/i.test(title))return 'Пропуск'
 if(/вход/i.test(title+desc))return 'Вход'
 if(/Анипоп/.test(title))return 'Мини-игры'
 if(/коллаборац/i.test(title+desc))return 'Коллаборации'
 if(/сюжет/i.test(desc))return 'Сюжет'
 if(/Режим/.test(desc))return 'Эндгейм'
 if(/испытан/i.test(desc+title))return 'Испытания'
 return 'События'
}
let eventGroup='В игре',eventTab='Сейчас',chosenEvent=null
function eventStatus(row){
 const state=phase(row)
 if(state==='Дата начала')return 'Без срока'
 return state==='Скоро'||state==='Завершено'?state:'Сейчас'
}
function calendarFilters(list,rows){
 const categories=node('div','names wide'),tabs=node('div','names wide')
 const selected=rows.filter(r=>eventGroup==='В игре'?kind(r)!=='Внешнее':kind(r)===eventGroup)
 const choices=['Сейчас','Скоро','Завершено','Без срока']
 if(!selected.some(r=>eventStatus(r)===eventTab)&&!chosenEvent)eventTab=choices.find(t=>selected.some(r=>eventStatus(r)===t))||'Сейчас'
 function chip(parent,label,active,action){
  const btn=node('button','chip'+(active?' on':''),label)
  btn.setAttribute('aria-pressed',active);btn.onclick=()=>{chosenEvent=null;action();render()}
  parent.append(btn)
 }
 for(const group of ['В игре',...new Set(rows.map(kind))])chip(categories,group,eventGroup===group,()=>{eventGroup=group;eventTab='Сейчас'})
 for(const tab of choices){
  const n=selected.filter(r=>eventStatus(r)===tab).length
  chip(tabs,tab+' · '+n,eventTab===tab,()=>eventTab=tab)
  tabs.lastChild.disabled=!n
 }
 list.append(categories,roadmap(selected),tabs)
 return selected.filter(r=>eventStatus(r)===eventTab)
}
function roadmap(rows){
 const day=86400000,now=Date.now()/day+8/24
 const start=Math.floor(now)-(new Date(now*day).getUTCDay()+6)%7
 const stamp=s=>Date.parse(s+(s.includes('T')?':00':'T00:00:00')+'Z')/day
 const fmtDay=n=>new Date(n*day).toLocaleDateString('ru',{day:'numeric',month:'short',timeZone:'UTC'})
 const box=node('section','wide'),track=node('div',''),grid=node('div','roadGrid'),head=node('div','roadHead')
 box.id='axRoad';track.id='axTrack'
 for(let i=start;i<start+49;i+=7)head.append(node('span','',fmtDay(i)+' — '+fmtDay(i+6)))
 grid.append(head)
 let drag,moved=false
 track.onpointerdown=e=>{moved=false;if(e.pointerType==='mouse'&&!e.button)drag=[e.clientX,track.scrollLeft]}
 track.onpointermove=e=>{if(drag&&Math.abs(e.clientX-drag[0])>4){track.setPointerCapture(e.pointerId);moved=true;track.scrollLeft=drag[1]+drag[0]-e.clientX}}
 track.onpointerup=track.onpointercancel=()=>drag=null
 for(const row of rows){
  const [name,from,to]=row,a=Math.max(0,stamp(from)-start)
  const b=Math.min(49,to?stamp(to)-start+(to.includes('T')?1/1440:1):row[6]?49:stamp(from)-start+1)
  if(a>=b)continue
  const line=node('div','roadRow'),lane=node('div',''),today=node('i',''),bar=node('button','')
  today.style.left=(now-start)*24+'px'
  bar.title=name+' · '+dayLabel(from)+(to?' — '+dayLabel(to):'')
  bar.append(node('span','',name))
  bar.style.setProperty('--h',eventColors[kind(row)])
  bar.style.left=a*24+'px';bar.style.width=Math.max(3,(b-a)*24)+'px'
  bar.setAttribute('aria-pressed',chosenEvent===row)
  bar.onclick=e=>{
   if(moved&&e.detail)return
   const x=track.scrollLeft,y=track.scrollTop
   chosenEvent=row;eventTab=eventStatus(row);render()
   el('axTrack').scrollLeft=x;el('axTrack').scrollTop=y
   document.querySelector('.schedule.picked')?.scrollIntoView({block:'center',behavior:'smooth'})
  }
  lane.append(today,bar);line.append(lane);grid.append(line)
 }
 const title=node('header','','Календарь на 7 недель · '+(grid.children.length-1))
 title.append(node('small','','Потяни влево, чтобы увидеть следующие недели'))
 track.append(grid);box.append(title,track)
 return box
}
function drawSchedule(q,list){
 const banner=section==='banner'
 let rows=(banner?banners:events).filter(([name,,,desc,id])=>(name+' '+desc+' '+(roster.get(id)?.name||'')).toLowerCase().includes(q)).sort((a,b)=>a[1].localeCompare(b[1]))
 const note=node('div','spNote','UTC+8 · Для событий без даты окончания отмечен только старт. ')
 note.append(reference(banner?'banners':'events','Календарь источника'))
 list.append(note)
 if(!rows.length){list.append(node('p','spNote','По запросу ничего не найдено'));return}
 if(!banner)rows=calendarFilters(list,rows)
 for(const group of banner?['Сейчас','Скоро','Дата начала','Постоянно','Завершено']:Object.keys(eventColors)){
  const current=rows.filter(row=>group===(banner?({'Идёт':'Сейчас','День смены':'Сейчас'}[phase(row)]||phase(row)):kind(row)))
  if(!current.length)continue
  list.append(node('h3','wide',group))
  for(const row of current){
   const [name,start,end,desc,id]=row
   const box=block(name)
   box.classList.add('schedule')
   if(!banner&&chosenEvent===row)box.classList.add('picked')
   box.style.setProperty('--tone',eventColors[group]||'var(--acc)')
   const date=node('div','dates',dayLabel(start)+(end?' — '+dayLabel(end):row[6]?'':' · окончание не указано'))
   const time=group==='Скоро'?start:end
   if(banner){
    const type=desc.startsWith('Мотив')?'Мотив':'Персонаж'
    const version=({'2026-12-14':'1.0 · Фаза 1','2027-01-04':'1.0 · Фаза 2','2027-01-25':'1.1'}[start.slice(0,10)])
    const days=time?Math.ceil((Date.parse(time+(time.includes('T')?':00':'T00:00:00')+'+08:00')-Date.now())/86400000):0
    box.prepend(node('small','state',[type,!row[6]&&version,days>0&&(group==='Скоро'?'До старта ':'Осталось ')+days+' дн.'].filter(Boolean).join(' · ')))
    if(id&&type==='Персонаж'){
     const art=face(roster.get(id));art.classList.add('bannerArt')
     box.classList.add('heroBanner');box.prepend(art)
    }
    if(type==='Мотив'&&id){
     const item=builds[id].motives.find(([key])=>spRef.gear[key].ru===name)
     if(item)box.append(gearLine(item))
    }
   }else{
    box.prepend(node('small','state',phase(row)))
    const picture={'Twitch Drops':'twitch','Награды за вход':'event-login','Две недели дедукции':'event-deduction','История роста':'event-growth'}[name]
    if(picture)box.prepend(asset(picture,name))
    if(name==='Две недели дедукции')box.append(face(roster.get('cynthia-ii')))
   }
   box.append(date,node('p','',desc));list.append(box)
  }
 }
}
function drawCodes(q,list){
 const note=node('div','spNote','Проверка источника от '+promo.asOf+'. Сроки действия не указаны. В игре открой настройки → аккаунт → Redemption Code. ')
 note.append(reference('codes','Проверить список'))
 list.append(note)
 for(const [code,rewards] of Object.entries(promo.codes)){
  if(!code.toLowerCase().includes(q))continue
  const box=block(code)
  box.classList.add('coupon')
  for(const [item,count] of rewards){
   const line=node('p','')
   const file={'Унции':'mat-ounce','Наука обо всём, том III':'book','Золотая закладка симуляции':'ticket'}[item]
   if(file)line.append(asset(file))
   line.append(node('span','',item))
   line.append(node('b','',count.toLocaleString('ru-RU')))
   box.append(line)
  }
  const btn=node('button','chip on','Скопировать')
  btn.onclick=async()=>{
   try{await navigator.clipboard.writeText(code);btn.textContent='Скопировано'}
   catch{const range=document.createRange();range.selectNodeContents(box.querySelector('h3'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);btn.textContent='Код выделен'}
  }
  const done=node('button','chip','')
  function refresh(){
   const used=marked.has(code)
   done.textContent=used?'Использован':'Отметить'
   done.setAttribute('aria-pressed',used)
   box.classList.toggle('used',used)
  }
  done.onclick=()=>{toggleSet(marked,code,'codes');refresh()}
  refresh()
  const actions=node('div','names')
  actions.append(btn,done);box.append(actions);list.append(box)
 }
 if(list.children.length===1)list.append(node('p','spNote','Такого кода нет в списке'))
}
