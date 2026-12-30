// PatPat by LopyMine, assets and license in patpat/NOTICE.txt
let audio,samples,playing=[],generation=0,cleanup
const handImage=new Image()
handImage.src=new URL('./patpat/patpat.png',import.meta.url).href
export function stop(){
 generation++;cleanup?.();cleanup=null
 for(const src of playing)src.stop()
 playing=[]
}
export function prepare(){
 try{
  audio??=new AudioContext()
  if(!samples)samples=Promise.all(['pat','pat1','pat2'].map(async name=>{
   const res=await fetch(new URL('./patpat/'+name+'.ogg',import.meta.url),{credentials:'omit',redirect:'error'})
   if(!res.ok)throw Error('pat')
   return audio.decodeAudioData(await res.arrayBuffer())
  })).catch(()=>{samples=null;return []})
  return samples
 }catch{return Promise.resolve([])}
}
export async function play(box,portrait,agent=null){
 stop()
 const id=generation
 let clips=[]
 try{
  const loaded=prepare()
  clips=await Promise.race([Promise.all([audio.resume(),loaded]).then(([,data])=>data),new Promise(resolve=>setTimeout(()=>resolve([]),220))])
 }catch{}
 if(id!==generation||!box.isConnected||!portrait)return
 const hand=document.createElement('span')
 hand.className='pat-hand'
 hand.setAttribute('aria-hidden','true')
 hand.style.cssText='display:block;position:absolute;pointer-events:none;z-index:20;background:url("'+handImage.src+'") no-repeat 50% 0 / 500% 100%;'+
  (agent?'':'left:-16%;top:-23%;width:122%;height:108%')
 if(agent){
  // Привязка к точке касания учитывает смещённые головы и масштаб WebView.
  const w=Math.min(box.clientWidth*.29,box.clientHeight*.31),h=w*.89
  const x=Math.min(box.clientWidth-w,Math.max(0,agent.x*box.clientWidth-w*.66))
  const y=Math.max(-h*.17,agent.y*box.clientHeight-h*.93)
  Object.assign(hand.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
 }
 hand.style.setProperty('display','block','important')
 hand.style.setProperty('opacity','1','important')
 hand.style.setProperty('visibility','visible','important')
 box.classList.add('pat')
 box.append(hand)
 let explicit=agent
 try{explicit||=localStorage.getItem('ax-zzz-pat')==='1'}catch{}
 const reduced=!explicit&&matchMedia('(prefers-reduced-motion: reduce)').matches
 let moving=portrait,restore=()=>{}
 if(agent&&!reduced){
  const img=portrait.querySelector('img')
  if(img?.naturalWidth){
   const cut=Math.min(.66,Math.max(.18,agent.y+.115))
   const bounds=portrait.getBoundingClientRect(),area=img.getBoundingClientRect()
   const split=100*(bounds.top+bounds.height*cut-area.top)/area.height
   const clip=img.style.clipPath,transform=img.style.transform,transition=img.style.transition
   const frozen=getComputedStyle(img).transform
   img.style.transition='none';img.style.transform=frozen
   moving=document.createElement('span')
   moving.style.cssText='position:absolute;inset:0;pointer-events:none;display:block;clip-path:inset(0 0 '+(100-100*cut)+'% 0);transform-origin:50% '+(100*cut)+'%'
   const copy=img.cloneNode(false)
   copy.removeAttribute('id');copy.removeAttribute('data-pic');copy.loading='eager'
   copy.style.transform=frozen
   copy.style.transition='none'
   moving.append(copy);portrait.append(moving)
   img.style.clipPath='inset('+Math.max(0,split-1)+'% 0 0 0)'
   restore=()=>{img.style.clipPath=clip;img.style.transition=transition;img.style.transform=transform;moving.remove()}
  }
 }
 const prev=moving.style.scale
 let timer
 cleanup=()=>{
  clearTimeout(timer);hand.remove();box.classList.remove('pat')
  moving.style.scale=prev;restore()
 }
 // Explicit frame positions keep the contact pose visible even when CSS animations are disabled.
 const start=performance.now()
 function frame(){
  const elapsed=performance.now()-start
  if(elapsed>=720||!box.isConnected){stop();return}
  const index=Math.floor(elapsed/48)%5
  hand.style.backgroundPositionX=index*25+'%'
  const amount=reduced?0:[0,.48,1,.62,0][index]
  moving.style.scale=(1+(agent ? 0 : .085)*amount)+' '+(1-(agent ? .19 : .23)*amount)
  timer=setTimeout(frame,48-elapsed%48)
 }
 frame()
 if(!clips.length)return
 const gain=audio.createGain();gain.gain.value=.38;gain.connect(audio.destination)
 const when=audio.currentTime+.096
 clips.forEach((clip,i)=>{
  const src=audio.createBufferSource();src.buffer=clip;src.connect(gain);src.start(when+i*.24);playing.push(src)
 })
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
