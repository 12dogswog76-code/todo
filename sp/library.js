'use strict'
const pages=[['','Персонажи'],['events','События'],['banner','Баннеры'],['codes','Коды'],['end','Тир-лист'],['pull','Крутки'],['todo','Кого качать'],['mats','Что фармить'],['gear','Экипировка'],['squad','Отряды'],['cmp','Сравнение'],['map','Карта']]
const categories={motives:'Мотивы',implements:'Комплекты',epiphany:'Озарения'}
const labels={'ATK':'Сила атаки','Break Exploit':'Эффект пробития','CRIT DMG':'Крит. урон','CRIT Rate':'Шанс крита','DEF':'Защита','HP':'Здоровье','Healing Bonus':'Бонус лечения','Resonance CRIT':'Крит. шанс резонанса','Resonance CRIT Multiplier':'Множитель крита резонанса','Stun Buildup Bonus':'Накопление оглушения','Ultimate Charge Efficiency':'Заряд ультимейта','Basic Attack':'Базовая атака','Passive':'Пассивный навык','Skill':'Навык','Tactical Assault':'Тактический штурм','Ultimate':'Ультимейт'}
const roster=new Map(characters.map(c=>[c.id,c]))
let section='',category='motives'
function switchPage(id){
  section=id
  el('search').hidden=!id||['pull','cmp','map'].includes(id)
  el('search').value=''
  el('search').placeholder=({mats:'Материал или персонаж',gear:'Предмет или персонаж',events:'Найти событие',banner:'Найти баннер',codes:'Найти код'})[id]||'Найти персонажа'
  el('search').setAttribute('aria-label',el('search').placeholder)
  window.axGameBar(pages,id,switchPage)
  render()
  scrollTo(0,0)
}
function face(c){
  const button=node('button','member')
  const pic=node('img','')
  pic.src='art/'+c.id+'.webp'
  pic.alt=''
  button.append(pic,node('span','',c.ru))
  button.onclick=()=>openProfile(c)
  return button
}
const duties={'Resonance Striker':'Урон резонанса','Skill Striker':'Урон навыков','Resonance Breaker':'Пробитие резонансом','Skill Breaker':'Пробитие навыками','Universal Support':'Поддержка','Resonance Support':'Усиление резонанса','Skill Support':'Усиление навыков','Sustain Healer':'Лечение'}
function team(slots){
  const wrap=node('div','spParty'),box=node('div','team'),hint=node('p','spHint')
  const ids=slots.map(s=>s[0])
  const swaps=fold('Замены по позициям')
  const controls=[]
  slots.forEach(([id,role,alts],i)=>{
    if(!alts.length)return
    const row=node('label','spSwap',duties[role])
    const select=node('select','')
    select.setAttribute('aria-label','Замена · '+roster.get(id).ru)
    for(const key of new Set([id,...alts]))select.add(new Option(roster.get(key).ru,key))
    select.onchange=()=>{
      if(!ids.includes(select.value))ids[i]=select.value
      refresh()
    }
    controls.push([select,i])
    row.append(select)
    swaps.append(row)
  })
  function refresh(){
    box.replaceChildren()
    const lines=[]
    slots.forEach(([,role],i)=>{
      const c=roster.get(ids[i]),btn=face(c)
      btn.append(node('small','',duties[role]))
      box.append(btn)
      if(role.endsWith('Striker'))lines.push(c.ru+' наносит основной урон '+(role.startsWith('Skill')?'навыками':'резонансом'))
      if(role.endsWith('Breaker'))lines.push(c.ru+' отвечает за пробитие')
      if(role.endsWith('Healer'))lines.push(c.ru+' лечит отряд')
      if(role.endsWith('Support'))lines.push(c.ru+' '+({'Skill Support':'усиливает навыки','Resonance Support':'усиливает резонанс','Universal Support':'поддерживает отряд'})[role])
    })
    hint.textContent=lines.join('. ')+'.'
    for(const [select,i] of controls){
      select.value=ids[i]
      for(const opt of select.options)opt.disabled=opt.value!==ids[i]&&ids.includes(opt.value)
    }
  }
  refresh()
  wrap.append(box,hint)
  if(controls.length){
    const reset=node('button','chip','Вернуть состав')
    reset.onclick=()=>{slots.forEach(([id],i)=>ids[i]=id);refresh()}
    swaps.append(node('p','spHint','Варианты для отдельных позиций. Совместимость нескольких замен не проверена.'),reset)
    wrap.append(swaps)
  }
  return wrap
}
function gearLine([name,file],index){
  const data=spRef.gear[name],details=node('details','spGear')
  const row=node('summary','gearLine')
  const pic=node('img','')
  pic.src='items/'+file
  pic.alt=''
  row.append(pic,node('b','',data.ru))
  if(index!=null)row.append(node('small','',typeof index==='string'?index:index===0?'Основной вариант':'Замена '+index))
  row.title=name
  details.append(row)
  const effect=node('p','spEffect')
  if(data.role){
    const controls=node('div','spRanks')
    const buttons=node('div','spRankButtons')
    buttons.setAttribute('role','group')
    buttons.setAttribute('aria-label','Ранг · '+data.ru)
    const copies=node('span','spHint')
    controls.append(node('b','','Ранг'),buttons,copies)
    const pick=i=>{
      for(const [j,button] of [...buttons.children].entries()){
        button.setAttribute('aria-pressed',j===i)
      }
      copies.textContent=(i+1)+(i===0?' копия':i===4?' копий':' копии')
      let k=0
      effect.textContent=data.effect.replaceAll('@',()=>data.values[i][k++].replace('.',','))
    }
    data.values.forEach((v,i)=>{
      const b=node('button','',i+1)
      b.type='button'
      b.onclick=()=>pick(i)
      buttons.append(b)
    })
    pick(0)
    const stats=node('div','spWeaponStats')
    for(const [label,start,end] of [['Атака',data.atk1,data.atk],['Здоровье',data.hp1,data.hp]]){
      const stat=node('span','')
      stat.append(node('small','',label),node('b','',fmt(start)+' → '+fmt(end)))
      stats.append(stat)
    }
    effect.setAttribute('aria-live','polite')
    details.append(node('p','spHint',data.stars+'★ · Ур. 1 → 80'),stats,node('p','spRole','Эффект только для роли «'+roles[data.role]+'»'),controls)
  }else{
    effect.textContent=data.effect
    const text=data.main?'Озарение · '+data.main:'Бонус за четыре предмета'
    details.append(node('p','spHint',text))
  }
  details.append(effect,reference(data.url,'Silver Palace Build ↗'))
  return details
}
function block(title){
  const box=node('section','spBlock')
  box.append(node('h3','',title))
  return box
}
function prydwenBuild(c){
  const rec=spRef.prydwen[c.id]
  if(!rec)return node('p','spHint','Prydwen пока не опубликовал сборку для этого персонажа.')
  const changed=Object.keys(categories).filter((k,i)=>builds[c.id][k][0][0]!==rec.items[i])
  const description=changed.length?'Отличия · '+changed.map(k=>({motives:'мотив',implements:'комплект',epiphany:'озарение'}[k])).join(', '):'Экипировка совпадает'
  const box=fold('Prydwen · '+description)
  box.classList.add('spPryd')
  for(const [i,k] of Object.keys(categories).entries()){
    const item=Object.values(builds).flatMap(b=>b[k]).find(x=>x[0]===rec.items[i])
    box.append(gearLine(item,changed.includes(k)?'Другой вариант':categories[k]))
  }
  for(const [key,value] of [['Катализаторы',rec.catalyst],['Характеристики',rec.stats],['Навыки',rec.skills]]){
    const text=node('p','spEffect',value)
    if(key==='Катализаторы')text.title=rec.original
    box.append(node('b','spPrydTitle',key),text)
  }
  if(rec.team.length){
    const group=node('div','spPrydTeam')
    group.append(...rec.team.map(id=>face(roster.get(id))))
    box.append(node('b','spPrydTitle','Отряд'),group)
  }else box.append(node('p','spHint','Prydwen пока не указал отряд.'))
  return box
}
function drawGuide(c){
  const data=builds[c.id],body=el('guideBody')
  body.replaceChildren()
  const top=block('Сборка · Silver Palace Build')
  for(const k in categories){
    top.append(gearLine(data[k][0],categories[k]))
  }
  let costs=drawCosts(c)
  const controls=editor(c,()=>{
    const next=drawCosts(c)
    next.classList.add('upg')
    next.open=costs.open
    costs.replaceWith(next)
    costs=next
  })
  const [stats,skills,copies]=kitPanels(c)
  const overview=[top,prydwenBuild(c)]
  const gear=[]
  const tabs=el('spTabs')
  tabs.replaceChildren()
  function panel(label,content){
    const button=node('button','htab',label)
    const page=node('div','spPage')
    for(const box of content)box.classList.add(box.tagName==='DETAILS'?'upg':'sect')
    page.append(...content)
    page.hidden=true
    button.onclick=()=>{
      for(const child of body.children)child.hidden=child!==page
      for(const b of tabs.children){
        b.classList.toggle('on',b===button)
        b.setAttribute('aria-pressed',b===button)
      }
      body.scrollTop=0
      if(button.offsetLeft<tabs.scrollLeft||button.offsetLeft+button.offsetWidth>tabs.scrollLeft+tabs.clientWidth)tabs.scrollLeft=button.offsetLeft
    }
    tabs.append(button)
    body.append(page)
  }
  for(const [key,title] of [['stats','Приоритет характеристик'],['skills','Порядок прокачки']]){
    const box=block(title), list=node('ol','priority')
    for(const entry of data[key]){
      const li=node('li','',labels[entry]||entry)
      li.title=labels[entry]||entry
      list.append(li)
    }
    box.append(list)
    overview.push(box)
  }
  const teams=block('Отряды')
  teams.append(...spRef.heroes[c.id].teams.map(team))
  for(const k in categories){
    const box=node('details','spBlock')
    box.append(node('summary','',categories[k]+' · '+data[k].length))
    box.append(...data[k].map(gearLine))
    gear.push(box)
  }
  stats.open=controls.open=skills.open=gear[0].open=true
  panel('Сборка',overview)
  panel('Прокачка',[controls,costs,stats])
  panel('Навыки',[skills,copies])
  panel('Экипировка',gear)
  panel('Отряды',[teams])
  tabs.firstChild.click()
  tabs.scrollLeft=0
}
function drawLibrary(q){
  const title=node('div','ztitle')
  title.append(node('h2','',pages.find(([id])=>id===section)[1]))
  el('filters').append(title)
  const list=el('library')
  list.dataset.view=section
  if(section==='banner'||section==='events')return drawSchedule(q,list)
  if(section==='pull')return pullHistory(list)
  if(section==='todo')return priorityList(list,q)
  if(section==='cmp')return comparison(list)
  if(section==='map')return mapView(list)
  if(section==='mats')return drawFarm(q,list)
  if(section==='codes')return drawCodes(q,list)
  const matches=c=>(c.name+' '+c.ru).toLowerCase().includes(q)
  if(section==='gear'){
    for(const k in categories){
      const b=node('button','chip'+(k===category?' on':''),categories[k])
      b.setAttribute('aria-pressed',k===category)
      b.onclick=()=>{category=k;render()}
      el('filters').append(b)
    }
    const items=new Map()
    for(const c of characters)for(const item of builds[c.id][category]){
      if(!matches(c)&&!(item[0]+' '+spRef.gear[item[0]].ru+' '+spRef.gear[item[0]].effect).toLowerCase().includes(q))continue
      if(!items.has(item[0]))items.set(item[0],{item,users:[]})
      items.get(item[0]).users.push(c)
    }
    for(const {item,users} of items.values()){
      const box=node('section','spBlock')
      box.append(gearLine(item))
      const names=node('div','names')
      for(const c of users){
        const b=node('button','chip',c.ru)
        b.onclick=()=>openProfile(c)
        names.append(b)
      }
      box.append(names)
      list.append(box)
    }
  }else if(section==='squad'){
    const seen=new Set()
    for(const data of Object.values(spRef.heroes))for(const slots of data.teams){
      const ids=slots.map(s=>s[0])
      const id=[...ids].sort().join(',')
      if(seen.has(id)||!ids.some(i=>matches(roster.get(i))))continue
      seen.add(id)
      const box=node('section','spBlock')
      box.append(team(slots))
      list.append(box)
    }
  }else{
    for(const tier of ['SS','S','A','B','C']){
      const rows=characters.filter(c=>c.tier===tier&&matches(c))
      if(!rows.length)continue
      const box=block(tier), row=node('div','tierRow')
      row.append(...rows.map(face))
      box.append(row)
      list.append(box)
    }
  }

  el('emptyMsg').hidden=!!list.children.length
}
