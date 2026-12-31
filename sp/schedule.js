'use strict'
// Dates without a time refer to calendar days in UTC+8. No guessed countdown.
const events=[["Сгоревшие дотла", "2026-12-14", null, "Основной сюжет", null, null, false], ["Тайна воскрешения", "2026-12-14", null, "Сюжет", null, null, false], ["Где увядает любовь", "2027-01-04", null, "Сюжет Красной Розы", "red-rose", null, false], ["Тайна спиритического сеанса", "2027-01-25", null, "Сюжет", null, null, false], ["Награды за вход", "2026-12-14", "2027-01-25", "Крутки Judgement Shot ×10", null, null, false], ["Ночь цветения", "2027-01-25", null, "Событие", null, null, false], ["Сбор звёздного света", "2026-12-14", "2027-01-25", "Розыгрыш костюма и облика транспорта", null, null, false], ["Приключения Анипопа между страниц", "2027-01-30", null, "Событие", null, null, false], ["Боевой пропуск", "2026-12-14", "2027-02-17", "Боевой пропуск", null, null, false], ["Twitch Drops", "2026-12-14T11:00", "2027-01-04T12:00", "15 мин — унции ×25 000 · 30 мин — книга опыта III ×5 · 60 мин — материал прокачки ×5 · 90 мин — серебряный предмет ×10 · 120 мин — кристалл реактора ×50", null, null, false], ["Путеводитель по коротким поездкам", "2026-12-31", null, "Событие", null, null, false], ["Ежедневные закупки", "2027-01-17", null, "Событие", null, null, false], ["Ежедневные закупки", "2027-02-10", null, "Событие", null, null, false], ["Мозговой штурм · фаза 1", "2026-12-14", "2027-01-11", "Режим", null, null, false], ["Мозговой штурм · фаза 2", "2027-01-11", "2027-01-25", "Режим", null, null, false], ["Очищение сознания", "2027-01-25", "2027-02-08", "Режим", null, null, false], ["Приливный эффект", "2027-02-08", null, "Режим", null, null, false], ["Две недели дедукции", "2026-12-14", null, "За входы можно получить Синтию II", null, null, true], ["История роста", "2026-12-14", null, "Постоянно", null, null, true], ["Путеводитель странника", "2026-12-14", null, "Постоянно", null, null, true], ["Отель Гильберта", "2026-12-14", null, "Постоянно", null, null, true], ["Лента Мёбиуса", "2027-01-25", null, "Постоянно", null, null, true]];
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
const eventColors={'Эндгейм':'#ffa951','События':'#73caff','Мини-игры':'#f1cb65','Пропуск':'#bb93ff','Вход':'#55e4af','Коллаборации':'#ff9fc6','Испытания':'#ff8976','Внешнее':'#90a4ff','Сюжет':'#bbd2e0'}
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
function roadmap(rows){
 const box=block('Календарь событий'),date=s=>Date.parse(s.slice(0,10))/86400000
 const a=Math.min(...rows.map(r=>date(r[1]))),b=Math.max(...rows.map(r=>date(r[2]||r[1])))+1
 box.classList.add('wide')
 for(const row of rows){
  const [name,start,end]=row,bar=node('div','road'),track=node('div','trackTime'),fill=node('i','')
  bar.append(node('span','',name),track,node('small','',dayLabel(start).slice(0,5)+(end?' – '+dayLabel(end).slice(0,5):'')))
  fill.style.background=eventColors[kind(row)]
  fill.style.left=100*(date(start)-a)/(b-a)+'%'
  fill.style.width=100*(date(end||start)+1-date(start))/(b-a)+'%'
  track.append(fill);box.append(bar)
 }
 return box
}
function drawSchedule(q,list){
 const banner=section==='banner'
 const rows=(banner?banners:events).filter(([name,,,desc,id])=>(name+' '+desc+' '+(roster.get(id)?.name||'')).toLowerCase().includes(q)).sort((a,b)=>a[1].localeCompare(b[1]))
 const note=node('div','spNote','UTC+8 · Для событий без даты окончания отмечен только старт. ')
 note.append(reference(banner?'banners':'events','Календарь источника'))
 list.append(note)
 if(!rows.length){list.append(node('p','spNote','По запросу ничего не найдено'));return}
 if(!banner)list.append(roadmap(rows))
 for(const group of banner?['Сейчас','Скоро','Дата начала','Постоянно','Завершено']:Object.keys(eventColors)){
  const current=rows.filter(row=>group===(banner?({'Идёт':'Сейчас','День смены':'Сейчас'}[phase(row)]||phase(row)):kind(row)))
  if(!current.length)continue
  list.append(node('h3','wide',group))
  for(const row of current){
   const [name,start,end,desc,id]=row
   const box=block(name)
   box.classList.add('schedule')
   box.style.setProperty('--tone',eventColors[group]||'var(--acc)')
   const date=node('div','dates',dayLabel(start)+(end?' — '+dayLabel(end):row[6]?'':' · окончание не указано'))
   const time=group==='Скоро'?start:end
   if(banner){
    const type=desc.startsWith('Мотив')?'Мотив':'Персонаж'
    const version=({'2026-12-14':'1.0 · Фаза 1','2027-01-04':'1.0 · Фаза 2','2027-01-25':'1.1'}[start.slice(0,10)])
    const days=time?Math.ceil((Date.parse(time+(time.includes('T')?':00':'T00:00:00')+'+08:00')-Date.now())/86400000):0
    box.prepend(node('small','state',[type,!row[6]&&version,days>0&&(group==='Скоро'?'До старта ':'Осталось ')+days+' дн.'].filter(Boolean).join(' · ')))
    if(id&&type==='Персонаж')box.prepend(face(roster.get(id)))
    if(type==='Мотив'&&id){
     const item=builds[id].motives.find(([key])=>spRef.gear[key].ru===name)
     if(item)box.append(gearLine(item))
    }
   }else{
    box.prepend(node('small','state',phase(row)))
    if(name==='Twitch Drops')box.prepend(asset('twitch',name))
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
   line.append(file?asset(file,item):item)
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
