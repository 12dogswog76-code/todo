(()=>{
 const $=s=>document.querySelector(s);
 const doc=document.documentElement,storeKey='ax-weather';
 const defaults={season:'auto',palette:'season',density:60,angle:155,light:85,topColor:'#14423e',endColor:'#142441'};
 let w={...defaults};try{Object.assign(w,JSON.parse(localStorage.getItem(storeKey)))}catch{}
 const seasons={auto:'Авто',winter:'Зима',spring:'Весна',summer:'Лето',autumn:'Осень',rain:'Дождь',off:'Без погоды'};
 const paths={
 auto:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
 winter:'M12 2v20M3.3 7l17.4 10m0-10L3.3 17M9 4l3 3 3-3M9 20l3-3 3 3M4 10l3-1-1-3m12 0-1 3 3 1M4 14l3 1-1 3m12 0-1-3 3-1',
 spring:'M12 8C8-1 2 7 8 11c-9-1-5 10 1 5-2 9 10 6 6 0 7 5 10-6 1-5 7-5-1-12-4-3ZM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4',
 summer:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 autumn:'M20 3C17 6 4 2 4 13c0 11 19 9 16-10ZM3 21 15 9M9 15v-5m0 5h6',
 rain:'M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11 2 3 3 0 0 1 1 6H6ZM8 17l-2 4m7-4-2 4m7-4-2 4',
 off:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M6 6l12 12'};
 const icon=k=>'<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
 const seasonal={rain:['#243f50','#121c35'],winter:['#164339','#112440'],spring:['#244a42','#392748'],summer:['#56432b','#12374c'],autumn:['#5c3229','#2b1d3d'],off:['#164339','#112440']};
 const palettes={season:['По сезону'],sea:['Лагуна','#16534f','#16274e'],ice:['Полярный','#234563','#111832'],berry:['Сумерки','#662f46','#29204b'],amber:['Янтарь','#74482c','#3d232c'],custom:['Свой']};
 const month=()=>new Date().getMonth()===3?'rain':['winter','spring','summer','autumn'][Math.floor(((new Date().getMonth()+1)%12)/3)];
 const current=()=>w.season==='auto'?month():w.season;
 const colors=k=>k==='season'?seasonal[current()]:k==='custom'?[w.topColor,w.endColor]:palettes[k].slice(1);
 const gradient=k=>'linear-gradient('+w.angle+'deg,'+colors(k).join(',')+')';
 $('#seasons').innerHTML=Object.keys(seasons).map(k=>'<button data-season="'+k+'">'+icon(k)+seasons[k]+'</button>').join('');
 $('#presets').innerHTML=Object.keys(palettes).map(k=>'<button data-palette="'+k+'"><i></i>'+palettes[k][0]+'</button>').join('');
 const snow='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="18" viewBox="0 0 420 18" preserveAspectRatio="none"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#f8ffff"/><stop offset="1" stop-color="#b2d8e9"/></linearGradient></defs><path fill="url(#a)" d="M0 9Q7 0 20 0H147Q153 2 147 3Q137 6 120 5Q111 4 103 8Q98 10 91 8Q81 6 74 9Q60 14 46 10Q36 7 29 12Q26 15 23 11Q16 6 0 9M190 0H231Q226 4 218 3Q208 2 201 4Q196 4 190 0M274 0H402Q413 0 420 7Q408 5 400 8Q393 11 383 9Q371 6 357 11Q341 16 333 10Q328 7 313 8Q302 10 298 6Q292 3 282 4Q276 4 274 0"/></svg>';
 doc.style.setProperty('--snow','url("data:image/svg+xml,'+encodeURIComponent(snow)+'")');
 const canvas=$('#air'),ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const rnd=Math.random,flakes=Array.from({length:360},()=>({x:rnd(),y:rnd(),z:rnd(),a:rnd()*6.28}));
 let width,height,frame=0,last=0,time=0;
 function size(){
  const ratio=Math.min(1.5,devicePixelRatio);width=innerWidth;height=innerHeight;
  canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);restart()
 }
 function paint(){
  ctx.clearRect(0,0,width,height);
  const k=current(),winter=k==='winter',leaf=k==='autumn',summer=k==='summer',rain=k==='rain';
  if(k==='off'||!w.density)return;
  const count=Math.min(flakes.length,Math.round((width*height/9500+30)*w.density/55*(rain?1.55:winter?1:.32)));
  for(let i=0;i<count;i++){
   const {x,y,z,a}=flakes[i],t=time*(.55+z*.75);
   if(rain){
    const speed=320+z*380,fall=time*speed,drift=.17;
    const rx=((x*(width+80)-fall*drift)%(width+80)+width+80)%(width+80)-40;
    const ry=(y*(height+60)+fall)%(height+60)-30;
    const length=8+z*15;
    ctx.globalAlpha=.16+z*.37;ctx.lineWidth=.65+z*.7;ctx.strokeStyle='#c0e0fc';
    ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx-length*drift,ry+length);ctx.stroke();
    ctx.globalAlpha=1;
    continue
   }
   const px=((x*(width+80)+t*(winter?8:18)+Math.sin(a+t*.8)*(winter?13:32)+width+80)%(width+80))-40;
   const py=((y*(height+60)+t*(summer?12:winter?26:42))%(height+60))-30;
   ctx.save();ctx.translate(px,summer?height-py:py);ctx.globalAlpha=(.28+z*.55)*(summer?.55:1);
   if(winter||summer){
    ctx.fillStyle=summer?'#ffde8c':'#edfaff';
    if(winter&&z>.88){
     ctx.rotate(a+t*.24);ctx.strokeStyle='#e3f7ff';ctx.lineWidth=.85;ctx.beginPath();
     for(let j=0;j<6;j++){ctx.moveTo(0,0);ctx.lineTo(0,4.7);ctx.moveTo(-1.5,3.3);ctx.lineTo(0,2.1);ctx.lineTo(1.5,3.3);ctx.rotate(Math.PI/3)}ctx.stroke()
    }else{ctx.beginPath();ctx.arc(0,0,.5+z*1.35,0,Math.PI*2);ctx.fill()}
   }else{
    ctx.rotate(a+.7*Math.sin(t)+t*.6);const r=5+z*7;ctx.scale(r,r*(.5+.5*Math.abs(Math.cos(t+a))));
    ctx.fillStyle=leaf?['#ffc061','#e77943','#d99c44'][i%3]:['#ffc1d6','#ffe5ef','#f3accc'][i%3];
    ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(-.8,.4,-.7,-.6,0,-1);ctx.bezierCurveTo(.8,-.25,.65,.7,0,1);ctx.fill();
    if(leaf){ctx.strokeStyle='#763f27';ctx.lineWidth=.08;ctx.beginPath();ctx.moveTo(0,1.3);ctx.lineTo(0,-.55);ctx.stroke()}
   }
   ctx.restore()
  }
 }
 function tick(stamp){
  if(stamp-last>=33){time+=Math.min(.08,(stamp-last)/1000);last=stamp;paint()}
  frame=requestAnimationFrame(tick)
 }
 function restart(){
  cancelAnimationFrame(frame);last=performance.now();paint();
  if(!document.hidden&&!reduce.matches&&w.density&&current()!=='off')frame=requestAnimationFrame(tick)
 }
 function apply(){
  const k=current();doc.dataset.weather=k;$('#sky').style.background=gradient(w.palette);$('#sky').style.filter='brightness('+w.light+'%)';
  const rgb=colors(w.palette).map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)*w.light/100));
  const brightest=Math.max(...rgb.map(([r,g,b])=>.213*r+.715*g+.072*b));
  $('#sky').style.opacity=Math.min(1,100/Math.max(1,brightest));
  doc.style.setProperty('--cap',w.density?Math.min(.95,w.density/85):0);
  doc.toggleAttribute('data-lit',w.density>0);
  $('#sun').style.opacity=k==='summer'?w.density/100:0;
  $('#weatherBtn').innerHTML=icon(k)+'<span>'+seasons[k]+'</span>';
  $('#weatherInfo').textContent=(w.season==='auto'?'По календарю · ':'Вручную · ')+seasons[k]+(reduce.matches?' · Без движения':'');
  $('#density').disabled=k==='off';
  for(const name of ['season','palette'])document.querySelectorAll('[data-'+name+']').forEach(b=>{
   b.setAttribute('aria-pressed',String(b.dataset[name]===w[name]));
   if(name==='palette')b.firstChild.style.background=gradient(b.dataset.palette)
  });
  for(const id of ['light','angle','density']){
   const input=$('#'+id);input.value=w[id];input.nextElementSibling.textContent=w[id]+(id==='angle'?'°':'%')
  }
  ;['topColor','endColor'].forEach((id,i)=>{const input=$('#'+id);input.value=colors(w.palette)[i];input.nextElementSibling.textContent=input.value.toUpperCase()});
  try{localStorage.setItem(storeKey,JSON.stringify(w))}catch{}
  restart()
 }
 $('#weather').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='weatherReset')w={...defaults};
  else if(b.dataset.season)w.season=b.dataset.season;
  else if(b.dataset.palette)w.palette=b.dataset.palette;
  else return;
  apply()
 };
 $('#weather').oninput=e=>{
  const input=e.target;
  if(input.type==='color'){const pair=colors(w.palette);w.topColor=pair[0];w.endColor=pair[1];w.palette='custom';w[input.id]=input.value}
  else w[input.id]=+input.value;
  apply()
 };
 addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(current()!==doc.dataset.weather)apply();else restart()});
 reduce.addEventListener('change',apply);setInterval(()=>{if(current()!==doc.dataset.weather)apply()},60000);
// Неподвижная зона ссылки исключает дрожание у краёв наклонённой карточки.
const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
let activeCard=null,pending=0;
function resetTilt(){
 cancelAnimationFrame(pending);
 activeCard?.classList.remove('tracking');
 activeCard=null;
}
$('#root').addEventListener('pointermove',ev=>{
 const a=ev.target.closest('.game-hit');
 if(!a||ev.pointerType==='touch'||!fine.matches)return resetTilt();
 if(a!==activeCard){resetTilt();activeCard=a}
 cancelAnimationFrame(pending);
 pending=requestAnimationFrame(()=>{
  const box=a.getBoundingClientRect(),unit=n=>Math.min(1,Math.max(0,n));
  const x=unit((ev.clientX-box.left)/box.width),y=unit((ev.clientY-box.top)/box.height);
  a.style.setProperty('--rx',(10-20*y)+'deg');
  a.style.setProperty('--ry',(20*x-10)+'deg');
  a.style.setProperty('--x',100*x+'%');
  a.style.setProperty('--y',100*y+'%');
  a.classList.add('tracking')
 })
});
$('#root').addEventListener('pointerout',e=>{if(activeCard&&!activeCard.contains(e.relatedTarget))resetTilt()});
addEventListener('blur',resetTilt);
addEventListener('scroll',resetTilt,{passive:true});
fine.addEventListener('change',resetTilt);
 size();apply()
})();