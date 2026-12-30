'use strict'
const progressKey='alextask.silver-palace.progress.v1'
const gates=[20,30,40,50,60,70]
const levels=Array.from({length:80},(_,i)=>i+1).flatMap(n=>gates.includes(n)?[String(n),n+'+']:[String(n)])
const skillNames=['Базовая атака','Навык','Ультимейт','Тактический штурм','Пассивный навык']
const ranks=Array.from({length:10},(_,i)=>String(i+1))
const scales=[levels,ranks,ranks,ranks,ranks,['Нет','Да']]
const progress=Object.create(null)
try{
 const raw=JSON.parse(localStorage.getItem(progressKey)||'{}')
 for(const c of characters){
  const values=raw[c.id]
  if(Array.isArray(values)&&values.length===scales.length&&scales.every((s,i)=>{
   const pair=values[i]
   return Array.isArray(pair)&&pair.length===2&&pair.every(x=>Number.isInteger(x)&&x>=0&&x<s.length)&&pair[0]<=pair[1]
  }))progress[c.id]=values
 }
}catch{}
function ranges(id){
 return progress[id]??=scales.map(scale=>[0,scale.length-1])
}
function stage(index){
 return gates.filter(n=>index>levels.indexOf(String(n))).length
}
function remaining(id,key){
 const pairs=ranges(id), costs=spRef.steps, totals={}
 const add=row=>spRef.keys[id][key].forEach((item,i)=>{
  if(item&&row[i])totals[item]=(totals[item]||0)+row[i]
 })
 if(key==='ascension'){
  const [a,b]=pairs[0].map(stage)
  costs.slice(a,b).forEach(add)
 }else{
  for(const [a,b] of pairs.slice(1,5))costs.slice(6+a,6+b).forEach(add)
  if(pairs[5][0]<pairs[5][1])add(costs[15])
 }
 return totals
}
function fold(text){
 const panel=node('details','spBlock')
 panel.append(node('summary','',text))
 return panel
}
function editor(c,onChange,showName=false){
 const panel=fold(''), pairs=ranges(c.id)
 const grid=node('div','spLevels')
 grid.append(node('b','','Прокачка'),node('b','','Сейчас'),node('b','','Цель'))
 const describe=()=>{
  const [a,b]=pairs[0]
  panel.firstChild.textContent=(showName?c.ru:'Прокачка')+' · ур. '+levels[a]+' → '+levels[b]
 }
 describe()
 scales.forEach((s,i)=>{
  const title=i?skillNames[i-1]:'Уровень'
  grid.append(node('span','',title))
  const fields=[0,1].map(side=>{
   const field=node('select','')
   field.setAttribute('aria-label',c.ru+' · '+title+' · '+(side?'Цель':'Сейчас'))
   s.forEach((label,j)=>field.add(new Option(label,j)))
   field.value=pairs[i][side]
   field.onchange=()=>{
    pairs[i][side]=Number(field.value)
    if(pairs[i][0]>pairs[i][1])pairs[i][1]=pairs[i][0]
    sync()
    describe()
    try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{el('storageWarning').hidden=false}
    onChange()
   }
   grid.append(field)
   return field
  })
  function sync(){
   fields[1].value=pairs[i][1]
   for(const option of fields[1].options)option.disabled=Number(option.value)<pairs[i][0]
  }
  sync()
 })
 panel.append(grid,node('p','spHint','Знак «+» после уровня означает, что прорыв уже пройден. Опыт героя в расчёт не входит.'))
 return panel
}
function kitPanels(c){
 const hero=spRef.heroes[c.id]
 const stats=fold('Базовые характеристики'),table=node('table','spStats')
 for(const [i,row] of [['Ур.','Здоровье','Атака','Защита'],...hero.stats].entries()){
  const line=table.insertRow()
  for(const value of row)line.append(node(i?'td':'th','',value))
 }
 stats.append(table,node('p','spHint','Без экипировки и усилений отряда'))
 const skills=fold('Способности'),copies=fold('Дубликаты · рекомендуемый этап '+hero.best)
 hero.skills.forEach((text,i)=>skills.append(node('h4','',skillNames[i]),node('p','spEffect',text)))
 hero.copies.forEach((text,i)=>copies.append(node('h4','',String(i+1)+(i+1===hero.best?' · Выбор Silver Palace Build':'')),node('p','spEffect',text)))
 skills.append(reference('characters/'+c.id+'/kit','Подробные коэффициенты'))
 return [stats,skills,copies]
}
