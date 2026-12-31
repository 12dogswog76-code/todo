'use strict'
const pages=[['','Персонажи'],['events','События'],['banner','Баннеры'],['codes','Коды'],['end','Тир-лист'],['pull','Крутки'],['mats','Что фармить'],['gear','Экипировка'],['squad','Отряды'],['map','Карта']]
const categories={motives:'Мотивы',implements:'Комплекты',epiphany:'Озарения'}
const labels={'ATK':'Сила атаки','Break Exploit':'Эффект пробития','CRIT DMG':'Крит. урон','CRIT Rate':'Шанс крита','DEF':'Защита','HP':'Здоровье','Healing Bonus':'Бонус лечения','Resonance CRIT':'Крит. шанс резонанса','Resonance CRIT Multiplier':'Множитель крита резонанса','Stun Buildup Bonus':'Накопление оглушения','Ultimate Charge Efficiency':'Заряд ультимейта','Basic Attack':'Базовая атака','Passive':'Пассивный навык','Skill':'Навык','Tactical Assault':'Тактический штурм','Ultimate':'Ультимейт'}
const roster=new Map(characters.map(c=>[c.id,c]))
let section='',category='motives'
function switchPage(id){
  section=id
  el('search').hidden=!id||['pull','map','events'].includes(id)
  el('search').value=''
  el('search').placeholder=({mats:'Материал или персонаж',gear:'Предмет или персонаж',banner:'Найти баннер',codes:'Найти код'})[id]||'Найти персонажа'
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
const rolesSP=['Урон','Пробитие','Поддержка','Лечение']
function job(id){
 if(['alf','bentham','cinderella','detective','rex'].includes(id))return 0
 if(['tinsley','captain-kaboom','cordelia','chief-inspector-lorin'].includes(id))return 1
 return ['gratia','firtho','feys'].includes(id)?3:2
}
function teamTier(ids){
 const [lead]=ids,has=(...keys)=>keys.some(k=>ids.includes(k))
 if(!has('gratia','firtho','feys'))return ''
 if(lead==='rex'&&has('grimm')&&has('tinsley','captain-kaboom','chief-inspector-lorin'))return 'T0.5'
 if(lead==='tinsley'&&has('cynthia-ii')&&has('gucia'))return 'T1'
 if(!has('tinsley','captain-kaboom'))return ''
 if(lead==='cinderella'&&has('cynthia-ii'))return 'T0'
 if(lead==='detective'&&has('susan','cynthia-ii'))return 'T0.5'
 if(lead==='alf'&&has('morgane'))return 'T1.5'
 if(lead==='bentham'&&has('argos','morgane'))return 'T2'
 return ''
}
function parties(c){
 const groups=spRef.revision[c.id].teams
 if(groups.length)return groups.map(ids=>({ids,leader:true}))
 return spRef.heroes[c.id].teams.map(slots=>({ids:slots.map(s=>s[0]),slots}))
}
function team({ids,leader,slots}){
 const wrap=node('div','spParty'),box=node('div','team')
 const [lead]=ids,has=id=>ids.includes(id)
 const tier=teamTier(ids)
 const name=id=>roster.get(id).ru
 const style={alf:'Урон резонанса',bentham:'Урон резонанса',rex:'Урон резонанса',detective:'Быстрая смена',cinderella:'Урон навыков',tinsley:'Атакующая Тинсли'}
 wrap.append(node('h4','', [tier,leader?style[lead]:'Silver Palace Build'].filter(Boolean).join(' · ')))
 ids.forEach((id,i)=>{
  const c=roster.get(id),btn=face(c)
  const role=slots?duties[slots[i][1]]:i?duties[Object.values(spRef.heroes).flatMap(h=>h.teams.flat()).find(s=>s[0]===id)?.[1]]||rolesSP[job(id)]:style[id]
  const foot=node('small','partyRole',role.replace('Пробитие резонансом','Стан · резонанс').replace('Пробитие навыками','Стан · навыки'))
  foot.title=role
  foot.prepend(icon(c.element))
  btn.append(foot)
  if(leader&&!i)btn.prepend(node('strong','captain','Лидер'))
  box.append(btn)
 })
 wrap.append(box)
 if(leader){
  const opener=has('captain-kaboom')?'Переключайся с Капитана Кабума на лидера при первой возможности.':
    has('cordelia')?'Начни с пробития Корделией.':has('chief-inspector-lorin')?'Пробивай защиту Лорин и возвращай Рекса на поле.':
    lead==='tinsley'?'Тинсли совмещает оглушение и основной урон.':'Подготовь окно оглушения с Тинсли.'
  const buff=has('morgane')?'Моргана повышает шанс критического удара резонанса.':has('argos')?'Аргос усиливает ледяной урон Бентама.':has('susan')?'Сьюзен усиливает урон Детектива.':has('grimm')?'Сохрани резонанс Рекса для усиления Гримма.':has('gucia')?'Сочетай усиления Гуции и Синтии II.':'Перед атакой лидера используй усиление Синтии II.'
  wrap.append(node('p','spHint',opener+' '+buff+' Лечение — '+name(ids.find(id=>job(id)===3))+'.'))
 }
 return wrap
}
const squadFilter=new Set(),elementFilter=new Set()
function drawSquads(list,matches){
 const picker=node('div','selectors'),icons=node('div','names')
 for(const [keys,options,container] of [[squadFilter,characters.map(c=>c.id),picker],[elementFilter,Object.keys(colors),icons]]){
  for(const id of options){
   const b=roster.has(id)?face(roster.get(id)):node('button','chip spElement')
   if(!roster.has(id)){b.append(icon(id));b.title=elements[id]}
   b.setAttribute('aria-pressed',keys.has(id))
   b.disabled=keys===squadFilter&&keys.size>=3&&!keys.has(id)
   b.onclick=()=>{if(keys.has(id))keys.delete(id);else keys.add(id);render()}
   container.append(b)
  }
 }
 const reset=node('button','chip','Сбросить')
 reset.onclick=()=>{squadFilter.clear();elementFilter.clear();el('search').value='';render()}
 icons.append(reset)
 const head=block('Состав · до трёх персонажей')
 head.append(picker,icons);list.append(head)
 const teams=new Map()
 for(const c of characters)for(const group of parties(c)){
  const {ids}=group,key=[...ids].sort().join(',')
  if(!ids.some(id=>matches(roster.get(id)))||![...squadFilter].every(id=>ids.includes(id))||![...elementFilter].every(e=>ids.some(id=>roster.get(id).element===e)))continue
  if(!teams.has(key)||group.leader)teams.set(key,group)
 }
 for(const rank of ['T0','T0.5','T1','T1.5','T2','']){
  const rows=[...teams.values()].filter(g=>teamTier(g.ids)===rank)
  if(!rows.length)continue
  list.append(node('h3','wide',rank||'Без оценки'))
  for(const g of rows){const box=node('section','spBlock');box.append(team(g));list.append(box)}
 }
 if(!teams.size)list.append(node('p','spNote','Нет отрядов с таким составом'))
}
function drawTiers(list,matches){
 const grid=node('div','ratings')
 grid.append(node('span',''))
 const headers=[
  ['DPS','#ff655f','M4 13V6a1.8 1.8 0 0 1 3.6 0v4h.6V4a1.8 1.8 0 0 1 3.6 0v6h.6V5a1.8 1.8 0 0 1 3.6 0v5h.6V7a1.8 1.8 0 0 1 3.6 0v7l-4 5v3H8v-3L4 13z'],
  ['Stunner','#45c4ff','M4 3h12l5 5-6 6-4-4-8 9-2-2 8-9z'],
  ['Amplifier','#ffdc56','M8 2h8v2h-1v6l6 10-1 2H4l-1-2 6-10V4H8zM11 4v7l-2 4h6l-2-4V4z'],
  ['Sustain','#6ce8a4','M8 3h8v4h5l1 2v11H2V9l1-2h5zM10 5v2h4V5zM11 10v3H8v2h3v3h2v-3h3v-2h-3v-3z']
 ]
 for(const [label,color,d] of headers){
  const title=node('b','roleTitle'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path=document.createElementNS(svg.namespaceURI,'path')
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
  path.setAttribute('fill-rule','evenodd');path.setAttribute('d',d);svg.append(path)
  title.style.color=color;title.append(svg,label);grid.append(title)
 }
 for(const tier of ['SS','S','A','B','C']){
  const rows=characters.filter(c=>c.tier===tier&&matches(c))
  if(!rows.length)continue
  grid.append(node('strong','',tier))
  rolesSP.forEach((_,i)=>{
   const cell=node('div','')
   for(const c of rows.filter(c=>job(c.id)===i)){
    const btn=face(c),badge=node('i','elementBadge')
    badge.append(icon(c.element));btn.append(badge);cell.append(btn)
   }
   grid.append(cell)
  })
 }
 list.append(grid)
}
function gearLine([name,file],index){
  const data=spRef.gear[name]||spRef.extra[name],details=node('details','spGear')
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
    if(data.rolls)details.append(node('p','spHint','Возможные доп. характеристики · '+data.rolls.map(x=>labels[x]||({'Max HP':'Здоровье','DMG Bonus':'Бонус урона','Non Break DMG':'Урон без пробития'})[x]||x).join(', ')))
  }
  details.append(effect,reference(data.url,'Silver Palace Build ↗'))
  return details
}
function block(title){
  const box=node('section','spBlock')
  box.append(node('h3','',title))
  return box
}
function asset(file,title=''){
 const im=node('img','mini')
 im.src='items/'+file+'.webp';im.alt=title;im.title=title
 return im
}
function baseStats(c){
 const rows=spRef.heroes[c.id].stats,box=block('Базовые характеристики'),numbers=node('div','numbers')
 const level=node('b',''),slider=rangeBar('Уровень персонажа',rows.length-1,rows.length-1,i=>{
  const [lv,...values]=rows[i];level.textContent='Ур. '+lv
  numbers.replaceChildren(...values.map((v,j)=>{
   const cell=node('div','')
   cell.append(node('small','',['Здоровье','Атака','Защита'][j]),node('b','',fmt(v)))
   return cell
  }))
 })
 box.firstChild.append(level);box.append(slider,numbers)
 return box
}
function gearChoices(id,key){
 const main=spRef.revision[id][key]
 const more=builds[id][key].filter(([name])=>!main.some(([n])=>n===name))
 return [...main,...(key==='motives'&&main.length?[]:more.map(([name])=>[name,0,true]))]
}
function drawGuide(c){
 const data=builds[c.id],body=el('guideBody'),hero=spRef.heroes[c.id]
 body.replaceChildren()
 const guide=spRef.revision[c.id],quick=spRef.prydwen[c.id]
 const overview=[baseStats(c)]
 const layout=node('div','gearGrid'),side=node('div','gearSide')
 const media=new Map(Object.values(builds).flatMap(row=>Object.keys(categories).flatMap(k=>row[k])))
 for(const k of ['motives','epiphany','implements']){
  const box=block(categories[k])
  const ranked=gearChoices(c.id,k)
  box.dataset.gear=k
  box.firstChild.append(node('small','origin',guide[k].length?'Prydwen':'SP Build'))
  ranked.forEach(([name,rank,alt],i)=>{
   const label=alt&&guide[k].length?'SP Build':(i+1)+(rank?' · R'+rank:'')
   const item=gearLine([name,media.get(name)||spRef.extra[name].file],String(label))
   if(rank)item.querySelectorAll('.spRankButtons button')[Number(rank)-1]?.click()
   box.append(item)
  })
  if(k==='motives')layout.append(box)
  else side.append(box)
 }
 layout.append(side);overview.push(layout)
 if(guide.catalysts.length){
  const box=block('Катализаторы'),list=node('ol','priority')
  const pairs=['Wolframite','Asphaltnium','Blaze Salts','Golden Topaz','Tourmaline']
  guide.catalysts.forEach(([ru,en],i)=>{
   if(i&&pairs.includes(guide.catalysts[i-1][1])){
    list.lastChild.append(' = '+ru);list.lastChild.title+=' / '+en
   }else{const li=node('li','',ru);li.title=en;list.append(li)}
  })
  box.append(list);overview.push(box)
 }
 for(const [key,title] of [['skills','Порядок прокачки'],['stats','Приоритет характеристик']]){
  const box=block(title), list=node('ol','priority')
  const entries=quick?.[key]?.split(' → ')||data[key].map(x=>labels[x]||x)
  for(const entry of entries){
   const li=node('li','')
   for(const part of entry.split(' = ')){
    if(li.childNodes.length)li.append(' = ')
    if(key==='skills'&&skillNames.includes(part))li.append(asset('skill-'+c.id+'-'+skillNames.indexOf(part)))
    li.append(part)
   }
   list.append(li)
  }
  box.append(list);overview.push(box)
 }
 const passive=block('Пассивный навык'),copies=fold('Дубликаты · рекомендуемый этап '+hero.best)
 passive.firstChild.prepend(asset('skill-'+c.id+'-4'))
 passive.append(node('p','spEffect',hero.skills[4]))
 hero.copies.forEach((text,i)=>copies.append(node('h4','','Этап '+(i+1)),node('p','spEffect',text)))
 overview.push(passive,copies)
  const tabs=el('spTabs')
  tabs.replaceChildren()
  function panel(label,content){
    const button=node('button','htab',label)
    const page=node('div','spPage')
    for(const box of content)if(!box.matches('.gearGrid,.train'))box.classList.add(box.tagName==='DETAILS'?'upg':'sect')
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
  const teams=block('Отряды')
  teams.append(...parties(c).map(team))
  panel('Сборка',overview)
  panel('Прокачка',[training(c)])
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
    const media=new Map(Object.values(builds).flatMap(row=>row[category]))
    for(const c of characters)for(const name of new Set([...builds[c.id][category],...spRef.revision[c.id][category]].map(([name])=>name))){
      const item=[name,media.get(name)||spRef.extra[name].file]
      if(!matches(c)&&!(item[0]+' '+(spRef.gear[item[0]]||spRef.extra[item[0]]).ru+' '+(spRef.gear[item[0]]||spRef.extra[item[0]]).effect).toLowerCase().includes(q))continue
      if(!items.has(item[0]))items.set(item[0],{item,users:[]})
      items.get(item[0]).users.push(c)
    }
    for(const {item,users} of items.values()){
      const box=node('section','spBlock')
      box.append(gearLine(item))
      const names=node('div','names')
      for(const c of users){
        const b=node('button','wearer'),pic=node('img','')
        pic.src='art/'+c.id+'.webp';pic.alt=c.ru;b.title=c.ru;b.append(pic)
        b.onclick=()=>openProfile(c)
        names.append(b)
      }
      box.append(names)
      list.append(box)
    }
  }else if(section==='squad')drawSquads(list,matches)
  else drawTiers(list,matches)
  el('emptyMsg').hidden=!!list.children.length
}
