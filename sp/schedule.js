'use strict'
// Dates without a time refer to calendar days in UTC+8. No guessed countdown.
const events=[
 ['Twitch Drops','2026-12-14T11:00','2027-01-04T12:00','Награды за просмотр трансляций. За 15 минут дают 25 000 унций, за 120 минут можно получить до 50 кристаллов.'],
 ['Opening Sign In','2026-12-14','2027-01-24','Награды за вход в версии 1.0. Всего 10 круток Judgement Shot.'],
 ['Starlight Gleaning','2026-12-14','2027-01-25T05:59','Розыгрыш костюма и облика транспорта. Первая попытка бесплатная, следующие платные.'],
 ["Truthfinder's Warrant",'2026-12-14','2027-02-17','Боевой пропуск версии 1.0.'],
 ['Handbook to Short Jaunts','2026-12-31',null,'Временное событие первой половины версии 1.0.'],
 ['Where Love Withers','2027-01-04',null,'Сюжетное задание Красной Розы.','red-rose'],
 ['Brainstorm · вторая фаза','2027-01-11','2027-01-25','Смена фазы постоянного режима Brainstorm.'],
 ['Daily Procurement','2027-01-17',null,'Первая серия ежедневных закупок.'],
 ['A Night in Full Bloom','2027-01-25',null,'Событие версии 1.1.'],
 ['Daily Procurement · повтор','2027-02-10',null,'Вторая серия ежедневных закупок.'],
 ['Fortnight of Deduction','2026-12-14',null,'За входы в течение 14 дней можно получить Синтию II и другие награды.',null,true]
]
const banners=[
 ['Золушка','2026-12-14','2027-01-04T11:59','Баннер персонажа. Повышенный шанс Бентама, Аргоса и Фирто. Гарант 5★ за 100 круток.','cinderella'],
 ['The Burning Stone Mystery','2026-12-14','2027-01-04T11:59','Сигнатурный мотив Золушки. Гарант за 80 круток.','cinderella'],
 ['Красная Роза','2027-01-04','2027-01-24','Баннер персонажа. Гарант 5★ за 100 круток.','red-rose'],
 ['The Bloodbath Mystery','2027-01-04','2027-01-24','Сигнатурный мотив Красной Розы. Гарант за 80 круток.','red-rose'],
 ['Баннер новичка','2026-12-14',null,'Персонаж 5★ за первые 50 круток. Доступен для новых аккаунтов.',null,true]
]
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
