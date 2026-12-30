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
function drawSchedule(q,list){
 const isBanner=section==='banner'
 const rows=isBanner?banners:events
 const note=node('div','spNote','Время сервера UTC+8. Если часы не указаны, в день смены сверь расписание в игре. ')
 note.append(reference(isBanner?'banners':'events','Календарь источника'))
 list.append(note)
 for(const state of ['Идёт','День смены','Скоро','Дата начала','Постоянно','Завершено']){
  for(const row of rows){
   const [name,start,end,desc,id]=row
   if(phase(row)!==state||!(name+' '+desc+' '+(roster.get(id)?.name||'')).toLowerCase().includes(q))continue
   const box=block(name)
   box.classList.add('schedule')
   const date=node('div','dates',dayLabel(start)+(end?' — '+dayLabel(end):row[6]?'':' · окончание не указано'))
   box.prepend(node('small','state',state))
   box.append(date,node('p','',desc))
   if(id)box.append(face(roster.get(id)))
   list.append(box)
  }
 }
 if(list.children.length===1)list.append(node('p','spNote','По запросу ничего не найдено'))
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
   const line=node('p','',item)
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
