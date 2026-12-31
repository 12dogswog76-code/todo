'use strict'
const el=id=>document.getElementById(id)
const colors={Ignis:'#fa6656',Glacies:'#73d6fa',Fulmen:'#b7a0ff',Gravitas:'#c88fe0',Radiatio:'#f7bb54',Alba:'#e8e4ba',Ferrugo:'#db9466'}
const elements={Ignis:'Огонь',Glacies:'Лёд',Fulmen:'Молния',Gravitas:'Гравитация',Radiatio:'Излучение',Alba:'Свет',Ferrugo:'Ржавчина'}
const roles={Hero:'Герой',Guardian:'Страж',Outlaw:'Изгой',Witness:'Свидетель',Victim:'Жертва',Saviour:'Спаситель'}
function readSet(suffix){
  try{return new Set(JSON.parse(localStorage.getItem('alextask.silver-palace.'+suffix+'.v1')||'[]'))}catch{return new Set()}
}
const tracked=readSet('tracking')
const marked=readSet('codes'),owned=readSet('owned'),planned=readSet('plan'),favorites=readSet('fav')
function toggleSet(set,id,suffix){
  if(set.has(id))set.delete(id)
  else set.add(id)
  try{localStorage.setItem('alextask.silver-palace.'+suffix+'.v1',JSON.stringify([...set]))}
  catch{el('storageWarning').hidden=false}
}
function icon(element){
  const i=node('img','element')
  i.src='art/'+element.toLowerCase()+(['Alba','Ferrugo'].includes(element)?'.svg':'.png')
  i.alt=''
  i.title=elements[element]
  return i
}
let filter='Все'

function node(tag,cls,text){
  const n=document.createElement(tag)
  n.className=cls
  if(text!=null)n.textContent=text
  return n
}
const stopSPPat=initSPPat()
function openProfile(c){
  stopSPPat()
  const focus={alf:76,bentham:34,'captain-kaboom':72,cordelia:39,gratia:44,'chief-inspector-lorin':66,morgane:42,skink:40}
  el('portrait').style.setProperty('--focus',(focus[c.id]??50)+'%')
  el('portrait').src='art/'+c.id+'.webp'
  el('profile').style.setProperty('--el',colors[c.element])
  el('profile').dataset.hero=c.id
  el('name').textContent=c.ru
  el('subtitle').replaceChildren(icon(c.element),node('b','',spRef.heroes[c.id].stars+'★'),node('span','','Тир '+c.tier))
  el('identity').textContent=elements[c.element]+' · '+roles[c.identity]
  const star=el('spStar')
  const syncStar=()=>{
    const active=favorites.has(c.id)
    star.setAttribute('aria-pressed',active)
    star.title=active?'Убрать из избранного':'Добавить в избранное'
    star.textContent=active?'★':'☆'
  }
  star.onclick=()=>{toggleSet(favorites,c.id,'fav');syncStar();render()}
  syncStar()
  const sources=el('spSources')
  sources.replaceChildren(...[['build','Silver Palace Build'],['kit','Навыки'],['materials','Материалы']].map(([page,title])=>reference('characters/'+c.id+'/'+page,title)))
  const rosterLink=node('a','','Prydwen')
  rosterLink.href='https://www.prydwen.gg/silver-palace/characters/'+({'chief-inspector-lorin':'lorin',cinderella:'ashley'}[c.id]||c.id)
  rosterLink.title=c.ru+' · гайд Prydwen'
  rosterLink.target='_blank'
  rosterLink.rel='noopener noreferrer'
  sources.append(rosterLink)
  drawGuide(c)
  if(!el('profile').open)el('profile').showModal()
  el('profile').scrollTop=0
}
function card(c){
  const n=node('div','card'),ph=node('div','ph'),img=node('img',''),name=node('div','nmb')
  n.tabIndex=0
  n.setAttribute('role','button')
  n.setAttribute('aria-label',c.ru+' · '+elements[c.element])
  n.style.setProperty('--el',colors[c.element])
  img.src='art/'+c.id+'.webp'
  img.alt=''
  const fav=node('button','fav'+(favorites.has(c.id)?' on':''),'★')
  fav.setAttribute('aria-label','Избранное · '+c.ru)
  fav.setAttribute('aria-pressed',favorites.has(c.id))
  fav.onclick=e=>{
    e.stopPropagation()
    toggleSet(favorites,c.id,'fav')
    
    
    render()
  }
  name.append(node('b','',c.ru),node('span','',c.name+' · '+elements[c.element]))
  const badge=node('span','rk')
  badge.append(icon(c.element))
  const hover=node('div','hv'),row=node('div','')
  row.append(node('span','',roles[c.identity]),node('i','a',elements[c.element]))
  hover.append(row)
  name.append(hover)
  ph.append(img,badge,fav,name)
  n.append(ph)
  n.onclick=()=>openProfile(c)
  n.onkeydown=e=>{if(e.target===n&&['Enter',' '].includes(e.key)){e.preventDefault();openProfile(c)}}
  return n
}
function matches(c,f){const set=({'Избранное':favorites,'Есть у меня':owned,'В плане':planned})[f];return f==='Все'||(set?set.has(c.id):c.element===f)}
function render(){
  const q=el('search').value.toLowerCase().trim()
  el('library').classList.remove('mapLarge')
  el('library').replaceChildren()
  el('grid').replaceChildren()
  el('filters').replaceChildren()
  el('emptyMsg').hidden=true
  const picker=el('collection')
  picker.hidden=!!section||filter!=='Есть у меня'
  if(!picker.hidden){
    const choices=picker.querySelector('.names')
    choices.replaceChildren(...characters.map(c=>{
      const button=node('button','chip'+(owned.has(c.id)?' on':''),c.ru)
      button.setAttribute('aria-pressed',owned.has(c.id))
      button.onclick=()=>{toggleSet(owned,c.id,'owned');render()}
      return button
    }))
  }
  if(section)return drawLibrary(q)
  const rows=characters.filter(c=>matches(c,filter)&&(c.name+' '+c.ru).toLowerCase().includes(q))
  const title=node('div','ztitle')
  title.append(node('h2','','Персонажи'))
  title.append(node('small','',rows.length+' из '+characters.length))
  el('filters').replaceChildren(title)
  for(const f of ['Все','Есть у меня','В плане','Избранное',...Object.keys(colors)]){
    const b=node('button','chip'+(f===filter?' on':''))
    b.setAttribute('aria-pressed',f===filter)
    const total=characters.filter(c=>matches(c,f)).length
    if(colors[f]){
      b.classList.add('spElement')
      b.append(icon(f))
      b.title=elements[f]+' · '+total
      b.setAttribute('aria-label',elements[f])
    }else b.append(node('span','chip-label',f),node('em','',total))
    b.onclick=()=>{filter=f;render()}
    el('filters').append(b)
  }
  const pinned=rows.filter(c=>favorites.has(c.id))
  const rest=rows.filter(c=>!favorites.has(c.id))
  const divider=pinned.length&&rest.length?[node('hr','spDivider')]:[]
  el('grid').replaceChildren(...pinned.map(card),...divider,...rest.map(card))
  el('emptyMsg').hidden=!!rows.length
}
el('search').oninput=render
el('homeBtn').onclick=()=>{filter='Все';switchPage('')}
el('profile').onclick=e=>{if(e.target===el('profile'))el('profile').close()}
el('profile').addEventListener('close',()=>{if(section==='mats'||section==='map')render()})
async function startSP(){
 switchPage('')
 if(location.protocol!=='file:'){
  try{
   const response=await fetch('snapshot.json',{cache:'no-cache',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)})
   if(!response.ok)throw Error()
   const data=await response.json()
   if(data.schema!==1||!data.events?.length||!data.banners?.length||!Object.keys(data.promo?.codes||{}).length||
      data.characters?.length!==characters.length||!data.characters.every(c=>roster.has(c.id)&&data.reference?.heroes[c.id]&&data.builds[c.id]&&data.materials?.costs[c.id]))throw Error()
   for(const c of data.characters)Object.assign(roster.get(c.id),c)
   Object.assign(spRef,data.reference)
   Object.assign(materials,data.materials)
   Object.assign(builds,data.builds)
   Object.assign(promo,data.promo)
   events.splice(0,events.length,...data.events)
   banners.splice(0,banners.length,...data.banners)
   document.documentElement.dataset.spFeed='ok'
   if(!section&&!el('profile').open)render()
  }catch{
   el('foot').prepend(node('p','spHint','Загружена встроенная копия справочника.'))
  }
 }
}
startSP()
