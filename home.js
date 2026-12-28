(()=>{
 const $=s=>document.querySelector(s);
 const doc=document.documentElement,storeKey='ax-weather';
 const section=doc.dataset.sec,home=section==='app';
 // Общая навигация вне карточек и служебных ссылок.
 const games={zzz:['Zenless','zzz.html'],nte:['NTE','nte/'],gen:['Genshin','gen/'],ef:['Endfield','ef/']};
 if(Object.hasOwn(games,section)){
  const anchor=$(section==='gen'?'#layout':section==='ef'?'#src':'#foot');
  if(anchor){
   const links=document.createElement('nav');
   links.className='ax-game-links';links.setAttribute('aria-label','Другие игры');
   for(const [id,[name,url]] of Object.entries(games)){
    if(id===section)continue;
    const link=document.createElement('a');
    link.href=(section==='zzz'?'':'../')+url;link.textContent=name;links.append(link)
   }
   anchor.after(links)
  }
 }
 if(section==='ef'&&$('#sheet-in')){
  const sheet=$('#sheet-in');
  const dock=()=>{
   const close=sheet.querySelector(':scope > button[data-close]'),info=sheet.querySelector(':scope > .card .card-l > .hint');
   if(!close||!info)return;
   const bar=document.createElement('div');bar.className='ax-card-actions';
   bar.append(info,close);sheet.append(bar)
  };
  new MutationObserver(dock).observe(sheet,{childList:true});dock()
 }
 const portrait={
  gen:['#hero','#hero','open','.hart'],
  zzz:['#modal','#sheet','open','.hart'],
  nte:['#sheet','#sheetIn','on','.sh-head .sh-art'],
  ef:['#sheet','#sheet-in','on','.card-l .art']
 }[section];
 if(!$('#sky'))document.body.insertAdjacentHTML('afterbegin',`<div id="sky"></div><div id="sun"></div><canvas id="air" aria-hidden="true"></canvas>
<div id="weather" popover="auto" role="dialog" aria-labelledby="wxTitle">
<div class="between"><h2 id="wxTitle">Погода и фон</h2><button popovertarget="weather" popovertargetaction="hide" aria-label="Закрыть">✕</button></div>
<h3>Сезон</h3><div id="seasons"></div><small id="weatherInfo"></small>
<label class="motionRow">Анимации и 3D<select id="motionMode"><option value="on">Вкл.</option><option value="system">Как в системе</option><option value="off">Выкл.</option></select></label>
<div class="control"><label for="density">Эффекты</label><input id="density" type="range" min="0" max="100" step="5"><output for="density"></output></div>
<div id="sunControls" hidden><div class="control"><label for="sunX">Солнце X</label><input id="sunX" type="range" min="0" max="100" step="1"><output for="sunX"></output></div><div class="control"><label for="sunY">Солнце Y</label><input id="sunY" type="range" min="0" max="100" step="1"><output for="sunY"></output></div></div>
<div class="motionRow"><span>Звуки погоды<br><small id="wxHint"></small></span><button type="button" id="wxAudio" aria-label="Звуки погоды" aria-pressed="false"></button></div>
<div class="control"><label for="wxVolume">Громкость</label><input id="wxVolume" type="range" min="0" max="100" step="1"><output for="wxVolume"></output></div>
<h3>Градиент</h3><div id="presets"></div>
<div id="mix"><label>Верх<input type="color" id="topColor"><small></small></label><label>Низ<input type="color" id="endColor"><small></small></label></div>
<div class="control"><label for="light">Яркость</label><input id="light" type="range" min="30" max="130" step="5"><output for="light"></output></div>
<div class="control"><label for="angle">Направление</label><input id="angle" type="range" min="0" max="360" step="5"><output for="angle"></output></div>
<div class="between end"><button id="weatherReset" class="quiet">Сбросить</button><button class="done" popovertarget="weather" popovertargetaction="hide">Готово</button></div>
</div>`);
 if(!home){
  const anchor=$({gen:'#menu',zzz:'#urgentZ',nte:'#tools',ef:'#opsBack',todo:'.wrap > h1',money:'#editModeBtn'}[section]);
  anchor.insertAdjacentHTML(section==='todo'?'beforeend':'beforebegin','<button type="button" id="weatherBtn" aria-label="Погода и фон" title="Погода и фон" popovertarget="weather"></button>');
  $('#weather .motionRow').firstChild.textContent='Анимации';
 }
 const defaults={sound:false,wxVolume:25,season:'auto',palette:'season',density:60,sunX:68,sunY:10,angle:155,light:85,topColor:'#14423e',endColor:'#142441'};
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
 // В сезонном режиме сохраняем оттенок раздела. Явно выбранные палитры общие.
 const tones={gen:['#184757','#232047'],nte:['#501430','#271332'],ef:['#353e0d','#0d2021'],todo:['#0b342a','#0d2032'],money:['#472310','#2b1224']};
 function colors(k){
  if(k!=='season')return k==='custom'?[w.topColor,w.endColor]:palettes[k].slice(1);
  const base=seasonal[current()],tone=tones[section];
  if(!tone)return base;
  return base.map((c,j)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*.35+
   parseInt(tone[j].slice(i,i+2),16)*.65).toString(16).padStart(2,'0')).join(''));
 }
 const gradient=k=>'linear-gradient('+w.angle+'deg,'+colors(k).join(',')+')';
 $('#seasons').innerHTML=Object.keys(seasons).map(k=>'<button data-season="'+k+'">'+icon(k)+seasons[k]+'</button>').join('');
 $('#presets').innerHTML=Object.keys(palettes).map(k=>'<button data-palette="'+k+'"><i></i>'+palettes[k][0]+'</button>').join('');
 // Формируем снежную кромку в пикселях по ширине каждой карточки.
 const selector=home?'.game,.tilex,.event,.nc':{
  zzz:'.top > .logo,#menuBtn,#modal.open .hart .who',
  nte:'.top-in .logo,#toolsBtn',ef:'.top-in .logo,#toolsBox > button',
  gen:'#account',todo:'.addbox',money:'.tabs'
 }[section];
 const observed=new Set();
 const sizes=new WeakMap();
 function drift(el){
  const width=el.clientWidth;
  if(!width||sizes.get(el)===width)return;
  sizes.set(el,width);
  const large=el.matches('.game'),height=large?13:8;
  const holder=large?el.parentElement:el;
  const index=Array.prototype.indexOf.call(holder.parentElement.children,holder);
  let seed=(index+1)*6397;
  const key=el.dataset.widget||el.dataset.detail||el.className;
  for(const ch of key)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let banks='',x=15+rand()*Math.min(50,width*.12);
  while(x<width-48){
   const span=Math.min(width-x-15, (large?60:34)+rand()*(large?122:84));
   if(span<25)break;
   const amp=(height-1)*(.48+rand()*.5),parts=Math.max(4,Math.round(span/10));
   let path='M'+x.toFixed(1)+' 0',lastX=x,lastY=0;
   for(let j=1;j<=parts;j++){
    const u=j/parts,b=x+span*u,y=amp*Math.pow(Math.sin(Math.PI*u),.58)*(.52+.48*rand()),mid=((lastX+b)/2).toFixed(1);
    path+=' C'+mid+' '+lastY.toFixed(1)+' '+mid+' '+y.toFixed(1)+' '+b.toFixed(1)+' '+y.toFixed(1);
    lastX=b;lastY=y;
   }
   banks+='<path d="'+path+' Z" fill="url(#f)"/>';
   x+=span+14+rand()*58;
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><defs><linearGradient id="f" x2="0" y2="1"><stop stop-color="#f8ffff"/><stop offset="1" stop-color="#b3d2e6"/></linearGradient></defs>'+banks+'</svg>';
  el.style.setProperty('--snow','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
 }
 const observer=new ResizeObserver(entries=>{for(const entry of entries)if(entry.target.isConnected)drift(entry.target)});
 function updateDrifts(){
  const nodes=new Set(current()==='winter'&&w.density?document.querySelectorAll(selector):[]);
  for(const el of observed)if(!nodes.has(el)){observer.unobserve(el);observed.delete(el)}
  for(const el of nodes)if(!observed.has(el)){observer.observe(el);observed.add(el)}
 }
 if(home)new MutationObserver(changes=>{
  if(changes.some(c=>[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))))updateDrifts();
 }).observe($('#root'),{childList:true,subtree:true});
 const inApp=new URLSearchParams(location.search).get('app')==='1'||!!window.chrome?.webview;
 const motion=()=>w.motion||(inApp?'on':'system');
 const animated=()=>motion()==='on'||(motion()==='system'&&!reduce.matches);
 const canvas=$('#air'),ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const sun=$('#sun'), sky=$('#sky');
 let art=null;
 if(portrait){
  doc.dataset.portrait='weather';
  // Переносим один слой, включая при перерисовке вкладок. Второй цикл отрисовки не нужен.
  const modal=$(portrait[0]),sheet=$(portrait[1]);
  const observer=new ResizeObserver(()=>size());
  function attach(){
   const next=modal.classList.contains(portrait[2])&&(modal.tagName!=='DIALOG'||modal.open)?sheet.querySelector(portrait[3]):null;
   if(next===art&&canvas.isConnected)return;
   if(art){observer.unobserve(art);swaps.disconnect()}
   art=next;
   if(art){art.prepend(sun,canvas);observer.observe(art)}
   else sky.after(sun,canvas);
   watch();
   updateDrifts();
   size();
  }
  const swaps=new MutationObserver(attach);
  function watch(){
   // В Genshin контейнер и диалог совпадают. Повторный observe затирает наблюдение за class.
   swaps.observe(modal,{attributes:true,attributeFilter:['class','open'],childList:sheet===modal});
   if(sheet!==modal)swaps.observe(sheet,{childList:true});
   if(art&&section==='nte')swaps.observe(art,{childList:true});
  }
  watch();
  queueMicrotask(attach);
 }
 const rnd=Math.random,flakes=Array.from({length:home?1920:1280},()=>({x:rnd(),y:rnd(),z:rnd(),a:rnd()*6.28}));
 let winterBase=0;
 let width,height,frame=0,last=0,time=0;
 function size(){
  const box=canvas.getBoundingClientRect();
  width=canvas.clientWidth;height=canvas.clientHeight;
  // Ограничиваем только прозрачный слой дождя. Разрешение текста и изображений не меняется.
  const ceiling=current()==='rain'?Math.min(coarse.matches?1:1.5,Math.sqrt(1900000/Math.max(1,width*height))):1.5;
  const ratio=Math.min(ceiling,devicePixelRatio*box.width/Math.max(1,width));
  // Масштаб интерфейса ZZZ на широких экранах не должен уменьшать плотность снегопада.
  winterBase=Math.min(440,box.width*box.height/9500+(art?10:30))*(home?2.4:1.6);
  canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);restart()
 }
 // Блики и след на стекле рисуются один раз. В кадре меняются только координаты.
 let bead;
 function rainLayer(count){
  ctx.strokeStyle='#c0e0fc';
  for(let layer=0;layer<6;layer++){
   const depth=(layer+.5)/6;
   ctx.globalAlpha=.16+depth*.37;ctx.lineWidth=.65+depth*.7;
   ctx.beginPath();
   for(let i=layer;i<count;i+=6){
    const {x,y,z}=flakes[i],fall=time*(320+(layer+z)*380/6);
    const rx=((x*(width+80)-fall*.17)%(width+80)+width+80)%(width+80)-40;
    const ry=(y*(height+60)+fall)%(height+60)-30,length=8+depth*15;
    ctx.moveTo(rx,ry);ctx.lineTo(rx-length*.17,ry+length)
   }
   ctx.stroke()
  }
  if(!bead){
   bead=document.createElement('canvas');bead.width=32;bead.height=256;
   const b=bead.getContext('2d'),trail=b.createLinearGradient(0,0,0,231);
   trail.addColorStop(0,'#def7ff00');trail.addColorStop(1,'#c7e9ff48');
   b.strokeStyle=trail;b.lineWidth=3;b.beginPath();b.moveTo(16,0);b.bezierCurveTo(10,95,21,128,16,231);b.stroke();
   const g=b.createRadialGradient(13,232,1,16,237,15);
   g.addColorStop(0,'#efffffda');g.addColorStop(.3,'#aecce938');g.addColorStop(.68,'#091f4066');g.addColorStop(1,'#d7f6ffba');
   b.fillStyle=g;b.beginPath();b.ellipse(16,237,11,15,0,0,Math.PI*2);b.fill()
  }
  for(let i=0;i<Math.floor(count/11);i++){
   const {x,y,z,a}=flakes[800+i],phase=(y+time/(10+z*17))%1;
   const slide=phase-Math.sin(phase*Math.PI*6)/(6*Math.PI);
   const r=4+z*9,px=x*width+Math.sin(a+slide*18)*1.4;
   ctx.globalAlpha=(.35+z*.44)*Math.min(1,phase*9,(1-phase)*9);
   ctx.drawImage(bead,px,(height+10)*y+slide*100-50-r*8,r,r*8)
  }
  ctx.globalAlpha=1
 }
 function paint(){
  ctx.clearRect(0,0,width,height);
  const k=current(),winter=k==='winter',leaf=k==='autumn',summer=k==='summer',rain=k==='rain';
  if(k==='off'||!w.density)return;
  const count=winter ? Math.round(winterBase*w.density/55)
    : Math.round(Math.min(360,Math.round((width*height/9500+30)*100/55*(rain?1.55:.32)))*w.density/50);
  if(rain)return rainLayer(count);
  for(let i=0;i<count;i++){
   const {x,y,z,a}=flakes[i],t=time*(.55+z*.75);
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
 const coarse=matchMedia('(pointer:coarse)');
 function tick(stamp){
  const limit=current()==='rain'?1000/60:1000/30;
  const elapsed=stamp-last;
  if(elapsed>=limit-1){time+=Math.min(.08,elapsed/1000);last=stamp;paint()}
  frame=requestAnimationFrame(tick)
 }
 function restart(){
  cancelAnimationFrame(frame);last=performance.now();paint();
  if(!document.hidden&&animated()&&w.density&&current()!=='off')frame=requestAnimationFrame(tick)
 }
 // Стереофон создаётся локально один раз при смене погоды.
 function ambience(ac,k){
  const hz=24000,n=hz*20,tau=2*Math.PI,b=ac.createBuffer(2,n,hz);
  const rain=k==='rain',fall=k==='autumn',winter=k==='winter',spring=k==='spring';
  const rand=(a,b)=>a+Math.random()*(b-a);
  for(let ch=0;ch<2;ch++){
   const out=b.getChannelData(ch);
   let low=0,mid=0,slow=0,deep=0;
   for(let i=0;i<n;i++){
    const x=Math.random()*2-1;
    low+=.055*(x-low);slow+=.008*(low-slow);mid+=.37*(x-mid);
    const t=tau*i/n,wind=.64+.2*Math.sin(3*t+.4*ch)+.13*Math.sin(7*t+1);
    deep+=.019*(slow-deep);
    const gust=.5+.5*Math.sin(2*t+.45*Math.sin(5*t)+ch*.2);
    // Ветер зимой глухой, весной и летом оставляем место птицам и сверчкам.
    out[i]=rain ? (.28*low+.068*mid+.012*x)*(.92+.07*Math.sin(t)):
     winter ? ((slow-deep)*1.25+.045*low)*wind*(.5+.7*gust):
     fall ? (.18*low+.024*(mid-low))*gust:
     (.08*low+.07*slow)*wind;
   }
   // Плавный стык петли.
   for(let i=0;i<2400;i++)out[i]=out[i]*(i/2400)+out[n-2400+i]*(1-i/2400);
  }
  const scatter=(start,duration,pan,level,sample)=>{
   const l=b.getChannelData(0),r=b.getChannelData(1),len=Math.floor(duration*hz);
   const left=level*Math.sqrt(1-pan),right=level*Math.sqrt(pan);
   for(let i=0;i<len;i++){
    const u=i/len,v=sample(i/hz,u)*Math.sin(Math.PI*u),j=(Math.floor(start*hz)+i)%n;
    l[j]+=left*v;r[j]+=right*v;
   }
  };
  if(rain){
   // Отдельные удары мелких капель и более редкие полые всплески.
   for(let i=0;i<720;i++){
    const pitch=rand(510,1780),large=i%11===0;
    let filtered=0;
    scatter(rand(0,20),large?rand(.07,.16):rand(.016,.052),Math.random(),large ? .091:.056,(t,u)=>{
     filtered+=.44*(Math.random()*2-1-filtered);
     return (filtered+(large ? .44:.12)*Math.sin(tau*t*pitch*(1+.38*u)))*Math.exp(-4*u);
    });
   }
  }else if(fall){
   for(let i=0;i<28;i++){
    const at=rand(0,20),pan=rand(.1,.9);
    for(let j=0;j<12;j++){
     let prev=0;
     scatter(at+rand(0,.7),rand(.035,.18),pan,rand(.009,.037),(t,u)=>{
      const x=Math.random()*2-1,d=x-prev;prev=x;
      return d*(1-u)*(.65+.35*Math.sin(250*t));
     });
    }
   }
  }else if(winter){
   for(let i=0;i<8;i++){
    const pitch=rand(160,295);
    scatter(rand(0,20),rand(1.3,4),Math.random(),.005,(t,u)=>
     Math.sin(tau*pitch*t+.9*Math.sin(5*t))*Math.sin(Math.PI*u));
   }
  }else if(spring){
   for(const at of [.8,4.7,10.4,16.3]){
    const pitch=rand(1750,2500),pan=rand(.15,.85);
    for(let i=0;i<4;i++)scatter(at+i*.235,rand(.09,.2),pan,.042,
      (t,u)=>Math.sin(tau*t*(pitch+i*125+370*(1-u))+.28*Math.sin(93*t)));
   }
  }else{
   for(let i=0;i<22;i++)scatter(i*.9,rand(.28,.65),Math.random(),.012,
    (t,u)=>Math.sin(tau*t*(3650+90*u))*Math.pow(.5+.5*Math.sin(tau*22*t),3));
  }
  // Выравниваем громкость при переключении сезонов с запасом для пиков.
  let sum=0,peak=0;
  for(let ch=0;ch<2;ch++){
   const samples=b.getChannelData(ch);
   for(let i=0;i<n;i++){const x=samples[i];sum+=x*x;peak=Math.max(peak,Math.abs(x))}
  }
  const scale=Math.min(.32/Math.max(.001,peak),.022/Math.sqrt(sum/(2*n)||1));
  for(let ch=0;ch<2;ch++){
   const samples=b.getChannelData(ch);
   for(let i=0;i<n;i++)samples[i]*=scale;
  }
  return b
 }
 const audioBtn=$('#wxAudio'),volume=$('#wxVolume'),hint=$('#wxHint');
 let ac,master,playing,fadeTimer;
 function rangeFill(input){
  const progress=(input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min));
  input.style.setProperty('--wx-pos',Math.min(1,Math.max(0,progress))*100+'%');
 }
 function sound(){
  const k=current(),enabled=w.sound===true,level=Math.max(0,Math.min(100,+w.wxVolume||0));
  audioBtn.disabled=volume.disabled=k==='off';
  audioBtn.textContent=enabled?'Вкл.':'Выкл.';
  audioBtn.setAttribute('aria-pressed',String(enabled));
  volume.value=level;rangeFill(volume);volume.nextElementSibling.textContent=level+'%';
  hint.textContent=({winter:'Ветер и снежная крупа',spring:'Пение птиц и ветер',summer:'Трава и сверчки',autumn:'Шорох листвы',rain:'Дождь и капли'})[k]||'Выбери погоду для звука';
  clearTimeout(fadeTimer);
  if(!enabled||!level||k==='off'||document.hidden){
   if(ac&&ac.state==='running'){
    master.gain.setTargetAtTime(0,ac.currentTime,.025);
    fadeTimer=setTimeout(()=>ac.suspend().catch(()=>{}),180);
   }
   return
  }
  try{
   if(!ac){
    const Context=window.AudioContext||window.webkitAudioContext;
    ac=new Context();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
   }
   if(ac.state!=='running'){
    if(!navigator.userActivation?.hasBeenActive){hint.textContent='Для звука нажми на страницу';return}
    ac.resume().catch(()=>{hint.textContent='Браузер заблокировал звук'});
   }
   if(playing?.k!==k){
    const source=ac.createBufferSource(),gain=ac.createGain();
    source.buffer=ambience(ac,k);source.loop=true;source.loopStart=2400/source.buffer.sampleRate;
    source.connect(gain);gain.connect(master);
    const t=ac.currentTime;
    if(playing){playing.gain.gain.setTargetAtTime(0,t,.09);playing.source.stop(t+.6)}
    gain.gain.value=0;gain.gain.setTargetAtTime(1,t,.12);source.start(t,.1);
    playing={source,gain,k}
   }
   master.gain.setTargetAtTime(level/100,ac.currentTime,.055);
  }catch{hint.textContent='Звук недоступен в этом браузере'}
 }
 for(const evt of ['click','keydown'])addEventListener(evt,()=>{
  if(w.sound&&(!ac||ac.state!=='running'))sound()
 });
 document.addEventListener('visibilitychange',sound);
 addEventListener('pageshow',sound);
 addEventListener('pagehide',()=>{if(ac)ac.suspend().catch(()=>{})});

 function apply(persist=true){
  sound();
  const k=current(),rainChange=(k==='rain')!==(doc.dataset.weather==='rain');doc.dataset.weather=k;$('#sky').style.background=gradient(w.palette);$('#sky').style.filter='brightness('+w.light+'%)';
  const rgb=colors(w.palette).map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)*w.light/100));
  const brightest=Math.max(...rgb.map(([r,g,b])=>.213*r+.715*g+.072*b));
  $('#sky').style.opacity=Math.min(1,100/Math.max(1,brightest));
  if(portrait){
   doc.style.setProperty('--portrait-sky',gradient(w.palette));
   doc.style.setProperty('--portrait-light',w.light+'%');
   doc.style.setProperty('--portrait-alpha',sky.style.opacity);
  }
  doc.dataset.motion=animated()?'on':'off';
  if(!animated())resetTilt();
  $('#motionMode').value=motion();
  updateDrifts();
  doc.style.setProperty('--wet',k==='rain'?Math.min(1,w.density/100):0);
  doc.style.setProperty('--cap',w.density?Math.min(.95,w.density/85):0);
  doc.toggleAttribute('data-lit',w.density>0);
  $('#sunControls').hidden=k!=='summer';
  for(const axis of ['X','Y'])sun.style.setProperty('--sun'+axis,Math.min(100,Math.max(0,+w['sun'+axis]))+'%');
  sun.style.opacity=k==='summer'?Math.min(1,w.density/50):0;
  $('#weatherBtn').innerHTML=icon(k)+'<span>'+seasons[k]+'</span>';
  $('#weatherInfo').textContent=(w.season==='auto'?'По календарю · ':'Вручную · ')+seasons[k]+(animated()?'':' · Без движения');
  $('#density').disabled=k==='off';
  for(const name of ['season','palette'])document.querySelectorAll('[data-'+name+']').forEach(b=>{
   b.setAttribute('aria-pressed',String(b.dataset[name]===w[name]));
   if(name==='palette')b.firstChild.style.background=gradient(b.dataset.palette)
  });
  for(const id of ['light','angle','density','sunX','sunY']){
   const input=$('#'+id);input.value=w[id];rangeFill(input);input.nextElementSibling.textContent=w[id]+(id==='angle'?'°':'%')
  }
  ;['topColor','endColor'].forEach((id,i)=>{const input=$('#'+id);input.value=colors(w.palette)[i];input.nextElementSibling.textContent=input.value.toUpperCase()});
  if(persist)try{localStorage.setItem(storeKey,JSON.stringify(w))}catch{}
  if(rainChange)size();else restart()
 }
 $('#weather').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b===audioBtn)w.sound=!w.sound;
  else if(b.id==='weatherReset')w={...defaults};
  else if(b.dataset.season)w.season=b.dataset.season;
  else if(b.dataset.palette)w.palette=b.dataset.palette;
  else return;
  apply()
 };
 $('#weather').oninput=e=>{
  const input=e.target;
  if(input===volume){
   w.wxVolume=+volume.value;sound();
   try{localStorage.setItem(storeKey,JSON.stringify(w))}catch{}
   return
  }
  if(input.id==='motionMode')w.motion=input.value;
  else if(input.type==='color'){const pair=colors(w.palette);w.topColor=pair[0];w.endColor=pair[1];w.palette='custom';w[input.id]=input.value}
  else w[input.id]=+input.value;
  apply()
 };
 addEventListener('resize',size);document.addEventListener('visibilitychange',()=>{if(current()!==doc.dataset.weather)apply();else restart()});
 reduce.addEventListener('change',apply);setInterval(()=>{if(current()!==doc.dataset.weather)apply()},60000);
// Неподвижная зона ссылки исключает дрожание у краёв наклонённой карточки.
let activeCard=null,pending=0;
function resetTilt(){
 cancelAnimationFrame(pending);
 activeCard?.classList.remove('tracking');
 activeCard=null;
}
if(home){
$('#root').addEventListener('pointermove',ev=>{
 const a=ev.target.closest('.game-hit');
 if(!a||ev.pointerType==='touch'||!animated())return resetTilt();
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

}
 addEventListener('storage',e=>{
  if(e.key!==storeKey)return;
  try{w={...defaults,...JSON.parse(e.newValue)};apply(false)}catch{}
 });
 size();apply(false)
})();
