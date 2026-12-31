'use strict'
const fmt=n=>n.toLocaleString('ru-RU')
function matLine(item,count){
 const title=item==='book'?'Наука обо всём, том III':spRef.names[item]
 const line=node('div','cost')
 line.append(asset(item==='book'?item:'mat-'+item),node('span','',title),node('b','',fmt(count)))
 return line
}
function training(c){
 const panel=node('div','train'),pairs=ranges(c.id)
 const tracker=node('label','track','Показывать на карте · '+c.ru)
 const checkbox=node('input','')
 checkbox.type='checkbox';checkbox.checked=tracked.has(c.id)
 checkbox.onchange=()=>toggleSet(tracked,c.id,'tracking')
 tracker.prepend(checkbox)
 for(const [key,title,indices] of [['ascension','Продвижение',[0]],['skill-materials','Навыки',[1,2,3,4,5]]]){
  const box=block(title),totals=node('div','costs')
  function refresh(){
   const counts=remaining(c.id,key)
   if(key==='ascension'){
    const [xp,money]=levelBudget(c.id)
    counts.book=Math.ceil(xp/10000)
    counts.ounce=(counts.ounce||0)+money
   }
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
   for(const j of [1,0]){
    const bar=rangeBar((j?'Цель · ':'Сейчас · ')+label,scale.length-1,pair[j],value=>{
     if(value!==pair[j]){
      pair[j]=value
      if(pair[0]>pair[1]){const other=bars[1-j];other.value=value;other.oninput()}
      try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{el('storageWarning').hidden=false}
      refresh()
     }
     out.textContent=pair.map(n=>scale[n]).join(' → ')
    })
    bars[j]=bar
   }
   box.append(caption,bars[1])
   current.append(node('small','',label),bars[0])
  }
  box.append(current,totals)
  if(key==='ascension')box.append(node('p','spHint','«+» — после прорыва. Унции включают уровни и прорывы. Тома III округлены вверх.'),tracker)
  panel.append(box);refresh()
 }
 return panel
}
const expanded=new Set()
function drawFarm(q,list){
 const picker=node('div','selectors')
 list.append(picker)
 for(const c of characters){
  if(![c.name,c.ru,...Object.values(spRef.keys[c.id]).flat().map(i=>spRef.names[i])].join(' ').toLowerCase().includes(q))continue
  const b=face(c)
  b.setAttribute('aria-pressed',expanded.has(c.id))
  b.onclick=()=>{if(expanded.has(c.id))expanded.delete(c.id);else expanded.add(c.id);render()}
  picker.append(b)
  if(expanded.has(c.id)){
   const box=block(c.ru)
   box.append(training(c));list.append(box)
  }
 }
 el('emptyMsg').hidden=!!picker.children.length
}
