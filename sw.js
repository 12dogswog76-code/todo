// service worker «Мои дела»: уведомления + офлайн-режим (PWA)
// Этот файл выкладывается отсюда (он в списке $files в deploy-zzz.ps1), локальная
// копия сверена с боевой. При замене картинок обязательно поднимать CACHE.
// v5: страницы кэшируются каждая под своим адресом (задачи / деньги / ZZZ) + картинки ZZZ
// v8: карточки агентов переведены на card_*.webp / hero_*.webp вместо полноразмерных
// art_*.png. Версию обязательно поднимать при любой замене картинок — ветка /img/zzz/
// работает cache-first, иначе браузер вечно отдаёт старый файл под тем же именем.
// v21: справочник Endfield переехал на свою базу (ef/data/), свои картинки
// (ef/img/) и карту (ef/map/). Картинки и тайлы — в кэше картинок, cache-first;
// данные и код раздела — сеть в приоритете, как у остальных.
// v17: появилась оболочка app.html — одна иконка на все разделы, и офлайн
// докачивается оттуда пачками в кэш картинок.
// v16: код страниц переехал в отдельные файлы (*-app.js). Они кэшируются как
// данные — сеть в приоритете: иначе браузер отдал бы новую страницу со старым
// скриптом, и это худшая из возможных комбинаций.
// v15: в офлайн уехал и справочник NTE — страница, её данные и манифест.
// Картинки NTE (их больше сотни мегабайт) в предзагрузку не идут: они
// оседают в кэше картинок по мере просмотра, как и у ZZZ.
// v14: появился обработчик push. Без него уведомления не показывались вовсе:
// воркер их исправно отправлял, браузер исправно получал, а показать было
// некому — сюда доезжало событие, которое никто не слушал.
const CACHE = 'moi-dela-v136';
// Картинки — в отдельном кэше без номера версии. Раньше они лежали вместе со
// страницами, и при каждом обновлении сайта старый кэш удалялся целиком: браузер
// заново тянул около десяти мегабайт артов и значков. На хорошем канале это
// незаметно, на плохом — минуты пустых карточек.
const IMG_CACHE = 'moi-dela-img';
// Побочный эффект: картинка, заменённая под тем же именем, не обновлялась
// никогда — кэш картинок cache-first и смену CACHE переживает (так застряли
// card_/hero_*.webp от 24.10). Сносить кэш целиком нельзя: в нём докачанный
// офлайн на сотни мегабайт. Поэтому при активации из него удаляется только
// перечисленное здесь: полный путь файла или папка со слэшем на конце. Список
// пополняет агент (агент.ps1) при выкладке, когда меняется существующая
// картинка; вместе с ним поднимается CACHE, иначе активации не будет.
const IMG_STALE = [];
const ASSETS = ['./sp/index.html','./sp/catalog.css','./sp/zzz-base.css','./sp/snapshot.json','./sp/tools.js','./sp/art/logo.svg','./sp/art/open.svg','./sp/characters.js','./sp/builds.js','./sp/schedule.js','./sp/materials.js','./sp/reference.js','./sp/progress.js','./sp/farm.js','./sp/codes.js','./sp/catalog.js','./sp/library.js','./sp/art/cinderella.webp','./', './index.html', './money.html', './zzz.html', './zzz-db.json',
                './zzz-extra.json', './zzz-guide.json', './zzz-tier.json', './zzz-mats.json', './zzz-mat-icons.json', './manifest.json', './icon.svg',
                './manifest-zzz.json',
                './todo-app.js', './money-app.js', './zzz-app.js',
                './app.html', './app-shell.js', './assistant.js', './miyabi.png','./pat-player.js','./patpat/patpat.png','./patpat/pat.ogg','./patpat/pat1.ogg','./patpat/pat2.ogg','./patpat/LICENSE.txt','./patpat/GPL-3.0.txt','./patpat/NOTICE.txt', './game-bar.js','./game-bar.css', './app-news.js', './inbox-binding.js', './local-profile.js', './sync-storage.js', './home.js', './home.css','./weather.css','./disclosure.css','./home-events.json', './focus.css', './focus.js', './zzz-events.json', './work.js', './zxing.js', './finance.js', './manifest-app.json',
                // оболочка: арты плиток и шрифты (берутся из NTE)
                './img/app/zzz.webp', './img/app/nte.webp', './img/app/ef.webp', './img/app/mark.svg', './img/app/favicon.svg', './img/app/icon.svg', './img/app/icon-192.png',
                './nte/fonts/oswald-cyr.woff2', './nte/fonts/oswald-latin.woff2',
                './nte/fonts/inter-cyr.woff2', './nte/fonts/inter-latin.woff2',
                './menu.js', './install.js',
                // общий облик всех разделов (редизайн 28.10.2026)
                './design.css',
  './states.js',
                './manifest-money.json', './offline-list.json',
                // справочник NTE: страница и данные, без картинок
                './gen/','./gen/index.html','./gen/app.js','./gen/snapshot.js','./gen/style.css','./gen/db.json','./gen/agenda.json','./nte/', './nte/index.html', './nte/app.js', './nte/manifest.json',
                './nte/nte-db.json', './nte/nte-guide.json', './nte/nte-gear.json',
                './nte/nte-ru.json', './nte/nte-city.json', './nte/nte-map.json',
                './nte/nte-awaken.json', './nte/nte-build.json', './nte/nte-skills.json',
                './nte/nte-art.json', './nte/nte-i18n.json', './nte/nte-ev-ru.json',
                './nte/bid.js', './nte/nte-bid.json',
                // справочник Endfield: страница, код и база. Арты операторов
                // лежат на чужих сайтах, в офлайн-кэш не кладутся
                './ef/', './ef/index.html', './ef/boot-app.js',
                './ef/manifest.json', './ef/icon.svg',
                './ef/font/efsans-bold.woff2', './ef/data/ef-db.json', './ef/data/ef-tools.json',
                './ef/data/ef-map.json', './ef/data/ef-factory.json', './ef/data/ef-forge.json'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c=>{
      // Не загружаем неизменившиеся ресурсы оболочки при смене CACHE.
      // Список берём с сервера ровно один раз, до обработки очереди.
      let revisions;
      try {
        const manifest=await offlineManifest();
        revisions=manifest.revisions;
        await c.put('./offline-list.json',manifest.response);
      } catch {}
      const queue=ASSETS.filter(path=>path!=='./offline-list.json');
      await Promise.all([1,2,3].map(async()=>{while(queue.length){
        const path=queue.shift(),hash=revisions?.[path.slice(2)];
        try{
          if(hash){
            const old=await caches.match(path);
            if(await sameOfflineContent(old,hash)){await c.put(path,old);continue}
          }
          const res=await fetch(path,{priority:'low',redirect:'error',signal:AbortSignal.timeout(9000)});
          if(res.ok&&(!hash||await sameOfflineContent(res,hash)))await c.put(path,res)
        }catch{}
      }}))
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      // кэш картинок переживает смену версии, чистим только старые оболочки
      Promise.all(keys.filter(k => k !== CACHE && k !== IMG_CACHE && k !== 'ax-startup').map(k => caches.delete(k)))
    ).then(() => caches.open(IMG_CACHE)).then(c => c.keys().then(reqs => Promise.all(
      // заменённые картинки — вон из кэша, остальной офлайн не трогаем
      reqs.filter(r => {
        const p = new URL(r.url).pathname;
        return IMG_STALE.some(s => s.endsWith('/') ? p.indexOf(s) === 0 : p === s);
      }).map(r => c.delete(r))
    ))).catch(() => {}).then(() => clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // облако и прочие чужие домены не трогаем
  if (url.origin !== location.origin || e.request.method !== 'GET') return;

  // Прокси к Enka (Cloudflare Worker на /api/zzz/*) обходим стороной: это живые
  // данные, кешировать их здесь нельзя — иначе после прокачки трекер будет
  // показывать вчерашнюю витрину. Свой кеш у воркера уже есть.
  if (url.pathname.indexOf('/api/') === 0 || url.pathname.startsWith('/releases/')) return;

  // При ручной загрузке проверка SHA-256 в app-shell.js идёт до записи в кэш.
  if(e.request.headers.get('X-AlexTask-Offline')==='verify')return;

  // В Windows OCR доступен из постоянного кэша.
  if (url.pathname.startsWith('/nte/ocr/')) {
    e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));return;
  }

  // Переживает смену версии оболочки. Новая версия обновляется в фоне.
  if(['/nte/start.json','/ef/data/ef-db.json','/nte/map-z4.json'].includes(url.pathname)){
    const stored=caches.open('ax-startup');
    const exact=stored.then(c=>c.match(e.request)).catch(()=>null);
    const stale=stored.then(c=>c.match(e.request,{ignoreSearch:true})).catch(()=>null);
    const update=exact.then(async hit=>{
      if(hit)return hit;
      const response=await fetch(e.request,{signal:AbortSignal.timeout(16000)});
      if(!response.ok)throw Error('startup');
      const data=await response.clone().json();
      if(!(url.pathname.includes('start.json')?data?.length===13&&data[0]?.agents&&data[5]?.map:url.pathname.includes('map-z4')?data?.length===36:data?.персонажи?.length))throw Error('invalid');
      try{
        const cache=await stored;
        await cache.put(e.request,response.clone());
        for(const k of await cache.keys())if(new URL(k.url).pathname===url.pathname&&k.url!==e.request.url)await cache.delete(k);
      }catch{}
      return response
    });
    e.waitUntil(update.then(()=>{},()=>{}));
    e.respondWith((async()=>{
      const old=await stale;
      if(!old)return update.catch(async()=>await caches.match(e.request,{ignoreSearch:true})||Response.error());
      return Promise.race([update.catch(()=>old),new Promise(resolve=>setTimeout(()=>resolve(old),600))])
    })());return;
  }
  if (e.request.mode === 'navigate') {
    // Страница: сеть в приоритете, офлайн — из кэша.
    //
    // Отдать кэш, если сеть не ответила за 6 секунд, — но не бросать при этом
    // саму загрузку: она продолжается и кладёт свежую страницу в кэш, так что
    // следующее открытие будет уже свежим. Без этого получался замкнутый круг:
    // сеть тормозит -> отдаём старую страницу -> в ней старый код, который
    // тормозит ещё сильнее, и новая версия не доезжает вообще никогда.
    e.respondWith((async () => {
      const net = fetch(e.request,{cache:'no-cache'}).then(r => {
        if (r && r.ok && !r.redirected && !url.search &&
            !/\b(private|no-store)\b/i.test(r.headers.get('Cache-Control') || '')) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return r;
      });
      // Параметры перехода остаются в адресной строке. Офлайн берём только чистую оболочку.
      const shell = url.pathname.endsWith('/') ? url.pathname+'index.html' : url.pathname;
      const cached = await (await caches.open(CACHE)).match(url.origin + url.pathname)
        || await caches.match(url.origin + shell);
      if (!cached) {
        // в кэше пусто — ждём сеть до конца, иначе показывать нечего
        // Если сети нет и страницы в кэше ещё не было — отдаём ту оболочку,
        // которая ближе по адресу: с /nte/ логично показать справочник, а не
        // список дел.
        return net.catch(() => caches.match(
          url.pathname.indexOf('/sp/') === 0 ? './sp/index.html' :
          url.pathname.indexOf('/gen/') === 0 ? './gen/index.html' :
          url.pathname.indexOf('/nte/') === 0 ? './nte/index.html' :
          url.pathname.indexOf('/ef/') === 0 ? './ef/index.html' : './index.html'));
      }
      const slow = new Promise(res => setTimeout(() => res(null), 1000));
      const first = await Promise.race([net.catch(() => null), slow]);
      return !first || first.status >= 500 ? cached : first;
    })());
    return;
  }

  // Разовая проверка старых непрозрачных миниатюр агента без потери офлайн-копии.
  if(/^\/img\/zzz\/agents\/card_\d+\.webp$/.test(url.pathname)){
    e.respondWith((async()=>{
      const store=await caches.open(IMG_CACHE),old=await store.match(e.request);
      // В поставке карточки VP8X с флагом альфа. Уже прозрачные файлы не перекачиваем.
      if(old){
        const header=new Uint8Array(await old.clone().arrayBuffer());
        if(header[15]===88&&(header[20]&16))return old
      }
      try{
        const res=await fetch(e.request,{cache:'reload',signal:AbortSignal.timeout(12000)});
        if(!res.ok)return old||res;
        const header=new Uint8Array(await res.clone().arrayBuffer());
        if(header[15]===88&&(header[20]&16))await store.put(e.request,res.clone()).catch(()=>{});
        return res
      }catch{return old||Response.error()}
    })());
    return
  }
  // Картинки ZZZ: кэш в приоритете (их много, они не меняются) и живут в своём
  // кэше, который не сбрасывается при обновлении сайта.
  if (/^\/sp\/(art|items)\//.test(url.pathname) || url.pathname.indexOf('/img/zzz/') !== -1 || url.pathname.indexOf('/gen/img/') !== -1 || url.pathname.indexOf('/nte/img/') !== -1 ||
      url.pathname.indexOf('/ef/img/') === 0 || url.pathname.indexOf('/ef/map/') === 0) {
    e.respondWith(
      caches.open(IMG_CACHE).then(c => c.match(e.request).then(hit => {
        if(hit || !url.search || !/^\/nte\/img\/(espers|art)\//.test(url.pathname))return hit;
        return c.match(url.pathname);
      }).then(cached => cached ||
        fetch(e.request).then(r => {
          if (r.ok) { const c2 = r.clone(); c.put(e.request, c2).catch(() => {}); }
          return r;
        }).catch(() => c.match(e.request,{ignoreSearch:true}))
      ))
    );
    return;
  }

  // данные трекера: сеть в приоритете. Раньше они отдавались из кэша, и после
  // пересборки zzz-extra.json на сайте ещё сутки могли жить старые прибавки ядра
  // zzz-mats и zzz-mat-icons сюда добавлены 25.10: раньше шли веткой «кэш,
  // потом фон», и первое открытие после пересборки показывало старые цены
  // В предзагрузке путь без ?v=. При сбое сети ищем его в кэше текущего выпуска.
  if ((['/zzz-db.json','/zzz-guide.json'].includes(url.pathname)||/\.(js|css)$/.test(url.pathname)) && /^v?\d+$/.test(url.searchParams.get('v'))) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(e.request);
      if (hit) return hit;
      try {
        const res = await fetch(e.request,{signal:AbortSignal.timeout(12000)});
        if(res.status>=500)return await offlineAsset(c,url.pathname)||res;
        if (res.ok && /json|javascript|css/i.test(res.headers.get('content-type') || '')) {
          await c.put(e.request, res.clone()).catch(() => {});
        }
        return res;
      } catch (e) { return await offlineAsset(c,url.pathname) || Response.error(); }
    })());
    return;
  }
  if (/zzz-(db|extra|guide|tier|mats|mat-icons)\.json$/.test(url.pathname) ||
      /\/nte\/nte-[a-z-]+\.json$/.test(url.pathname) ||
      /-?app\.js$/.test(url.pathname) ||
      // стили и общие скрипты (29.10.2026): раньше шли веткой «кэш в приоритете»
      // с запасным поиском без ?v= — и вечно отдавали design.css из предзагрузки,
      // новый облик в окне приложения не появлялся
      /\.(css|js)$/.test(url.pathname) ||
      url.pathname === '/sp/snapshot.json' || url.pathname === '/gen/db.json' || url.pathname.indexOf('/ef/data/') === 0 || /\/ef\/[a-z-]+\.js$/.test(url.pathname)) {
    e.respondWith((async()=>{
      const c=await caches.open(CACHE);
      let r;
      try { r=await fetch(e.request,{cache:/\.(js|css)$/.test(url.pathname)?'no-cache':e.request.cache,signal:AbortSignal.timeout(10000)}); } catch {}
      if(!r||r.status>=500)return await c.match(e.request)||await offlineAsset(c,url.pathname)||r||Response.error();
      if(r.ok)await c.put(e.request,r.clone()).catch(()=>{});
      return r;
    })());
    return;
  }

  // остальное (иконка, манифест): кэш в приоритете, фоном обновляем.
  // Копию ответа снимаем сразу: тело читается ровно один раз, и если звать
  // clone() уже после того, как ответ ушёл странице, он падает с ошибкой —
  // а вместе с ним падал и весь обработчик, подсовывая старый файл из кэша.
  e.respondWith(
    // ignoreSearch запасным: файлы подключаются с ?v=, а в предзагрузке лежат без хвоста
    caches.match(e.request).then(c => c || caches.match(e.request, { ignoreSearch: true })).then(cached => {
      const net = fetch(e.request).then(r => {
        if (r && r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return r;
      }).catch(() => cached);
      return cached || net;
    })
  );
});

// Приход уведомления. Воркер шлёт JSON вида {title, body, url, tag}; если по
// какой-то причине тела нет, показываем хотя бы заголовок — молча проглатывать
// push нельзя, браузер за это ругается своим «сайт обновился в фоне».
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; }
  catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'alextask.ru';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: './icon.svg',
    badge: './icon.svg',
    tag: d.tag || 'alextask',
    renotify: true,
    data: { url: d.url || './' }
  }));
});

// клик по уведомлению — открыть нужную страницу или сфокусировать уже открытую
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const цель = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
      for (const w of ws) {
        // окно с нужным разделом уже открыто — просто выводим его вперёд
        if (w.url.indexOf(цель) >= 0 && 'focus' in w) return w.focus();
      }
      for (const w of ws) {
        if ('navigate' in w && 'focus' in w) return w.navigate(цель).then(x => x && x.focus());
      }
      return clients.openWindow(цель);
    })
  );
});


// Обновление запускает оболочка Windows или установленное Android-приложение. Профили, API и чужие домены не входят в список.
let syncTask,lastSync=0;
const checkpoint='/__ax_offline_revisions';
async function syncReport(data){
 for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true}))
  if(new URL(client.url).pathname==='/app.html')client.postMessage({type:'ax-cache-state',...data})
}
async function fileDigest(res){
 const hash=await crypto.subtle.digest('SHA-256',await res.arrayBuffer());
 return btoa(String.fromCharCode(...new Uint8Array(hash)))
}
async function offlineAsset(cache,path){
 return await cache.match(path)||await (await caches.open(IMG_CACHE)).match(path);
}
async function sameOfflineContent(response,hash){
 if(response?.status!==200)return false;
 try{return await fileDigest(response.clone())===hash}catch{return false}
}
async function offlineManifest(){
 const manifest=await fetch('/offline-list.json',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!manifest.ok)throw Error('offline-list');
 const {groups,revisions}=await manifest.clone().json();
 const paths=[...new Set(Object.values(groups).flat())];
 if(!paths.length||!paths.every(p=>typeof p==='string'&&/^[\w.-]+(?:\/[\w.-]+)*$/.test(p)&&!p.split('/').some(s=>s==='.'||s==='..')&&!/^(api|releases)\//i.test(p)&&/^[A-Za-z0-9+/]{43}=$/.test(revisions?.[p])))throw Error('offline-list format');
 return {paths,revisions,response:manifest};
}
async function syncFiles(){
 const {paths,revisions}=await offlineManifest();
 const cache=await caches.open(IMG_CACHE);
 const shell=await caches.open(CACHE);
 const shellKeys=new Set((await shell.keys()).map(k=>k.url));
 const previous=await (await cache.match(checkpoint))?.json().catch(()=>({}))||{};
 const keys=new Set((await cache.keys()).map(k=>k.url));
 const present=Object.create(null),queue=[];
 for(const p of paths){
  const found=keys.has(new URL(p,self.location.href).href);
  if(found&&previous[p]===revisions[p])present[p]=previous[p];
  else queue.push({p,found})
 }
 let done=paths.length-queue.length,fail=0,downloaded=0;
 await syncReport({done,total:paths.length});
 const start=Date.now();
 for(let offset=0;offset<queue.length;offset+=3){
  if(!navigator.onLine||fail>=9||Date.now()-start>48000)break;
  await Promise.all(queue.slice(offset,offset+3).map(async({p,found})=>{
   try{
    const old=found?await cache.match(p):null;
    if(!await sameOfflineContent(old,revisions[p])){
     // При установке новая оболочка уже могла получить файл из сети.
     const saved=shellKeys.has(new URL(p,self.location.href).href)?await shell.match(p):null;
     if(await sameOfflineContent(saved,revisions[p]))await cache.put(p,saved);
     else {
      const res=await fetch('/'+p,{cache:'no-cache',redirect:'error',priority:'low',signal:AbortSignal.timeout(30000)});
      if(!await sameOfflineContent(res,revisions[p]))throw Error('content');
      await cache.put(p,res);
      if(!res.headers.has('X-AlexTask-Pack'))downloaded++
     }
    }
    present[p]=revisions[p];done++
   }catch{fail++}
  }));
  if(offset%60===57){
   await cache.put(checkpoint,new Response(JSON.stringify(present)));
   await syncReport({done,total:paths.length})
  }
 }
 if(queue.length)await cache.put(checkpoint,new Response(JSON.stringify(present)));
 if(done===paths.length)lastSync=Date.now();
 await syncReport({done,total:paths.length,downloaded,error:fail>0})
}
self.addEventListener('message',event=>{
 if(event.data!=='ax-sync-offline'||!event.source?.url||new URL(event.source.url).origin!==location.origin)return;
 if(Date.now()-lastSync<300000)return;
 if(!syncTask)syncTask=syncFiles().catch(()=>syncReport({error:true})).finally(()=>{syncTask=null});
 event.waitUntil(syncTask)
});
