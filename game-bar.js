// Each game supplies its existing routes and handlers. Keep the desktop header untouched.
(() => {
 const game=document.documentElement.dataset.sec;
 const mq=matchMedia('(max-width: 860px)');
 const select=s=>document.querySelector(s);
 const parent=()=>select({zzz:'.wrap > .top',gen:'body > header',nte:'.top .top-in',ef:'.ehead .top-in'}[game]);
 let state,rail,back,frame;
 // Start the first visible portraits while the game's databases are still loading.
 if(mq.matches && !location.hash && !navigator.connection?.saveData && ['zzz','nte'].includes(game)){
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
 function render(){
  const head=parent();
  if(!head)return;
  if(!mq.matches){
   head.classList.remove('ax-compact');
   rail?.remove();back?.remove();rail=back=null;
   return;
  }
  if(!state?.items.length)return;
  if(!rail){
   back=document.createElement('a');
   back.className='ax-home-link';back.href='/app.html';back.title='К разделам';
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
