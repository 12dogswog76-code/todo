'use strict'
const pages=[['','Персонажи'],['events','События'],['banner','Баннеры'],['codes','Коды'],['end','Тир-лист'],['mats','Что фармить'],['gear','Экипировка'],['squad','Отряды']]
const categories={motives:'Мотивы',implements:'Комплекты',epiphany:'Озарения'}
const labels={'ATK':'Сила атаки','Break Exploit':'Эффект пробития','CRIT DMG':'Крит. урон','CRIT Rate':'Шанс крита','DEF':'Защита','HP':'Здоровье','Healing Bonus':'Бонус лечения','Resonance CRIT':'Крит. шанс резонанса','Resonance CRIT Multiplier':'Множитель крита резонанса','Stun Buildup Bonus':'Накопление оглушения','Ultimate Charge Efficiency':'Заряд ультимейта','Basic Attack':'Базовая атака','Passive':'Пассивный навык','Skill':'Навык','Tactical Assault':'Тактический штурм','Ultimate':'Ультимейт'}
const roster=new Map(characters.map(c=>[c.id,c]))
let section='',category='motives'
function switchPage(id){
  section=id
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
function team(ids){
  const box=node('div','team')
  box.append(...ids.map(id=>face(roster.get(id))))
  return box
}
function gearLine([name,file],index){
  const row=node('div','gearLine')
  const pic=node('img','')
  pic.src='items/'+file
  pic.alt=''
  row.append(pic,node('b','',name))
  if(index!=null)row.append(node('small','',index===0?'Основной вариант':'Замена '+index))
  return row
}
function block(title){
  const box=node('section','spBlock')
  box.append(node('h3','',title))
  return box
}
function drawGuide(c){
  const data=builds[c.id],body=el('guideBody')
  body.replaceChildren()
  const top=block('Рекомендуемая сборка')
  for(const k in categories){
    const row=gearLine(data[k][0])
    row.append(node('small','',categories[k]))
    top.append(row)
  }
  body.append(top)
  for(const [key,title] of [['stats','Приоритет характеристик'],['skills','Порядок прокачки']]){
    const box=block(title), list=node('ol','priority')
    for(const entry of data[key]){
      const li=node('li','',labels[entry]||entry)
      li.title=entry
      list.append(li)
    }
    box.append(list)
    body.append(box)
  }
  const teams=block('Отряды')
  teams.append(...data.teams.map(team))
  body.append(drawCosts(c),teams)
  for(const k in categories){
    if(data[k].length<2)continue
    const box=node('details','spBlock')
    box.append(node('summary','',categories[k]+' · '+data[k].length))
    box.append(...data[k].map(gearLine))
    body.append(box)
  }
}
function drawLibrary(q){
  const title=node('div','ztitle')
  title.append(node('h2','',pages.find(([id])=>id===section)[1]))
  el('filters').append(title)
  const list=el('library')
  list.dataset.view=section
  if(section==='banner'||section==='events')return drawSchedule(q,list)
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
      if(!matches(c)&&!item[0].toLowerCase().includes(q))continue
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
    for(const data of Object.values(builds))for(const ids of data.teams){
      const id=[...ids].sort().join(',')
      if(seen.has(id)||!ids.some(i=>matches(roster.get(i))))continue
      seen.add(id)
      const box=node('section','spBlock')
      box.append(team(ids))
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
