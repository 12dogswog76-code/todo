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
function rangeBar(label,max,value,action){
 const input=node('input','levelRange')
 input.type='range';input.min=0;input.max=max;input.value=value
 input.setAttribute('aria-label',label)
 input.oninput=()=>{
  input.style.setProperty('--fill',100*input.value/max+'%')
  action(Number(input.value))
 }
 input.oninput()
 return input
}
