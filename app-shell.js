// Оболочка приложения: выбор раздела и загрузка сайта в офлайн.
//
// Зачем отдельная страница. Каждый раздел ставится как своё приложение, и это
// удобно на телефоне. Но на компьютере хочется одну иконку, из которой
// открывается всё. Эта страница и есть такая иконка: её scope — весь сайт,
// поэтому переходы в разделы остаются в том же окне, без адресной строки.
//
// В клиенте Windows загрузка автоматическая, в браузере остаётся выбор групп.
const $ = id => document.getElementById(id);
const IMG_CACHE = 'moi-dela-img';      // тот же кэш, что у service worker
const LS_OFF = 'alextask-offline';     // что уже скачано

// Группы показываем в этом порядке и с понятными подписями. Ключи — из
// offline-list.json, его собирает build-offline-list.ps1 вместе с деплоем.
const ИМЕНА = {
  'sp': ['Silver Palace', 'персонажи, сборки, отряды и экипировка'],
  'gen': ['Genshin Impact', 'персонажи, сборки, иллюстрации и события'],
  'основа':        ['Страницы и код', 'нужны всегда'],
  'данные-zzz':    ['Данные ZZZ', 'агенты, сборки, тир-лист'],
  'nte':           ['Данные справочника', 'эсперы, вещи, город, карта'],
  'ef':            ['Данные Endfield', 'операторы, карта, фабрика, инструменты'],
  'картинки-zzz':  ['Картинки ZZZ', 'агенты, диски, движки'],
  'картинки-nte':  ['Картинки справочника', 'арты, значки, дома, машины'],
  'карта-nte':     ['Плитки карты', 'нужны только для карты города'],
  'картинки-ef':   ['Картинки Endfield', 'портреты, значки, предметы'],
  'карта-ef':      ['Карта Endfield', 'тайлы подложки интерактивной карты'],
  'движок-ocr':    ['Распознавание', 'чтение характеристик со скринов']
};
const ПОУМОЛЧАНИЮ = ['основа', 'данные-zzz', 'nte', 'ef', 'gen', 'sp', 'картинки-zzz', 'картинки-nte', 'картинки-ef'];

let СПИСОК = null;      // содержимое offline-list.json
let идёт = false;       // качаем прямо сейчас
let стоп = false;

function мб(n) { return (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' МБ'; }
function скачано() {
  try { return JSON.parse(localStorage.getItem(LS_OFF)) || {}; } catch (e) { return {}; }
}

// У старых отметок нет хеша. Предлагаем проверить группу повторно.
// Совпадающие файлы при такой проверке останутся локальными.
async function офлайнХеш(данные) {
  const digest = await crypto.subtle.digest('SHA-256', данные);
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}
async function подписьГруппы(g) {
  const список = СПИСОК.groups[g].map(path => [path, СПИСОК.revisions[path]]);
  return офлайнХеш(new TextEncoder().encode(JSON.stringify(список)));
}
async function сверить() {
  const было = скачано(), есть = {};
  if (!Object.keys(было).length) return есть;
  const cache = await caches.open(IMG_CACHE);
  const keys = new Set((await cache.keys()).map(k => k.url));
  for (const g of Object.keys(ИМЕНА)) {
    const paths = СПИСОК.groups[g];
    if (было[g] && paths?.length && было[g] === await подписьГруппы(g) &&
        paths.every(path => keys.has(new URL(path,location.href).href))) есть[g] = было[g];
  }
  return есть;
}
async function отметить(группы) {
  const o = скачано();
  for (const g of группы) o[g] = await подписьГруппы(g);
  try { localStorage.setItem(LS_OFF, JSON.stringify(o)); } catch {}
}
async function загрузитьСписок() {
  $('go').disabled = true;
  let было;
  try {
    const r = await fetch('offline-list.json', { cache:'no-store', redirect:'error',
      headers:{'X-AlexTask-Offline':'verify'}, signal:AbortSignal.timeout(20000) });
    if (!r.ok) throw Error();
    const список = await r.json();
    const { groups, revisions } = список;
    const known = Object.keys(ИМЕНА).filter(g => groups?.[g]?.length);
    if (!known.length || !known.every(g => Array.isArray(groups[g]) && groups[g].every(path =>
      typeof path === 'string' && /^[\w.-]+(?:\/[\w.-]+)*$/.test(path) &&
      !path.split('/').some(s => s === '.' || s === '..') && !/^(?:api|releases)\//i.test(path) &&
      /^[A-Za-z0-9+/]{43}=$/.test(revisions?.[path])))) throw Error();
    СПИСОК = список;
    было = await сверить();
  } catch {
    СПИСОК = null;
    $('size').textContent = 'Не удалось проверить обновления. Сохранённые файлы доступны без сети.';
    $('groups').innerHTML = '';
    $('stop').disabled = true;
    return;
  }
  $('go').disabled = false;
  const прежде = скачано();
  $('groups').innerHTML = Object.keys(ИМЕНА).filter(g => (СПИСОК.groups[g] || []).length)
    .map(g => {
      const n = СПИСОК.groups[g].length;
      const есть = было[g];
      return '<label class="g"><input type="checkbox" data-g="' + g + '"' +
        ((прежде[g] || ПОУМОЛЧАНИЮ.includes(g)) && !есть ? ' checked' : '') + '>' +
        '<div><b>' + ИМЕНА[g][0] + '</b><div style="color:var(--tx2);font-size:11px">' +
        ИМЕНА[g][1] + '</div></div>' +
        '<em>' + n + (есть ? ' ✓' : прежде[g] ? ' · обновить' : '') + '</em></label>';
    }).join('');
  const всего = Object.values(СПИСОК.groups).reduce((n, l) => n + l.length, 0);
  $('size').innerHTML = 'файлов на сайте: <b>' + всего + '</b> · ' +
    'скачано групп: <b>' + Object.keys(было).length + '</b> из ' + Object.keys(ИМЕНА).length;
}

// Кладём в кэш пачками: браузер не любит тысячу одновременных запросов, а по
// одному это слишком долго. Восемь за раз — золотая середина.
async function качать(файлы, шаг) {
  const cache = await caches.open(IMG_CACHE);
  const оболочки = (await caches.keys()).filter(name => /^moi-dela-v\d+$/.test(name));
  const shell = оболочки.length ? await caches.open(оболочки.at(-1)) : null;
  const вОболочке = new Set(shell ? (await shell.keys()).map(req => req.url) : []);
  let сделано = 0, ошибок = 0, загружено = 0;
  const пачка = 8;
  for (let i = 0; i < файлы.length; i += пачка) {
    if (стоп) break;
    await Promise.all(файлы.slice(i, i + пачка).map(async путь => {
      try {
        const уже = await cache.match(путь);
        const хеш = СПИСОК.revisions[путь];
        if (уже && уже.status === 200 && await офлайнХеш(await уже.arrayBuffer()) === хеш) {
          сделано++; return;
        }
        if (вОболочке.has(new URL(путь,location.href).href)) {
          const копия = await shell.match(путь);
          if (копия?.status === 200 && await офлайнХеш(await копия.clone().arrayBuffer()) === хеш) {
            await cache.put(путь, копия);
            сделано++; return;
          }
        }
        // Запрос проходит мимо cache-first веток SW. Старый файл заменяем
        // только после проверки полного ответа, включая повтор после обрыва.
        const r = await fetch(путь, { cache:'no-cache', redirect:'error',
          headers:{'X-AlexTask-Offline':'verify'}, signal:AbortSignal.timeout(30000) });
        if (r.status !== 200 || await офлайнХеш(await r.clone().arrayBuffer()) !== хеш) throw Error();
        await cache.put(путь, r);
        загружено++;
      } catch (e) { ошибок++; }
      сделано++;
    }));
    шаг(сделано, ошибок);
  }
  return { сделано, ошибок, загружено };
}

async function поехали() {
  if (идёт || !СПИСОК) return;
  const группы = [...document.querySelectorAll('[data-g]')].filter(x => x.checked).map(x => x.dataset.g);
  if (!группы.length) { $('say').textContent = 'отметь, что скачивать'; return; }
  идёт = true; стоп = false;
  // Без «постоянного» хранилища браузер вправе выкинуть кэш при нехватке места.
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  $('go').disabled = true; $('stop').disabled = false;
  const файлы = [...new Set(группы.flatMap(g => СПИСОК.groups[g]))];
  let последнее = 0;
  const t0 = Date.now();
  let итог;
  try {
    итог = await качать(файлы, (n, err) => {
      $('pb').style.width = Math.round(n * 100 / файлы.length) + '%';
      if (Date.now() - последнее < 250) return;
      последнее = Date.now();
      $('say').textContent = 'Проверено ' + n + ' из ' + файлы.length +
        (err ? ' · не нашлось: ' + err : '');
    });
    if (!стоп && !итог.ошибок) await отметить(группы);
  } catch {
    $('say').textContent = 'Не удалось сохранить офлайн-копию. Проверь свободное место и повтори загрузку.';
    return;
  } finally {
    идёт = false;
    $('go').disabled = false; $('stop').disabled = true;
  }
  const { сделано, ошибок, загружено } = итог;
  $('pb').style.width = стоп ? '0' : '100%';
  const сек = Math.round((Date.now() - t0) / 1000);
  $('say').textContent = стоп
    ? 'Остановлено. Проверено ' + сделано + ' из ' + файлы.length
    : 'Проверено ' + сделано + ' за ' + сек + ' с · загружено ' + загружено +
      (ошибок ? ' · не обновлено ' + ошибок + '. Повтори загрузку.' : '. Офлайн-копия готова.');
  состояние();
  await загрузитьСписок();
}

async function очистить() {
  if (идёт) return;
  const ключи = await caches.keys();
  await Promise.all(ключи.map(k => caches.delete(k)));
  try { localStorage.removeItem(LS_OFF); } catch (e) {}
  $('say').textContent = 'кэш очищен — страницы снова будут браться из сети';
  $('pb').style.width = '0';
  загрузитьСписок();
}

// Service worker регистрируем отсюда же: эта страница может оказаться первой,
// которую откроют после установки приложения.
function swStart() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js', { scope: '/', updateViaCache: 'none' })
    .then(reg => { try { reg.update(); } catch (e) {} })
    .catch(() => {});
}

function состояние() {
  const сеть = navigator.onLine ? 'сеть есть' : 'сети нет — работаем из кэша';
  const было = Object.keys(скачано()).length;
  $('state').innerHTML = сеть + ' · ' +
    (было ? 'офлайн-копия: <b>' + было + ' ' +
      (было === 1 ? 'группа' : было < 5 ? 'группы' : 'групп') + '</b>'
          : 'офлайн-копия ещё не скачана');
}

const bundledAndroid=location.origin==='https://offline.alextask.invalid';
if(!bundledAndroid)swStart();
const desktopOffline=window.alextaskTitlebar===true&&location.hostname==='alextask.ru';
const androidOffline=/Android/i.test(navigator.userAgent)&&
 (matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||
  document.referrer.startsWith('android-app://')||/; wv\)/.test(navigator.userAgent));
if(bundledAndroid){
 $('off').remove();
 $('state').textContent='Встроенная копия APK · отдельные локальные данные · без сети';
}else if(desktopOffline||androidOffline){
 $('off').remove();
 function displaySync(state){
  $('state').textContent=(!navigator.onLine?'Нет сети · ':'')+(state||localStorage.getItem('ax-offline-status')||'Проверка офлайн-копии…')
 }
 displaySync();
 if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',e=>{
   const m=e.data;if(m?.type!=='ax-cache-state')return;
   const label=m.error?'Офлайн-копия · повторим позже':m.done===m.total?
    'Офлайн-копия готова · '+m.total+' файлов'+(m.downloaded?' · загружено '+m.downloaded:''):
    'Офлайн-копия · '+m.done+' / '+m.total;
   displaySync(label);try{localStorage.setItem('ax-offline-status',label)}catch{}
  });
  const kick=()=>{
   if(androidOffline&&(navigator.connection?.saveData||navigator.connection?.type==='cellular')){
    displaySync('Автозагрузка при подключении к Wi-Fi');return
   }
   if(navigator.onLine)navigator.serviceWorker.ready.then(r=>r.active?.postMessage('ax-sync-offline'))};
  navigator.serviceWorker.addEventListener('controllerchange',kick);
  window.addEventListener('online',()=>{displaySync();kick()});
  window.addEventListener('offline',()=>displaySync());
  if(androidOffline)navigator.connection?.addEventListener('change',kick);
  setTimeout(kick,androidOffline?5000:1800);
  setInterval(kick,60000)
 }else displaySync('Офлайн-копия недоступна')
}else{
состояние();
загрузитьСписок();
window.addEventListener('online', () => { состояние(); if (!идёт) загрузитьСписок(); });
window.addEventListener('offline', состояние);
$('go').onclick = поехали;
$('stop').onclick = () => { стоп = true; };
$('clear').onclick = очистить;

}

// Панель помощника загружается отдельно от инициализации офлайн-пакетов.
if (location.pathname.endsWith('/app.html')) {
  const assistantModule=document.createElement('script');
  assistantModule.src='./assistant.js?v=10';
  document.head.appendChild(assistantModule);
}
