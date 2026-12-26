(()=>{
const shield=alexLocal.key('ax-private'),button=document.createElement('button');
button.className='axbtn';$('topline').before(button);
function privacy(){
 const hidden=localStorage.getItem(shield)==='1';
 document.body.classList.toggle('ax-private',hidden);button.textContent=hidden?'Показать суммы':'Скрыть суммы';
 for(const x of document.querySelectorAll('body>.wrap>*'))if(x!==button&&x.tagName!=='H1')x.inert=hidden
}
button.onclick=()=>{localStorage.setItem(shield,localStorage.getItem(shield)==='1'?'0':'1');privacy()};
const box=document.createElement('section');box.className='ax';$('summary').after(box);
const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0),amt=x=>x.amount,r=n=>fmt(n)+' ₽';
function draw(){
 const p=curPeriod(),now=new Date(),y=now.getFullYear(),m=now.getMonth(),months=monthPeriods(),periods=data.periods.filter(x=>!x.plan),year=periods.filter(x=>+x.year===y);
 if(!p){box.replaceChildren();return}
 const rest=(p.income||0)-planSum(p),days=(now.getDate()<15?15:new Date(y,m+1,0).getDate()+1)-now.getDate();
 const all=months.flatMap(x=>x.items),subs=all.filter(x=>x.group==='Подписки');
 const pay=all.filter(x=>!x.paid).sort((a,b)=>(+a.day||99)-(+b.day||99));
 const previous=[1,2,3].map(n=>{const t=new Date(y,m-n,1);return periods.filter(x=>+x.year===t.getFullYear()&&firstMonth(x.title)===t.getMonth())}).filter(x=>x.length);
 const anomalies=(data.groups||[]).map(g=>{
 const calc=xs=>sum(xs.flatMap(x=>x.items).filter(x=>x.group===g),amt),avg=sum(previous,calc)/previous.length,amount=calc(months);
 return previous.length>=2&&avg>0&&amount>avg*1.25?esc(g)+' · +'+fmt((amount/avg-1)*100)+'% ('+r(amount-avg)+')':''
 }).filter(Boolean);
 const tile=(title,v,sub)=>'<div class="tilex"><small>'+title+'</small><b>'+v+'</b><small>'+sub+'</small></div>';
 box.innerHTML='<div class="gridx">'+tile('После всех платежей',r(rest),esc(p.title))+tile('Лимит в день',p.title===autoPeriodTitle()&&+p.year===y?r(Math.max(0,Math.floor(rest/days))):'Нет текущего периода','До ближайшего 1-го или 15-го, включая сегодня')+tile('Подписки за месяц',r(sum(subs,amt)),r(12*sum(subs,amt))+' в год при том же тарифе')+'</div><small>Расчёт по доходу и всем строкам периода. Банковские уведомления и донат отдельно, без повторного списания.</small><details><summary>К оплате в этом месяце · '+pay.length+'</summary>'+
 (pay.map(i=>'<p><b>'+esc(i.day||'Без даты')+'</b> · '+esc(i.name)+' · '+r(i.amount)+'</p>').join('')||'Нет платежей')+'</details><details><summary>Расходы выше среднего · '+anomalies.length+'</summary>Рост плана более чем на 25% к среднему за 2–3 предыдущих заполненных месяца.'+anomalies.map(x=>'<p>'+x+'</p>').join('')+'</details><details><summary>'+y+' · итоги по внесённым периодам</summary>Доход '+r(sum(year,x=>x.income))+' · оплачено '+r(sum(year,paidSum))+' · свободно по плану '+r(sum(year,x=>x.income-planSum(x)))+'</details>';
}
new MutationObserver(draw).observe($('summary'),{childList:true});
const donate=document.createElement('div');donate.className='ax';$('gmSum').after(donate);
function games(){
 const spend=sum((data.games||[]).filter(x=>/zzz|zenless|ззз/i.test(x.game)&&x.date?.startsWith(String(new Date().getFullYear()))),amt);
 if(alexLocal.profile!=='owner'){donate.replaceChildren();return}
 let list=[];try{list=JSON.parse(localStorage.alexey_zzz_v1_pulls).list||[]}catch{}
 const count=list.filter(x=>['2001','3001'].includes(String(x.g))&&Number(String(x.t).slice(0,4))===new Date().getFullYear()).length;
 donate.innerHTML='<a class="tilex" href="zzz.html#pull"><small>ZZZ · текущий год → прогноз</small><b>'+r(spend)+' · '+(count?count+' лимитных круток':'нет истории за год')+'</b><small>По импортированной истории, включая бесплатные крутки.</small></a>'
}
new MutationObserver(games).observe($('gmSum'),{childList:true});
games();draw();privacy()
})();
