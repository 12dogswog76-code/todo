'use strict'
const fmt=n=>n.toLocaleString('ru-RU')
function matLine(item,count){
 const title=item==='book'?'Наука обо всём, том III':spRef.names[item]
 const line=node('div','cost')
 line.append(asset(item==='book'?item:'mat-'+item),node('span','',title),node('b','',fmt(count)))
 return line
}
function budget(id,key){
   const counts=remaining(id,key)
   if(key==='ascension'){
    const [xp,money]=levelBudget(id)
    counts.book=Math.ceil(xp/10000)
    counts.ounce=(counts.ounce||0)+money
   }
   return counts
}
function training(c,onUpdate){
 const panel=node('div','train'),pairs=ranges(c.id)
 const tracker=node('label','track','Показывать на карте · '+c.ru)
 const checkbox=node('input','')
 checkbox.type='checkbox';checkbox.checked=tracked.has(c.id)
 checkbox.onchange=()=>toggleSet(tracked,c.id,'tracking')
 tracker.prepend(checkbox)
 for(const [key,title,indices] of [['ascension','Продвижение',[0]],['skill-materials','Навыки',[1,2,3,4,5]]]){
  const box=block(title),totals=node('div','costs')
  function refresh(){
   const counts=budget(c.id,key)
   totals.replaceChildren(...Object.entries(counts).filter(([,n])=>n).map(([id,n])=>matLine(id,n)))
   if(!totals.children.length)totals.append(node('p','spHint','Цель достигнута'))
  }
  const current=fold('Текущая прокачка')
  for(const i of indices){
   const label=i?skillNames[i-1]:'Уровень'
   const scale=scales[i],pair=pairs[i],out=node('b','')
   const caption=node('div','skrow',label)
   if(i)caption.prepend(asset('skill-'+c.id+'-'+(i-1)))
   caption.append(out)
   const bars=[]
   for(const j of i?[1]:[1,0]){
    const bar=rangeBar((j?'Цель · ':'Сейчас · ')+label,scale.length-1,pair[j],value=>{
     if(value!==pair[j]){
      pair[j]=value
      if(i)pair[0]=0
      else if(pair[0]>pair[1]){const other=bars[1-j];other.value=value;other.oninput()}
      try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{el('storageWarning').hidden=false}
      refresh();onUpdate?.()
     }
     out.textContent=(i?[0,pair[1]]:pair).map(n=>scale[n]).join(' → ')
    })
    bars[j]=bar
   }
   box.append(caption,bars[1])
   if(!i)current.append(node('small','',label),bars[0])
  }
  if(key==='ascension')box.append(current)
  box.append(totals)
  if(key==='ascension')box.append(node('p','spHint','«+» — после прорыва. Унции включают уровни и прорывы. Тома III округлены вверх.'),tracker)
  panel.append(box);refresh()
 }
 return panel
}
const expanded=new Set()
function drawFarm(q,list){
 const picker=node('div','selectors')
 const summary=block('Всего материалов · '+expanded.size),total=node('div','combined')
 summary.append(total)
 function recalc(){
  const sum={ounce:0,book:0}
  for(const id of expanded)for(const key of ['ascension','skill-materials']){
   for(const [item,n] of Object.entries(budget(id,key)))sum[item]=(sum[item]||0)+n
  }
  total.replaceChildren(...Object.entries(sum).filter(([,n])=>n).map(([item,n])=>matLine(item,n)))
  if(!total.children.length)total.append(node('p','spHint','Цели достигнуты'))
 }
 list.append(picker)
 if(expanded.size>1){summary.classList.add('wide');list.append(summary);recalc()}
 for(const c of characters){
  if(!expanded.has(c.id)&&![c.name,c.ru,...Object.values(spRef.keys[c.id]).flat().map(i=>spRef.names[i])].join(' ').toLowerCase().includes(q))continue
  const b=face(c)
  b.setAttribute('aria-pressed',expanded.has(c.id))
  b.onclick=()=>{if(expanded.has(c.id))expanded.delete(c.id);else expanded.add(c.id);render()}
  picker.append(b)
  if(expanded.has(c.id)){
   const box=block(c.ru)
   box.append(training(c,recalc));list.append(box)
  }
 }
 el('emptyMsg').hidden=!!picker.children.length
}
