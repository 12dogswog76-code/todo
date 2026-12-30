'use strict'
const stockKey='alextask.silver-palace.stock.v1'
const stock=Object.create(null)
try{
 const saved=JSON.parse(localStorage.getItem(stockKey)||'{}')
 for(const [key,value] of Object.entries(saved)){
  if(Object.hasOwn(materials.names,key)&&Number.isSafeInteger(value)&&value>=0&&value<=999999999)stock[key]=value
 }
}catch{}
const matLabels={ascension:'Продвижение','skill-materials':'Навыки'}
const matMode={ascension:true,'skill-materials':true}
const fmt=n=>n.toLocaleString('ru-RU')
const matTitle=id=>spRef.names[id]
function required(ids,mode){
 const sums=new Map()
 for(const id of new Set(ids)){
  const costs=materials.costs[id]
  if(!costs)continue
  for(const key of Object.keys(costs)){
   if(!mode[key])continue
   for(const [item,count] of Object.entries(remaining(id,key))){
    if(!sums.has(item))sums.set(item,{item,count:0,users:new Set()})
    const row=sums.get(item)
    row.count+=count
    row.users.add(id)
   }
  }
 }
 return [...sums.values()]
}
function matLine(row,editable){
 const {item,count,users}=row
 const line=node('div','matLine')
 const icon=node('img','')
 icon.src='items/mat-'+item+'.webp'
 icon.alt=''
 const info=node('div','')
 info.append(node('b','',matTitle(item)))
 info.title=materials.names[item]
 const usersText=[...users].map(id=>roster.get(id).ru).join(', ')
 if(editable)info.append(node('small','',usersText))
 line.append(icon,info)
 if(!editable){
  line.append(node('strong','',fmt(count)))
  return line
 }
 const amount=node('label','stock','На складе')
 const field=node('input','')
 field.type='number';field.min='0';field.max='999999999';field.step='1';field.inputMode='numeric'
 field.setAttribute('aria-label','На складе · '+matTitle(item))
 field.value=stock[item]??''
 field.placeholder='0'
 amount.append(field)
 const totals=node('div','totals')
 const left=node('b','')
 totals.append(node('small','','Нужно '+fmt(count)),left)
 function update(){
  const diff=Math.max(0,count-(stock[item]||0))
  left.textContent=diff?'Не хватает '+fmt(diff):'Хватает'
  line.classList.toggle('enough',!diff)
 }
 field.oninput=()=>{
  if(!field.validity.valid){
   left.textContent='Введи целое число от 0 до 999 999 999'
   return
  }
  stock[item]=Number(field.value)
  try{localStorage.setItem(stockKey,JSON.stringify(stock))}catch{el('storageWarning').hidden=false}
  update()
 }
 update()
 line.append(amount,totals)
 return line
}
function drawCosts(c){
 const details=node('details','spBlock')
 details.append(node('summary','','Материалы до цели'),experience([c.id]))
 for(const [k,title] of Object.entries(matLabels)){
  details.append(node('h4','',title))
  const rows=required([c.id],{[k]:true})
  for(const row of rows)details.append(matLine(row,false))
  if(!rows.length)details.append(node('p','spHint','Цель достигнута'))
 }
 return details
}
function drawFarm(q,list){
 const note=node('div','spNote','Задай уровни каждого героя. По умолчанию выбран путь с первого уровня до максимума. Опыт и плата за уровни показаны отдельно. Общий запас вычитается один раз.')
 list.append(note)
 for(const [k,title] of Object.entries(matLabels)){
  const b=node('button','chip'+(matMode[k]?' on':''),title)
  b.setAttribute('aria-pressed',matMode[k])
  b.onclick=()=>{
   if(matMode[k]&&Object.values(matMode).filter(Boolean).length===1)return
   matMode[k]=!matMode[k];render()
  }
  el('filters').append(b)
 }
 const picker=block('В плане · '+characters.filter(c=>planned.has(c.id)).length)
 const options=node('div','names')
 for(const c of characters){
  const b=node('button','chip'+(planned.has(c.id)?' on':''),c.ru)
  b.setAttribute('aria-pressed',planned.has(c.id))
  b.onclick=()=>{toggleSet(planned,c.id,'plan');render()}
  options.append(b)
 }
 picker.append(options)
 list.append(picker)
 const selected=characters.filter(c=>planned.has(c.id))
 if(!selected.length){
  list.append(node('p','spNote','Выбери персонажей выше или в разделе «Кого качать».'))
  return
 }
 const xp=node('div','')
 const box=block('Материалы и склад')
 for(const c of selected)list.append(editor(c,refresh,true))
 list.append(xp,box)
 refresh()
 function refresh(){
 xp.hidden=!matMode.ascension
 xp.replaceChildren(experience(selected.map(c=>c.id)))
 box.replaceChildren(node('h3','','Материалы и склад'))
 const entries=required(planned,matMode)
 if(!entries.length){
  box.append(node('p','spNote','Для выбранных целей материалы не нужны'))
  return
 }
 for(const row of entries){
  if(!(matTitle(row.item)+' '+materials.names[row.item]+' '+[...row.users].map(id=>roster.get(id).ru).join(' ')).toLowerCase().includes(q))continue
  box.append(matLine(row,true))
 }
 if(box.children.length===1)box.append(node('p','spNote','Совпадений нет'))
 }
}
