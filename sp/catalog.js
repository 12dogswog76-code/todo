'use strict'
const el=id=>document.getElementById(id)
const colors={Ignis:'#fa6656',Glacies:'#73d6fa',Fulmen:'#b7a0ff',Gravitas:'#c88fe0',Radiatio:'#f7bb54',Alba:'#e8e4ba',Ferrugo:'#db9466'}
const roles={Hero:'Герой',Guardian:'Страж',Outlaw:'Изгой',Witness:'Свидетель',Victim:'Жертва',Saviour:'Спаситель'}
function readSet(suffix){
  try{return new Set(JSON.parse(localStorage.getItem('alextask.silver-palace.'+suffix+'.v1')||'[]'))}catch{return new Set()}
}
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
  i.title=element
  return i
}
let filter='Все'

function node(tag,cls,text){
  const n=document.createElement(tag)
  n.className=cls
  if(text!=null)n.textContent=text
  return n
}
function openProfile(c){
  el('portrait').src='art/'+c.id+'.webp'
  el('profile').style.setProperty('--el',colors[c.element]+'75')
  el('name').textContent=c.ru
  el('subtitle').textContent=c.name+' · '+c.element+' · '+spRef.heroes[c.id].stars+'★'
  el('identity').textContent='Роль — '+roles[c.identity]+' ('+c.identity+')'
  el('rating').textContent='Рейтинг Silver Palace Build — '+c.tier
  el('guide').href=c.source
  const controls=el('personal')
  controls.replaceChildren()
  for(const [set,suffix,text] of [[owned,'owned','Есть у меня'],[planned,'plan','В плане'],[favorites,'fav','Избранное']]){
    const b=node('button','chip',text)
    const update=()=>{b.classList.toggle('on',set.has(c.id));b.setAttribute('aria-pressed',set.has(c.id))}
    b.onclick=()=>{toggleSet(set,c.id,suffix);update();render()}
    update()
    controls.append(b)
  }
  drawGuide(c)
  if(!el('profile').open)el('profile').showModal()
  el('profile').scrollTop=0
}
function card(c){
  const n=node('div','card'),ph=node('div','ph'),img=node('img',''),name=node('div','nmb')
  n.tabIndex=0
  n.setAttribute('role','button')
  n.setAttribute('aria-label',c.ru+' · '+c.element)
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
  name.append(node('b','',c.ru),node('span','',c.name+' · '+c.element))
  const badge=node('span','rk')
  badge.append(icon(c.element))
  const hover=node('div','hv'),row=node('div','')
  row.append(node('span','',roles[c.identity]),node('i','a',c.element))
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
  el('library').replaceChildren()
  el('grid').replaceChildren()
  el('filters').replaceChildren()
  el('emptyMsg').hidden=true
  if(section)return drawLibrary(q)
  const rows=characters.filter(c=>matches(c,filter)&&(c.name+' '+c.ru).toLowerCase().includes(q))
  el('stats').textContent=rows.length+' из '+characters.length
  const title=node('div','ztitle')
  title.append(node('h2','','Персонажи'))
  title.append(node('small','',rows.length+' из '+characters.length))
  el('filters').replaceChildren(title)
  for(const f of ['Все','Есть у меня','В плане','Избранное',...Object.keys(colors)]){
    const b=node('button','chip'+(f===filter?' on':''))
    b.setAttribute('aria-pressed',f===filter)
    if(colors[f])b.append(icon(f))
    b.append(node('span','chip-label',f),node('em','',characters.filter(c=>matches(c,f)).length))
    b.onclick=()=>{filter=f;render()}
    el('filters').append(b)
  }
  el('grid').replaceChildren(...rows.map(card))
  el('emptyMsg').hidden=!!rows.length
}
el('search').oninput=render
el('homeBtn').onclick=()=>{filter='Все';switchPage('')}
el('profile').onclick=e=>{if(e.target===el('profile'))el('profile').close()}
switchPage('')
