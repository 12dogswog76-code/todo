// Shared navigation uses each game’s original route handlers.
(() => {
 const game=document.documentElement.dataset.sec;
 const mq=matchMedia('(max-width: 860px)');
 const select=s=>document.querySelector(s);
 const parent=()=>select({zzz:'.wrap > .top',gen:'body > header',nte:'.top .top-in',ef:'.ehead .top-in'}[game]);
 let state,rail,back,frame;
 // Start the first visible portraits while the game's databases are still loading.
 if(!document.documentElement.dataset.catalog && mq.matches && !location.hash && !navigator.connection?.saveData && ['zzz','nte'].includes(game)){
  const key='ax-grid-art-'+game;
  const pattern=game==='zzz'?/^img\/zzz\/agents\/card_\d+\.webp$/:/^img\/art\/[a-z0-9-]+\.png\?v=v\d+$/;
  try{
   const first=select('script[data-first-art]')?.dataset.firstArt.split(' ')||[];
   const urls=JSON.parse(localStorage.getItem(key)||'null')||first;
   for(const url of urls.slice(0,game==='zzz'?4:2)){
    if(typeof url!=='string'||!pattern.test(url))continue;
    const hint=document.createElement('link');
    hint.rel='preload';hint.as='image';hint.href=url;document.head.append(hint);
   }
  }catch{}
  window.axGridArt=urls=>{
   try{localStorage.setItem(key,JSON.stringify(urls.filter(u=>pattern.test(u))))}catch{}
  };
 }
 function updateTime(){
  const label=select(game==='gen'?'#urgent':'#urgentZ');
  const button=rail?.querySelector('[data-route="events"]');
  if(!button || !label)return;
  const time=label.textContent.replace(/^События\s*·\s*/,'').replace(/\s*→$/,'').trim()
   .replace(/(\d+)\s+(?=\d)/,' · ').replace(/\s+([дчм])(?:ин)?\./g,'$1');
  let span=button.querySelector('.bar-time');
  if(!time){span?.remove();return}
  if(!span){span=document.createElement('span');span.className='bar-time';button.append(span)}
  span.textContent=time;
 }
const icons=[
'M16 20v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M16 4q6 3 0 6m1 4q4 1 4 6',
'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h3',
'M5 22V3h8l1 2h7l-3 5 3 5h-8l-1-2H5',
'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 5v3m0 3v2m0 3v3',
'M7 3h10v7a5 5 0 1 1-10 0zM7 5H3q0 6 4 6M17 5h4q0 6-4 6M12 15v5m-4 1h8',
'M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z',
'M6 9Q1 1 6 2l4 6h4l4-6q5-1 0 7 4 2 3 7t-9 5-9-5 3-7M9 13v3m6-3v3',
'M4 16l7-7 4 4 6-8m-6 0h6v6M4 21h16',
'M4 9l8-5 8 5-8 5zM4 9v8l8 5 8-5V9m-8 5v8',
'M12 3l8 3v6q0 5-8 10-8-5-8-10V6zM9 12l2 2 4-5',
'M3 6h5m5 0h8M3 12h10m5 0h3M3 18h3m5 0h10M8 4h5v4H8zM13 10h5v4h-5zM6 16h5v4H6z',
'M4 9h6v12H4zM14 3h6v18h-6z',
'M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M17 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
'M3 10a9 9 0 1 1 1 7M3 4v6h6m3-3v6l4 2',
'M6 17a5 5 0 0 1 0-10 7 7 0 0 1 13 3 4 4 0 0 1-1 8M12 11v10m-4-4 4 4 4-4',
'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 1-1 3m0 2v.2',
'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15']

 const order=['','events','banner','codes','end','pull','boo','todo','mats','gear','mod','cmp','squad','hist','enka','help','map'];
 const kinds=[/агенты|эсперы|операторы/,/событи/,/баннер/,/код/,/эндгейм|испытан/,/крутк/,/банбу/,/качат|развит/,/фарм|материал/,/снаряж|оружие/,/модифик/,/сравн/,/картинк|отряд/,/истори/,/импорт|облако/,/справк/];
 let desktop;
 function sizeDesktop(){
  if(!desktop?.isConnected)return
  const factor=desktop.getBoundingClientRect().width/desktop.offsetWidth||1
  const frame=game==='nte'&&select('body > .wrap:has(#body)')
  const room=frame?(frame.clientWidth-parseFloat(getComputedStyle(frame).paddingLeft)-parseFloat(getComputedStyle(frame).paddingRight)):Math.min(innerWidth*.94/factor,1880)
  desktop.style.width=room+'px'
  desktop.style.marginLeft=(desktop.parentElement.clientWidth-room)/2+'px'
  desktop.style.setProperty('--bar-font',Math.max(11,Math.min(15,room/127))+'px')
  const box=desktop.getBoundingClientRect()
  document.documentElement.style.setProperty('--bar-end',Math.ceil((box.bottom+8)/factor)+'px')
 }
 addEventListener('resize',sizeDesktop)
 function showDesktop(head){
  if(game==='gen'||!state?.items.length)return;
  if(!desktop){
   desktop=document.createElement('nav');desktop.id='axDesktop';desktop.setAttribute('aria-label','Разделы игры');
   head.after(desktop);
   desktop.addEventListener('wheel',e=>{
    if(!e.deltaY||e.ctrlKey||desktop.scrollWidth<=desktop.clientWidth)return;
    const before=desktop.scrollLeft;desktop.scrollLeft+=e.deltaY;if(before!==desktop.scrollLeft)e.preventDefault()
   },{passive:false});
  }
  if(desktop.previousElementSibling!==head)head.after(desktop);
  const items=state.items.slice();
  if(game==='zzz')items.sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]));
  const signature=JSON.stringify(items);
  if(desktop.dataset.items!==signature){
   desktop.dataset.items=signature;
   desktop.replaceChildren(...items.map(([id,text],i)=>{
    const b=document.createElement('button');b.type='button';b.dataset.route=id;b.title=text;
    const idx=game==='zzz'?order.indexOf(id):kinds.findIndex(re=>re.test(text.toLowerCase()));
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[idx]||icons[i%icons.length]);svg.append(path);
    b.append(svg,text.replace('Импорт из игры и облако','Импорт и облако'));
    if([1,3,4].includes(idx))b.classList.add('popular');
    b.onclick=()=>state.open(id);return b
   }))
  }
  sizeDesktop()
  for(const b of desktop.children){
   if(b.dataset.route!==state.active){b.removeAttribute('aria-current');continue}
   b.setAttribute('aria-current','page')
   if(b.offsetLeft<desktop.scrollLeft||b.offsetLeft+b.offsetWidth>desktop.scrollLeft+desktop.clientWidth)desktop.scrollLeft=b.offsetLeft-desktop.clientWidth/2
  }
 }
 function render(){
  const head=parent();
  if(!head)return;
  if(!mq.matches){
   head.classList.remove('ax-compact');
   rail?.remove();back?.remove();rail=back=null;showDesktop(head);
   return;
  }
  desktop?.remove();desktop=null;
  if(!state?.items.length)return;
  if(!rail){
   back=document.createElement('a');
   back.className='ax-home-link';back.href=document.documentElement.dataset.catalog==='sp'?'../app.html':'/app.html';back.title='К разделам';
   back.setAttribute('aria-label',back.title);
   back.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 12 3l9 8v9H15v-6H9v6H3Z"/></svg>';
   rail=document.createElement('div');rail.id='axGameBar';rail.setAttribute('role','navigation');
   rail.setAttribute('aria-label','Разделы игры');
   head.append(back,rail);
   head.classList.add('ax-compact');
  }
  const {items,active}=state;
  const signature=JSON.stringify(items);
  if(rail.dataset.list!==signature){
   const scroll=rail.scrollLeft;
   rail.replaceChildren(...items.map(([id,text])=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.route=id;button.textContent=text;
    button.onclick=()=>state.open(id);
    return button;
   }));
   rail.scrollLeft=scroll;rail.dataset.list=signature;
  }
  updateTime();
  for(const button of rail.children){
   const current=button.dataset.route===active;
   if(current && !button.hasAttribute('aria-current')){
    button.setAttribute('aria-current','page');
    const left=button.offsetLeft-rail.scrollLeft;
    if(left<0||left+button.offsetWidth>rail.clientWidth)
     rail.scrollLeft=button.offsetLeft-(rail.clientWidth-button.offsetWidth)/2;
   }else if(!current)button.removeAttribute('aria-current');
  }
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(render)}
 window.axGameBar=(items,active,open)=>{state={items,active,open};schedule()};
 mq.addEventListener('change',schedule);
 document.addEventListener('DOMContentLoaded',()=>{
  const urgent=select(game==='gen'?'#urgent':'#urgentZ');
  if(urgent)new MutationObserver(updateTime).observe(urgent,{childList:true,subtree:true,characterData:true});
  if(game!=='ef')return;
  const menu=select('#toolsDrop');
  function sync(){
   const buttons=[select('#logo'),...menu.querySelectorAll('button[data-tab],button[data-tl]')];
   const items=buttons.map((b,i)=>[String(i),i?b.firstChild.textContent.trim():'Операторы']);
   const active=Math.max(0,buttons.findIndex(b=>b.classList.contains('on')));
   window.axGameBar(items,String(active),id=>buttons[Number(id)].click());
  }
  new MutationObserver(sync).observe(menu,{childList:true});
  if(menu.children.length)sync();
 });
})();
