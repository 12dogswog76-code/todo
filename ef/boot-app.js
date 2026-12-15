// Generated from ef modules. Edit the sources only.
// Выгрузка аккаунта SKPORT — скрипт для консоли на www.skport.com.
//
// Как было и почему не работало. Раньше человек копировал ключи skport
// (cred и токен подписи) к нам, и страница alextask сама ходила в
// zonai.skport.com. Это ломалось в трёх местах:
//   1) cred лежит не в localStorage, а в cookie SK_OAUTH_CRED_KEY — команда
//      копировала «null|токен»;
//   2) токен подписи живёт недолго, его надо обновлять (/web/v1/auth/refresh);
//   3) главное — zonai.skport.com не отдаёт CORS чужим сайтам: запрос с
//      alextask.ru браузер просто не пропускает.
//
// Как теперь. Функция ниже НЕ выполняется на нашей странице — её текст
// показывается в разделе «Хроника», человек вставляет его в консоль (F12) на
// www.skport.com, где он уже вошёл. Там запросы к zonai разрешены. Скрипт сам
// берёт cred из cookie, обновляет токен, находит игровой аккаунт Endfield,
// забирает данные и копирует в буфер ТОЛЬКО ответы — без cred и токена.
// Ключи не покидают страницу skport, к нам приходят одни игровые данные.
//
// Подпись (как у их веб-клиента):
//   sign = md5( hex( HMAC-SHA256( путь + query + timestamp +
//          '{"platform":"3","timestamp":"…","dId":"","vName":"1.0.0"}', токен ) ) )

'use strict';

// С 27.10.2026 тот же скрипт зовёт расширение «alextask — сбор» (кнопка
// «Обновить из SKPORT» на сайте): skЭкспорт({ вернуть: true }) не трогает буфер
// и не показывает окон, а возвращает текст выгрузки или бросает ошибку —
// расширение само отдаёт его вкладке alextask.
async function skЭкспорт(опц) {
  const вернуть = !!(опц && опц.вернуть);
  const alert = т => { if (вернуть) throw new Error(String(т).replace(/^alextask:\s*/, '')); window.alert(т); };
  const HOST = 'https://zonai.skport.com';
  const cookie = n => { const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; };
  const ls = k => { try { return (localStorage.getItem(k) || '').replace(/^"|"$/g, ''); } catch (e) { return ''; } };
  const cred = cookie('SK_OAUTH_CRED_KEY') || ls('SK_OAUTH_CRED_KEY');
  if (!cred) { alert('alextask: не вижу входа в SKPORT. Открой www.skport.com, войди в аккаунт и повтори.'); return; }
  const base = { platform: '3', vName: '1.0.0' };
  const log = [];

  // токен подписи: свежий через refresh, запасной — из кеша их сайта
  let token = '';
  try {
    const r = await (await fetch(HOST + '/web/v1/auth/refresh', { headers: Object.assign({ cred }, base) })).json();
    if (r && r.data && r.data.token) token = r.data.token; else log.push('refresh: ' + (r && (r.message || r.code)));
  } catch (e) { log.push('refresh: ' + e.message); }
  if (!token) token = ls('SK_TOKEN_CACHE_KEY');
  if (!token) { alert('alextask: не получил токен подписи. Перезайди в SKPORT и повтори.'); return; }

  // md5 — в браузере его нет
  const md5 = s => { s = unescape(encodeURIComponent(s)); const k = [], r = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]; for (let i = 0; i < 64; i++) k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
    let h = [1732584193, -271733879, -1732584194, 271733878]; const n = s.length, w = []; for (let i = 0; i < n; i++) w[i >> 2] |= s.charCodeAt(i) << (i % 4 * 8); w[n >> 2] |= 128 << (n % 4 * 8); const L = ((n + 8 >> 6) + 1) * 16; w[L - 2] = n * 8; for (let i = 0; i < L; i++) w[i] |= 0;
    for (let j = 0; j < L; j += 16) { let [a, b, c, d] = h; for (let i = 0; i < 64; i++) { let f, g; if (i < 16) { f = b & c | ~b & d; g = i; } else if (i < 32) { f = d & b | ~d & c; g = (5 * i + 1) % 16; } else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; } else { f = c ^ (b | ~d); g = 7 * i % 16; }
      const t = d; d = c; c = b; const x = a + f + k[i] + w[j + g] | 0, sh = r[(i >> 4) * 4 + i % 4]; b = b + (x << sh | x >>> 32 - sh) | 0; a = t; } h = [h[0] + a | 0, h[1] + b | 0, h[2] + c | 0, h[3] + d | 0]; }
    return h.map(v => [0, 1, 2, 3].map(i => (v >>> i * 8 & 255).toString(16).padStart(2, '0')).join('')).join(''); };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const enc = new TextEncoder();
  const hkey = await crypto.subtle.importKey('raw', enc.encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  async function get(path, params, role) {
    const q = params ? new URLSearchParams(params).toString() : '';
    const ts = String(Math.floor(Date.now() / 1000));
    const str = path + q + ts + JSON.stringify({ platform: '3', timestamp: ts, dId: '', vName: '1.0.0' });
    const sign = md5(hex(await crypto.subtle.sign('HMAC', hkey, enc.encode(str))));
    const h = Object.assign({ cred, timestamp: ts, sign, 'sk-language': 'ru_RU' }, base);
    if (role) h['sk-game-role'] = role;
    const r = await fetch(HOST + path + (q ? '?' + q : ''), { headers: h });
    const t = await r.text();
    try { return JSON.parse(t); } catch (e) { return { code: -1, message: 'не json (' + r.status + '): ' + t.slice(0, 80) }; }
  }
  // все объекты с roleId+serverId внутри ответа
  function roles(o, out, app) {
    if (!o || typeof o !== 'object') return out;
    if (Array.isArray(o)) { o.forEach(x => roles(x, out, app)); return out; }
    const a = o.appCode || o.gameCode || app;
    if (o.roleId && o.serverId) out.push({ roleId: String(o.roleId), serverId: String(o.serverId), nick: o.nickname || o.nickName || '', level: o.level, app: a });
    Object.values(o).forEach(v => roles(v, out, a));
    return out;
  }

  const out = { mark: 'alextask-skport', v: 1, at: new Date().toISOString(), data: {}, log };
  // Профиль skport нужен только ради userId — сам профиль (почта, телефон)
  // в выгрузку не кладём.
  const user = await get('/web/v2/user');
  if (user.code !== 0) log.push('user: ' + (user.message || user.code));
  const userId = user && user.data && user.data.user && (user.data.user.id || user.data.user.userId) || '';

  const bind = await get('/api/v1/game/player/binding');
  if (bind.code !== 0) { log.push('binding: ' + (bind.message || bind.code)); }
  else out.data.binding = bind.data;
  const все = roles(bind.data, [], '');
  const ro = все.find(r => /endfield/i.test(r.app || '')) || все[0];
  if (!ro) {
    alert('alextask: в SKPORT не нашёлся привязанный аккаунт Endfield. ' + log.join('; '));
    return;
  }
  out.role = ro;
  const role = '3_' + ro.roleId + '_' + ro.serverId;

  // Подробная карточка: пробуем варианты параметров, берём первый успешный.
  const варианты = [
    { roleId: ro.roleId, serverId: ro.serverId, userId: userId },
    { roleId: ro.roleId, serverId: ro.serverId },
  ];
  for (const path of ['/api/v1/game/endfield/card/detail', '/web/v1/game/endfield/card/detail']) {
    for (const p of варианты) {
      if (!p.userId && 'userId' in p) continue;
      const r = await get(path, p, role);
      if (r.code === 0) { out.data.card = r.data; out.cardPath = path; break; }
      log.push(path + ' ' + JSON.stringify(Object.keys(p)) + ': ' + (r.message || r.code));
    }
    if (out.data.card) break;
  }

  const текст = JSON.stringify(out);
  if (вернуть) {
    if (!out.data.card) throw new Error('карточка аккаунта не пришла: ' + log.slice(-2).join('; '));
    return текст;
  }
  let ok = false;
  try { if (typeof copy === 'function') { copy(текст); ok = true; } } catch (e) {}
  if (!ok) try { await navigator.clipboard.writeText(текст); ok = true; } catch (e) {}
  if (!ok) { console.log(текст); alert('alextask: не смог положить в буфер — скопируй текст из консоли.'); return; }
  alert('alextask: готово, в буфере ' + Math.round(текст.length / 1024) + ' КБ.\n' +
    (out.data.card ? 'Карточка аккаунта есть.' : 'Карточка не пришла: ' + log.slice(-2).join('; ')) +
    '\nВставь в alextask → Endfield → Хроника.');
}

;
// Справочник Arknights: Endfield — ядро.
//
// Устройство. Слева — панель разделов, как у endfieldtools.dev: база
// (операторы, тир-лист, команды, оружие, снаряжение), мир (карта), фабрика,
// инструменты (планировщик, дейлики, достижения, крутки) и личное (профиль,
// хроника). Каждый раздел — функция рисования, зарегистрированная через
// EF.раздел(). Карта, инструменты и фабрика живут в своих файлах (map.js,
// tools.js, factory.js) и подключаются после этого.
//
// Все файлы — обычные скрипты, у них общая глобальная область. Поэтому код
// каждого файла завёрнут в функцию: одинаковое имя константы в двух файлах
// иначе роняет второй файл целиком («already been declared»).
//
// В разметке нет ни одного onclick: политика безопасности запрещает
// inline-скрипты, события ловятся делегированием на документе.

(function () {
'use strict';

const APP_VER = 'v57';
const ВОРКЕР = 'https://alextask-push.12dogswog76.workers.dev';
const API = ['https://api.alextask.ru', ВОРКЕР];
const РАЗБОР = 'https://www.prydwen.gg/arknights-endfield/characters/';
const ЕФТ = 'https://endfieldtools.dev';
const LS_UID = 'ef-uid';
const LS_PROF = 'ef-prof';

const $ = id => document.getElementById(id);
const эк = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Текст из игры: экранируем, потом маркеры ⟦…⟧ превращаем в подсветку.
const богат = s => эк(s).replace(/⟦/g, '<b>').replace(/⟧/g, '</b>');
const чис = (n, зн) => {
  if (n == null || n === '' || isNaN(n)) return '—';
  const v = +n;
  return v.toLocaleString('ru', { maximumFractionDigits: зн == null ? 1 : зн });
};
const проц = v => (v == null ? '—' : (Math.round(v * 1000) / 10).toLocaleString('ru') + '%');
function взять(к, запас) {
  try { const v = localStorage.getItem(к); return v == null ? запас : JSON.parse(v); }
  catch (e) { return запас; }
}
function положить(к, v) {
  try { localStorage.setItem(к, JSON.stringify(v)); } catch (e) {}
  if (EF.облакоСкоро) EF.облакоСкоро();
}

const EF = window.EF = {
  APP_VER, ВОРКЕР, API, ЕФТ, $, эк, богат, чис, проц, взять, положить,
  БАЗА: null, ПРОФ: null, разделы: {}, после: null,
};

// ── загрузка данных ─────────────────────────────────────────────────────────
const кэш = {};
EF.грузить = function (файл) {
  if (!кэш[файл]) {
    кэш[файл] = fetch('data/' + файл + '?v=' + APP_VER, { cache:'default',signal:AbortSignal.timeout(12000) })
      .then(r => { if (!r.ok) throw new Error(файл + ': ' + r.status); return r.json(); })
      .catch(e => { delete кэш[файл]; throw e; });
  }
  return кэш[файл];
};
EF.подробно = id => EF.грузить('ch/' + id + '.json');

// ── справочные помощники ────────────────────────────────────────────────────
EF.оп = id => (EF.БАЗА.персонажи.find(c => c.id === id) || null);
EF.ствол = id => (EF.БАЗА.оружие.find(w => w.id === id) || null);
EF.пр = id => (EF.БАЗА.предметы[id] || { н: id, р: 1, з: '' });
EF.мой = id => (EF.ПРОФ && EF.ПРОФ.оп[id]) || null;

// Предмет «фишкой»: значок с полоской редкости и количеством.
EF.фишка = function (id, кол, мал) {
  const п = EF.пр(id);
  return '<span class="chipi r' + (п.р || 1) + (мал ? ' sm' : '') + '" title="' + эк(п.н) +
    (кол != null ? ' ×' + чис(кол, 0) : '') + '">' +
    (п.з ? '<img src="' + эк(п.з) + '" alt="" loading="lazy" data-nf="hide">' : '') +
    (кол != null ? '<span class="q">' + сокр(кол) + '</span>' : '') + '</span>';
};
function сокр(n) {
  n = +n;
  if (n >= 1e6) return (Math.round(n / 1e5) / 10) + 'M';
  if (n >= 1e4) return Math.round(n / 1000) + 'K';
  return String(n);
}
EF.сокр = сокр;
// Список материалов строками: значок + имя + количество.
EF.материалы = function (список, есть) {
  if (!список || !список.length) return '<div class="hint">ничего не нужно</div>';
  return '<div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">' +
    список.map(([id, кол]) => {
      const п = EF.пр(id);
      const у = есть ? (+есть[id] || 0) : null;
      const нехв = у != null ? Math.max(0, кол - у) : 0;
      return '<div class="it">' + EF.фишка(id, null, true) +
        '<span><b class="r' + п.р + ' rt">' + эк(п.н) + '</b>' +
        (у != null ? '<i>есть ' + чис(у, 0) + (нехв ? ' · <span class="warn">не хватает ' + чис(нехв, 0) + '</span>'
                                                   : ' · <span class="ok">хватает</span>') + '</i>' : '') +
        '</span><span class="rt2">' + чис(кол, 0) + '</span></div>';
    }).join('') + '</div>';
};
EF.звёзды = n => '<span class="stars">' + '★'.repeat(n || 0) + '</span>';

// Шапка раздела в стиле endfieldtools: метка «// РАЗДЕЛ», заголовок, счётчик.
EF.шапка = function (метка, заголовок, число, подпись, кнопки) {
  $('head').innerHTML = '<div class="hd"><div class="ttl"><span class="eyebrow">// ' + эк(метка) + '</span>' +
    '<h1>' + эк(заголовок) + '</h1></div>' +
    (кнопки ? '<div class="acts">' + кнопки + '</div>' : '') +
    (число != null ? '<div class="cnt"><b id="hdcnt">' + эк(число) + '</b><i>' + эк(подпись || '') + '</i></div>' : '') +
    '</div>';
};
EF.блок = (имя, справа) => '<div class="sh"><b>' + эк(имя) + '</b><i></i>' +
  (справа ? '<em>' + справа + '</em>' : '') + '</div>';
EF.подвал = t => { $('src').innerHTML = t || ''; };

// Панель поверх страницы.
EF.открыть = function (html) {
  $('sheet-in').innerHTML = '<button class="x" data-close="1">✕ закрыть</button>' + html;
  $('sheet').classList.add('on');
  $('sheet').scrollTop = 0;
};
EF.закрыть = function () {
  $('sheet').classList.remove('on');
  ОТКРЫТ = null;
  if (EF.приЗакрытии) { const f = EF.приЗакрытии; EF.приЗакрытии = null; f(); }
};

// ── разделы ─────────────────────────────────────────────────────────────────
// С v6 навигация по общему стандарту сайта (как NTE и ZZZ): основные разделы —
// вкладками в шапке, остальное — в выпадающем меню «☰ Инструменты» справа.
// Пункт меню — крупное название прописными и пояснение строкой ниже.
const ВКЛАДКИ = ['ops', 'tier', 'team', 'wpn', 'gear', 'map', 'fac'];
// «Планировщик» и «Дейлики» убраны из навигации 29.10.2026 по слову владельца
// (код разделов на месте — вернуть можно, добавив сюда строку).
const ВМЕНЮ = [
  ['ach', 'Прогресс по достижениям'],
  ['gacha', 'Гарант, история, симулятор'],
  ['cal', 'Баннеры и события со сроками'],
  ['forge', 'Перековка снаряжения: что крутить и почём'],
  ['codes', 'Рабочие коды, отметки введённых'],
  ['prof', 'Витрина аккаунта по UID'],
  ['chr', 'Регионы, база, эндгейм из SKPORT'],
];
const ИНСТРПОД = {
  cloud: 'Синхронизация между устройствами',
  backup: 'Скачать и восстановить отметки',
  fresh: 'Когда собрана база',
  src: 'Откуда взяты данные',
};
EF.раздел = function (id, опц) { EF.разделы[id] = опц; };
let ВКЛ = 'ops';

function пунктМеню(атр, имя, под, вкл) {
  return '<button class="tmi' + (вкл ? ' on' : '') + '" ' + атр + '>' + эк(имя) + '<i>' + эк(под) + '</i></button>';
}
// С 29.10.2026 (слова владельца): строки разделов в шапке нет — все разделы
// в меню «Инструменты» (каждый один раз), ниже служебные пункты; на кнопке
// меню — где ты сейчас.
const ВКЛПОД = { ops: 'Все операторы и карточки', tier: 'Кто силён сейчас', team: 'Составы по ролям', wpn: 'Оружие, прокачка, кому подходит',
  gear: 'Наборы снаряжения', map: 'Точки и сборы на карте', fac: 'Рецепты AIC и цепочки' };
function рисоватьМеню() {
  $('opsBack').hidden=ВКЛ==='ops';
  $('opsBack').style.display=ВКЛ==='ops'?'none':'inline-flex';
  $('opsBack').onclick=()=>EF.перейти('ops');
  $('nav').innerHTML = '';
  // «Операторов» в списке нет — это стартовая страница, на неё ведёт логотип
  const все = ВКЛАДКИ.filter(id => id !== 'ops').map(id => [id, ВКЛПОД[id] || '']).concat(ВМЕНЮ).filter(([id]) => EF.разделы[id]);
  const список = '<u>Разделы</u>' +
    все.map(([id, под]) => пунктМеню('data-tab="' + id + '"', EF.разделы[id].имя, под, id === ВКЛ)).join('') +
    '<u>Инструменты</u>' + ИНСТР.map(([k, и]) => пунктМеню('data-tl="' + k + '"', и, ИНСТРПОД[k] || '', false)).join('');
  $('toolsBtn').classList.remove('on');
  $('toolsBtn').innerHTML = '☰ Инструменты';
  $('toolsDrop').innerHTML = список;
  // Левый список на страницах разделов (29.10.2026): всегда открыт, кроме стартовой
  const обёртка = document.querySelector('.main > .wrap');
  let бок = $('dzSide');
  if (!бок && обёртка) { бок = document.createElement('aside'); бок.id = 'dzSide'; бок.className = 'dz-side-nav'; обёртка.prepend(бок); }
  if (бок) бок.innerHTML = '<div class="dz-side-in">' + список + '</div>';
  document.documentElement.classList.toggle('dz-side', ВКЛ !== 'ops' && ВКЛ !== 'map');
}
function меню(откр) {
  $('toolsBox').classList.toggle('open', откр == null ? !$('toolsBox').classList.contains('open') : откр);
}

EF.перейти = function (id, тихо) {
  if (!EF.разделы[id]) id = 'ops';
  if (EF.уйти) { const f = EF.уйти; EF.уйти = null; try { f(); } catch (e) {} }
  ВКЛ = id;
  if (!тихо && location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  меню(false);
  if ($('sheet').classList.contains('on')) EF.закрыть();
  рисовать();
  window.scrollTo(0, 0);
};

function рисовать() {
  рисоватьМеню();
  // Раздел — меткой на странице: по ней общий облик (design.css) раскладывает
  // разделы по решениям редизайна — «Достижения» с меню категорий слева,
  // «Профиль» визиткой по центру.
  document.documentElement.dataset.tab = ВКЛ;
  document.documentElement.classList.remove('dz-win');
  $('fbar').innerHTML = '';
  $('src').innerHTML = '';
  const р = EF.разделы[ВКЛ];
  try {
    const итог = р.рисовать();
    if (итог && итог.then) итог.catch(e => ошибка(e));
  } catch (e) { ошибка(e); }
}
EF.перерисовать = рисовать;
function ошибка(e) {
  console.error(e);
  $('body').innerHTML = '<div class="box"><b>раздел не нарисовался</b>' + эк(e && e.message || e) + '</div>';
}

// ── старт ───────────────────────────────────────────────────────────────────
async function старт() {
  EF.ПРОФ = взять(LS_PROF, null);
  const х = (location.hash || '').slice(1);
  if (EF.разделы[х]) ВКЛ = х;
  рисоватьМеню();
  setTimeout(версияВоркера, 800);
  try {
    EF.БАЗА = await EF.грузить('ef-db.json');
  } catch (e) {
    $('body').innerHTML = '<div class="empty">База не загрузилась · '+эк(e.message)+' <button id="efRetry" class="fb">Повторить</button></div>';
    $('efRetry').onclick=()=>location.reload();
    return;
  }
  рисовать();
  const uid = localStorage.getItem(LS_UID);
  if (uid) синхра(uid, true);
  if (EF.облакоТихо) EF.облакоТихо();
}

async function версияВоркера() {
  try {
    const j = await (await fetch(ВОРКЕР + '/api/ef/ping', { cache: 'no-store' })).json();
    $('ver').innerHTML = APP_VER + ' <b>· воркер ' + эк(j.v) + '</b>';
  } catch (e) { $('ver').innerHTML = APP_VER + ' <b>· воркер не отвечает</b>'; }
}

// Сколько дней базе. Сборщик пишет дату «дд.мм.гггг».
EF.возрастБазы = function () {
  const с = String((EF.БАЗА && EF.БАЗА.собрано) || '').split('.');
  if (с.length !== 3) return null;
  const д = new Date(+с[2], +с[1] - 1, +с[0]);
  return Math.floor((Date.now() - д.getTime()) / 86400000);
};
function свежесть() {
  const д = EF.возрастБазы();
  if (д == null || д <= 14) return '';
  return '<div class="verdict" style="margin-bottom:14px;border-color:rgba(245,158,11,.5)"><b style="color:var(--warn)">данные ' +
    д + ' дн.</b>База собрана ' + эк(EF.БАЗА.собрано) + '. Агент проверит выгрузку endfieldtools при следующем запуске.</div>';
}

// ── профиль enka ────────────────────────────────────────────────────────────
// Строковый id оператора достаём из идентификатора навыка: в этой части
// витрины enka отдаёт числовые шаблоны, а в навыках — имена вида
// chr_0016_laevat_UltimateSkill.
function ктоЭто(ч) {
  const с = ((ч.skillInfo || {}).levelInfo || [])[0];
  const м = с && /^(chr_\d+_[a-z]+)/i.exec(с.skillId || '');
  return м ? м[1] : '';
}
function разобрать(д) {
  const и = д.playerInfo || {}, к = и.businessCard || {}, ст = и.statistic || {};
  const оп = {};
  (и.charList || []).forEach(c => { if (c.templateId) оп[c.templateId] = { ур: c.level, пот: c.potentialLevel || 0 }; });
  (д.charData || []).forEach(ч => {
    const id = ктоЭто(ч);
    if (!id) return;
    оп[id] = Object.assign(оп[id] || {}, {
      ур: ч.level, пот: ч.potentialLevel || 0,
      навыки: ((ч.skillInfo || {}).levelInfo || []).map(н => ({ id: н.skillId, ур: н.skillLevel, макс: н.skillMaxLevel })),
      оружие: ч.weapon || null,
      слоты: (ч.equip || []).map(e => ({ слот: e.key, шаблон: (e.value || {}).templateid,
        прокачки: ((e.value || {}).enhance || []).length })),
      таланты: (ч.talent || {}).attrNodes || [],
      пассивки: (ч.talent || {}).latestPassiveSkillNodes || [],
      завод: (ч.talent || {}).latestFactorySkillNodes || [],
      прорыв: (ч.talent || {}).latestBreakNode || '',
      витрина: true,
    });
  });
  const дост = (к.achievement || {}).display || [];
  return {
    uid: д.uid, имя: к.name || '', ур: к.adventureLevel, мир: к.worldLevel,
    подпись: к.signature || '', домены: ((к.domainDev || {}).domains || []),
    достижения: дост.reduce((s, x) => s + (x.value || 0), 0),
    оп, всего: ст.charNum, оружий: ст.weaponNum, записей: ст.docNum, когда: Date.now(),
  };
}
async function синхра(uid, тихо) {
  try {
    const r = await fetch(ВОРКЕР + '/api/ef/uid/' + uid, { cache: 'no-store' });
    if (!r.ok) throw new Error('ответ ' + r.status);
    EF.ПРОФ = разобрать(await r.json());
    try { localStorage.setItem(LS_PROF, JSON.stringify(EF.ПРОФ)); } catch (e) {}
    localStorage.setItem(LS_UID, uid);
    if (['ops', 'prof', 'team', 'tier'].indexOf(ВКЛ) >= 0) рисовать();
    if (ОТКРЫТ) открытьОп(ОТКРЫТ);
  } catch (e) {
    if (!тихо) alert('Витрина не загрузилась: ' + e.message);
  }
}

// ── операторы ───────────────────────────────────────────────────────────────
const Ф = { стихия: '', класс: '', оружие: '', редкость: 0, тир: '', поиск: '', свои: false, порядок: 'ранг' };
const ТИРКЛ = { 'T0': 't0', 'T0.5': 't05', 'T1': 't1', 'T1.5': 't15', 'T2': 't2' };
const ТИРЫ = ['T0', 'T0.5', 'T1', 'T1.5', 'T2'];
EF.ТИРКЛ = ТИРКЛ;

function кнопкаФ(тип, знач, текст, значок) {
  return '<button class="fb' + (Ф[тип] === знач ? ' on' : '') + '" data-f="' + тип + '" data-v="' + эк(знач) + '">' +
    (значок ? '<img src="' + эк(значок) + '" alt="">' : '') + эк(текст) + '</button>';
}
function фильтрыОператоров() {
  const Б = EF.БАЗА.персонажи;
  const уник = (поле) => [...new Map(Б.map(c => [c[поле], c])).values()];
  return '<div class="fgrp"><i>стихия</i>' + уник('стихия').map(c => кнопкаФ('стихия', c.стихия, c.стихияРу, c.стихияЗн)).join('') + '</div>' +
    '<div class="fgrp"><i>класс</i>' + уник('класс').map(c => кнопкаФ('класс', c.класс, c.классРу, c.классЗн)).join('') + '</div>' +
    '<div class="fgrp"><i>оружие</i>' + уник('оружие').map(c => кнопкаФ('оружие', c.оружие, c.оружиеРу)).join('') + '</div>' +
    '<div class="fgrp"><i>ранг</i>' + [6, 5, 4].map(r => '<button class="fb' + (Ф.редкость === r ? ' on' : '') +
      '" data-f="редкость" data-v="' + r + '"><span class="r' + r + ' rt">★</span>' + r + '</button>').join('') + '</div>' +
    '<div class="fgrp"><i>тир</i>' + ТИРЫ.map(t => кнопкаФ('тир', t, t)).join('') + '</div>' +
    (EF.ПРОФ ? '<button class="fb' + (Ф.свои ? ' on' : '') + '" data-f="свои" data-v="1">только мои</button>' : '') +
    // сортировка и поиск по имени убраны 29.10.2026 по слову владельца
    '';
}
function отбор() {
  const q = Ф.поиск.trim().toLowerCase();
  const сп = EF.БАЗА.персонажи.filter(c =>
    (!Ф.стихия || c.стихия === Ф.стихия) && (!Ф.класс || c.класс === Ф.класс) &&
    (!Ф.оружие || c.оружие === Ф.оружие) && (!Ф.редкость || c.редкость === Ф.редкость) &&
    (!Ф.тир || c.тир === Ф.тир) && (!Ф.свои || EF.мой(c.id)) &&
    (!q || (c.имя + ' ' + c.имяРу).toLowerCase().includes(q)));
  const т = c => { const i = ТИРЫ.indexOf(c.тир); return i < 0 ? 9 : i; };
  if (Ф.порядок === 'тир') сп.sort((a, b) => т(a) - т(b) || b.редкость - a.редкость);
  else if (Ф.порядок === 'имя') сп.sort((a, b) => a.имяРу.localeCompare(b.имяРу, 'ru'));
  else сп.sort((a, b) => b.редкость - a.редкость || т(a) - т(b) || a.имяРу.localeCompare(b.имяРу, 'ru'));
  return сп;
}
EF.плитка = function (c) {
  const м = EF.мой(c.id);
  return '<button class="tile r' + c.редкость + '" data-op="' + эк(c.id) + '">' +
    (c.карта || c.арт ? '<img class="a" src="' + эк(c.карта || c.арт) + '" alt="" loading="lazy" data-nf="hide">' : '') +
    '<span class="sh2"></span><span class="rb"></span>' +
    '<span class="top">' + (c.стихияЗн ? '<img src="' + эк(c.стихияЗн) + '" alt="" title="' + эк(c.стихияРу) + '">' : '') +
      (c.классЗн ? '<img src="' + эк(c.классЗн) + '" alt="" title="' + эк(c.классРу) + '">' : '') +
      (c.тир ? '<span class="tr ' + (ТИРКЛ[c.тир] || '') + '">' + эк(c.тир) + '</span>' : '') + '</span>' +
    (м ? '<span class="me">' + эк(м.ур) + (м.пот ? ' · P' + эк(м.пот) : '') + '</span>' : '') +
    '<span class="info"><span class="nm">' + эк(c.имяРу) + '</span>' +
      '<span class="sub">' + EF.звёзды(c.редкость) + ' ' + эк(c.классРу) + ' · ' + эк(c.оружиеРу) + '</span></span></button>';
};
function витрина() {
  const люди = отбор();
  const c = $('hdcnt'); if (c) c.textContent = люди.length;
  if (!люди.length) return '<div class="empty">никто не подошёл под фильтры</div>';
  return свежесть() + '<div class="ops">' + люди.map(EF.плитка).join('') + '</div>';
}
EF.раздел('ops', {
  имя: 'Операторы', буква: '◆',
  рисовать() {
    // заголовок «Операторы» убран 29.10.2026 по слову владельца
    $('head').innerHTML = '';
    $('fbar').innerHTML = фильтрыОператоров();
    $('body').innerHTML = '<div id="nextEF" class="ax"></div>'+витрина();
    const box=$('nextEF');
    const fill=()=>{
      if(!box.isConnected||!КАЛ)return;
      const list=[...(КАЛ.events||[]),...(КАЛ.banners||[])].filter(x=>x.to&&сроки(x.from,x.to)&&!сроки(x.from,x.to).скоро).sort((a,b)=>a.to.localeCompare(b.to)).slice(0,3);
      if(list.length)box.innerHTML='<div class="gridx">'+list.map(x=>'<button class="tilex" data-tab="cal"><small>'+эк(сроки(x.from,x.to).текст)+'</small><b>'+эк(КАЛЕВ?.ev?.[x.name]||КАЛРУ?.оп?.[x.name]||КАЛРУ?.ор?.[x.name]||x.name)+'</b></button>').join('')+'</div>'
    };
    if(КАЛ)fill();else календарьЗабрать(false).then(fill);
    EF.подвал('Данные: открытая база <a class="lnk" href="' + ЕФТ + '" target="_blank" rel="noopener">endfieldtools.dev</a> ' +
      '(с разрешения автора), тиры и составы — разборы prydwen.gg. База собрана ' + эк(EF.БАЗА.собрано) + '.');
  },
});

// ── тир-лист ────────────────────────────────────────────────────────────────
EF.раздел('tier', {
  имя: 'Тир-лист', буква: 'T',
  рисовать() {
    const есть = ТИРЫ.filter(t => EF.БАЗА.персонажи.some(c => c.тир === t));
    EF.шапка('tier.list', 'Тир-лист', есть.length, 'уровней');
    $('body').innerHTML = '<div class="tiergrid">' + есть.map(t => {
      const кто = EF.БАЗА.персонажи.filter(c => c.тир === t)
        .sort((a, b) => b.редкость - a.редкость || a.имяРу.localeCompare(b.имяРу, 'ru'));
      return '<div class="tierrow"><div class="tierlab ' + (ТИРКЛ[t] || '') + '">' + эк(t) + '</div>' +
        '<div class="ops">' + кто.map(EF.плитка).join('') + '</div></div>';
    }).join('') + '</div>';
    EF.подвал('Оценка prydwen.gg, режим Umbral Monument. T0 — сильнейшие; пустые уровни не показываются.');
  },
});

// ── команды ─────────────────────────────────────────────────────────────────
function найтиИмя(и) {
  и = String(и || '').trim();
  // без пробелов и регистра: в базе «Mifu», в составах prydwen — «Mi Fu»
  const сж = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  return EF.БАЗА.персонажи.find(x => x.имя === и || x.имяРу === и) ||
    EF.БАЗА.персонажи.find(x => сж(x.имя) === сж(и) || сж(x.имяРу) === сж(и)) || null;
}
function доляМоих(строка) {
  if (!EF.ПРОФ) return 0;
  const имена = строка.split(',').map(s => s.trim());
  return имена.filter(и => { const c = найтиИмя(и); return c && EF.мой(c.id); }).length / (имена.length || 1);
}
EF.команда = function (строка) {
  return '<div class="team">' + строка.split(',').map(и => {
    const c = найтиИмя(и);
    return '<span class="mem' + (c && EF.мой(c.id) ? ' me' : '') + '"' + (c ? ' data-op="' + эк(c.id) + '"' : '') + '>' +
      (c && c.значок ? '<img src="' + эк(c.значок) + '" alt="" loading="lazy">' : '<img alt="">') +
      '<span class="who">' + эк(c ? c.имяРу : и) + '</span></span>';
  }).join('') + '</div>';
};
EF.раздел('team', {
  имя: 'Команды', буква: '⊞',
  рисовать() {
    const видел = new Set(), все = [];
    EF.БАЗА.персонажи.forEach(c => (c.команды || []).forEach(k => {
      const ключ = k.split(',').map(s => s.trim()).sort().join('|');
      if (!видел.has(ключ)) { видел.add(ключ); все.push(k); }
    }));
    const доступно=new Map();
    if(EF.ПРОФ)for(const k of все){
      const team=k.split(',').map(x=>найтиИмя(x.trim()));
      if(team.some(x=>!x))continue;
      const missing=team.filter(x=>!EF.мой(x.id));
      if(missing.length===1)доступно.set(missing[0],(доступно.get(missing[0])||0)+1)
    }
    const совет=[...доступно].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const мои = все.filter(k => доляМоих(k) === 1);
    const почти = все.filter(k => доляМоих(k) >= 0.75 && доляМоих(k) < 1);
    const прочие = все.filter(k => доляМоих(k) < 0.75);
    EF.шапка('team.builder', 'Команды', все.length, 'составов');
    const блок = (сп, имя, п) => !сп.length ? '' : EF.блок(имя, п) + '<div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + сп.map(EF.команда).join('') + '</div>';
    $('body').innerHTML = (EF.ПРОФ ? '' : '<div class="hint" style="margin:0 0 10px">Подключи профиль — составы разойдутся на «собираются» и «не хватает».</div>') +
      (совет.length?'<div class="ax"><strong>Кто откроет больше готовых составов</strong><div class="rowx">'+совет.map(([c,n])=>'<button data-op="'+эк(c.id)+'">'+эк(c.имяРу)+' · +'+n+'</button>').join('')+'</div></div>':'')+
      блок(мои, 'Собираются полностью', мои.length + ' из ' + все.length) +
      блок(почти, 'Не хватает одного', почти.length + '') +
      блок(прочие, EF.ПРОФ ? 'Остальные' : 'Все составы', прочие.length + '');
    EF.подвал('Составы — из разборов prydwen.gg. Зелёная рамка — оператор есть в витрине профиля.');
  },
});

// ── карточка оператора ──────────────────────────────────────────────────────
let ОТКРЫТ = null;
let ВКЛК = 'обзор';
let УР = 90;         // уровень для характеристик в карточке
let УРН = 12;        // уровень навыков
// Как в трекере ZZZ: первая вкладка — «Моё» (что у тебя сейчас: уровень,
// статы, оружие, данные SKPORT), дальше справочные. Свой оператор
// открывается сразу на «Моё», чужой — на «Обзоре».
// Редизайн 28.10.2026 (п. 40, 42): «Навыки» отдельной вкладкой убраны — навыки
// уже есть в «Обзоре»; «Досье» убрано совсем. Функции вклНавыки/вклДосье
// остались в коде, но из карточки не вызываются.
const ВКЛКАРТЫ = [['моё', 'Моё'], ['обзор', 'Обзор'], ['таланты', 'Таланты'], ['сборка', 'Сборка'],
  ['команды', 'Команды'], ['прокачка', 'Прокачка']];
const первая = id => (EF.мой(id) ? 'моё' : 'обзор');

async function открытьОп(id) {
  const c = EF.оп(id);
  if (!c) return;
  ОТКРЫТ = id;
  const м = EF.мой(id);
  if (м && (ВКЛК === 'обзор' || ВКЛК === 'моё')) УР = м.ур || 90;
  let д = null;
  try { д = await EF.подробно(id); } catch (e) { д = null; }
  if (ОТКРЫТ !== id) return;
  EF.открыть(
    '<div class="card r' + c.редкость + '" style="--el:#' + эк(c.цвет) + '">' +
      '<div class="card-l">' +
        '<div class="art">' + (c.арт ? '<img src="' + эк(c.арт) + '" alt="" data-nf="hide">' : '') + '<span class="rb"></span></div>' +
        '<div class="cname">' + эк(c.имяРу) + '<small>' + эк(c.имя) + ' · ' + эк(c.отдел || '') + '</small></div>' +
        '<div class="pills">' +
          '<span class="pill el">' + (c.стихияЗн ? '<img src="' + эк(c.стихияЗн) + '" alt="">' : '') + эк(c.стихияРу) + '</span>' +
          '<span class="pill">' + (c.классЗн ? '<img src="' + эк(c.классЗн) + '" alt="">' : '') + эк(c.классРу) + '</span>' +
          '<span class="pill">' + эк(c.оружиеРу) + '</span>' +
          '<span class="pill">' + EF.звёзды(c.редкость) + '</span>' +
          (c.тир ? '<span class="pill ' + (ТИРКЛ[c.тир] || '') + '">' + эк(c.тир) + '</span>' : '') +
          (м ? '<span class="pill ok">у меня: ур. ' + эк(м.ур) + (м.пот ? ', P' + эк(м.пот) : '') + '</span>' : '') +
        '</div>' +
        '<p class="hint">' + (c.слагПр ? '<a class="lnk" href="' + эк(РАЗБОР + c.слагПр) + '" target="_blank" rel="noopener">разбор на prydwen' +
          (c.разборОт ? ' · ' + эк(c.разборОт) : '') + '</a> · ' : '') +
          (c.слаг ? '<a class="lnk" href="' + эк(ЕФТ + '/characters/' + c.слаг + '/') + '" target="_blank" rel="noopener">на endfieldtools</a>' : '') + '</p>' +
      '</div>' +
      '<div style="min-width:0">' +
        '<div class="seg ctabs">' + ВКЛКАРТЫ.map(([k, и]) => '<button class="' + (k === ВКЛК ? 'on' : '') + '" data-ct="' + k + '">' + эк(и) + '</button>').join('') + '</div>' +
        '<div id="cbody">' + нутро(c, д, м) + '</div>' +
      '</div>' +
    '</div>');
}
EF.открытьОп = (id, вкладка) => { ВКЛК = вкладка || первая(id); открытьОп(id); };

function нутро(c, д, м) {
  if (!д && ВКЛК !== 'сборка' && ВКЛК !== 'команды' && ВКЛК !== 'моё') {
    return '<div class="box"><b>нет подробностей</b>Файл data/ch/' + эк(c.id) + '.json не загрузился — перезапусти сборщик.</div>';
  }
  switch (ВКЛК) {
    case 'навыки': return вклНавыки(c, д, м);
    case 'таланты': return вклТаланты(c, д);
    case 'сборка': return вклСборка(c);
    case 'команды': return вклКоманды(c);
    case 'прокачка': return вклПрокачка(c, д);
    case 'досье': return вклДосье(c, д);
    case 'моё': return вклМоё(c, д, м);
    default: return вклОбзор(c, д, м);
  }
}

function статыНа(д, ур) {
  const с = д.статы || {};
  if (с[ур]) return с[ур];
  const ключи = Object.keys(с).map(Number).sort((a, b) => a - b);
  let лучш = ключи[0];
  ключи.forEach(k => { if (k <= ур) лучш = k; });
  return с[лучш] || {};
}
function вклОбзор(c, д, м) {
  const s = статыНа(д, УР);
  const оруж1 = (c.лучшееОружие || [])[0];
  const наб1 = (c.лучшиеНаборы || [])[0];
  let h = '';
  if (оруж1 || наб1 || c.тир) {
    h += '<div class="verdict brk" style="margin-bottom:16px"><b>коротко</b>' +
      (c.тир ? 'Оценка <span class="g">' + эк(c.тир) + '</span>. ' : '') +
      (оруж1 ? 'Лучшее оружие — <span class="g">' + эк(имяОружия(оруж1.split('|')[0])) + '</span> (' + эк(оруж1.split('|')[1] || 'P0') + '). ' : '') +
      (наб1 ? 'Набор — <span class="g">' + эк(имяНабора(наб1)) + '</span>. ' : '') +
      (м ? 'У тебя ур. <span class="g">' + эк(м.ур) + '</span>' + (м.пот ? ', потенциал ' + эк(м.пот) : '') + '.' : '') + '</div>';
  }
  h += '<div class="cols">';
  h += '<div class="sec full"><h4>характеристики на ур. <span class="hl" id="urv">' + УР + '</span>' +
    '<em>основной — ' + эк(EF.БАЗА.справочники.атрибуты[c.осн] || '') + ', второй — ' + эк(EF.БАЗА.справочники.атрибуты[c.доп] || '') + '</em></h4>' +
    '<input type="range" min="1" max="90" value="' + УР + '" id="urr" style="width:100%;accent-color:var(--acid);margin:0 0 10px">' +
    '<div class="stats" id="urs">' + плиткиСтатов(s, c) + '</div></div>';
  // Навыки нажимаются (редизайн 28.10.2026, п. 40): отдельной вкладки
  // «Навыки» больше нет — описание и значения раскрываются прямо здесь.
  // Значения — на максимальном уровне навыка.
  h += '<div class="sec"><h4>навыки<em>нажми — что делает</em></h4>' + (д.навыки || []).map(н => {
    const макс = н.уровней || 12;
    return '<details class="dd skx"><summary><span class="it">' + (н.значок ? '<img src="' + эк(н.значок) + '" alt="" style="width:34px;height:34px;object-fit:contain">' : '') +
      '<span><b>' + эк(н.имя) + '</b><i>' + эк(н.типРу) + (н.стоимость ? ' · ' + н.стоимость + ' энергии' : '') + '</i></span></span></summary>' +
      '<div class="dd-in"><p class="rich" style="margin:0 0 8px;font-size:13px;line-height:1.55">' + богат(н.описание) + '</p>' +
      (н.строки && н.строки.length ? '<table class="tbl"><tr><th></th><th class="n">на ур. ' + макс + '</th></tr>' +
        н.строки.map(r => '<tr><td>' + эк(r[0]) + '</td><td class="n">' + эк(r[макс] || r[r.length - 1] || '') + '</td></tr>').join('') + '</table>' : '') +
      '</div></details>';
  }).join('') + '</div>';
  const ор = (c.лучшееОружие || []).slice(0, 4);
  if (ор.length) {
    h += '<div class="sec"><h4>оружие по приоритету<em>prydwen</em></h4>' + ор.map((o, i) => строкаОружия(o, i)).join('<div style="height:6px"></div>') + '</div>';
  }
  const к = (c.команды || []).slice(0, 2);
  if (к.length) h += '<div class="sec full"><h4>с кем играть</h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + к.map(EF.команда).join('') + '</div></div>';
  return h + '</div>';
}
function плиткиСтатов(s, c) {
  return [['hp', 'ОЗ'], ['atk', 'АТК'], ['def', 'Защита'], ['str', 'Сила'], ['agi', 'Ловкость'], ['wisd', 'Интеллект'], ['will', 'Воля'], ['cr', 'Крит. шанс']]
    .filter(([k]) => s[k] != null)
    .map(([k, и]) => '<div class="st' + (k === c.осн ? ' ok' : '') + '"><u>' + и + (k === c.осн ? ' · осн.' : k === c.доп ? ' · втор.' : '') + '</u><b>' +
      (k === 'cr' ? проц(s[k]) : чис(s[k], 0)) + '</b></div>').join('');
}
function имяОружия(en) {
  const w = EF.БАЗА.оружие.find(x => x.имя === en);
  return w ? (w.имяРу || w.имя) : en;
}
function простоИмя(s) { return String(s || '').toLowerCase().replace(/æ/g, 'ae').replace(/[^a-zа-яё0-9]+/g, ''); }
function найтиНабор(имя) {
  const п = простоИмя(имя);
  return EF.БАЗА.наборы.find(n => простоИмя(n.имя) === п || простоИмя(n.имяРу) === п) ||
    EF.БАЗА.наборы.find(n => п.length > 3 && простоИмя(n.имя).startsWith(п)) || null;
}
EF.найтиНабор = найтиНабор;
function имяНабора(en) { const n = найтиНабор(en); return n ? n.имяРу : en; }
function строкаОружия(o, i) {
  const [имя, p] = o.split('|');
  const w = EF.БАЗА.оружие.find(x => x.имя === имя);
  return '<div class="it' + (w ? ' go" data-wpn="' + эк(w.id) : '') + '">' +
    '<span class="tag' + (i ? ' gh' : '') + '">' + (i + 1) + '</span>' +
    (w ? EF.фишка(w.id, null, true) : '') +
    '<span><b class="r' + (w ? w.редкость : 1) + ' rt">' + эк(w ? (w.имяРу || w.имя) : имя) + '</b>' +
    '<i>' + (w ? эк(w.типРу) + ' · ' + w.редкость + '★' : '') + '</i></span><span class="rt2">' + эк(p || '') + '</span></div>';
}

function вклНавыки(c, д, м) {
  const мои = (м && м.навыки) || [];
  let h = '<div class="fld"><span class="eyebrow">уровень навыков</span>' +
    '<input type="range" min="1" max="12" value="' + УРН + '" id="urn" style="flex:1;accent-color:var(--acid)">' +
    '<b class="hl" id="urnv" style="font:800 16px var(--head);min-width:30px">' + УРН + '</b></div>' +
    '<div class="hint" style="margin:0 0 12px">1–9 — обычные уровни, 10–12 — специализация. Описание — на максимальном уровне.</div>';
  h += '<div class="cols">' + (д.навыки || []).map(н => {
    const мой = мои.find(x => x.id && x.id.indexOf(н.id.split('_').pop()) >= 0);
    const ур = Math.min(УРН, н.уровней || 12);
    return '<div class="skill">' + (н.значок ? '<img src="' + эк(н.значок) + '" alt="">' : '<span></span>') +
      '<div><h5><small>' + эк(н.типРу) + (н.стоимость ? ' · ' + н.стоимость + ' энергии' : '') + '</small>' + эк(н.имя) + '</h5>' +
      (мой ? '<span class="tag ok" style="margin-top:6px">у тебя ' + мой.ур + ' / ' + мой.макс + '</span>' : '') +
      '<p>' + богат(н.описание) + '</p></div>' +
      (н.строки && н.строки.length ? '<div class="tblw"><table class="tbl">' +
        н.строки.map(r => '<tr><td>' + эк(r[0]) + '</td><td class="n">' + эк(r[ур] || r[r.length - 1] || '') + '</td>' +
          '<td class="n" style="color:var(--tx3)">' + (ур < 12 && r[12] ? 'макс ' + эк(r[12]) : '') + '</td></tr>').join('') +
        '</table></div>' : '') +
      '</div>';
  }).join('') + '</div>';
  return h;
}

// Таланты по прорывам (редизайн 28.10.2026, п. 41): что открывает каждый
// прорыв — ступени талантов и узлы характеристик; ниже потенциалы плитками
// P1–P5 и навыки на базе. Свой потенциал (витрина enka) — в рамке.
function вклТаланты(c, д) {
  const м = EF.мой(c.id);
  const пас = д.пассивки || [], атр = д.атрибуты || [];
  const этапы = [...new Set(пас.map(п => п.этап).concat(атр.map(а => а.этап)))].filter(x => x != null).sort((a, b) => a - b);
  let h = '<div class="sec full"><h4>что открывает каждый прорыв</h4><div class="tlp">' + этапы.map(э =>
    '<div class="tlp-s"><div class="tlp-h"><span class="tag">' + э + '</span><b>Прорыв ' + э + '</b></div>' +
      пас.filter(п => п.этап === э).map(п => '<details class="tlp-i"><summary>' + (п.значок ? '<img src="' + эк(п.значок) + '" alt="">' : '') +
        '<span>' + эк(п.имя) + ' <u>' + ['', 'I', 'II', 'III'][п.ур] + '</u></span></summary><p>' + богат(п.описание) + '</p></details>').join('') +
      атр.filter(а => а.этап === э).map(а => '<div class="tlp-a"><i></i>+' + чис(а.знач) + ' ' + эк(а.атрРу) +
        (а.доверие ? ' <em>доверие ' + а.доверие + '</em>' : '') + '</div>').join('') +
    '</div>').join('') + '</div>' +
    (атр.length ? '<p class="hint">Узлы вместе: +' + чис(атр.reduce((s, а) => s + (а.знач || 0), 0)) + ' ' + эк(атр[0].атрРу) + '. Ступень таланта — нажми, что даёт.</p>' : '') + '</div>';
  h = '<div class="cols">' + h;
  h += '<div class="sec full"><h4>потенциалы<em>дубли P1–P5' + (м && м.пот ? ' · у тебя P' + эк(м.пот) : '') + '</em></h4><div class="tlpot">' + (д.потенциалы || []).map(п =>
    '<div class="tlpot-i' + (м && м.пот >= п.ур ? ' on' : '') + '"><b>P' + п.ур + '</b><span>' + эк(п.имя) + '</span><p>' + богат(п.описание) + '</p></div>').join('') + '</div></div>';
  if ((д.завод || []).length) {
    h += '<div class="sec"><h4>навыки на базе</h4>' + д.завод.map(ф =>
      '<div class="node"><div style="flex:1;min-width:0"><b>' + эк(ф.имя) + ' ' + эк(ф.суфф) + '</b><p>' + богат(ф.описание) + '</p></div>' +
      '<span class="lvl">ур. ' + ф.ур + '</span></div>').join('') + '</div>';
  }
  return h + '</div>';
}

function вклСборка(c) {
  let h = '<div class="cols">';
  const ор = c.лучшееОружие || [];
  h += '<div class="sec"><h4>оружие по приоритету<em>prydwen</em></h4>' +
    (ор.length ? ор.map((o, i) => строкаОружия(o, i)).join('<div style="height:6px"></div>') : '<div class="box">разбора нет</div>') +
    '<p class="hint">P0 — без дублей, P5 — с пятью. Клик — карточка оружия.</p></div>';
  const наб = c.лучшиеНаборы || [];
  h += '<div class="sec"><h4>наборы снаряжения</h4>' + (наб.length ? наб.map((n, i) => {
    const наш = найтиНабор(n);
    return '<div class="it' + (наш ? ' go" data-set="' + эк(наш.id) : '') + '"><span class="tag' + (i ? ' gh' : '') + '">' + (i + 1) + '</span>' +
      (наш && наш.значок ? '<img src="' + эк(наш.значок) + '" alt="" style="width:36px;height:36px;object-fit:contain">' : '') +
      '<span><b>' + эк(наш ? наш.имяРу : n) + '</b><i>' + (наш ? эк(наш.имя) + ' · T' + наш.ранг : '') + '</i></span></div>';
  }).join('<div style="height:6px"></div>') : '<div class="box"><b>нет рекомендаций</b>У этого оператора на prydwen нет разобранной сборки.</div>') + '</div>';
  const наши = наб.map(найтиНабор).filter(Boolean);
  if (наши.length) {
    h += '<div class="sec full"><h4>что дают эти наборы</h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">' +
      наши.map(n => '<div class="box"><b>' + эк(n.имяРу) + '</b><div class="rich" style="font-size:13px;line-height:1.55;white-space:pre-line">' +
        (n.эффекты || []).map(э => богат(э.текст)).join('\n\n') + '</div></div>').join('') + '</div></div>';
  }
  return h + '</div>';
}
function вклКоманды(c) {
  const к = c.команды || [];
  if (!к.length) return '<div class="box">составов для этого оператора нет</div>';
  return '<div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">' + к.map(EF.команда).join('') + '</div>' +
    '<p class="hint">Зелёная рамка — оператор есть у тебя.</p>';
}
function сложить(куда, список, раз) {
  (список || []).forEach(([id, n]) => { куда[id] = (куда[id] || 0) + n * (раз || 1); });
  return куда;
}
EF.сложить = сложить;
EF.вСписок = о => Object.entries(о).sort((a, b) => (a[0] === 'item_gold') - (b[0] === 'item_gold') || b[1] - a[1]);
function вклПрокачка(c, д) {
  const пр = (д.прорывы || []).filter(x => x.тип === 'ур');
  const сн = (д.прорывы || []).filter(x => x.тип !== 'ур');
  const все = {};
  пр.concat(сн).forEach(x => сложить(все, x.цена));
  const навыки = {};
  Object.values(д.цены || {}).forEach(v => v.forEach(x => { сложить(навыки, x.п); навыки.item_gold = (навыки.item_gold || 0) + x.з; }));
  const тал = {};
  (д.пассивки || []).concat(д.атрибуты || []).concat(д.заводУзлы || []).forEach(x => сложить(тал, x.цена));
  // планировщик из меню убран (29.10.2026) — ссылку на него не показываем
  let h = '<div class="verdict" style="margin-bottom:16px"><b>Всё до максимума</b>' +
    'Сколько нужно материалов, чтобы довести оператора до предела.</div>';
  h += '<div class="cols">';
  h += '<div class="sec full"><h4>повышения (прорывы)</h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' +
    пр.map(x => '<div class="box"><b>' + эк(x.имя) + '</b><div class="hint" style="margin:0 0 8px">' + эк(x.описание) + '</div>' +
      '<div class="mats">' + x.цена.map(([id, n]) => EF.фишка(id, n)).join('') + '</div></div>').join('') + '</div></div>';
  h += '<div class="sec"><h4>доступ к снаряжению</h4>' + сн.map(x => '<div class="it"><span><b>' + эк(x.имя) + '</b><i>' + эк(x.описание) + '</i></span>' +
    '<span class="mats">' + x.цена.map(([id, n]) => EF.фишка(id, n, true)).join('') + '</span></div>').join('<div style="height:6px"></div>') + '</div>';
  h += '<div class="sec"><h4>все навыки 1 → 12</h4>' + EF.материалы(EF.вСписок(навыки)) + '</div>';
  h += '<div class="sec"><h4>все таланты и узлы</h4>' + EF.материалы(EF.вСписок(тал)) + '</div>';
  h += '<div class="sec"><h4>повышения + снаряжение</h4>' + EF.материалы(EF.вСписок(все)) + '</div>';
  return h + '</div>';
}
function вклДосье(c, д) {
  const г = д.голос || {};
  let h = '<div class="cols">';
  h += '<div class="sec"><h4>голос</h4><div class="kv">' +
    (г.jp ? '<span>Японский</span><b>' + эк(г.jp) + '</b>' : '') + (г.en ? '<span>Английский</span><b>' + эк(г.en) + '</b>' : '') +
    (г.cn ? '<span>Китайский</span><b>' + эк(г.cn) + '</b>' : '') + (г.kr ? '<span>Корейский</span><b>' + эк(г.kr) + '</b>' : '') + '</div></div>';
  if ((д.подарки || []).length) {
    h += '<div class="sec"><h4>любимые подарки</h4><div class="mats">' + д.подарки.map(x => EF.фишка(x.id, null)).join('') + '</div>' +
      '<p class="hint">' + д.подарки.map(x => эк(EF.пр(x.id).н)).join(', ') + '</p></div>';
  }
  h += '<div class="sec full"><h4>личное дело</h4>' + (д.досье || []).map(r =>
    '<details class="dd" style="margin-bottom:8px"><summary><span class="nm2"><b>' + эк(r.заг) + '</b></span></summary>' +
    '<div class="dd-in lore">' + богат(r.т) + '</div></details>').join('') + '</div>';
  return h + '</div>';
}
// Вещь из нашей базы по русскому имени из SKPORT (у них свои id-хеши).
const снарПоИмени = имя => EF.БАЗА.снаряжение.find(x => x.имяРу === имя) || null;
const оружиеПоИмени = имя => EF.БАЗА.оружие.find(x => x.имяРу === имя || x.имя === имя) || null;
function атк(w, ур) {
  const т = Object.keys(w.атк || {}).map(Number).sort((a, b) => a - b);
  let v = null; т.forEach(t => { if (t <= ур) v = w.атк[t]; });
  return v;
}
const знач = (x) => x.проц ? проц(x.знач) : '+' + чис(x.знач, 0);
// Характеристики вещи: значения из нашей базы, имена — где база не знает
// («тип 32») — из SKPORT; усиления SKPORT идут по номеру характеристики (1–3).
function статыВещи(e) {
  const x = снарПоИмени(e.имя);
  if (!x) return e.свойства.map((и, i) => ({ имя: и, знач: null, проц: false, усил: +(e.усил[i + 1] || 0) }));
  return [x.основной].concat(x.статы || []).filter(Boolean).map((st, i) => ({
    имя: i && /^тип \d+/.test(st.имя) && e.свойства[i - 1] ? e.свойства[i - 1] : st.имя,
    знач: st.знач, проц: st.проц, усил: i ? +(e.усил[i] || 0) : 0 }));
}

function вклМоё(c, д, м) {
  ХРОНИКА = ХРОНИКА || хроникаИзХранилища();
  const sk = ХРОНИКА && ХРОНИКА.оп ? ХРОНИКА.оп[c.id] : null;
  if (!м && !sk) {
    return '<div class="box brk"><b>нет у тебя</b>Этого оператора нет ни в выгрузке SKPORT («☰ Инструменты» → Аккаунт), ни в витрине enka ' +
      '(«Профиль»). Подключи SKPORT — и здесь будут уровень, прорыв, навыки, оружие и снаряжение.</div>';
  }
  const ур = +((sk && sk.ур) || (м && м.ур) || 1);
  const s = д ? статыНа(д, ур) : null;
  const ист = [sk ? 'SKPORT' : '', м && м.витрина ? 'enka' : ''].filter(Boolean).join(' + ');
  const нав = (sk && sk.навыки) || [];
  let h = '<div class="stats" style="margin-bottom:16px">' +
    '<div class="st ok"><u>уровень</u><b>' + ур + '<small> / 90</small></b>' + полоса(ур, 90) + '</div>' +
    (sk ? '<div class="st"><u>прорыв</u><b>' + sk.фаза + '<small> / 4</small></b>' + полоса(sk.фаза, 4) + '</div>' : '') +
    '<div class="st"><u>потенциал</u><b>' + ((sk && sk.пот) || (м && м.пот) || 0) + '<small> / 5</small></b>' + полоса((sk && sk.пот) || (м && м.пот) || 0, 5) + '</div>' +
    (нав.length ? '<div class="st"><u>навыки на максимуме</u><b>' + нав.filter(н => н.ур >= н.макс).length + '<small> / ' + нав.length + '</small></b></div>' : '') +
    '<div class="st"><u>откуда</u><b style="font-size:14px">' + эк(ист || '—') + '</b>' +
      (ХРОНИКА && sk ? '<small style="display:block;margin-top:5px">' + эк(new Date(ХРОНИКА.at).toLocaleDateString('ru')) + '</small>' : '') + '</div></div>';

  if (!sk) {
    // только витрина enka — как раньше
    if (s) h += '<div class="sec"><h4>характеристики на твоём ур. ' + ур + '<em>база оператора</em></h4><div class="stats">' + плиткиСтатов(s, c) + '</div></div>';
    if (м.навыки && м.навыки.length && д) {
      h += '<div class="sec"><h4>уровни навыков</h4><table class="tbl">' + м.навыки.map(н => {
        const наш = (д.навыки || []).find(x => н.id && x.id && н.id.indexOf(x.id.replace(/^chr_\d+_[a-z]+_/i, '')) >= 0);
        return '<tr' + (н.ур >= н.макс ? ' class="top"' : '') + '><td>' + эк(наш ? наш.имя : н.id) + '</td><td class="n">' + н.ур + ' / ' + н.макс + '</td></tr>';
      }).join('') + '</table></div>';
    }
    return h + '<p class="hint">Оружие, снаряжение, навыки и таланты — из SKPORT: «☰ Инструменты» → Аккаунт.</p>';
  }

  // характеристики: база оператора на его уровне + что даёт снаряжение по нашей базе
  const отСнар = {};
  (sk.снар || []).forEach(e => статыВещи(e).forEach(st => {
    if (st.знач == null) return;
    const k = st.имя + (st.проц ? ' %' : '');
    отСнар[k] = (отСнар[k] || 0) + (+st.знач || 0);
  }));
  const о = sk.оружие, wБаза = о ? оружиеПоИмени(о.имя) : null;
  h += '<div class="cols">';
  if (s) h += '<div class="sec"><h4>характеристики оператора на ур. ' + ур + '<em>без оружия и снаряжения</em></h4><div class="stats">' + плиткиСтатов(s, c) + '</div></div>';
  const сн = Object.entries(отСнар);
  if (сн.length || (wБаза && атк(wБаза, о.ур))) {
    h += '<div class="sec"><h4>прибавки<em>база вещей, без усилений</em></h4><div class="kv">' +
      (wБаза && атк(wБаза, о.ур) != null ? '<span>АТК оружия (ур. ' + о.ур + ')</span><b>+' + чис(атк(wБаза, о.ур), 0) + '</b>' : '') +
      сн.map(([k, v]) => '<span>' + эк(k.replace(/ %$/, '')) + ' · снаряжение</span><b>' + (/ %$/.test(k) ? проц(v) : '+' + чис(v, 0)) + '</b>').join('') +
      '</div></div>';
  }
  h += '</div>';

  // оружие
  if (о) {
    h += '<div class="sec"><h4>оружие</h4><div class="box"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">' +
      '<span class="chipi r' + (о.р || 1) + '" style="width:64px;height:64px"><img src="' + эк((wБаза && wБаза.значок) || о.зн) + '" alt="" data-nf="hide" style="width:52px;height:52px"></span>' +
      '<div style="flex:1;min-width:180px"><b class="r' + (о.р || 1) + ' rt" style="font:600 20px/1.1 var(--disp);letter-spacing:.03em;display:block">' + эк(о.имя) + '</b>' +
        '<span class="hint" style="margin:4px 0 0;display:block">' + эк(о.тип) + ' · ' + EF.звёзды(о.р) + '</span></div>' +
      '<div class="stats" style="flex:2;min-width:300px;grid-template-columns:repeat(3,1fr)">' +
        стат('уровень', о.ур, 90) + стат('прорыв', о.прорыв, 4) + стат('заточка', о.заточка, 5) + '</div></div>' +
      '<table class="tbl" style="margin-top:10px">' + о.навыки.map(x => '<tr' + (x.ур >= x.макс ? ' class="top"' : '') + '><td>' + эк(x.имя) +
        '</td><td class="n">' + x.ур + ' / ' + x.макс + '</td></tr>').join('') + '</table>' +
      (о.эссенция ? '<p class="hint">Эссенция: <span class="hl">' + эк(о.эссенция.имя) + '</span> — ' + эк(о.эссенция.термы.join(', ')) + '</p>' : '') +
      '</div></div>';
  }

  // снаряжение
  if ((sk.снар || []).length) {
    const наборы = {};
    sk.снар.forEach(e => { if (e.набор) { наборы[e.набор.имя] = наборы[e.набор.имя] || { n: 0, опис: e.набор.опис }; наборы[e.набор.имя].n++; } });
    h += '<div class="sec"><h4>снаряжение<em>' + sk.снар.length + ' / 4</em></h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">' +
      sk.снар.map(e => {
        const x = снарПоИмени(e.имя);
        const статы = статыВещи(e);
        return '<div class="box"><div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">' +
          '<span class="chipi r' + (e.р || 1) + '"><img src="' + эк((x && x.значок) || e.зн) + '" alt="" data-nf="hide"></span>' +
          '<span style="min-width:0"><b style="display:block;font:700 13px/1.25 var(--head)">' + эк(e.имя) + '</b>' +
          '<i class="hint" style="margin:3px 0 0;display:block;font-style:normal">' + эк(e.слот) + ' · ур. ' + e.ур + '</i></span></div>' +
          '<div class="kv">' + статы.map(st => '<span>' + эк(st.имя) + (st.усил ? ' <span class="hl">+' + st.усил + '</span>' : '') + '</span><b>' +
            (st.знач == null ? '' : знач(st)) + '</b>').join('') + '</div>' +
          '</div>';
      }).join('') + '</div>' +
      Object.entries(наборы).map(([имя, v]) => '<div class="' + (v.n >= 3 ? 'verdict' : 'box') + '" style="margin-top:10px"><b>' + эк(имя) + ' · ' + v.n + ' / 3' +
        (v.n >= 3 ? ' · активен' : '') + '</b>' + эк(v.опис) + '</div>').join('') +
      '<p class="hint">Цифры — базовые значения вещи из справочника; <span class="hl">+N</span> — сколько раз усилена характеристика.</p></div>';
  }
  if (sk.такт) h += '<div class="sec"><h4>тактический предмет</h4><div class="it"><img src="' + эк(sk.такт.зн) + '" alt="" style="width:40px;height:40px;object-fit:contain" data-nf="hide">' +
    '<span><b>' + эк(sk.такт.имя) + '</b><i>' + эк(sk.такт.эффект) + '</i></span></div></div>';

  // навыки
  if (нав.length) h += '<div class="sec"><h4>навыки</h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">' +
    нав.map(н => '<div class="it"><img src="' + эк(н.зн) + '" alt="" style="width:36px;height:36px;object-fit:contain" data-nf="hide"><span><b>' + эк(н.имя) + '</b><i>' + эк(н.тип) + '</i></span>' +
      '<span class="rt2' + (н.ур >= н.макс ? ' ok' : '') + '">' + н.ур + ' / ' + н.макс + '</span></div>').join('') + '</div></div>';

  // таланты: открытые ярко, закрытые приглушены
  if ((sk.таланты || []).length) {
    const виды = [['атрибут', 'атрибуты'], ['боевой', 'боевые таланты'], ['корабль', 'корабль и база']];
    h += '<div class="sec"><h4>таланты<em>открыто ступеней ' + sk.таланты.filter(t => t.есть).length + ' / ' + sk.таланты.length + '</em></h4>' +
      виды.map(([k, и]) => { const л = sk.таланты.filter(t => t.вид === k); if (!л.length) return '';
        // Ступени одного таланта приходят отдельными записями с одним именем —
        // сводим в одну строку: сколько ступеней открыто и описание последней.
        const гр = [];
        л.forEach(t => { let g = гр.find(x => x.имя === t.имя); if (!g) { g = { имя: t.имя, ст: [] }; гр.push(g); } g.ст.push(t); });
        return '<div class="hint" style="margin:10px 0 6px">' + и + '</div>' + гр.map(g => {
          const откр = g.ст.filter(t => t.есть).length, t = g.ст.filter(x => x.есть).pop() || g.ст[0];
          return '<div class="node" style="' + (откр ? '' : 'opacity:.42') + '">' +
            '<img src="' + эк(t.зн) + '" alt="" data-nf="hide"><div style="flex:1"><b>' + эк(g.имя) + '</b><p>' + эк(t.опис) + '</p></div>' +
            '<span class="lvl">' + (g.ст.length > 1 ? откр + ' / ' + g.ст.length : (откр ? 'открыт' : 'закрыт')) + '</span></div>'; }).join(''); }).join('') + '</div>';
  }
  return h;
}

// ── оружие ──────────────────────────────────────────────────────────────────
const ФО = { редкость: 0, тип: '', поиск: '' };
function кому(w) {
  return EF.БАЗА.персонажи.filter(c => (c.лучшееОружие || []).some(o => o.split('|')[0] === w.имя));
}
function карточкаОружия(w) {
  const к = кому(w);
  const тч = Object.entries(w.атк || {});
  const прорыв = {};
  (w.прорыв || []).forEach(x => { сложить(прорыв, x.п); прорыв.item_gold = (прорыв.item_gold || 0) + x.з; });
  return '<div class="cols">' +
    '<div class="sec"><h4>базовая АТК по уровням</h4><table class="tbl"><tr>' + тч.map(([у]) => '<th class="n">' + у + '</th>').join('') + '</tr><tr>' +
      тч.map(([, v]) => '<td class="n">' + v + '</td>').join('') + '</tr></table></div>' +
    '<div class="sec"><h4>характеристики<em>на макс. ранге</em></h4><div class="kv">' + (w.статы || []).map(s => '<span>' + эк(s.имя) + '</span><b>' +
      (s.проц ? проц(s.знач) : '+' + чис(s.знач)) + '</b>').join('') + '</div></div>' +
    (w.пассивка ? '<div class="sec full"><h4>' + эк(w.пассивка.имя) + '<em>ранг 1 → ' + w.пассивка.рангов + '</em></h4>' +
      '<div class="cols"><div class="box"><b>ранг 1</b><div class="rich" style="font-size:13px;line-height:1.55;white-space:pre-line">' + богат(w.пассивка.на1) + '</div></div>' +
      '<div class="box"><b>ранг ' + w.пассивка.рангов + '</b><div class="rich" style="font-size:13px;line-height:1.55;white-space:pre-line">' + богат(w.пассивка.наМакс) + '</div></div></div></div>' : '') +
    (w.прорыв && w.прорыв.length ? '<div class="sec"><h4>прорывы до 90</h4><div class="mats">' + EF.вСписок(прорыв).map(([id, n]) => EF.фишка(id, n)).join('') + '</div></div>' : '') +
    (к.length ? '<div class="sec"><h4>кому советуют<em>prydwen</em></h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))">' + к.map(c =>
      '<div class="it go" data-op="' + эк(c.id) + '"><img src="' + эк(c.значок) + '" alt="" style="width:36px;height:36px;border-radius:8px"><span><b>' + эк(c.имяРу) + '</b><i>' +
      эк(c.классРу) + '</i></span></div>').join('') + '</div></div>' : '') +
    '</div>';
}
EF.открытьОружие = function (id) {
  const w = EF.ствол(id);
  if (!w) return;
  EF.открыть('<div class="hd" style="margin-top:0"><div style="display:flex;gap:14px;align-items:center">' + EF.фишка(w.id) +
    '<div class="ttl"><span class="eyebrow">// ' + эк(w.типРу) + ' · ' + w.редкость + '★</span><h1 class="r' + w.редкость + ' rt">' + эк(w.имяРу || w.имя) + '</h1></div></div></div>' +
    карточкаОружия(w) +
    (w.слаг ? '<p class="hint"><a class="lnk" href="' + эк(ЕФТ + '/weapons/' + w.слаг + '/') + '" target="_blank" rel="noopener">на endfieldtools</a></p>' : ''));
};
EF.раздел('wpn', {
  имя: 'Оружие', буква: '⚔',
  рисовать() {
    const Б = EF.БАЗА.оружие;
    const типы = [...new Map(Б.map(w => [w.тип, w])).values()];
    EF.шапка('arsenal.index', 'Оружие', Б.length, 'единиц');
    const фб = () => '<div class="fgrp"><i>ранг</i>' + [6, 5, 4, 3].map(r => '<button class="fb' + (ФО.редкость === r ? ' on' : '') +
      '" data-fo="редкость" data-v="' + r + '"><span class="r' + r + ' rt">★</span>' + r + '</button>').join('') + '</div>' +
      '<div class="fgrp"><i>тип</i>' + типы.map(w => '<button class="fb' + (ФО.тип === w.тип ? ' on' : '') + '" data-fo="тип" data-v="' + эк(w.тип) + '">' + эк(w.типРу) + '</button>').join('') + '</div>' +
      '<input class="srch" id="qw" placeholder="поиск" value="' + эк(ФО.поиск) + '">';
    const тело = () => {
      const q = ФО.поиск.trim().toLowerCase();
      const сп = Б.filter(w => (!ФО.редкость || w.редкость === ФО.редкость) && (!ФО.тип || w.тип === ФО.тип) &&
        (!q || (w.имя + ' ' + w.имяРу).toLowerCase().includes(q)));
      const c = $('hdcnt'); if (c) c.textContent = сп.length;
      if (!сп.length) return '<div class="empty">ничего не нашлось</div>';
      return '<div class="list">' + сп.map(w => {
        const к = кому(w);
        return '<details class="dd"><summary>' + EF.фишка(w.id) + '<span class="nm2"><b class="r' + w.редкость + ' rt">' + эк(w.имяРу || w.имя) + '</b>' +
          '<i>' + эк(w.типРу) + ' · АТК ' + эк((w.атк || {})['90'] || '—') + ' · ' + эк((w.статы || []).map(s => s.имя).join(', ')) + '</i></span>' +
          (к.length ? '<span class="rt2">советуют ' + к.length + '</span>' : '') + '</summary><div class="dd-in" data-wbody="' + эк(w.id) + '"></div></details>';
      }).join('') + '</div>';
    };
    EF.ФО = { фб, тело };
    $('fbar').innerHTML = фб();
    $('body').innerHTML = тело();
    EF.подвал('Характеристики и пассивки — из данных игры через endfieldtools.dev. «Советуют» — разборы prydwen.');
  },
});
// Содержимое раскрытого оружия рисуем по требованию: так список из 79 штук
// открывается мгновенно.
document.addEventListener('toggle', e => {
  const d = e.target;
  if (!d.open) return;
  const w = d.querySelector('[data-wbody]');
  if (w && !w.innerHTML) w.innerHTML = карточкаОружия(EF.ствол(w.dataset.wbody));
  const s = d.querySelector('[data-sbody]');
  if (s && !s.innerHTML) s.innerHTML = нутроНабора(EF.БАЗА.наборы.find(n => n.id === s.dataset.sbody));
}, true);

// ── снаряжение ──────────────────────────────────────────────────────────────
const ФС = { ранг: 0 };
function статСтрокой(s) {
  if (!s) return '';
  const v = s.проц ? проц(s.знач) : '+' + чис(s.знач);
  const м = s.макс != null ? ' → ' + (s.проц ? проц(s.макс) : чис(s.макс)) : '';
  return '<span>' + эк(s.имя) + '</span><b>' + v + м + '</b>';
}
function нутроНабора(n) {
  if (!n) return '';
  const вещи = EF.БАЗА.снаряжение.filter(v => v.набор === n.id);
  const кто = EF.БАЗА.персонажи.filter(c => (c.лучшиеНаборы || []).some(x => найтиНабор(x) === n));
  return '<div class="cols">' +
    '<div class="sec full"><h4>эффект комплекта</h4>' + (n.эффекты || []).map(э =>
      '<div class="box brk"><b>' + э.нужно + ' предмета</b><div class="rich" style="font-size:13.5px;line-height:1.6;white-space:pre-line">' + богат(э.текст) + '</div></div>').join('') + '</div>' +
    (кто.length ? '<div class="sec full"><h4>кому советуют<em>prydwen</em></h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))">' + кто.map(c =>
      '<div class="it go" data-op="' + эк(c.id) + '"><img src="' + эк(c.значок) + '" alt="" style="width:36px;height:36px;border-radius:8px"><span><b>' + эк(c.имяРу) + '</b><i>' +
      эк(c.стихияРу) + ' · ' + эк(c.классРу) + '</i></span></div>').join('') + '</div></div>' : '') +
    '<div class="sec full"><h4>предметы набора<em>значение → максимум после доработки</em></h4><div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' +
      вещи.map(v => '<div class="box"><div style="display:flex;gap:10px;align-items:center;margin-bottom:10px">' + EF.фишка(v.id) +
        '<span><b style="font:800 13.5px/1.25 var(--head);color:var(--tx);letter-spacing:0;text-transform:none;margin:0">' + эк(v.имяРу || v.имя) + '</b>' +
        '<span class="hint" style="display:block;margin:3px 0 0">' + эк(v.частьРу) + ' · с ур. ' + эк(v.сУровня) + '</span></span></div>' +
        '<div class="kv" style="font-size:12.5px">' + статСтрокой(v.основной) + (v.статы || []).map(статСтрокой).join('') + '</div></div>').join('') +
    '</div></div></div>';
}
EF.раздел('gear', {
  имя: 'Снаряжение', буква: '⛨',
  рисовать() {
    const Н = EF.БАЗА.наборы;
    EF.шапка('gear.sets', 'Снаряжение', Н.length, 'наборов');
    $('fbar').innerHTML = '<div class="fgrp"><i>ранг</i>' + [4, 3, 2, 1].map(r => '<button class="fb' + (ФС.ранг === r ? ' on' : '') +
      '" data-fs="' + r + '">T' + r + '</button>').join('') + '</div>';
    const сп = Н.filter(n => !ФС.ранг || n.ранг === ФС.ранг);
    const c = $('hdcnt'); if (c) c.textContent = сп.length;
    $('body').innerHTML = '<div class="list">' + сп.map(n => {
      const кто = EF.БАЗА.персонажи.filter(c => (c.лучшиеНаборы || []).some(x => найтиНабор(x) === n)).length;
      return '<details class="dd"><summary>' + (n.значок ? '<img src="' + эк(n.значок) + '" alt="" style="width:46px;height:46px;object-fit:contain" loading="lazy">' : '') +
        '<span class="nm2"><b>' + эк(n.имяРу) + '</b><i>' + эк(n.имя) + ' · T' + n.ранг + ' · предметов ' + n.вещей + '</i></span>' +
        (кто ? '<span class="rt2">советуют ' + кто + '</span>' : '') + '</summary><div class="dd-in" data-sbody="' + эк(n.id) + '"></div></details>';
    }).join('') + '</div>';
    const есть = EF.БАЗА.снаряжение.some(v => (v.статы || []).some(s => /^тип /.test(s.имя)));
    EF.подвал('Наборы, эффекты и предметы — данные игры через endfieldtools.dev.' +
      (есть ? ' Часть доп. характеристик подписана «тип N»: в открытых данных у этих номеров нет имени, гадать не стали.' : ''));
  },
});

// ── профиль ─────────────────────────────────────────────────────────────────
function плитка2(имя, знач) {
  return '<div class="st"><u>' + эк(имя) + '</u><b>' + эк(знач == null ? '—' : знач) + '</b></div>';
}
EF.раздел('prof', {
  имя: 'Профиль', буква: '◉',
  рисовать() {
    const uid = localStorage.getItem(LS_UID) || '';
    const П = EF.ПРОФ;
    EF.шапка('profile.sync', П ? (П.имя || 'Профиль') : 'Профиль', П ? П.ур : null, П ? 'уровень' : '');
    let h = '<div class="box brk" style="max-width:680px"><b>UID из игры</b>' +
      '<div class="fld"><input class="inp" id="uid" inputmode="numeric" placeholder="например 6432642365" value="' + эк(uid) + '">' +
      '<button class="btn" data-act="load">Обновить</button>' + (uid ? '<button class="btn gh" data-act="forget">Забыть</button>' : '') + '</div>' +
      '<div class="say">UID запоминается, витрина тянется при каждом заходе. Данные идут с enka.network через свой воркер.</div></div>';
    if (П) {
      h += EF.блок('Сводка', 'UID ' + эк(П.uid)) + '<div class="stats">' +
        плитка2('Уровень', П.ур) + плитка2('Уровень мира', П.мир) + плитка2('Операторов', П.всего) +
        плитка2('Оружия', П.оружий) + плитка2('Записей', П.записей) + плитка2('Достижений', П.достижения) + '</div>' +
        EF.блок('На витрине', 'клик — карточка') +
        '<div class="ops">' + Object.keys(П.оп).map(id => { const c = EF.оп(id); return c ? EF.плитка(c) : ''; }).join('') + '</div>' +
        '<p class="hint">Подробности витрина отдаёт только по выставленным в профиле игры (обычно четверо), остальных — только уровнем.</p>';
    }
    $('body').innerHTML = h;
  },
});

// ── промокоды ───────────────────────────────────────────────────────────────
// Список собирает воркер (/api/ef/codes, с воркера 47): game8 и pockettactics
// вместе, только раздел активных, коды с прошедшим сроком выкинуты. Крон
// воркера освежает снимок сам, страница его только читает. Отметки «ввёл» —
// ключ ef-codes-used: едут в бэкап и в облако вместе с остальным.
const LS_CODES = 'ef-codes-used';
let КОДЫ = null, КОДЫош = '';
async function кодыЗабрать(свежее) {
  const один = b => fetch(b + '/api/ef/codes' + (свежее ? '?fresh=1' : ''), { cache: 'no-store', signal: AbortSignal.timeout(12000) })
    .then(r => r.json()).then(j => (j && j.list && j.list.length) ? j : Promise.reject(new Error(j && j.error || 'пусто')));
  try { КОДЫ = await Promise.any(API.map(один)); КОДЫош = ''; }
  catch (e) { КОДЫош = 'воркер не отдал список' + (e && e.errors ? ': ' + e.errors.map(x => x.message).join('; ') : ''); }
  if (ВКЛ === 'codes') рисовать();
}
EF.раздел('codes', {
  имя: 'Промокоды', буква: '#',
  рисовать() {
    const было = взять(LS_CODES, {});
    const все = (КОДЫ && КОДЫ.list) || [];
    const список = все.slice().sort((a, b) => (было[a.code] ? 1 : 0) - (было[b.code] ? 1 : 0));
    const осталось = все.filter(c => !было[c.code]).length;
    EF.шапка('redeem.codes', 'Промокоды', КОДЫ ? осталось : null, КОДЫ ? 'не введено' : '');
    $('fbar').innerHTML = '<button class="btn sm gh" data-act="codes-upd">обновить сейчас</button>' +
      '<span class="fcnt">' + (КОДЫ ? 'обновлено ' + new Date(КОДЫ.t).toLocaleString('ru', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) +
        (КОДЫ.stale ? ' · источники молчат, показан прошлый список' : '') : (КОДЫош || 'загружаю…')) + '</span>';
    $('body').innerHTML = '<p class="hint">Где вводить: в игре — настройки, пункт Exchange Code.</p>' +
      (список.length ? '<table class="tbl">' + список.map(c =>
        '<tr' + (было[c.code] ? ' style="opacity:.45"' : '') + '><td><b>' + эк(c.code) + '</b>' + (c.note ? '<br><i>' + эк(c.note) + '</i>' : '') + '</td>' +
        '<td>' + эк(c.rew || 'состав не указан') + '</td>' +
        '<td style="white-space:nowrap"><button class="btn sm sec" data-act="code-copy" data-code="' + эк(c.code) + '">копировать</button> ' +
        '<button class="btn sm gh" data-act="code-done" data-code="' + эк(c.code) + '">' + (было[c.code] ? 'вернуть' : 'ввёл') + '</button></td></tr>').join('') + '</table>'
        : '<div class="empty">' + (КОДЫ ? 'Рабочих кодов нет.' : 'Загружаю…') + '</div>');
    EF.подвал('Коды с ' + эк((КОДЫ && КОДЫ.src) || 'game8.co, pockettactics.com') + ', собирает воркер alextask. Отметки «ввёл» — в этом браузере и в облаке.');
    if (!КОДЫ && !КОДЫош) кодыЗабрать(false);
  },
});

// ── календарь: баннеры и события ────────────────────────────────────────────
// /api/ef/events (воркер 48): сроки баннеров с game8, события с вики
// endfield.wiki.gg (сервер Americas / Europe). Кто на баннере — ищем имена
// операторов и оружия из своей базы в строке «Rate-Up», русское имя баннера —
// по фокусу из ef-tools.json, если он там есть.
let КАЛ = null, КАЛош = '';
async function календарьЗабрать(свежее) {
  const один = b => fetch(b + '/api/ef/events' + (свежее ? '?fresh=1' : ''), { cache: 'no-store', signal: AbortSignal.timeout(15000) })
    .then(r => r.json()).then(j => (j && j.ok) ? j : Promise.reject(new Error(j && j.error || 'пусто')));
  try { КАЛ = await Promise.any(API.map(один)); КАЛош = ''; }
  catch (e) { КАЛош = 'воркер не отдал календарь'; }
  // русские имена: словарь из базы (build-ef-eft.py) и свой перевод событий
  try { [КАЛРУ, КАЛЕВ] = await Promise.all([EF.грузить('ef-names.json'), EF.грузить('ef-ev-ru.json')]); } catch (e) {}
  if (ВКЛ === 'cal') рисовать();
}
let КАЛРУ = null, КАЛЕВ = null;
const прям = s => String(s || '').replace(/’/g, "'");
const ТИП_СОБ = { 'Camera Event': 'фото', 'Challenge Event': 'испытание', 'Echoes of War Event': 'эхо войны', 'Sign-In Event': 'вход',
  'Guide Event': 'обучение', 'Fun & Games Event': 'мини-игры', 'Story Event': 'сюжет', 'Login Event': 'вход' };
function сроки(from, to) {
  const ф = Date.parse(from), т = to ? Date.parse(to.length === 10 ? to + 'T23:59:00' : to) : 0, н = Date.now();
  const дн = мс => Math.max(0, Math.ceil(мс / 864e5));
  const дата = x => new Date(x).toLocaleDateString('ru', { day: 'numeric', month: 'short' });
  if (ф > н) return { скоро: true, текст: 'с ' + дата(ф) + ' · через ' + дн(ф - н) + ' дн.' };
  if (т && т < н) return null;
  return { скоро: false, горит: т && т - н < 3 * 864e5, текст: т ? 'до ' + дата(т) + ' · осталось ' + дн(т - н) + ' дн.' : 'без даты окончания' };
}
function кальБаннер(б) {
  const с = сроки(б.from, б.to);
  if (!с) return '';
  const есть = (имя) => new RegExp('(^|[^A-Za-z])' + имя.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z]|$)').test(б.rate + ' ' + б.name);
  const опы = EF.БАЗА.персонажи.filter(c => есть(c.имя));
  const ору = EF.БАЗА.оружие.filter(w => w.редкость >= 6 && есть(w.имя));
  // русское имя — только если баннер назван именем своего оператора: у «Argent
  // Flow» (новый, в базе его ещё нет) в Rate-Up стоят и старые Си с Тифеей —
  // по ним выходило чужое имя «Преображение»
  const глав = опы.find(c => c.имя === б.name);
  const наш = глав && EF.ТУЛЫ && EF.ТУЛЫ.баннеры ? EF.ТУЛЫ.баннеры.find(x => x.огр && x.фокус && x.фокус[0] === глав.id) : null;
  const р = КАЛРУ || {}, и = прям(б.name);
  const ру = наш ? наш.н : ((р.банн || {})[и] || (р.ор || {})[и] || (р.оп || {})[и] || '');
  // Карточкой с артом (29.10.2026, слова владельца: «как в NTE, чтобы было
  // видно, что сейчас идёт»): арт главного оператора или оружия фоном.
  const лицо = глав || опы[0];
  const фон = лицо ? 'img/art/' + лицо.id + '.webp' : (ору[0] ? ору[0].значок : '');
  return '<div class="calb' + (с.горит ? ' hot' : '') + (с.скоро ? ' soon' : '') + '"' + (лицо ? ' data-op="' + эк(лицо.id) + '"' : '') + '>' +
    (фон ? '<img class="calb-art' + (лицо ? '' : ' w') + '" src="' + эк(фон) + '" alt="" loading="lazy" data-nf="hide">' : '') +
    '<div class="calb-in"><em>' + (с.скоро ? 'скоро' : 'идёт') + '</em><b>' + эк(ру || б.name) + '</b>' + (ру ? '<i>' + эк(б.name) + '</i>' : '') +
      '<div class="calb-who">' + опы.map(c => '<img src="' + эк(c.значок) + '" alt="" title="' + эк(c.имяРу) + '">').join('') +
        ору.map(w => '<img class="w" src="' + эк(w.значок) + '" alt="" title="' + эк(w.имяРу) + '">').join('') + '</div>' +
      '<span class="calb-t">' + эк(с.текст) + '</span></div></div>';
}
function кальСобытие(е) {
  const с = сроки(е.from, е.to);
  if (!с) return '';
  const ев = КАЛЕВ || {}, ру = (ев.ev || {})[е.name] || '';
  return '<tr><td><b>' + (е.url ? '<a class="lnk" href="' + эк(е.url) + '" target="_blank" rel="noopener">' + эк(ру || е.name) + '</a>' : эк(ру || е.name)) + '</b>' +
      (ру ? '<br><i>' + эк(е.name) + '</i>' : '') + '</td>' +
    '<td>' + эк((ев.тип || {})[е.type] || ТИП_СОБ[е.type] || е.type) + '</td>' +
    '<td style="white-space:nowrap"' + (с.горит ? ' class="hot"' : '') + '>' + эк(с.текст) + '</td></tr>';
}
EF.раздел('cal', {
  имя: 'Календарь', буква: '◷',
  рисовать() {
    EF.шапка('banners.events', 'Календарь', КАЛ ? (КАЛ.banners || []).filter(б => (с => с && !с.скоро)(сроки(б.from, б.to))).length : null, КАЛ ? 'баннеров идёт' : '');
    $('fbar').innerHTML = '<button class="btn sm gh" data-act="cal-upd">обновить сейчас</button><span class="fcnt">' +
      (КАЛ ? 'обновлено ' + new Date(КАЛ.t).toLocaleString('ru', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) +
        (КАЛ.stale ? ' · источники молчат, показан прошлый снимок' : '') : (КАЛош || 'загружаю…')) + '</span>';
    if (!КАЛ) { $('body').innerHTML = '<div class="empty">' + (КАЛош || 'Загружаю…') + '</div>'; if (!КАЛош) календарьЗабрать(false); return; }
    if (!EF.ТУЛЫ && EF.тл) { EF.тл().then(() => { if (ВКЛ === 'cal') рисовать(); }).catch(() => {}); }
    const раздел = (заг, строки, шапка) => строки.length ? EF.блок(заг) + '<table class="tbl"><tr>' + шапка.map(х => '<th>' + х + '</th>').join('') + '</tr>' + строки.join('') + '</table>' : '';
    const по = (спис, ф, скоро) => спис.filter(x => (с => с && с.скоро === скоро)(сроки(x.from, x.to))).sort((a, b) => Date.parse(a.from) - Date.parse(b.from)).map(ф);
    const б = КАЛ.banners || [], е = КАЛ.events || [];
    const карточки = (заг, строки) => строки.filter(Boolean).length ? EF.блок(заг) + '<div class="calbs">' + строки.join('') + '</div>' : '';
    $('body').innerHTML =
      карточки('Баннеры — сейчас', по(б, кальБаннер, false)) +
      карточки('Баннеры — скоро', по(б, кальБаннер, true)) +
      раздел('События — сейчас', по(е, кальСобытие, false), ['событие', 'тип', 'срок']) +
      раздел('События — скоро', по(е, кальСобытие, true), ['событие', 'тип', 'срок']) ||
      '<div class="empty">Ничего не идёт.</div>';
    EF.подвал('Сроки баннеров — game8.co, события — endfield.wiki.gg (CC BY-SA), сервер Americas / Europe. Собирает воркер alextask раз в 6 часов. Клик по оператору — карточка.');
  },
});

// ── аккаунт SKPORT («Хроника») ──────────────────────────────────────────────
// С v6: ключи skport к нам больше не копируются. Человек запускает скрипт
// (sk-export.js, функция skЭкспорт) в консоли на www.skport.com — там
// запросы к их API разрешены, — скрипт сам берёт вход из cookie, обновляет
// токен и кладёт в буфер одни игровые данные. Сюда вставляется результат.
// Прежний путь (ключи сюда + запросы отсюда) не работал: zonai.skport.com не
// отдаёт CORS чужим сайтам, а cred вообще лежит в cookie, не в localStorage.
const LS_CHR = 'ef-chr';
let ХРОНИКА = null;
// Запись прежней версии (до v6: {снято, разделы}) не годится — её не показываем.
function хроникаИзХранилища() {
  const х = взять(LS_CHR, null);
  if (!х || х.mark !== 'alextask-skport') return null;
  if (х.v === 2) return х;
  const в = выжимка(х);            // сырой ответ v1 → выжимка, заодно освобождаем место
  try { localStorage.setItem(LS_CHR, JSON.stringify(в)); } catch (e) {}
  return в;
}
const КОМАНДА = () => '(' + String(window.skЭкспорт) + ')()';
try { localStorage.removeItem('ef-sk-keys'); } catch (e) {}   // старые ключи не храним

// ── разбор карточки SKPORT ──────────────────────────────────────────────────
// Ответ /api/v1/game/endfield/card/detail (разобран по выгрузке 24.09.2026):
//   detail.base         ник, уровень, мир, опыт, сервер, число операторов/оружия/досье
//   detail.chars[]      все операторы: level, evolvePhase (прорыв 0–4), potentialLevel,
//                       userSkills (уровни навыков), weapon (ур., прорыв, заточка,
//                       навыки оружия, эссенция), bodyEquip/armEquip/first/secondAccessory
//                       (снаряжение: имя, ур., редкость, свойства, усиления), tacticalItem,
//                       talent (открытые узлы), charData (имя, навыки, все таланты)
//   detail.spaceShip    отсеки корабля: уровень, кто назначен
//   detail.domain[]     регионы: уровень, поселения, собранное по зонам
//   detail.dungeon / bpSystem / dailyMission / weeklyMission — санити, пропуск, дейлики
//   detail.achieve, warEchoes, indieHard, seekSuspicion
// Итоговых характеристик и инвентаря в ответе НЕТ.
// Храним не сырой ответ (800 КБ), а выжимку — она в 10+ раз меньше и влезает в
// хранилище браузера.
const СВОЙСТВА = {
  equip_attr_agi: 'Ловкость', equip_attr_str: 'Сила', equip_attr_wisd: 'Интеллект', equip_attr_will: 'Воля',
  equip_attr_atk: 'АТК', equip_attr_max_hp: 'ОЗ', equip_attr_all_damage_taken_scalar: 'Снижение получаемого урона',
  equip_attr_combo_skill_damage_increase: 'УРН комбонавыка', equip_attr_damage_to_broken_unit_increase: 'УРН по сломленным врагам',
  equip_attr_normal_skill_damage_increase: 'УРН боевого навыка', equip_attr_physical_and_spellInfliction_enhance: 'Физ. и магические эффекты',
  equip_attr_ultimate_sp_gain_scalar: 'Накопление энергии суперспособности', equip_fire_and_natural_damage_increase: 'Урон теплом и природой',
  equip_main: 'Основной атрибут', equip_sub: 'Второй атрибут',
};
const СЛОТЫ = [['bodyEquip', 'Броня'], ['armEquip', 'Перчатки'], ['firstAccessory', 'Амуниция 1'], ['secondAccessory', 'Амуниция 2']];
const чистый = t => String(t || '').replace(/<[@#$/][^>]*>|<\/>/g, '').replace(/\s+\n/g, '\n').trim();
// Подстановка чисел в описания SKPORT: {name:0}, {name:0%}, {-name:0}, {1-name:0%}.
function подставить(t, пар) {
  пар = пар || {};
  return String(t || '').replace(/\{(-)?(1-)?([A-Za-z_][\w]*)(?::(\d+))?(%)?\}/g, (всё, минус, единица, k, знаков, проц) => {
    if (пар[k] == null) return всё;
    let v = +пар[k];
    if (isNaN(v)) return String(пар[k]);
    if (единица) v = 1 - v;
    if (минус) v = -v;
    if (проц) v *= 100;
    return (Math.round(v * 10) / 10).toLocaleString('ru') + (проц ? '%' : '');
  });
}
const числоРедк = r => +(String((r && r.key) || '').match(/(\d)\s*$/) || [0, 0])[1] || 0;

function idОператора(ch) {
  const cd = ch.charData || {};
  const строки = [].concat((cd.abilityTalents || []).map(t => t.id), (cd.combatTalents || []).map(t => t.id),
    (cd.cultivationTalents || []).map(t => t.id), ((ch.talent || {}).attrNodes || []));
  for (const x of строки) { const м = /(chr_\d{4}_[a-z]+)/i.exec(x || ''); if (м && EF.оп(м[1].toLowerCase())) return м[1].toLowerCase(); }
  const поИмени = EF.БАЗА.персонажи.find(c => c.имяРу === cd.name || c.имя === cd.name);
  return поИмени ? поИмени.id : '';
}
function разобратьSk(card) {
  const D = (card && card.detail) || card || {};
  const B = D.base || {};
  const оп = {};
  (D.chars || []).forEach(ch => {
    const id = idОператора(ch);
    if (!id) return;
    const cd = ch.charData || {}, т = ch.talent || {};
    const навыкиИмя = {};
    (cd.skills || []).forEach(н => { навыкиИмя[н.id] = н; });
    const w = ch.weapon || null, wd = (w && w.weaponData) || {};
    const снар = СЛОТЫ.map(([k, слот]) => {
      const e = ch[k]; if (!e || !e.equipData) return null;
      const ed = e.equipData;
      return { слот, имя: ed.name, зн: ed.iconUrl, р: числоРедк(ed.rarity), ур: +((ed.level || {}).value || 0),
        свойства: (ed.properties || []).map(k2 => СВОЙСТВА[k2] || '').filter(Boolean), усил: e.enhance || {},
        набор: ed.suit && ed.suit.name ? { имя: ed.suit.name, опис: подставить(чистый(ed.suit.skillDesc), ed.suit.skillDescParams) } : null };
    }).filter(Boolean);
    const открыт = new Set([].concat(т.attrNodes || [], т.latestPassiveSkillNodes || [], т.latestFactorySkillNodes || [], т.latestSpaceshipSkillNodes || []));
    const таланты = (вид, список) => (список || []).map(x => ({ вид, имя: x.name, зн: x.iconUrl, опис: подставить(чистый(x.desc), x.descParams).slice(0, 500), есть: открыт.has(x.id) }));
    оп[id] = {
      ур: +ch.level || 0, фаза: +ch.evolvePhase || 0, пот: +ch.potentialLevel || 0, имя: cd.name, когда: ch.ownTs,
      навыки: Object.values(ch.userSkills || {}).map(u => { const н = навыкиИмя[u.skillId] || {};
        return { имя: н.name || u.skillId, тип: (н.type || {}).value || '', зн: н.iconUrl || '', ур: +u.level, макс: +u.maxLevel }; }),
      оружие: w ? { имя: wd.name, зн: wd.iconUrl, р: +((wd.rarity || {}).value || 0), тип: (wd.type || {}).value || '',
        ур: +w.level || 0, прорыв: +w.breakthroughLevel || 0, заточка: +w.refineLevel || 0,
        навыки: (w.skills || []).map(x => ({ имя: x.name, ур: +x.level, макс: +x.currentMaxLevel })),
        эссенция: w.gem && w.gem.gemData ? { имя: w.gem.gemData.name, зн: w.gem.gemData.icon, термы: (w.gem.terms || []).map(t => t.name) } : null } : null,
      снар,
      такт: ch.tacticalItem && ch.tacticalItem.tacticalItemData ? { имя: ch.tacticalItem.tacticalItemData.name,
        зн: ch.tacticalItem.tacticalItemData.iconUrl, эффект: подставить(чистый(ch.tacticalItem.tacticalItemData.activeEffect), ch.tacticalItem.tacticalItemData.activeEffectParams) } : null,
      прорывУзел: т.latestBreakNode || '',
      таланты: [].concat(таланты('атрибут', cd.abilityTalents), таланты('боевой', cd.combatTalents), таланты('корабль', cd.cultivationTalents)),
    };
  });
  const пара = o => o ? [+o.count || 0, +o.total || 0] : [0, 0];
  const база = {
    корабль: ((D.spaceShip || {}).rooms || []).map((r, i) => ({ ном: i + 1, тип: r.type, ур: +r.level || 0,
      опы: (r.chars || []).map(x => x.charId) })),
    регионы: (D.domain || []).map(d => ({ имя: чистый(d.name), ур: +d.level || 0,
      деньги: d.moneyMgr ? [+d.moneyMgr.count || 0, +d.moneyMgr.total || 0] : null,
      поселения: (d.settlements || []).map(x => ({ имя: x.name, ур: +x.level || 0, макс: !!x.isFinalMaxLevel })),
      зоны: (d.levels || []).map(z => ({ имя: z.name, загадки: пара(z.puzzleCount), сундуки: пара(z.trchestCount),
        снарСундуки: пара(z.equipTrchestCount), осколки: пара(z.pieceCount), ящики: пара(z.blackboxCount), звёзды: пара(z.trstarCount) })) })),
    эхо: ((D.warEchoes || {}).seasons || []).map(x => ({ имя: x.name, звёзд: +x.stars || 0, конец: x.endTs,
      недели: (x.weeks || []).map(w => ({ имя: w.name, звёзд: +w.stars || 0, бои: (w.dungeonGroups || []).map(g => ({ имя: g.name, звёзд: +g.star || 0 })) })) })),
    испытания: ((D.indieHard || {}).indieHardGroups || []).map(g => ({ имя: g.name, акт: !!g.isInActivity,
      бои: (g.dungeonGroups || []).map(x => ({ имя: (x.normalDungeon || {}).name, есть: !!(x.normalDungeon || {}).isPass,
        трудный: !!(x.hardDungeon || {}).isPass })) })),
  };
  const акк = {
    ник: B.name, ур: +B.level || 0, мир: +B.worldLevel || 0, опыт: +B.exp || 0, сервер: B.serverName, миссия: (B.mainMission || {}).description || '',
    создан: B.createTime, вход: B.lastLoginTime, операторов: +B.charNum || 0, оружия: +B.weaponNum || 0, досье: +B.docNum || 0,
    достижений: +(D.achieve || {}).count || 0,
    санити: D.dungeon ? [+D.dungeon.curStamina || 0, +D.dungeon.maxStamina || 0] : null,
    пропуск: D.bpSystem ? [+D.bpSystem.curLevel || 0, +D.bpSystem.maxLevel || 0] : null,
    дейлик: D.dailyMission ? [+D.dailyMission.dailyActivation || 0, +D.dailyMission.maxDailyActivation || 0] : null,
    неделя: D.weeklyMission ? [+D.weeklyMission.score || 0, +D.weeklyMission.total || 0] : null,
    подозрение: D.seekSuspicion ? [+D.seekSuspicion.count || 0, +D.seekSuspicion.total || 0] : null,
  };
  return { акк, оп, база };
}
// Совместимость: карточка, в которой не нашлось понятной структуры, — старым
// поиском по id вида chr_0000_имя (уровень и потенциал).
function операторыSk(о, out) {
  out = out || {};
  if (!о || typeof о !== 'object') return out;
  if (Array.isArray(о)) { о.forEach(x => операторыSk(x, out)); return out; }
  const найти = x => {
    for (const v of Object.values(x)) {
      if (typeof v === 'string') { const м = /^(chr_\d{4}_[a-z]+)/i.exec(v); if (м) return м[1].toLowerCase(); }
    }
    return '';
  };
  let id = найти(о);
  if (id && EF.оп(id)) {
    const был = out[id] || {};
    out[id] = { ур: Math.max(был.ур || 0, +(о.level || 0)), пот: Math.max(был.пот || 0, +(о.potentialLevel || 0)) };
  }
  Object.values(о).forEach(v => { if (v && typeof v === 'object') операторыSk(v, out); });
  return out;
}
// Переносим уровни в профиль: «есть у меня» и уровни в витрине работают так
// же, как от витрины enka. Подробности витрины не затираются.
function вПрофиль(х) {
  const оп = х.оп || {};
  const n = Object.keys(оп).length;
  if (!n) return 0;
  const r = х.role || {}, а = х.акк || {};
  const П = EF.ПРОФ || { uid: r.roleId || '', имя: а.ник || r.nick || '', ур: а.ур || r.level, мир: а.мир, оп: {}, когда: Date.now() };
  Object.entries(оп).forEach(([id, v]) => {
    const был = П.оп[id] || {};
    П.оп[id] = Object.assign({}, был, { ур: v.ур || был.ур, пот: Math.max(+был.пот || 0, v.пот || 0), skport: true });
  });
  if (!П.имя && а.ник) П.имя = а.ник;
  П.skport = х.at;
  EF.ПРОФ = П;
  try { localStorage.setItem(LS_PROF, JSON.stringify(П)); } catch (e) {}
  return n;
}
// Из выгрузки скрипта (сырой ответ) — выжимка, которую храним и показываем.
function выжимка(х) {
  if (х.v === 2) return х;
  const card = х.data && х.data.card;
  const р = card ? разобратьSk(card) : { акк: {}, оп: {}, база: {} };
  if (card && !Object.keys(р.оп).length) Object.entries(операторыSk(card)).forEach(([id, v]) => { р.оп[id] = v; });
  return { mark: 'alextask-skport', v: 2, at: х.at, role: х.role, cardPath: х.cardPath, log: х.log || [], акк: р.акк, оп: р.оп, база: р.база };
}
function принятьХронику(текст) {
  let х;
  try { х = JSON.parse(текст); } catch (e) { return 'это не то: вставь текст целиком, как его положил скрипт'; }
  if (!х || х.mark !== 'alextask-skport') return 'это не выгрузка skport — запусти скрипт ещё раз';
  if (/"(cred|token|sign)"\s*:/.test(текст)) return 'в тексте есть ключи — такое не сохраняю';
  х = выжимка(х);
  ХРОНИКА = х;
  let сохр = true;
  try { localStorage.removeItem(LS_CHR); localStorage.setItem(LS_CHR, JSON.stringify(х)); } catch (e) { сохр = false; }
  const n = вПрофиль(х);
  return 'принято: операторов — ' + n + (х.база && х.база.регионы && х.база.регионы.length ? ', регионы и база' : '') +
    (сохр ? '' : ' · НЕ СОХРАНИЛОСЬ: не влезло в хранилище браузера. Операторы в профиль записаны.');
}

// ── страница «Аккаунт» ──────────────────────────────────────────────────────
const полоса = (a, b, ok) => '<div class="bar' + (ok || (b && a >= b) ? ' ok' : '') + '" style="margin-top:7px"><i style="width:' +
  (b ? Math.min(100, Math.round(a * 100 / b)) : 0) + '%"></i></div>';
const стат = (подпись, a, b, класс) => '<div class="st' + (класс ? ' ' + класс : '') + '"><u>' + подпись + '</u><b>' + чис(a, 0) +
  (b != null ? '<small> / ' + чис(b, 0) + '</small>' : '') + '</b>' + (b ? полоса(a, b) : '') + '</div>';
const дата = ts => ts ? new Date(+ts * 1000).toLocaleDateString('ru') : '—';
function аватар(id, подпись) {
  const c = EF.оп(id) || {};
  return '<span class="mem me" data-op="' + эк(id) + '"><img src="' + эк(c.значок || '') + '" alt="" data-nf="hide">' +
    '<span class="who">' + эк(c.имяРу || id) + (подпись ? '<br>' + подпись : '') + '</span></span>';
}
// ── чего не хватает (27.10.2026) ────────────────────────────────────────────
// Твои операторы из выгрузки против разборов prydwen: уровень до 90, навыки не
// на максимуме, оружие не из рекомендованных, набор снаряжения не тот или не
// собран (бонус — от 3 вещей). Порядок — по тиру: сначала сильные.
const ТИРПОР = { 'T0': 0, 'T0.5': 1, 'T1': 2, 'T1.5': 3, 'T2': 4, 'T3': 5 };
function недостачи(х) {
  const строки = [];
  Object.entries(х.оп || {}).forEach(([id, v]) => {
    const c = EF.оп(id);
    if (!c) return;
    const что = [];
    if ((v.ур || 0) < 90) что.push('уровень ' + (v.ур || 0) + '/90');
    const нав = (v.навыки || []).filter(н => н.макс && н.ур < н.макс);
    if (нав.length) что.push('навыки не на максимуме: ' + нав.map(н => эк(н.имя) + ' ' + н.ур + '/' + н.макс).join(', '));
    const лучш = (c.лучшееОружие || []).map(o => o.split('|')[0]);
    if (лучш.length && v.оружие) {
      const ру = лучш.map(en => (EF.БАЗА.оружие.find(w => w.имя === en) || {}).имяРу || en);
      const есть = ру.concat(лучш).some(n => простоИмя(n) === простоИмя(v.оружие.имя));
      if (!есть) что.push('оружие: сейчас ' + эк(v.оружие.имя) + ', лучше ' + эк(ру.slice(0, 2).join(' или ')));
    } else if (!v.оружие) что.push('нет оружия');
    const наб = (c.лучшиеНаборы || []).map(найтиНабор).filter(Boolean);
    if (наб.length) {
      const надето = (v.снар || []).filter(e => e.набор && наб.some(n => простоИмя(n.имяРу) === простоИмя(e.набор.имя) || простоИмя(n.имя) === простоИмя(e.набор.имя))).length;
      if (надето < 3) что.push('набор ' + эк(наб[0].имяРу) + ': надето ' + надето + ' из 3');
    }
    if (что.length) строки.push({ c, что });
  });
  if (!строки.length) return Object.keys(х.оп || {}).length ? EF.блок('Чего не хватает', '') + '<p class="hint">Всё по рекомендациям — придраться не к чему.</p>' : '';
  строки.sort((a, b) => (ТИРПОР[a.c.тир] ?? 9) - (ТИРПОР[b.c.тир] ?? 9));
  return EF.блок('Чего не хватает', 'по разборам prydwen · ' + строки.length) + '<table class="tbl">' +
    строки.map(s => '<tr><td style="white-space:nowrap"><span class="calop" data-op="' + эк(s.c.id) + '"><img src="' + эк(s.c.значок) + '" alt="">' + эк(s.c.имяРу) + '</span>' +
      (s.c.тир ? ' <i>' + эк(s.c.тир) + '</i>' : '') + '</td><td>' + s.что.join('<br>') + '</td></tr>').join('') + '</table>';
}
// ── команды из своего ростера ────────────────────────────────────────────────
// Составы из разборов prydwen (у каждого оператора по нескольку): собраны
// целиком из тех, кто у тебя есть, и «не хватает одного».
function командыРостера(х) {
  const есть = new Set(Object.keys(х.оп || {}));
  if (!есть.size) return '';
  const кто = имя => { const п = простоИмя(имя); return EF.БАЗА.персонажи.find(c => простоИмя(c.имя) === п || простоИмя(c.имяРу) === п); };
  const все = new Map();
  EF.БАЗА.персонажи.forEach(c => (c.команды || []).forEach(с => {
    const члены = String(с).split(',').map(s => кто(s.trim())).filter(Boolean);
    if (члены.length < 3) return;
    const ключ = члены.map(x => x.id).sort().join('|');
    if (!все.has(ключ)) все.set(ключ, члены);
  }));
  const полные = [], почти = [];
  все.forEach(члены => {
    const нет = члены.filter(c => !есть.has(c.id));
    if (!нет.length) полные.push(члены); else if (нет.length === 1) почти.push({ члены, нет: нет[0] });
  });
  const ряд = члены => '<div class="team">' + члены.map(c => аватар(c.id, есть.has(c.id) ? 'ур. ' + ((х.оп[c.id] || {}).ур || '?') : '<b style="color:#f87171">нет</b>')).join('') + '</div>';
  let h = EF.блок('Команды из твоего ростера', полные.length + ' собираются целиком');
  h += полные.length ? полные.map(ряд).join('') : '<p class="hint">Ни один рекомендованный состав пока не собирается целиком.</p>';
  if (почти.length) h += EF.блок('Не хватает одного', почти.length + '') + почти.slice(0, 12).map(п => ряд(п.члены)).join('');
  return h;
}
function рисоватьХронику() {
  if (!ХРОНИКА) return '';
  const х = ХРОНИКА, а = х.акк || {}, б = х.база || {};
  let h = EF.блок('Аккаунт', (а.сервер ? эк(а.сервер) + ' · ' : '') + 'снято ' + (х.at ? эк(new Date(х.at).toLocaleString('ru')) : '')) +
    '<div class="stats">' +
      '<div class="st"><u>ник</u><b style="font-size:19px">' + эк(а.ник || (х.role || {}).nick || '—') + '</b></div>' +
      стат('уровень авантюриста', а.ур) + стат('уровень мира', а.мир) +
      стат('операторов', а.операторов) + стат('оружия', а.оружия) + стат('досье', а.досье) + стат('достижений', а.достижений) +
      '<div class="st"><u>в игре с</u><b style="font-size:16px">' + дата(а.создан) + '</b></div>' +
    '</div>';
  const прог = [['санити', а.санити], ['боевой пропуск', а.пропуск], ['дейлик', а.дейлик], ['неделя', а.неделя], ['подозрение', а.подозрение]]
    .filter(([, v]) => v);
  if (прог.length) h += EF.блок('Сейчас', 'на момент выгрузки') + '<div class="stats">' + прог.map(([и, v]) => стат(и, v[0], v[1])).join('') + '</div>';
  if (а.миссия) h += '<p class="hint">Сюжет: <span class="hl">' + эк(а.миссия) + '</span></p>';

  // операторы: уровень и прорыв
  const оп = Object.entries(х.оп || {}).sort((a, b) => (b[1].ур || 0) - (a[1].ур || 0));
  if (оп.length) h += EF.блок('Операторы', оп.length + '') + '<div class="team">' +
    оп.map(([id, v]) => аватар(id, 'ур. ' + (v.ур || '?') + (v.фаза != null ? ' · Э' + v.фаза : '') + (v.пот ? ' · P' + v.пот : ''))).join('') + '</div>';

  h += недостачи(х) + командыРостера(х);

  // регионы
  (б.регионы || []).forEach(р => {
    const итог = { загадки: [0, 0], сундуки: [0, 0], ящики: [0, 0] };
    р.зоны.forEach(з => Object.keys(итог).forEach(k => { итог[k][0] += з[k][0]; итог[k][1] += з[k][1]; }));
    h += EF.блок(р.имя, 'уровень региона ' + р.ур) + '<div class="stats">' +
      стат('загадки', итог.загадки[0], итог.загадки[1]) + стат('сундуки', итог.сундуки[0], итог.сундуки[1]) +
      стат('чёрные ящики', итог.ящики[0], итог.ящики[1]) +
      (р.деньги ? стат('казна региона', р.деньги[0], р.деньги[1]) : '') + '</div>' +
      '<div class="cols" style="margin-top:10px"><div class="sec"><h4>поселения</h4><table class="tbl">' +
        р.поселения.map(x => '<tr' + (x.макс ? ' class="top"' : '') + '><td>' + эк(x.имя) + '</td><td class="n">' + x.ур + (x.макс ? ' · макс' : '') + '</td></tr>').join('') + '</table></div>' +
      '<div class="sec"><h4>зоны<em>загадки · сундуки · ящики</em></h4><table class="tbl">' +
        р.зоны.map(з => '<tr><td>' + эк(з.имя) + '</td>' + ['загадки', 'сундуки', 'ящики'].map(k =>
          '<td class="n' + (з[k][1] && з[k][0] >= з[k][1] ? ' ok' : '') + '">' + з[k][0] + '/' + з[k][1] + '</td>').join('') + '</tr>').join('') + '</table></div></div>';
  });

  // корабль
  if ((б.корабль || []).length) h += EF.блок('Корабль', б.корабль.length + ' отсеков') + '<div class="wide">' +
    б.корабль.map(к => '<div class="box"><b>отсек ' + к.ном + ' · ур. ' + к.ур + '</b><div class="team" style="border:0;padding:0;background:none">' +
      (к.опы.length ? к.опы.map(id => аватар(id)).join('') : '<span class="hint" style="margin:0">никого</span>') + '</div></div>').join('') + '</div>';

  // эхо войны и испытания
  (б.эхо || []).forEach(с => {
    h += EF.блок('Эхо войны · ' + с.имя, 'звёзд: ' + с.звёзд) + '<div class="wide">' + с.недели.map(н =>
      '<div class="box"><b>' + эк(н.имя) + ' · ★' + н.звёзд + '</b>' + н.бои.map(b => '<div class="kv"><span>' + эк(b.имя) + '</span><b>★' + b.звёзд + '</b></div>').join('') + '</div>').join('') + '</div>';
  });
  if ((б.испытания || []).length) h += EF.блок('Испытания', '') + '<div class="wide">' + б.испытания.map(г =>
    '<div class="box"><b>' + эк(г.имя) + (г.акт ? ' · идёт' : '') + '</b>' + г.бои.map(b => '<div class="kv"><span>' + эк(b.имя || '—') + '</span><b>' +
      (b.есть ? '✓' : '·') + ' ' + (b.трудный ? '✓' : '·') + '</b></div>').join('') + '</div>').join('') + '</div>' +
    '<p class="hint">В испытаниях: обычный · агония.</p>';
  if (х.log && х.log.length) h += '<p class="hint">Что не ответило: ' + эк(х.log.join(' · ')) + '</p>';
  h += '<p class="hint">SKPORT не отдаёт итоговые характеристики операторов и инвентарь — только то, что выше и во вкладке «Моё» у каждого оператора.</p>';
  return h;
}
function дерево(о, гл) {
  if (о == null) return '<div class="hint">пусто</div>';
  if (typeof о !== 'object') return '<div>' + эк(String(о)) + '</div>';
  if (Array.isArray(о)) {
    if (!о.length) return '<div class="hint">пустой список</div>';
    return о.slice(0, 40).map((x, i) => x && typeof x === 'object'
      ? '<details class="dd" style="margin:6px 0"><summary><span class="nm2"><b>запись ' + (i + 1) + '</b><i>' + эк(Object.keys(x).slice(0, 4).join(', ')) + '</i></span></summary><div class="dd-in">' + дерево(x, гл + 1) + '</div></details>'
      : '<div>' + (i + 1) + '. ' + эк(String(x)) + '</div>').join('');
  }
  const пары = Object.entries(о);
  const простые = пары.filter(([, v]) => v == null || typeof v !== 'object');
  const сложные = пары.filter(([, v]) => v && typeof v === 'object');
  let h = простые.length ? '<div class="kv">' + простые.map(([k, v]) => '<span>' + эк(k) + '</span><b>' + эк(String(v)).slice(0, 80) + '</b>').join('') + '</div>' : '';
  if (сложные.length && гл < 4) {
    h += сложные.map(([k, v]) => '<details class="dd" style="margin:6px 0"><summary><span class="nm2"><b>' + эк(k) + '</b><i>' +
      (Array.isArray(v) ? v.length + ' записей' : 'объект') + '</i></span></summary><div class="dd-in">' + дерево(v, гл + 1) + '</div></details>').join('');
  }
  return h || '<div class="hint">нет полей</div>';
}
EF.раздел('chr', {
  имя: 'Аккаунт', буква: '✎',
  рисовать() {
    ХРОНИКА = ХРОНИКА || хроникаИзХранилища();
    EF.шапка('skport.account', 'Аккаунт SKPORT', ХРОНИКА ? Object.keys(ХРОНИКА.оп || {}).length : null, 'операторов');
    // одной кнопкой — через расширение Chrome «alextask — сбор» 1.7 (в окне exe расширений нет)
    const вОкне = !!(window.chrome && window.chrome.webview);
    const кнопка = вОкне ? '' : '<div class="box brk" style="max-width:980px;margin-bottom:12px"><b>одной кнопкой</b>' +
      '<div class="fld"><button class="btn" data-act="sk-ext">Обновить из SKPORT</button>' +
      '<span class="say" id="skextsay">откроется skport.com (нужен вход), расширение заберёт данные и закроет вкладку — около 10 секунд</span></div>' +
      '<div class="say">Нужно расширение «alextask — сбор» 1.7 в Chrome. Без него — ручной способ ниже.</div></div>';
    const импорт = '<b>' + (ХРОНИКА ? 'обновить данные' : 'подключить за три шага') + '</b>' +
      '<div class="node"><span class="tag">1</span><div style="flex:1">Открой <a class="lnk" href="https://www.skport.com/" target="_blank" rel="noopener">www.skport.com</a> и войди в аккаунт.</div></div>' +
      '<div class="node"><span class="tag">2</span><div style="flex:1">Там же: F12 → Console, вставь скрипт и нажми Enter. Если Chrome просит — сначала напиши <span class="hl">allow pasting</span> и Enter. ' +
        'Скрипт сам возьмёт вход, обновит токен и положит в буфер <b>только игровые данные</b> — ключи skport со страницы не уходят.</div></div>' +
      '<div class="fld"><button class="btn sec" data-act="copy-cmd">Скопировать скрипт</button><span class="say">' + Math.round(КОМАНДА().length / 1024 * 10) / 10 + ' КБ, текст ниже</span></div>' +
      '<textarea class="inp" id="cmd" readonly spellcheck="false" style="width:100%;height:84px;resize:vertical;font-size:11px">' + эк(КОМАНДА()) + '</textarea>' +
      '<div class="node" style="margin-top:10px"><span class="tag gh">3</span><div style="flex:1">Вставь сюда то, что скопировал скрипт, и нажми «Загрузить».</div></div>' +
      '<div class="fld"><input class="inp" id="skjson" placeholder="вставь выгрузку ({&quot;mark&quot;:&quot;alextask-skport&quot;…})" spellcheck="false">' +
        '<button class="btn" data-act="sk-paste">Загрузить</button>' +
        (ХРОНИКА ? '<button class="btn sec" data-act="sk-dl" title="Файл без ключей — можно отдать на разбор">Скачать выжимку</button>' +
                   '<button class="btn gh" data-act="sk-forget">Забыть</button>' : '') + '</div>' +
      '<div class="say" id="skstatus"></div>';
    $('body').innerHTML = кнопка + (ХРОНИКА
        ? '<div id="skbody">' + рисоватьХронику() + '</div><details class="dd" style="margin-top:18px"><summary><span class="nm2"><b>Обновить вручную</b>' +
          '<i>скрипт для консоли на skport.com</i></span></summary><div class="dd-in">' + импорт + '</div></details>'
        : '<div class="box brk" style="max-width:980px">' + импорт + '</div><div id="skbody"></div>');
  },
});
// Ответ расширения (background.js, выгрузкаSk): текст выгрузки или ошибка.
EF.skПринять = function (текст, ошибка) {
  const say = t => { const s = $('skextsay'); if (s) s.textContent = t; };
  if (!текст) { say('не вышло: ' + (ошибка || 'нет данных') + (/вход|cred|token/i.test(ошибка || '') ? ' — войди на skport.com и нажми снова' : '')); return; }
  const итог = принятьХронику(текст);
  if (ВКЛ === 'chr') рисовать();
  say(итог);
  EF.облакоСкоро && EF.облакоСкоро();
};

// ── инструменты: облако, бэкап, откуда данные ───────────────────────────────
// Меню одинаковое во всех разделах сайта: колонка пунктов слева, содержимое
// справа, колонка не пропадает при выборе.
const ИНСТР = [['cloud', 'Облако'], ['backup', 'Бэкап файлом'], ['fresh', 'Свежесть данных'], ['src', 'Откуда данные']];
let ИНСТРВКЛ = 'cloud';
function инструменты() {
  меню(false);
  const имя = (ИНСТР.find(([k]) => k === ИНСТРВКЛ) || ИНСТР[0])[1];
  EF.открыть('<div class="wh"><h2>' + эк(имя) + '</h2><i>' + эк(ИНСТРПОД[ИНСТРВКЛ] || '') + '</i></div>' +
    '<div class="toolsg">' +
      '<div class="tcol">' +
        // только служебные пункты: разделы и так в выпадающем меню (без дублей, 29.10)
        ИНСТР.map(([k, и]) => пунктМеню('data-tl="' + k + '"', и, ИНСТРПОД[k] || '', k === ИНСТРВКЛ)).join('') +
      '</div>' +
      '<div id="tlbody">' + нутроИнстр() + '</div></div>');
}
function нутроИнстр() {
  if (ИНСТРВКЛ === 'backup') {
    return '<div class="box brk"><b>Файл со всеми отметками</b>Карта, достижения, крутки, промокоды, UID.' +
      'Адрес облака в файл не кладётся — это ключ доступа.<div class="fld" style="margin-top:12px">' +
      '<button class="btn" data-act="bk-save">Скачать всё</button><label class="btn sec" style="cursor:pointer">Восстановить из файла' +
      '<input type="file" id="bkfile" accept=".json,application/json" style="display:none"></label></div><div class="say" id="bksay"></div></div>';
  }
  if (ИНСТРВКЛ === 'fresh') {
    const д = EF.возрастБазы();
    return '<div class="stats"><div class="st' + (д != null && д <= 14 ? ' ok' : '') + '"><u>база собрана</u><b>' + эк(EF.БАЗА.собрано || '—') + '</b></div>' +
      '<div class="st"><u>дней назад</u><b>' + (д == null ? '—' : д) + '</b></div></div>' +
      '<p class="hint">Обновление: свежая выгрузка endfieldtools в <span class="hl">ef\\Исходники\\endfieldtools</span>, затем в PowerShell ' +
      '<span class="hl">cd "F:\\Claude cowork\\сайт\\ef"; python build-ef-eft.py</span>. Разборы prydwen — отдельно, через консоль браузера.</p>';
  }
  if (ИНСТРВКЛ === 'src') {
    return '<table class="tbl">' +
      '<tr><td>Операторы, навыки, таланты, прокачка, оружие, снаряжение, наборы</td><td>данные игры из открытой базы endfieldtools.dev, с разрешения автора (22.09.2026)</td></tr>' +
      '<tr><td>Точки карты, рецепты фабрики, достижения, дейлики, баннеры</td><td>там же</td></tr>' +
      '<tr><td>Значки, портреты, тайлы карты</td><td>файлы игры, выгрузка endfieldtools; © Hypergryph / GRYPHLINE</td></tr>' +
      '<tr><td>Тиры, приоритет оружия, наборы, составы</td><td>разборы prydwen.gg (только структура, тексты не копируются)</td></tr>' +
      '<tr><td>Витрина профиля</td><td>enka.network через свой воркер</td></tr>' +
      '<tr><td>Боевая хроника</td><td>skport, запросы прямо из браузера</td></tr>' +
      '<tr><td>Оформление</td><td>по мотивам endfieldtools.dev, шрифт Google Sans (OFL 1.1)</td></tr>' +
      '</table>';
  }
  return EF.облакоHtml ? EF.облакоHtml() : '';
}

// Бэкап: всё с префиксом ef-, кроме служебного и ключей доступа.
const БЕЗ = ['ef-sync', 'ef-sk-keys', 'ef-prof', 'ef-chr'];  // ef-sk-keys — от старой версии, на всякий случай
function собрать() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k.indexOf('ef-') !== 0 || БЕЗ.indexOf(k) >= 0) continue;
    try { out[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { out[k] = localStorage.getItem(k); }
  }
  return out;
}
EF.собрать = собрать;
function скачатьБэкап() {
  const blob = new Blob([JSON.stringify({ mark: 'alextask-ef', ver: APP_VER, at: new Date().toISOString(), data: собрать() }, null, 1)],
    { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'endfield-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function восстановить(файл) {
  const say = t => { const s = $('bksay'); if (s) s.textContent = t; };
  try {
    const j = JSON.parse(await файл.text());
    if (j.mark !== 'alextask-ef' || !j.data) throw new Error('это не бэкап справочника Endfield');
    let n = 0;
    Object.entries(j.data).forEach(([k, v]) => { if (k.indexOf('ef-') === 0 && БЕЗ.indexOf(k) < 0) { localStorage.setItem(k, JSON.stringify(v)); n++; } });
    say('восстановлено ключей: ' + n + ' (снимок от ' + new Date(j.at).toLocaleString('ru') + ')');
  } catch (e) { say('не вышло: ' + e.message); }
}

// ── облако (npoint через свой воркер) ───────────────────────────────────────
// Та же схема, что у справочника NTE: адрес хранилища — ключ доступа, его не
// показывают без нажатия и не кладут в бэкап. Отметки (карта, достижения)
// складываются, остальное берётся по свежести.
const СКЛАДЫВАТЬ = ['ef-map-found', 'ef-ach'];
function облако() { return взять('ef-sync', {}); }
function облакоСохр(v) { try { localStorage.setItem('ef-sync', JSON.stringify(v)); } catch (e) {} }
function адреса(id, запись) {
  const via = API.map(b => b + '/api/cloud/' + id);
  return запись ? via : ['https://api.npoint.io/' + id].concat(via);
}
async function спросить(id, опц) {
  let посл = null;
  for (const u of адреса(id, !!(опц && опц.method === 'POST'))) {
    try {
      const r = await fetch(u, Object.assign({ cache: 'no-store' }, опц || {}));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r;
    } catch (e) { посл = e; }
  }
  throw посл || new Error('нет связи');
}
function облакоИд(raw) {
  const t = String(raw || '').trim();
  const m = t.match(/npoint\.io\/([A-Za-z0-9]+)/);
  if (m) return m[1];
  return /^[A-Za-z0-9]{8,40}$/.test(t) ? t : '';
}
function применить(data, at) {
  const мои = собрать();
  Object.keys(data || {}).forEach(k => {
    if (k.indexOf('ef-') !== 0 || БЕЗ.indexOf(k) >= 0) return;
    let v = data[k];
    if (СКЛАДЫВАТЬ.indexOf(k) >= 0 && мои[k] && typeof мои[k] === 'object' && typeof v === 'object') {
      v = слить(v, мои[k]);
    } else if (at < (облако().at || 0)) return;
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  });
}
function слить(a, b) {
  const out = Object.assign({}, a);
  Object.keys(b).forEach(k => {
    if (b[k] && typeof b[k] === 'object' && out[k] && typeof out[k] === 'object') out[k] = слить(out[k], b[k]);
    else if (typeof b[k] === 'number' && typeof out[k] === 'number') out[k] = Math.max(out[k], b[k]);
    else out[k] = b[k];
  });
  return out;
}
let идёт = false;
async function сверить(say) {
  const cfg = облако();
  if (!cfg.np) { say && say('Сначала подключи хранилище'); return; }
  if (идёт) return;
  идёт = true;
  say && say('сверяю…');
  try {
    let cloud = null;
    try { cloud = await (await спросить(cfg.np)).json(); } catch (e) { cloud = null; }
    if (cloud && cloud.data) применить(cloud.data, +cloud.at || 0);
    await спросить(cfg.np, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ v: 1, at: Date.now(), data: собрать() }) });
    cfg.at = Date.now();
    облакоСохр(cfg);
    say && say('готово: сведено ' + new Date(cfg.at).toLocaleString('ru'));
  } catch (e) {
    say && say('не вышло: ' + (e && e.message || e) + '. Мешать может VPN или блокировщик.');
  } finally { идёт = false; }
}
let таймер = null;
EF.облакоСкоро = function () {
  if (!облако().np) return;
  clearTimeout(таймер);
  таймер = setTimeout(() => сверить(null), 4000);
};
EF.облакоТихо = function () { if (облако().np) сверить(null).then(() => { if (ВКЛ !== 'map') рисовать(); }); };
EF.облакоHtml = function () {
  const cfg = облако();
  return '<div class="box brk"><b>облако npoint</b>' +
    (cfg.np ? '<div class="verdict" style="margin-bottom:10px">Подключено · последняя сверка: ' + (cfg.at ? new Date(cfg.at).toLocaleString('ru') : 'ещё не было') + '</div>'
      : '<div class="hint" style="margin:0 0 10px">Зайди на <a class="lnk" href="https://www.npoint.io/" target="_blank" rel="noopener">npoint.io</a>, «Create JSON bin», сохрани и ' +
        'скопируй ссылку вида <span class="hl">api.npoint.io/xxxxxxxx</span>. Хранилище нужно отдельное: NTE и трекер ZZZ перезаписывают своё целиком.</div>') +
    '<div class="fld"><input class="inp" id="npkey" type="password" autocomplete="off" placeholder="api.npoint.io/…">' +
      '<button class="btn" data-act="np-save">Подключить</button>' +
      (cfg.np ? '<button class="btn sec" data-act="np-sync">Сверить сейчас</button><button class="btn gh" data-act="np-show">Показать адрес</button>' +
        '<button class="btn bad" data-act="np-off">Отключить</button>' : '') + '</div>' +
    '<div class="say" id="npsay"></div></div>';
};

// ── события ─────────────────────────────────────────────────────────────────
document.addEventListener('click', e => {
  const т = e.target.closest('[data-tab],[data-f],[data-fo],[data-fs],[data-act],[data-op],[data-wpn],[data-set],[data-close],[data-ct],[data-tools],[data-tl],[data-plan]');
  // <html data-tab> — метка раздела для design.css, не кнопка: без этой проверки
  // любой клик по странице перерисовывал раздел и кидал наверх (29.10.2026)
  if (!т || т === document.documentElement) { if (e.target.id === 'sheet') EF.закрыть(); return; }
  const д = т.dataset;
  if (д.close) { EF.закрыть(); return; }
  if (д.tab) { EF.перейти(д.tab); return; }
  if (д.tools) { инструменты(); return; }
  if (д.tl) { ИНСТРВКЛ = д.tl; инструменты(); return; }
  if (д.plan) { e.preventDefault(); EF.закрыть(); EF.вПлан && EF.вПлан(д.plan); return; }
  if (д.ct) { ВКЛК = д.ct; if (ОТКРЫТ) открытьОп(ОТКРЫТ); return; }
  if (д.op) { ВКЛК = первая(д.op); открытьОп(д.op); return; }
  if (д.wpn) { EF.открытьОружие(д.wpn); return; }
  if (д.set) {
    const n = EF.БАЗА.наборы.find(x => x.id === д.set);
    if (n) EF.открыть('<div class="hd" style="margin-top:0"><div class="ttl"><span class="eyebrow">// gear.set · T' + n.ранг + '</span><h1>' + эк(n.имяРу) + '</h1></div></div>' + нутроНабора(n));
    return;
  }
  if (д.f) {
    const п = д.f;
    if (п === 'свои') Ф.свои = !Ф.свои;
    else { const v = п === 'редкость' ? +д.v : д.v; Ф[п] = Ф[п] === v ? (п === 'редкость' ? 0 : '') : v; }
    $('fbar').innerHTML = фильтрыОператоров();
    $('body').innerHTML = '<div id="nextEF" class="ax"></div>'+витрина();
    const box=$('nextEF');
    const fill=()=>{
      if(!box.isConnected||!КАЛ)return;
      const list=[...(КАЛ.events||[]),...(КАЛ.banners||[])].filter(x=>x.to&&сроки(x.from,x.to)&&!сроки(x.from,x.to).скоро).sort((a,b)=>a.to.localeCompare(b.to)).slice(0,3);
      if(list.length)box.innerHTML='<div class="gridx">'+list.map(x=>'<button class="tilex" data-tab="cal"><small>'+эк(сроки(x.from,x.to).текст)+'</small><b>'+эк(КАЛЕВ?.ev?.[x.name]||КАЛРУ?.оп?.[x.name]||КАЛРУ?.ор?.[x.name]||x.name)+'</b></button>').join('')+'</div>'
    };
    if(КАЛ)fill();else календарьЗабрать(false).then(fill);
    return;
  }
  if (д.fo) {
    const v = д.fo === 'редкость' ? +д.v : д.v;
    ФО[д.fo] = ФО[д.fo] === v ? (д.fo === 'редкость' ? 0 : '') : v;
    $('fbar').innerHTML = EF.ФО.фб(); $('body').innerHTML = EF.ФО.тело();
    return;
  }
  if (д.fs) { ФС.ранг = ФС.ранг === +д.fs ? 0 : +д.fs; рисовать(); return; }
  switch (д.act) {
    case 'load': {
      const uid = ($('uid').value || '').replace(/\D+/g, '');
      if (uid.length < 6) { alert('UID — это число из профиля в игре'); return; }
      синхра(uid, false);
      return;
    }
    case 'forget':
      localStorage.removeItem(LS_UID); localStorage.removeItem(LS_PROF); EF.ПРОФ = null; рисовать(); return;
    case 'copy-cmd': {
      const п = $('cmd'); п.select();
      navigator.clipboard.writeText(п.value).then(() => { т.textContent = 'скопировано'; }, () => { т.textContent = 'выдели и скопируй сам'; });
      return;
    }
    case 'sk-paste': {
      const итог = принятьХронику(($('skjson').value || '').trim());
      $('skstatus').textContent = итог;
      if (/^принято/.test(итог)) рисовать();
      const ст = $('skstatus'); if (ст) ст.textContent = итог;
      return;
    }
    case 'sk-forget':
      localStorage.removeItem(LS_CHR); ХРОНИКА = null; рисовать(); return;
    case 'sk-dl': {
      if (!ХРОНИКА) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(ХРОНИКА, null, 1)], { type: 'application/json' }));
      a.download = 'skport-выгрузка.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      return;
    }
    case 'codes-upd': т.textContent = 'обновляю…'; кодыЗабрать(true); return;
    case 'cal-upd': т.textContent = 'обновляю…'; календарьЗабрать(true); return;
    case 'sk-ext': {
      т.textContent = 'жду расширение…';
      window.open('https://www.skport.com/#alextask-sk', '_blank');
      // нет ответа за полминуты — скорее всего, расширения нет или оно старое
      setTimeout(() => { if (т.textContent === 'жду расширение…') { т.textContent = 'Обновить из SKPORT';
        const s = $('skextsay'); if (s) s.textContent = 'расширение не ответило — проверь «alextask — сбор» 1.7 в chrome://extensions или используй ручной способ'; } }, 30000);
      return;
    }
    case 'code-copy':
      navigator.clipboard.writeText(д.code).then(() => { т.textContent = 'скопировано'; }, () => { т.textContent = 'выдели сам'; });
      return;
    case 'code-done': {
      const было = взять(LS_CODES, {});
      if (было[д.code]) delete было[д.code]; else было[д.code] = Date.now();
      try { localStorage.setItem(LS_CODES, JSON.stringify(было)); } catch (e) {}
      EF.облакоСкоро(); рисовать();
      return;
    }
    case 'bk-save': скачатьБэкап(); return;
    case 'np-save': {
      const id = облакоИд($('npkey').value);
      const say = t => { $('npsay').textContent = t; };
      if (!id) { say('Не разобрал адрес. Нужна ссылка вида api.npoint.io/xxxxxxxx'); return; }
      облакоСохр({ np: id, at: 0 });
      сверить(say).then(() => { const b = $('tlbody'); if (b) b.innerHTML = нутроИнстр(); });
      return;
    }
    case 'np-sync': сверить(t => { $('npsay').textContent = t; }); return;
    case 'np-show': $('npkey').type = 'text'; $('npkey').value = 'https://api.npoint.io/' + облако().np; return;
    case 'np-off': if (confirm('Отключить облако на этом устройстве? Данные в хранилище останутся.')) { localStorage.removeItem('ef-sync'); инструменты(); } return;
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'bkfile' && e.target.files[0]) восстановить(e.target.files[0]);
  if (e.target.id === 'sort') { Ф.порядок = e.target.value; $('body').innerHTML = витрина(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { Ф.поиск = t.value; $('body').innerHTML = витрина(); }
  else if (t.id === 'qw') { ФО.поиск = t.value; $('body').innerHTML = EF.ФО.тело(); }
  else if (t.id === 'urr') {
    УР = +t.value;
    $('urv').textContent = УР;
    const c = EF.оп(ОТКРЫТ);
    EF.подробно(ОТКРЫТ).then(д => { $('urs').innerHTML = плиткиСтатов(статыНа(д, УР), c); });
  } else if (t.id === 'urn') {
    УРН = +t.value;
    if (ОТКРЫТ) EF.подробно(ОТКРЫТ).then(д => { $('cbody').innerHTML = вклНавыки(EF.оп(ОТКРЫТ), д, EF.мой(ОТКРЫТ)); });
  }
});
// Битые картинки прячем. Событие error не всплывает — слушаем на перехвате.
document.addEventListener('error', e => {
  const э = e.target;
  if (э && э.tagName === 'IMG' && э.dataset.nf === 'hide') э.style.visibility = 'hidden';
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('sheet').classList.contains('on')) EF.закрыть(); });
window.addEventListener('hashchange', () => {
  const х = (location.hash || '').slice(1);
  if (EF.разделы[х] && х !== ВКЛ && EF.БАЗА) { EF.закрыть(); EF.перейти(х, true); }
});
$('logo').addEventListener('click', () => EF.перейти('ops'));
$('ver').addEventListener('click', () => { ИНСТРВКЛ = 'src'; инструменты(); });
// Меню «☰ Инструменты»: открыть/закрыть, закрыть кликом мимо и по Escape.
$('toolsBtn').addEventListener('click', e => { e.stopPropagation(); меню(); });
document.addEventListener('click', e => { if (!e.target.closest('#toolsBox')) меню(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') меню(false); });

// Старт — после того как подгрузятся map.js, tools.js и factory.js: они
// регистрируют свои разделы через EF.раздел().
$('ver').textContent=APP_VER;
queueMicrotask(старт);
})();

;
// Интерактивная карта Endfield.
//
// Данные — из выгрузки endfieldtools.dev (с разрешения автора): 8 с лишним
// тысяч точек по двум картам (Долина IV и Улин), у каждой точки мировые
// координаты x/z, тип и зона. Подложка — тайлы из файлов игры: у каждой зоны
// своя сетка ячеек по 100 единиц мира, одна ячейка = одна картинка 600×600.
// Ось z в игре смотрит на север, поэтому на экране она переворачивается.
//
// Всё рисуется на одном canvas: и тайлы, и точки. Три тысячи точек DOM-ом
// роняют браузер (проверено на карте NTE), canvas рисует их мгновенно.
// Масштаб — через размер отрисовки, а не transform: иначе мыло.
//
// Тайлы: 854 из 854 (26.09.2026). У четырёх зон Улина (map02_lv006–009) они
// лежат не в levelmapgrids, а в levelmapchunks/<зона>/h_<зона>_i_j.png — это
// учтено в ef\Исходники\eft-tiles.js. Где тайла нет — рисуется контур ячейки.

(function () {
'use strict';
const { $, эк } = EF;
const ЯЧЕЙКА = 100;          // единиц мира в одной ячейке
const ТАЙЛ = 600;            // пикселей в картинке ячейки
const СОБИРАЕМОЕ = ['chest', 'collect', 'story', 'poi'];

let МИР = null;
let К = 0;                   // индекс карты
let вид = null;              // { x, y, z } — центр в координатах карты и пикселей на единицу
let холст = null, ctx = null, W = 0, H = 0, DPR = 1;
let попап = null;
const картинки = {};
// По умолчанию враги, растения, записи и прочее скрыты: всё сразу — это
// восемь тысяч точек и каша. Включаются одним кликом по группе.
const ПОУМОЛЧАНИЮ = { 'g:enemy': 1, 'g:plant': 1, 'g:story': 1, 'g:other': 1 };
const выкл = () => EF.взять('ef-map-off', null) || Object.assign({}, ПОУМОЛЧАНИЮ);
const собрано = () => EF.взять('ef-map-found', {});
let скрыватьСобранное = EF.взять('ef-map-hidefound', false);
let поиск = '';
// Этаж: null — все сразу; 0 — поверхность; −1, −2 — подземные ярусы; 1, 2 —
// верхние (tierIndex из данных игры). Своей подложки у ярусов в открытых
// данных нет, поэтому переключатель фильтрует точки, а тайлы остаются.
let ЭТАЖ = null;
const этаж = т => (т[5] || 0);
const наЭтаже = т => ЭТАЖ === null || этаж(т) === ЭТАЖ;
const ЭТАЖИ = { '-2': 'ярус −2', '-1': 'ярус −1', '0': 'поверхность', '1': 'ярус +1', '2': 'ярус +2' };

function карта() { return МИР.карты[К]; }
function ключТочки(т) { return карта().id + ':' + т[4]; }

// ── геометрия ───────────────────────────────────────────────────────────────
// Координаты «карты»: mx = x мира, my = −z мира (север вверх).
function наЭкран(mx, my) { return [(mx - вид.x) * вид.z + W / 2, (my - вид.y) * вид.z + H / 2]; }
function сЭкрана(sx, sy) { return [(sx - W / 2) / вид.z + вид.x, (sy - H / 2) / вид.z + вид.y]; }
function рамка() {
  const у = карта().уровни;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  у.forEach(л => {
    x0 = Math.min(x0, л.x0 * ЯЧЕЙКА); x1 = Math.max(x1, (л.x0 + л.w) * ЯЧЕЙКА);
    y0 = Math.min(y0, -(л.y0 + л.h) * ЯЧЕЙКА); y1 = Math.max(y1, -л.y0 * ЯЧЕЙКА);
  });
  return { x0, x1, y0, y1 };
}
function вписать(р, запас) {
  запас = запас || 1.06;
  const z = Math.min(W / ((р.x1 - р.x0) * запас), H / ((р.y1 - р.y0) * запас));
  вид = { x: (р.x0 + р.x1) / 2, y: (р.y0 + р.y1) / 2, z: Math.max(0.05, Math.min(z, 12)) };
}
function уровеньРамка(л) {
  return { x0: л.x0 * ЯЧЕЙКА, x1: (л.x0 + л.w) * ЯЧЕЙКА, y0: -(л.y0 + л.h) * ЯЧЕЙКА, y1: -л.y0 * ЯЧЕЙКА };
}

// ── картинки ────────────────────────────────────────────────────────────────
let скороРисовать = 0;
function картинка(src) {
  let im = картинки[src];
  if (!im) {
    im = картинки[src] = new Image();
    im.onload = () => { im.готова = true; перерисоватьСкоро(); };
    im.onerror = () => { im.битая = true; };
    im.src = src;
  }
  return im;
}
function перерисоватьСкоро() {
  if (скороРисовать) return;
  скороРисовать = requestAnimationFrame(() => { скороРисовать = 0; рисовать(); });
}

// знак для точки без своей картинки — по ключу типа
function знакТипа(тип) {
  const к = (тип.к || '').toLowerCase();
  if (/trchest|supplybox|box|container/.test(к)) return '▣';
  if (/narrative|document|letter|book|note|pad|audiotape|chip|signage|blackbox/.test(к)) return '✎';
  if (/terminal/.test(к)) return '⌨';
  if (/challenge|dungeon/.test(к)) return '⚑';
  if (/eny_|enemy|spawner/.test(к)) return '✕';
  if (/erosion|core/.test(к)) return '◆';
  if (/piece|shard|fragment/.test(к)) return '◇';
  if (/collection|doodad|ore|mine/.test(к)) return '✦';
  return '•';
}

// ── отрисовка ───────────────────────────────────────────────────────────────
function рисовать() {
  if (!ctx || !вид) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#07080a';
  ctx.fillRect(0, 0, W, H);
  const к = карта();
  const пкс = вид.z * ЯЧЕЙКА;                     // сторона ячейки на экране
  ctx.imageSmoothingQuality = 'high';
  // подложка: сначала контуры ячеек, потом тайлы поверх
  к.уровни.forEach(л => {
    const есть = new Set(л.есть);
    л.тайлы.forEach(t => {
      const [i, j] = t.split('_').map(Number);
      const mx = (л.x0 + i - 1) * ЯЧЕЙКА;
      const my = -(л.y0 + j) * ЯЧЕЙКА;
      const [sx, sy] = наЭкран(mx, my);
      if (sx > W || sy > H || sx + пкс < 0 || sy + пкс < 0) return;
      if (есть.has(t)) {
        const im = картинка('map/' + л.id + '/' + t + '.webp');
        if (im.готова) ctx.drawImage(im, sx, sy, пкс + 0.6, пкс + 0.6);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.018)';
        ctx.fillRect(sx, sy, пкс, пкс);
        ctx.strokeStyle = 'rgba(255,255,255,.05)';
        ctx.strokeRect(sx + .5, sy + .5, пкс - 1, пкс - 1);
      }
    });
  });
  // подписи зон
  if (вид.z < 0.9) {
    ctx.font = '800 13px "EF Sans", system-ui';
    ctx.textAlign = 'center';
    к.уровни.forEach(л => {
      const р = уровеньРамка(л);
      const [sx, sy] = наЭкран((р.x0 + р.x1) / 2, (р.y0 + р.y1) / 2);
      ctx.fillStyle = 'rgba(0,0,0,.65)';
      const w = ctx.measureText(л.имя.toUpperCase()).width + 16;
      ctx.fillRect(sx - w / 2, sy - 12, w, 22);
      ctx.fillStyle = '#fdfd1f';
      ctx.fillText(л.имя.toUpperCase(), sx, sy + 4);
    });
  }
  // точки
  const off = выкл(), f = собрано();
  const r = Math.max(7, Math.min(13, 6 + вид.z * 3));
  const видно = [];
  к.точки.forEach(т => {
    const тип = МИР.типы[т[2]];
    if (off['g:' + тип.г] || off['t:' + т[2]]) return;
    if (!наЭтаже(т)) return;
    const взят = !!f[ключТочки(т)];
    if (взят && скрыватьСобранное) return;
    const [sx, sy] = наЭкран(т[0], -т[1]);
    if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) return;
    видно.push([sx, sy, т, взят]);
  });
  видно.forEach(([sx, sy, т, взят]) => {
    const тип = МИР.типы[т[2]];
    const гр = МИР.группы.find(g => g.id === тип.г);
    ctx.globalAlpha = взят ? 0.28 : 1;
    if (тип.з) {
      const im = картинка(тип.з);
      ctx.fillStyle = 'rgba(8,9,6,.82)';
      ctx.beginPath(); ctx.arc(sx, sy, r + 2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#' + (гр ? гр.цвет : 'ffffff');
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (im.готова) ctx.drawImage(im, sx - r, sy - r, r * 2, r * 2);
    } else {
      // Своих картинок у сундуков, записей, терминалов и т.п. в данных игры
      // нет — раньше рисовалась голая точка, и казалось, что значков нет
      // (29.10.2026). Теперь такой же кружок, как у остальных, и знак по типу.
      const цв = '#' + (гр ? гр.цвет : 'ffffff');
      ctx.fillStyle = 'rgba(8,9,6,.82)';
      ctx.beginPath(); ctx.arc(sx, sy, r + 2, 0, 7); ctx.fill();
      ctx.strokeStyle = цв; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = цв;
      ctx.font = '700 ' + Math.round(r * 1.25) + 'px system-ui';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(знакТипа(тип), sx, sy + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
    if (взят) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#46e08c';
      ctx.font = '900 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('✓', sx, sy + 4);
    }
  });
  ctx.globalAlpha = 1;
  холст.видно = видно;
  const сч = $('mapcnt');
  if (сч) сч.textContent = видно.length + ' на экране';
}

// ── попап точки ─────────────────────────────────────────────────────────────
function закрытьПопап() { if (попап) { попап.remove(); попап = null; } }
function показатьПопап(т, sx, sy) {
  закрытьПопап();
  const тип = МИР.типы[т[2]];
  const гр = МИР.группы.find(g => g.id === тип.г);
  const л = карта().уровни[т[3]];
  const можно = СОБИРАЕМОЕ.indexOf(тип.г) >= 0;
  const взят = !!собрано()[ключТочки(т)];
  const всего = карта().точки.filter(x => x[2] === т[2]).length;
  const f = собрано();
  const взято = карта().точки.filter(x => x[2] === т[2] && f[ключТочки(x)]).length;
  попап = document.createElement('div');
  попап.className = 'mappop';
  попап.innerHTML = '<div style="display:flex;gap:10px;align-items:center">' +
    (тип.з ? '<img src="' + эк(тип.з) + '" alt="" style="width:34px;height:34px;object-fit:contain">' : '') +
    '<div><b>' + эк(тип.н) + '</b><i>' + эк(гр ? гр.имя : '') + ' · ' + эк(л ? л.имя : '') + '</i></div></div>' +
    '<div class="kv" style="font-size:11.5px;margin-bottom:8px"><span>координаты</span><b>' + Math.round(т[0]) + ', ' + Math.round(т[1]) + '</b>' +
    '<span>таких на карте</span><b>' + всего + (можно ? ' · собрано ' + взято : '') + '</b></div>' +
    (можно ? '<button class="btn sm' + (взят ? ' gh' : '') + '" data-mfound="' + эк(ключТочки(т)) + '">' + (взят ? 'снять отметку' : '✓ собрано') + '</button>' : '');
  const box = $('mapbox');
  box.appendChild(попап);
  const w = попап.offsetWidth, h = попап.offsetHeight;
  попап.style.left = Math.max(6, Math.min(W - w - 6, sx + 14)) + 'px';
  попап.style.top = Math.max(6, Math.min(H - h - 6, sy - h / 2)) + 'px';
}
function попадание(sx, sy) {
  const в = холст.видно || [];
  const радиус = matchMedia('(pointer: coarse)').matches ? 22 : 14;
  let лучш = null, д = радиус * радиус;
  for (let i = в.length - 1; i >= 0; i--) {
    const [x, y, т] = в[i];
    const dd = (x - sx) * (x - sx) + (y - sy) * (y - sy);
    if (dd < д) { д = dd; лучш = [т, x, y]; }
  }
  return лучш;
}

// ── управление ──────────────────────────────────────────────────────────────
// getBoundingClientRect даёт размеры с учётом масштаба страницы, а
// clientWidth — в разметочных пикселях. При зуме 125 % без поправки промах
// курсора доходил до 150 пикселей (грабли карты NTE).
function позиция(e) {
  const r = холст.getBoundingClientRect();
  const kx = r.width / (холст.clientWidth || 1), ky = r.height / (холст.clientHeight || 1);
  return [(e.clientX - r.left) / kx, (e.clientY - r.top) / ky];
}
function зум(множ, sx, sy) {
  const [mx, my] = сЭкрана(sx, sy);
  const z = Math.max(0.03, Math.min(10, вид.z * множ));
  вид.z = z;
  вид.x = mx - (sx - W / 2) / z;
  вид.y = my - (sy - H / 2) / z;
  рисовать();
}
function подключить() {
  холст = $('mapcv');
  ctx = холст.getContext('2d');
  const box = $('mapbox');
  const размер = () => {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = box.clientWidth; H = box.clientHeight;
    холст.width = Math.round(W * DPR); холст.height = Math.round(H * DPR);
    if (!вид) вписать(рамка());
    рисовать();
  };
  const ro = new ResizeObserver(размер);
  ro.observe(box);
  EF.уйти = () => { ro.disconnect(); закрытьПопап(); холст = null; ctx = null; };
  размер();

  const указатели = new Map();
  let старт = null, тянул = false, щипок = 0;
  холст.addEventListener('pointerdown', e => {
    холст.setPointerCapture(e.pointerId);
    указатели.set(e.pointerId, позиция(e));
    старт = { p: позиция(e), x: вид.x, y: вид.y };
    тянул = false;
    if (указатели.size === 2) {
      const [a, b] = [...указатели.values()];
      щипок = Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  });
  холст.addEventListener('pointermove', e => {
    const p = позиция(e);
    const [mx, my] = вид ? сЭкрана(p[0], p[1]) : [0, 0];
    const к = $('mapxy'); if (к) к.textContent = Math.round(mx) + ', ' + Math.round(-my);
    if (!указатели.has(e.pointerId)) return;
    указатели.set(e.pointerId, p);
    if (указатели.size === 2) {
      const [a, b] = [...указатели.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (щипок) зум(d / щипок, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      щипок = d; тянул = true;
      return;
    }
    if (!старт) return;
    const dx = p[0] - старт.p[0], dy = p[1] - старт.p[1];
    if (!тянул && Math.hypot(dx, dy) < 4) return;
    тянул = true;
    box.classList.add('drag');
    закрытьПопап();
    вид.x = старт.x - dx / вид.z;
    вид.y = старт.y - dy / вид.z;
    рисовать();
  });
  const отпустить = e => {
    указатели.delete(e.pointerId);
    box.classList.remove('drag');
    if (указатели.size === 1) {
      const [, p] = [...указатели.entries()][0];
      старт = { p, x: вид.x, y: вид.y };
      щипок = 0; тянул = true;
    }
    if (указатели.size === 0) {
      if (!тянул && старт) {
        const p = позиция(e);
        const х = попадание(p[0], p[1]);
        if (х) показатьПопап(х[0], х[1], х[2]); else закрытьПопап();
      }
      старт = null; щипок = 0;
    }
  };
  холст.addEventListener('pointerup', отпустить);
  холст.addEventListener('pointercancel', отпустить);
  // Колесо над картой принадлежит карте: страница не прокручивается.
  холст.addEventListener('wheel', e => {
    e.preventDefault();
    закрытьПопап();
    const p = позиция(e);
    зум(Math.pow(1.0018, -e.deltaY), p[0], p[1]);
  }, { passive: false });
}

// ── боковая колонка ─────────────────────────────────────────────────────────
function колонка() {
  const к = карта();
  const off = выкл(), f = собрано();
  const по = {};
  const этажи = [...new Set(к.точки.map(этаж))].sort((a, b) => a - b);
  к.точки.forEach(т => {
    if (!наЭтаже(т)) return;
    const о = по[т[2]] || (по[т[2]] = { n: 0, взято: 0 });
    о.n++;
    if (f[ключТочки(т)]) о.взято++;
  });
  const q = поиск.trim().toLowerCase();
  let h = '<div class="seg" style="width:100%;margin-bottom:10px">' + МИР.карты.map((m, i) =>
    '<button class="' + (i === К ? 'on' : '') + '" data-mmap="' + i + '" style="flex:1">' + эк(m.имя) + '</button>').join('') + '</div>' +
    '<select class="srch" id="mzone" style="width:100%;margin-bottom:8px"><option value="">— перейти к зоне —</option>' +
    к.уровни.map((л, i) => '<option value="' + i + '">' + эк(л.имя) + ' · тайлов ' + л.есть.length + '/' + л.тайлы.length + '</option>').join('') + '</select>' +
    (этажи.length > 1 ? '<div class="seg" style="width:100%;margin-bottom:8px;flex-wrap:wrap">' +
      '<button class="' + (ЭТАЖ === null ? 'on' : '') + '" data-mfloor="all" style="flex:1">все этажи</button>' +
      этажи.slice().reverse().map(e => '<button class="' + (ЭТАЖ === e ? 'on' : '') + '" data-mfloor="' + e + '" style="flex:1" title="' +
        к.точки.filter(т => этаж(т) === e).length + ' точек">' + эк(ЭТАЖИ[e] || ('ярус ' + (e < 0 ? '−' + (-e) : '+' + e))) + '</button>').join('') + '</div>' : '') +
    '<input class="srch" id="mq" placeholder="поиск: сундук, феррий, рогач…" value="' + эк(поиск) + '" style="width:100%;min-width:0;margin-bottom:8px">' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
      '<button class="btn sm ' + (скрыватьСобранное ? '' : 'gh') + '" data-mhide="1">' + (скрыватьСобранное ? 'собранное скрыто' : 'скрыть собранное') + '</button>' +
      '<button class="btn sm gh" data-mall="1">всё</button><button class="btn sm gh" data-mnone="1">ничего</button></div>';
  МИР.группы.forEach(g => {
    const типы = МИР.типы.map((t, i) => [t, i]).filter(([t, i]) => t.г === g.id && по[i] &&
      (!q || t.н.toLowerCase().includes(q)));
    if (!типы.length) return;
    const n = типы.reduce((s, [, i]) => s + по[i].n, 0);
    типы.sort((a, b) => по[b[1]].n - по[a[1]].n);
    h += '<div class="mgrp"><button class="mg' + (off['g:' + g.id] ? ' off' : '') + '" data-mg="' + g.id + '"><i style="background:#' + g.цвет + '"></i>' +
      эк(g.имя) + '<em>' + n + '</em></button><div class="mtypes">' + типы.map(([t, i]) => {
        const о = по[i];
        const можно = СОБИРАЕМОЕ.indexOf(t.г) >= 0;
        return '<button class="mt' + (off['t:' + i] ? ' off' : '') + '" data-mt="' + i + '">' +
          (t.з ? '<img src="' + эк(t.з) + '" alt="" loading="lazy">' : '<span class="dot" style="background:#' + g.цвет + '"></span>') +
          эк(t.н) + '<em' + (можно && о.взято === о.n ? ' class="ok"' : '') + '>' + (можно && о.взято ? о.взято + '/' : '') + о.n + '</em></button>';
      }).join('') + '</div></div>';
  });
  return h;
}
function обновитьКолонку() { const с = $('mapside'); if (с) с.innerHTML = колонка(); }

EF.раздел('map', {
  имя: 'Карта', значок: 'img/mark/boss.webp', новое: true,
  async рисовать() {
    $('body').innerHTML = '<div class="empty">загрузка карты…</div>';
    if (!МИР) МИР = await EF.грузить('ef-map.json');
    const к = карта();
    const тайлов = к.уровни.reduce((s, л) => s + л.есть.length, 0);
    const всего = к.уровни.reduce((s, л) => s + л.тайлы.length, 0);
    EF.шапка('world.map · ' + к.id, к.имя, к.точки.length, 'точек');
    $('body').innerHTML = '<div class="mapw"><div class="mapside" id="mapside">' + колонка() + '</div>' +
      '<div class="mapbox" id="mapbox"><canvas id="mapcv"></canvas>' +
        '<div class="ovl"><span class="pill" id="mapcnt"></span>' +
          (тайлов < всего ? '<span class="pill" style="color:var(--warn)">подложка ' + тайлов + ' из ' + всего + ' тайлов</span>' : '') + '</div>' +
        '<div class="zm"><button data-mz="1.5">+</button><button data-mz="0.667">−</button><button data-mz="0" title="вся карта">⤢</button></div>' +
        '<div class="coords" id="mapxy">—</div></div></div>';
    вид = null;
    подключить();
    EF.подвал('Точки и зоны — данные игры из открытой базы endfieldtools.dev, тайлы — файлы игры. Тянуть мышью, колесо — масштаб к курсору, ' +
      'клик по точке — что это и отметка «собрано». Отметки уходят в облако вместе с остальным.' +
      (тайлов < всего ? ' Недостающие тайлы докачиваются скриптом <span class="hl">ef\\Исходники\\eft-tiles.js</span> в консоли браузера на endfieldtools.dev.' : ''));
  },
});

document.addEventListener('click', e => {
  const т = e.target.closest('[data-mfloor],[data-mmap],[data-mg],[data-mt],[data-mz],[data-mfound],[data-mhide],[data-mall],[data-mnone]');
  if (!т || !МИР) return;
  const д = т.dataset;
  if (д.mfloor != null) { ЭТАЖ = д.mfloor === 'all' ? null : +д.mfloor; закрытьПопап(); обновитьКолонку(); рисовать(); return; }
  if (д.mmap != null) { К = +д.mmap; ЭТАЖ = null; вид = null; EF.перерисовать(); return; }
  if (д.mz != null) {
    if (+д.mz === 0) вписать(рамка()); else зум(+д.mz, W / 2, H / 2);
    рисовать(); return;
  }
  if (д.mfound) {
    const f = собрано();
    if (f[д.mfound]) delete f[д.mfound]; else f[д.mfound] = 1;
    EF.положить('ef-map-found', f);
    закрытьПопап(); рисовать(); обновитьКолонку(); return;
  }
  if (д.mhide) { скрыватьСобранное = !скрыватьСобранное; EF.положить('ef-map-hidefound', скрыватьСобранное); обновитьКолонку(); рисовать(); return; }
  const off = выкл();
  if (д.mall) { EF.положить('ef-map-off', {}); }
  else if (д.mnone) { const o = {}; МИР.группы.forEach(g => { o['g:' + g.id] = 1; }); EF.положить('ef-map-off', o); }
  else if (д.mg) { const k = 'g:' + д.mg; if (off[k]) delete off[k]; else off[k] = 1; EF.положить('ef-map-off', off); }
  else if (д.mt) {
    const k = 't:' + д.mt;
    // Клик по типу при выключенной группе — включить группу и оставить только его.
    const г = 'g:' + МИР.типы[+д.mt].г;
    if (off[г]) {
      delete off[г];
      МИР.типы.forEach((t, i) => { if ('g:' + t.г === г && i !== +д.mt) off['t:' + i] = 1; });
      delete off[k];
    } else if (off[k]) delete off[k]; else off[k] = 1;
    EF.положить('ef-map-off', off);
  }
  закрытьПопап(); обновитьКолонку(); рисовать();
});
document.addEventListener('input', e => {
  if (e.target.id === 'mq') {
    поиск = e.target.value;
    const с = $('mapside');
    const поз = e.target.selectionStart;
    с.innerHTML = колонка();
    const q = $('mq'); q.focus(); q.setSelectionRange(поз, поз);
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'mzone' && e.target.value !== '') {
    вписать(уровеньРамка(карта().уровни[+e.target.value]), 1.02);
    закрытьПопап(); рисовать();
  }
});
})();

;
// Инструменты справочника Endfield: планировщик прокачки, дейлики и
// недельки, достижения, крутки (счётчики гаранта, «хватит ли», симулятор).
//
// Данные — ef-tools.json (дейлики, достижения, баннеры, таблицы опыта) и
// файлы операторов data/ch/<id>.json (стоимость повышений, навыков, талантов).
// Всё, что вписываешь сам, лежит в localStorage с префиксом ef- и уезжает в
// облако вместе с остальными отметками.

(function () {
'use strict';
const { $, эк, чис } = EF;
let ТЛ = null;
async function тл() { if (!ТЛ) { ТЛ = await EF.грузить('ef-tools.json'); EF.ТУЛЫ = ТЛ; } return ТЛ; }
EF.тл = тл;   // календарь (app.js) берёт отсюда русские имена баннеров

// Опыт — не предмет, но в списке материалов он нужен наравне с остальным.
function псевдо() {
  const П = EF.БАЗА.предметы;
  if (!П._exp_ch) П._exp_ch = { н: 'Опыт оператора', р: 4, з: (П.item_expcard_stage1_high || {}).з || '' };
  if (!П._exp_wp) П._exp_wp = { н: 'Опыт оружия', р: 4, з: (П.item_weapon_expcard_high || {}).з || '' };
}

// ════════════════════════════════════════════════════════════════════════════
// ПЛАНИРОВЩИК
// ════════════════════════════════════════════════════════════════════════════
function план() { return EF.взять('ef-plan', { цели: [], склад: {} }); }
function планСохр(п) { EF.положить('ef-plan', п); }
const ГРУППЫ = ['NormalAttack', 'NormalSkill', 'ComboSkill', 'UltimateSkill'];
const ГРУППЫРУ = { NormalAttack: 'Базовая атака', NormalSkill: 'Боевой навык', ComboSkill: 'Комбонавык', UltimateSkill: 'Суперспособность' };
// Прорыв нужен, чтобы подняться выше 20, 40, 60 и 80 уровня.
const ПОРОГИ = [20, 40, 60, 80];
const этапДля = ур => ПОРОГИ.filter(p => ур > p).length;

EF.вПлан = function (id) {
  const п = план();
  if (!п.цели.some(ц => ц.тип === 'оп' && ц.id === id)) {
    const м = EF.мой(id);
    п.цели.push({ тип: 'оп', id, ур: [м ? м.ур : 1, 90], навыки: Object.fromEntries(ГРУППЫ.map(g => [g, [1, 9]])),
      снар: [0, 3], таланты: true });
    планСохр(п);
  }
  EF.перейти('plan');
};

async function стоимость(ц) {
  const итог = {};
  const T = await тл();
  if (ц.выкл) return итог;
  if (ц.тип === 'оп') {
    const д = await EF.подробно(ц.id);
    const [от, до] = ц.ур;
    T.уровни.forEach(([у, опыт, з]) => { if (у >= от && у < до) { итог._exp_ch = (итог._exp_ch || 0) + опыт; итог.item_gold = (итог.item_gold || 0) + з; } });
    const [э0, э1] = [этапДля(от), этапДля(до)];
    (д.прорывы || []).forEach(x => {
      if (x.тип === 'ур' && x.этап > э0 && x.этап <= э1) EF.сложить(итог, x.цена);
      if (x.тип !== 'ур' && x.этап > (ц.снар || [0, 0])[0] && x.этап <= (ц.снар || [0, 0])[1]) EF.сложить(итог, x.цена);
    });
    Object.entries(д.цены || {}).forEach(([gid, список]) => {
      const г = ГРУППЫ.find(k => gid.endsWith(k));
      const [н0, н1] = (ц.навыки || {})[г] || [1, 1];
      список.forEach(x => { if (x.ур > н0 && x.ур <= н1) { EF.сложить(итог, x.п); итог.item_gold = (итог.item_gold || 0) + x.з; } });
    });
    if (ц.таланты) (д.пассивки || []).concat(д.атрибуты || []).concat(д.заводУзлы || []).forEach(x => EF.сложить(итог, x.цена));
  } else {
    const w = EF.ствол(ц.id);
    if (!w) return итог;
    const [от, до] = ц.ур;
    (T.оружиеКривые[w.кривая] || []).forEach(([у, опыт, з]) => { if (у >= от && у < до) { итог._exp_wp = (итог._exp_wp || 0) + опыт; итог.item_gold = (итог.item_gold || 0) + з; } });
    // Прорыв на пороге 20/40/60/80 нужен, если цель выше порога, а сейчас не выше.
    (w.прорыв || []).forEach(x => {
      if (от <= x.ур && до > x.ур) { EF.сложить(итог, x.п); итог.item_gold = (итог.item_gold || 0) + x.з; }
    });
  }
  return итог;
}

function поле(имя, знач, мин, макс) {
  return '<input class="inp num" type="number" min="' + мин + '" max="' + макс + '" value="' + знач + '" data-pl="' + имя + '">';
}
function карточкаЦели(ц, i, мат) {
  const о = ц.тип === 'оп' ? EF.оп(ц.id) : EF.ствол(ц.id);
  if (!о) return '';
  const имя = ц.тип === 'оп' ? о.имяРу : (о.имяРу || о.имя);
  const зн = ц.тип === 'оп' ? '<img src="' + эк(о.значок) + '" alt="" style="width:46px;height:46px;border-radius:9px">' : EF.фишка(о.id);
  let h = '<div class="box' + (ц.выкл ? '' : ' brk') + '" style="' + (ц.выкл ? 'opacity:.55' : '') + '">' +
    '<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">' + зн +
    '<div style="flex:1;min-width:0"><b style="margin:0;color:var(--tx);font-size:14px;letter-spacing:.02em">' + эк(имя) + '</b>' +
    '<div class="hint" style="margin:3px 0 0">' + (ц.тип === 'оп' ? эк(о.классРу) + ' · ' + о.редкость + '★' : эк(о.типРу) + ' · ' + о.редкость + '★') + '</div></div>' +
    '<button class="btn sm gh" data-plx="' + i + ':off">' + (ц.выкл ? 'включить' : 'пауза') + '</button>' +
    '<button class="btn sm bad" data-plx="' + i + ':del">✕</button></div>' +
    '<div class="kv" style="font-size:12.5px;align-items:center">' +
    '<span>уровень</span><b>' + поле(i + ':ур:0', ц.ур[0], 1, 90) + ' → ' + поле(i + ':ур:1', ц.ур[1], 1, 90) + '</b>';
  if (ц.тип === 'оп') {
    ГРУППЫ.forEach(g => {
      const [a, b] = (ц.навыки || {})[g] || [1, 1];
      h += '<span>' + ГРУППЫРУ[g] + '</span><b>' + поле(i + ':нав:' + g + ':0', a, 1, 12) + ' → ' + поле(i + ':нав:' + g + ':1', b, 1, 12) + '</b>';
    });
    h += '<span>доступ к снаряжению</span><b>' + поле(i + ':снар:0', (ц.снар || [0, 0])[0], 0, 3) + ' → ' + поле(i + ':снар:1', (ц.снар || [0, 0])[1], 0, 3) + '</b>' +
      '<span>все таланты и узлы</span><b><button class="btn sm ' + (ц.таланты ? '' : 'gh') + '" data-plx="' + i + ':tal">' + (ц.таланты ? 'да' : 'нет') + '</button></b>';
  }
  h += '</div>';
  if (мат) h += '<div class="mats" style="margin-top:12px">' + EF.вСписок(мат).map(([id, n]) => EF.фишка(id, n, true)).join('') + '</div>';
  return h + '</div>';
}

EF.раздел('plan', {
  имя: 'Планировщик', буква: '▤',
  async рисовать() {
    псевдо();
    await тл();
    const п = план();
    EF.шапка('ascension.planner', 'Планировщик', п.цели.filter(ц => !ц.выкл).length, 'целей');
    $('fbar').innerHTML =
      '<div class="fgrp"><i>оператор</i><select class="srch" id="pladdop"><option value="">— добавить —</option>' +
      EF.БАЗА.персонажи.slice().sort((a, b) => a.имяРу.localeCompare(b.имяРу, 'ru')).map(c => '<option value="' + эк(c.id) + '">' + эк(c.имяРу) + '</option>').join('') + '</select></div>' +
      '<div class="fgrp"><i>оружие</i><select class="srch" id="pladdw"><option value="">— добавить —</option>' +
      EF.БАЗА.оружие.filter(w => w.редкость >= 4).map(w => '<option value="' + эк(w.id) + '">' + w.редкость + '★ ' + эк(w.имяРу || w.имя) + '</option>').join('') + '</select></div>' +
      (п.цели.length ? '<button class="btn sm bad" data-plx="all:clear" style="margin-left:auto">очистить всё</button>' : '');
    if (!п.цели.length) {
      $('body').innerHTML = '<div class="box brk" style="max-width:720px"><b>пусто</b>Добавь оператора или оружие сверху — посчитаю опыт, креды и материалы ' +
        'от текущего уровня до цели. Из карточки оператора: вкладка «Прокачка» → «в планировщик».</div>';
      return;
    }
    const мат = await Promise.all(п.цели.map(стоимость));
    const всего = {};
    мат.forEach(m => Object.entries(m).forEach(([k, v]) => { всего[k] = (всего[k] || 0) + v; }));
    const сп = EF.вСписок(всего);
    const хват = сп.filter(([id, n]) => (+п.склад[id] || 0) >= n).length;
    $('body').innerHTML =
      '<div class="verdict brk" style="margin-bottom:16px"><b>итого</b>Нужно <span class="g">' + сп.length + '</span> видов материалов, ' +
        'хватает <span class="g">' + хват + '</span>. Кредов: <span class="g">' + чис(всего.item_gold || 0, 0) + '</span>' +
        (всего._exp_ch ? ', опыта операторов: <span class="g">' + чис(всего._exp_ch, 0) + '</span>' : '') +
        (всего._exp_wp ? ', опыта оружия: <span class="g">' + чис(всего._exp_wp, 0) + '</span>' : '') + '.</div>' +
      EF.блок('Цели', 'уровни — сейчас → цель') +
      '<div class="cols">' + п.цели.map((ц, i) => карточкаЦели(ц, i, мат[i])).join('') + '</div>' +
      EF.блок('Склад и недостача', 'впиши, сколько есть — посчитаю, чего не хватает') +
      '<div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">' + сп.map(([id, n]) => {
        const пр = EF.пр(id);
        const есть = +п.склад[id] || 0;
        const нехв = Math.max(0, n - есть);
        return '<div class="it">' + EF.фишка(id, null, true) + '<span><b class="r' + пр.р + ' rt">' + эк(пр.н) + '</b>' +
          '<i>нужно ' + чис(n, 0) + (нехв ? ' · <span class="warn">не хватает ' + чис(нехв, 0) + '</span>' : ' · <span class="ok">хватает</span>') + '</i></span>' +
          '<input class="inp num" type="number" min="0" value="' + есть + '" data-sklad="' + эк(id) + '" title="есть на складе"></div>';
      }).join('') + '</div>';
    EF.подвал('Стоимость — из таблиц игры (endfieldtools.dev). Опыт считается в единицах опыта: сколько это боевых записей, зависит от их вида. ' +
      'Прорыв считается нужным, если цель выше порога 20/40/60/80.');
  },
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pladdop' && t.value) { EF.вПлан(t.value); return; }
  if (t.id === 'pladdw' && t.value) {
    const п = план();
    п.цели.push({ тип: 'ор', id: t.value, ур: [1, 90] });
    планСохр(п); EF.перерисовать(); return;
  }
  if (t.dataset.pl) {
    const п = план();
    const ч = t.dataset.pl.split(':');
    const ц = п.цели[+ч[0]];
    if (!ц) return;
    const v = Math.max(+t.min, Math.min(+t.max, Math.round(+t.value || 0)));
    if (ч[1] === 'ур') ц.ур[+ч[2]] = v;
    else if (ч[1] === 'снар') { ц.снар = ц.снар || [0, 0]; ц.снар[+ч[2]] = v; }
    else if (ч[1] === 'нав') { ц.навыки = ц.навыки || {}; ц.навыки[ч[2]] = ц.навыки[ч[2]] || [1, 1]; ц.навыки[ч[2]][+ч[3]] = v; }
    планСохр(п); EF.перерисовать(); return;
  }
  if (t.dataset.sklad) {
    const п = план();
    п.склад[t.dataset.sklad] = Math.max(0, Math.round(+t.value || 0));
    планСохр(п); EF.перерисовать();
  }
});
document.addEventListener('click', e => {
  const т = e.target.closest('[data-plx]');
  if (!т) return;
  const [i, что] = т.dataset.plx.split(':');
  const п = план();
  if (что === 'clear') { if (confirm('Удалить все цели планировщика?')) { п.цели = []; планСохр(п); EF.перерисовать(); } return; }
  const ц = п.цели[+i];
  if (!ц) return;
  if (что === 'del') п.цели.splice(+i, 1);
  else if (что === 'off') ц.выкл = !ц.выкл;
  else if (что === 'tal') ц.таланты = !ц.таланты;
  планСохр(п); EF.перерисовать();
});

// ════════════════════════════════════════════════════════════════════════════
// ДЕЙЛИКИ И НЕДЕЛЬКИ
// ════════════════════════════════════════════════════════════════════════════
// Сброс сервера — 04:00 по времени сервера. Для азиатского и европейского
// сервера это разные часы по UTC, поэтому время сброса настраивается; по
// умолчанию 20:00 UTC (04:00 UTC+8).
function дд() { return EF.взять('ef-daily', { v: {}, сброс: '20:00' }); }
function ддСохр(d) { EF.положить('ef-daily', d); }
function ключДня(сброс) {
  const [ч, м] = String(сброс || '20:00').split(':').map(Number);
  const t = new Date(Date.now() - ((ч || 0) * 60 + (м || 0)) * 60000);
  return t.toISOString().slice(0, 10);
}
function ключНедели(сброс) {
  const день = new Date(ключДня(сброс) + 'T00:00:00Z');
  const пн = new Date(день.getTime() - ((день.getUTCDay() + 6) % 7) * 86400000);
  return пн.toISOString().slice(0, 10);
}
function следСброс(сброс) {
  const [ч, м] = String(сброс || '20:00').split(':').map(Number);
  const now = new Date();
  const t = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), ч || 0, м || 0));
  if (t <= now) t.setUTCDate(t.getUTCDate() + 1);
  return t;
}
function обновитьСброс(d) {
  const kd = ключДня(d.сброс), kw = ключНедели(d.сброс);
  let сбр = false;
  if (d.день !== kd) {
    Object.keys(d.v).forEach(k => { if ((d.п || {})[k] !== 'weekly' && (d.п || {})[k] !== 'none') delete d.v[k]; });
    d.день = kd; сбр = true;
  }
  if (d.неделя !== kw) {
    Object.keys(d.v).forEach(k => { if ((d.п || {})[k] === 'weekly') delete d.v[k]; });
    d.неделя = kw; сбр = true;
  }
  return сбр;
}
let ДВКЛ = 'overview';
function пунктДейлика(п, d) {
  const v = d.v[п.id];
  if (п.т === 'display') {
    return '<div class="it" style="font-size:12.5px"><span><b style="font-size:12.5px">' + эк(п.н) + '</b>' + (п.value ? '<i>' + эк(п.value) + '</i>' : '') + '</span></div>';
  }
  if (п.т === 'counter') {
    let знач = +v || 0;
    let подпись = '';
    if (п.рассудок) {
      // Рассудок копится сам: 1 единица за п.рассудок секунд. Храним значение
      // и момент, когда его вписали, — текущее досчитываем.
      const р = d.рассудок || { знач: 0, когда: Date.now() };
      знач = Math.min(п.max || 125, р.знач + Math.floor((Date.now() - р.когда) / 1000 / п.рассудок));
      const доПолного = Math.max(0, ((п.max || 125) - знач) * п.рассудок - ((Date.now() - р.когда) / 1000 % п.рассудок));
      подпись = знач >= (п.max || 125) ? '<span class="warn">полный — трать</span>' : 'полный через ' + часы(доПолного);
    }
    const готово = п.target && знач >= п.target && !п.рассудок;
    return '<div class="chk' + (готово ? ' done' : '') + '" style="cursor:default">' + (п.з ? '<img src="' + эк(п.з) + '" alt="">' : '') +
      '<span class="t">' + эк(п.н) + (подпись ? '<br><small style="color:var(--tx3)">' + подпись + '</small>' : '') + '</span>' +
      '<span class="cnter"><button data-dc="' + эк(п.id) + ':-' + (п.step || 1) + '">−</button><b>' + знач + (п.target ? ' / ' + п.target : '') + '</b>' +
      '<button data-dc="' + эк(п.id) + ':' + (п.step || 1) + '">+</button></span></div>';
  }
  const on = !!v;
  return '<div class="chk' + (on ? ' done' : '') + '" data-dk="' + эк(п.id) + '"><span class="bx">' + (on ? '✓' : '') + '</span>' +
    (п.з ? '<img src="' + эк(п.з) + '" alt="" loading="lazy">' : '') + '<span class="t">' + эк(п.н) + '</span>' +
    (п.points ? '<span class="p">+' + п.points + '</span>' : '') + '</div>';
}
function часы(сек) {
  const ч = Math.floor(сек / 3600), м = Math.floor(сек % 3600 / 60);
  return (ч ? ч + ' ч ' : '') + м + ' мин';
}
EF.раздел('daily', {
  имя: 'Дейлики', буква: '✓',
  async рисовать() {
    const T = await тл();
    const d = дд();
    d.п = {};
    T.дейлики.forEach(в => в.секции.forEach(с => с.блоки.forEach(б => б.пункты.forEach(п => { d.п[п.id] = п.п; }))));
    if (обновитьСброс(d)) ддСохр(d);
    const вк = T.дейлики.find(в => в.id === ДВКЛ) || T.дейлики[0];
    const пункты = [];
    вк.секции.forEach(с => с.блоки.forEach(б => б.пункты.forEach(п => { if (п.т === 'check') пункты.push(п); })));
    const сделано = пункты.filter(п => d.v[п.id]).length;
    EF.шапка('daily.checklist', 'Дейлики', сделано + '/' + пункты.length, 'во вкладке');
    const сл = следСброс(d.сброс);
    $('fbar').innerHTML = '<div class="seg">' + T.дейлики.map(в => '<button class="' + (в.id === вк.id ? 'on' : '') + '" data-dt="' + в.id + '">' + эк(в.н) + '</button>').join('') + '</div>' +
      '<span class="fcnt">сброс через ' + часы((сл - Date.now()) / 1000) + '</span>' +
      '<button class="btn sm gh" data-dreset="time">сброс: ' + эк(d.сброс) + ' UTC</button>' +
      '<button class="btn sm gh" data-dreset="tab">сбросить вкладку</button>';
    $('body').innerHTML = '<div class="bar" style="margin-bottom:16px"><i style="width:' + (пункты.length ? сделано / пункты.length * 100 : 0) + '%"></i></div>' +
      вк.секции.map(с => EF.блок(с.н) + '<div class="cols">' + с.блоки.map(б =>
        '<div class="box"><b>' + эк(б.н) + '</b><div style="display:flex;flex-direction:column;gap:6px">' +
        б.пункты.map(п => пунктДейлика(п, d)).join('') + '</div></div>').join('') + '</div>').join('');
    EF.подвал('Список — чек-лист endfieldtools.dev, названия предметов — из игры. Отметки сбрасываются сами: дневные в час сброса, недельные в понедельник.');
  },
});
document.addEventListener('click', e => {
  const т = e.target.closest('[data-dk],[data-dc],[data-dt],[data-dreset]');
  if (!т) return;
  const d = дд();
  const д = т.dataset;
  if (д.dt) { ДВКЛ = д.dt; EF.перерисовать(); return; }
  if (д.dreset === 'time') {
    const v = prompt('Время ежедневного сброса по UTC (ЧЧ:ММ). Азия — 20:00, Европа/Америка — узнай в игре.', d.сброс || '20:00');
    if (v && /^\d{1,2}:\d{2}$/.test(v.trim())) { d.сброс = v.trim().padStart(5, '0'); ддСохр(d); EF.перерисовать(); }
    return;
  }
  if (д.dreset === 'tab') {
    if (!confirm('Снять все отметки на этой вкладке?')) return;
    ТЛ.дейлики.find(в => в.id === ДВКЛ).секции.forEach(с => с.блоки.forEach(б => б.пункты.forEach(п => { delete d.v[п.id]; })));
    ддСохр(d); EF.перерисовать(); return;
  }
  if (д.dk) { if (d.v[д.dk]) delete d.v[д.dk]; else d.v[д.dk] = 1; ддСохр(d); EF.перерисовать(); return; }
  if (д.dc) {
    const [id, шаг] = д.dc.split(':');
    let п = null;
    ТЛ.дейлики.forEach(в => в.секции.forEach(с => с.блоки.forEach(б => б.пункты.forEach(x => { if (x.id === id) п = x; }))));
    if (!п) return;
    if (п.рассудок) {
      const р = d.рассудок || { знач: 0, когда: Date.now() };
      const сейчас = Math.min(п.max || 125, р.знач + Math.floor((Date.now() - р.когда) / 1000 / п.рассудок));
      d.рассудок = { знач: Math.max(0, Math.min(п.max || 125, сейчас + +шаг)), когда: Date.now() };
    } else {
      d.v[id] = Math.max(п.min || 0, Math.min(п.max || 9999, (+d.v[id] || 0) + +шаг));
    }
    ддСохр(d); EF.перерисовать();
  }
});

// ════════════════════════════════════════════════════════════════════════════
// ДОСТИЖЕНИЯ
// ════════════════════════════════════════════════════════════════════════════
const ФА = { кат: '', статус: '', поиск: '' };
function ач() { return EF.взять('ef-ach', {}); }
EF.раздел('ach', {
  имя: 'Достижения', буква: '✦',
  async рисовать() {
    const T = await тл();
    const А = T.достижения;
    const мои = ач();
    const всего = А.список.reduce((s, a) => s + a.ур.length, 0);
    const взято = А.список.reduce((s, a) => s + Math.min(a.ур.length, мои[a.id] || 0), 0);
    EF.шапка('achievement.tracker', 'Достижения', взято + '/' + всего, 'уровней');
    $('fbar').innerHTML = '<div class="seg"><button class="' + (!ФА.кат ? 'on' : '') + '" data-ak="">все</button>' +
      А.категории.map(к => '<button class="' + (ФА.кат === к.id ? 'on' : '') + '" data-ak="' + эк(к.id) + '">' + эк(к.н) + '</button>').join('') + '</div>' +
      '<div class="fgrp">' + [['', 'все'], ['нет', 'не закрытые'], ['да', 'закрытые']].map(([k, и]) =>
        '<button class="fb' + (ФА.статус === k ? ' on' : '') + '" data-as="' + k + '">' + и + '</button>').join('') + '</div>' +
      '<input class="srch" id="aq" placeholder="поиск" value="' + эк(ФА.поиск) + '">';
    $('body').innerHTML = тело();
    function тело() {
      const q = ФА.поиск.trim().toLowerCase();
      return А.категории.filter(к => !ФА.кат || к.id === ФА.кат).map(к => {
        const сп = А.список.filter(a => a.к === к.id);
        const в = сп.reduce((s, a) => s + Math.min(a.ур.length, мои[a.id] || 0), 0);
        const вс = сп.reduce((s, a) => s + a.ур.length, 0);
        const группы = (к.группы.length ? к.группы : [{ id: '', н: '' }]).map(г => {
          const а = сп.filter(a => !г.id || a.г === г.id).filter(a => {
            const полн = (мои[a.id] || 0) >= a.ур.length;
            if (ФА.статус === 'да' && !полн) return false;
            if (ФА.статус === 'нет' && полн) return false;
            return !q || (a.н + ' ' + a.ур.map(x => x.т).join(' ')).toLowerCase().includes(q);
          });
          if (!а.length) return '';
          return (г.н ? '<div class="eyebrow" style="margin:14px 0 8px">' + эк(г.н) + '</div>' : '') +
            '<div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(400px,1fr))">' + а.map(a => {
              const у = мои[a.id] || 0;
              const тек = a.ур[Math.min(у, a.ур.length - 1)];
              return '<div class="ach' + (у >= a.ур.length ? ' done' : '') + '">' + (a.з ? '<img src="' + эк(a.з) + '" alt="" loading="lazy">' : '<span></span>') +
                '<div style="min-width:0"><b>' + эк(a.н) + '</b><p>' + богатый(тек.т) + '</p></div>' +
                '<div class="lvbtn">' + a.ур.map((x, i) => '<button class="' + (у > i ? 'on' : '') + '" data-al="' + эк(a.id) + ':' + (i + 1) + '" title="' + эк(x.т) + '">' +
                  (a.ур.length > 1 ? ['I', 'II', 'III', 'IV', 'V'][i] : '✓') + '</button>').join('') + '</div></div>';
            }).join('') + '</div>';
        }).join('');
        if (!группы) return '';
        return EF.блок(к.н, в + ' / ' + вс) + '<div class="bar ok" style="margin:-4px 0 12px"><i style="width:' + (вс ? в / вс * 100 : 0) + '%"></i></div>' + группы;
      }).join('') || '<div class="empty">ничего не нашлось</div>';
    }
    EF.телоДост = тело;
    EF.подвал('Список и условия — данные игры через endfieldtools.dev. Отметки уровней хранятся у тебя и складываются между устройствами через облако.');
  },
});
const богатый = s => EF.богат(s || '');
document.addEventListener('click', e => {
  const т = e.target.closest('[data-ak],[data-as],[data-al]');
  if (!т) return;
  const д = т.dataset;
  if (д.ak != null) { ФА.кат = д.ak; EF.перерисовать(); return; }
  if (д.as != null) { ФА.статус = д.as; EF.перерисовать(); return; }
  if (д.al) {
    const [id, у] = д.al.split(':');
    const м = ач();
    м[id] = (м[id] || 0) === +у ? +у - 1 : +у;
    if (!м[id]) delete м[id];
    EF.положить('ef-ach', м);
    const y = window.scrollY;
    EF.перерисовать();
    window.scrollTo(0, y);
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'aq' && EF.телоДост) { ФА.поиск = e.target.value; $('body').innerHTML = EF.телоДост(); }
});

// ════════════════════════════════════════════════════════════════════════════
// КРУТКИ
// ════════════════════════════════════════════════════════════════════════════
// Вероятности — прикидка: в открытых данных есть только пороги (мягкий с 65,
// жёсткий 80 у операторов; у оружия мягкий 40, жёсткий 80), базовых шансов
// нет. Берём общепринятые для игры: 0,8 % на 6★ у операторов, +5 % за каждую
// крутку после мягкого порога; 8 % на 5★ и 5★+ раз в 10; фокус 50 %, после
// проигрыша следующая 6★ — фокусная. У оружия база 4 %, +2,5 % после порога.
const МОДЕЛЬ = {
  character: { база: 0.008, мягкий: 65, шаг: 0.05, жёсткий: 80, п5: 0.08 },
  weapon: { база: 0.04, мягкий: 40, шаг: 0.025, жёсткий: 80, п5: 0.15 },
};
function шанс6(м, n) { // n — номер крутки с последней 6★ (1…жёсткий)
  if (n >= м.жёсткий) return 1;
  return Math.min(1, м.база + Math.max(0, n - м.мягкий) * м.шаг);
}
// Вероятность получить фокусную 6★ за N круток при текущем счётчике и гаранте.
function хватитЛи(м, pity, гарант, N) {
  let состояния = new Map([[pity + '|' + (гарант ? 1 : 0), 1]]);
  let успех = 0;
  for (let i = 0; i < N; i++) {
    const след = new Map();
    for (const [к, p] of состояния) {
      const [n, г] = к.split('|').map(Number);
      const q = шанс6(м, n + 1);
      if (q > 0) {
        if (г) успех += p * q;
        else { успех += p * q * 0.5; const k = '0|1'; след.set(k, (след.get(k) || 0) + p * q * 0.5); }
      }
      if (q < 1) { const k = (n + 1) + '|' + г; след.set(k, (след.get(k) || 0) + p * (1 - q)); }
    }
    состояния = след;
  }
  return успех;
}
function гача() {
  return EF.взять('ef-gacha', { счёт: { limited: { n: 0, г: false }, standard: { n: 0 }, weapon: { n: 0, г: false } }, круток: 0, журнал: [] });
}
function гачаСохр(g) { EF.положить('ef-gacha', g); }
let СИМ = { баннер: '', n: 0, г: false, итог: [], всего: 0 };
function крутка(б) {
  const м = МОДЕЛЬ[б.тип] || МОДЕЛЬ.character;
  СИМ.n++; СИМ.всего++;
  const пул = б.пул.map(id => б.тип === 'weapon' ? EF.ствол(id) : EF.оп(id)).filter(Boolean);
  const с6 = пул.filter(x => x.редкость === 6), с5 = пул.filter(x => x.редкость === 5), с4 = пул.filter(x => x.редкость <= 4);
  const фокус = (б.фокус.length ? б.фокус : [б.фокусОруж]).filter(Boolean);
  let итог;
  if (Math.random() < шанс6(м, СИМ.n)) {
    let кто;
    if (фокус.length && б.огр && (СИМ.г || Math.random() < 0.5)) { кто = фокус[Math.floor(Math.random() * фокус.length)]; СИМ.г = false; }
    else {
      const прочие = с6.filter(x => фокус.indexOf(x.id) < 0);
      кто = (прочие.length ? прочие : с6)[Math.floor(Math.random() * (прочие.length || с6.length))].id;
      if (фокус.length && б.огр) СИМ.г = true;
    }
    итог = { id: кто, р: 6, n: СИМ.n };
    СИМ.n = 0;
  } else if ((СИМ.всего % 10 === 0 && !СИМ.итог.slice(-9).some(x => x.р >= 5)) || Math.random() < м.п5) {
    итог = { id: (с5[Math.floor(Math.random() * с5.length)] || {}).id, р: 5 };
  } else {
    итог = { id: (с4[Math.floor(Math.random() * с4.length)] || {}).id, р: 4 };
  }
  СИМ.итог.push(итог);
  return итог;
}
function фишкаКрутки(x, тип) {
  const о = тип === 'weapon' ? EF.ствол(x.id) : EF.оп(x.id);
  const src = о ? (тип === 'weapon' ? о.значок : (о.карта || о.значок)) : '';
  return '<span class="pull r' + x.р + '" title="' + эк(о ? (о.имяРу || о.имя) : '') + (x.n ? ' · на ' + x.n : '') + '">' +
    (src ? '<img src="' + эк(src) + '" alt="" loading="lazy">' : '') + '</span>';
}
EF.раздел('gacha', {
  имя: 'Крутки', буква: '✧',
  async рисовать() {
    const T = await тл();
    const g = гача();
    const Б = T.баннеры.filter(б => б.тип === 'character' || б.тип === 'weapon');
    if (!СИМ.баннер) СИМ.баннер = (Б.find(б => б.огр && б.тип === 'character') || Б[0]).id;
    const б = Б.find(x => x.id === СИМ.баннер) || Б[0];
    EF.шапка('headhunt.tracker', 'Крутки', g.круток || 0, 'круток есть');
    const счёт = (к, имя, м, гарант) => {
      const с = g.счёт[к] || { n: 0 };
      const до = м.жёсткий - с.n;
      return '<div class="box brk"><b>' + имя + '</b>' +
        '<div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px"><span style="font:800 34px/1 var(--head);color:var(--acid)">' + с.n + '</span>' +
        '<span class="hint" style="margin:0">из ' + м.жёсткий + ' · до гаранта ' + до + (с.n >= м.мягкий ? ' · <span class="warn">мягкий гарант идёт</span>' : '') + '</span></div>' +
        '<div class="bar" style="margin-bottom:10px"><i style="width:' + с.n / м.жёсткий * 100 + '%"></i></div>' +
        '<div class="fld" style="margin:0"><button class="btn sm sec" data-gc="' + к + ':1">+1</button><button class="btn sm sec" data-gc="' + к + ':10">+10</button>' +
        '<button class="btn sm gh" data-gc="' + к + ':-1">−1</button><button class="btn sm gh" data-gc="' + к + ':0">выпала 6★</button>' +
        (гарант ? '<button class="btn sm ' + (с.г ? '' : 'gh') + '" data-gg="' + к + '">' + (с.г ? 'гарант фокуса есть' : '50/50') + '</button>' : '') + '</div></div>';
    };
    const N = g.круток || 0;
    const лим = g.счёт.limited || { n: 0 };
    const p = хватитЛи(МОДЕЛЬ.character, лим.n, лим.г, N);
    const нужно = [0.5, 0.9, 0.99].map(ц => { let n = 0; while (n < 400 && хватитЛи(МОДЕЛЬ.character, лим.n, лим.г, n) < ц) n += 5; return n; });
    const шестёрки = СИМ.итог.filter(x => x.р === 6);
    $('body').innerHTML =
      '<div class="cols">' +
        счёт('limited', 'Лимитированный баннер', МОДЕЛЬ.character, true) +
        счёт('standard', 'Стандартный баннер', МОДЕЛЬ.character, false) +
        счёт('weapon', 'Оружейный баннер', МОДЕЛЬ.weapon, true) +
        '<div class="verdict brk"><b>хватит ли на фокус</b>' +
          '<div class="fld" style="margin:0 0 10px"><span>круток есть</span><input class="inp num" type="number" min="0" value="' + N + '" id="gpulls"></div>' +
          'С текущим счётчиком <span class="g">' + лим.n + '</span>' + (лим.г ? ' и гарантом' : '') + ' шанс получить фокусного на лимитке: ' +
          '<span class="g" style="font-size:18px">' + EF.проц(p) + '</span>.<br>' +
          '50 % — за <span class="g">' + нужно[0] + '</span>, 90 % — за <span class="g">' + нужно[1] + '</span>, 99 % — за <span class="g">' + нужно[2] + '</span> круток.</div>' +
      '</div>' +
      EF.блок('Симулятор', 'прикидка по общепринятым шансам') +
      '<div class="fbar" style="margin-bottom:12px"><select class="srch" id="gban">' + Б.map(x => '<option value="' + эк(x.id) + '"' + (x.id === б.id ? ' selected' : '') + '>' +
        (x.тип === 'weapon' ? 'Оружие · ' : '') + эк(x.н) + (x.огр ? ' ★' : '') + '</option>').join('') + '</select>' +
        '<button class="btn" data-gs="1">×1</button><button class="btn" data-gs="10">×10</button><button class="btn sec" data-gs="focus">до фокуса</button>' +
        '<button class="btn gh" data-gs="reset">сброс</button>' +
        '<span class="fcnt">круток ' + СИМ.всего + ' · 6★ ' + шестёрки.length + (шестёрки.length ? ' · в среднем на ' + Math.round(шестёрки.reduce((s, x) => s + x.n, 0) / шестёрки.length) : '') +
        ' · счётчик ' + СИМ.n + (СИМ.г ? ' · гарант' : '') + '</span></div>' +
      (б.фокус.length || б.фокусОруж ? '<div class="hint" style="margin:0 0 10px">Фокус: ' + (б.тип === 'weapon' ? эк((EF.ствол(б.фокусОруж) || {}).имя || '') :
        б.фокус.map(id => эк((EF.оп(id) || {}).имяРу || id)).join(', ')) + '</div>' : '') +
      '<div class="pulls">' + СИМ.итог.slice(-120).reverse().map(x => фишкаКрутки(x, б.тип)).join('') + '</div>';
    EF.подвал('Пороги гаранта — из таблиц баннеров игры (endfieldtools.dev). Базовые шансы в открытых данных не публикуются — ' +
      'в расчётах общепринятые: 0,8 % на 6★ и +5 % за крутку после 65-й. Считай это прикидкой.');
  },
});
document.addEventListener('click', e => {
  const т = e.target.closest('[data-gc],[data-gg],[data-gs]');
  if (!т) return;
  const д = т.dataset;
  const g = гача();
  if (д.gc) {
    const [к, v] = д.gc.split(':');
    const с = g.счёт[к] = g.счёт[к] || { n: 0 };
    const м = к === 'weapon' ? МОДЕЛЬ.weapon : МОДЕЛЬ.character;
    if (+v === 0) с.n = 0; else с.n = Math.max(0, Math.min(м.жёсткий, с.n + +v));
    гачаСохр(g); EF.перерисовать(); return;
  }
  if (д.gg) { const с = g.счёт[д.gg]; с.г = !с.г; гачаСохр(g); EF.перерисовать(); return; }
  if (д.gs) {
    const б = ТЛ.баннеры.find(x => x.id === СИМ.баннер);
    if (д.gs === 'reset') СИМ = { баннер: СИМ.баннер, n: 0, г: false, итог: [], всего: 0 };
    else if (д.gs === 'focus') {
      const ф = (б.фокус.length ? б.фокус : [б.фокусОруж]).filter(Boolean);
      for (let i = 0; i < 400; i++) { const x = крутка(б); if (x.р === 6 && ф.indexOf(x.id) >= 0) break; }
    } else for (let i = 0; i < +д.gs; i++) крутка(б);
    EF.перерисовать();
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'gban') { СИМ = { баннер: e.target.value, n: 0, г: false, итог: [], всего: 0 }; EF.перерисовать(); }
  if (e.target.id === 'gpulls') { const g = гача(); g.круток = Math.max(0, Math.round(+e.target.value || 0)); гачаСохр(g); EF.перерисовать(); }
});
})();

;
// Фабрика (AIC): справочник рецептов и калькулятор цепочки.
//
// Рецепты, машины и их энергопотребление — данные игры через endfieldtools.dev.
// Выбираешь предмет — видно, чем его делают, куда он идёт дальше, и сколько
// машин каждого вида нужно под заданную скорость выпуска (штук в минуту).
// Конструктор базы с сеткой и конвейерами — следующий шаг, он строится поверх
// этого же расчёта.

(function () {
'use strict';
const { $, эк, чис } = EF;
let Ф = null;
let ПО_ВЫХОДУ = null, ПО_ВХОДУ = null;
const СОСТ = { поиск: '', машина: '' };

async function данные() {
  if (Ф) return Ф;
  Ф = await EF.грузить('ef-factory.json');
  ПО_ВЫХОДУ = {}; ПО_ВХОДУ = {};
  Ф.рецепты.sort((a, b) => a.id.localeCompare(b.id));
  Ф.рецепты.forEach(r => {
    r.вых.forEach(([id]) => (ПО_ВЫХОДУ[id] = ПО_ВЫХОДУ[id] || []).push(r));
    r.вх.forEach(([id]) => (ПО_ВХОДУ[id] = ПО_ВХОДУ[id] || []).push(r));
  });
  return Ф;
}
const машина = id => (Ф.машины[id] || { н: id, эн: 0, з: '' });
// Выпуск в минуту одной машиной по рецепту.
const вМинуту = (r, id) => { const о = r.вых.find(x => x[0] === id); return о ? о[1] * 60 / Math.max(1, r.с) : 0; };

function строкаРецепта(r) {
  const м = машина(r.м);
  return '<div class="rcp"><span class="mats">' + r.вх.map(([id, n]) => EF.фишка(id, n, true)).join('') + '</span>' +
    '<span class="arr">→</span><span class="mats">' + r.вых.map(([id, n]) => EF.фишка(id, n, true)).join('') + '</span>' +
    '<span class="mc">' + (м.з ? '<img src="' + эк(м.з) + '" alt="">' : '') + '<span><b style="font:700 12px var(--head);color:var(--tx)">' + эк(м.н) + '</b><br>' +
    r.с + ' с · ' + (м.эн ? м.эн + ' эн.' : 'без энергии') + '</span></span></div>';
}

// ── калькулятор ─────────────────────────────────────────────────────────────
const выбор = {};        // предмет → id рецепта, выбранного вручную
function рецептДля(id, путь) {
  const сп = (ПО_ВЫХОДУ[id] || []).filter(r => !r.вх.some(([x]) => путь.has(x)));
  if (!сп.length) return null;
  return сп.find(r => r.id === выбор[id]) || сп[0];
}
// Схема цепочки (редизайн 28.10.2026, п. 33, вариант C): колонки слева
// направо — сырьё → шаги → итог. Колонка узла — его «высота» от сырья, так
// что каждая колонка — один шаг производства. Одинаковые предметы в колонке
// складываются.
function схема(id, скорость, путь, итог, кол) {
  const r = рецептДля(id, путь);
  const сюда = (h, узел) => { const к = кол[h] = кол[h] || {}; const б = к[id]; if (б) { б.с += узел.с; б.м += узел.м; } else к[id] = узел; };
  if (!r) {
    итог.сырьё[id] = (итог.сырьё[id] || 0) + скорость;
    сюда(0, { с: скорость, м: 0, маш: '' });
    return 0;
  }
  const машин = скорость / вМинуту(r, id);
  итог.машины[r.м] = (итог.машины[r.м] || 0) + машин;
  итог.энергия += Math.ceil(машин) * (машина(r.м).эн || 0);
  const путь2 = new Set(путь); путь2.add(id);
  const h = 1 + Math.max(...r.вх.map(([x, n]) => схема(x, скорость * n / r.вых.find(o => o[0] === id)[1], путь2, итог, кол)));
  сюда(h, { с: скорость, м: машин, маш: r.м });
  return h;
}
function узелСхемы(id, у) {
  const выборы = у.маш && (ПО_ВЫХОДУ[id] || []).length > 1
    ? '<select class="srch" data-frcp="' + эк(id) + '">' + ПО_ВЫХОДУ[id].map(x =>
      '<option value="' + эк(x.id) + '"' + (x.id === (рецептДля(id, new Set()) || {}).id ? ' selected' : '') + '>' +
      эк(x.вх.map(([i, n]) => n + '× ' + EF.пр(i).н).join(' + ') || x.id) + '</option>').join('') + '</select>' : '';
  return '<div class="fc-n">' + EF.фишка(id, null, true) + '<div><b>' + эк(EF.пр(id).н) + '</b>' +
    '<i>' + чис(у.с, 2) + '/мин' + (у.маш ? ' · ' + эк(машина(у.маш).н) + ' × ' + чис(у.м, 2) : '') + '</i>' + выборы + '</div></div>';
}
let ОТКР = null, СКОР = 10, ПАРТИЯ=100;
function открыть(id) {
  ОТКР = id;
  const п = EF.пр(id);
  const делают = ПО_ВЫХОДУ[id] || [];
  const идёт = (ПО_ВХОДУ[id] || []).slice(0, 30);
  const итог = { сырьё: {}, машины: {}, энергия: 0 };
  const кол = [];
  if (делают.length) схема(id, СКОР, new Set(), итог, кол);
  const ПОДП = i => i === 0 ? 'сырьё' : (i === кол.length - 1 ? 'итог' : 'шаг ' + i);
  // Разные рецепты одного типа машины требуют отдельных линий.
  const линии=кол.flatMap(слой=>Object.entries(слой)).filter(([,x])=>x.маш);
  const машинЦелых=линии.reduce((s,[,x])=>s+Math.ceil(x.м-1e-9),0);
  итог.энергия=линии.reduce((s,[,x])=>s+Math.ceil(x.м-1e-9)*(машина(x.маш).эн||0),0);
  const партия='<div class="ax"><label>Нужно штук <input id="fqty" type="number" min="1" value="'+ПАРТИЯ+'"></label> · около '+чис(ПАРТИЯ/СКОР,1)+' мин в установившемся режиме<div class="rowx">'+Object.entries(итог.сырьё).map(([id,q])=>'<span class="tilex">'+эк(EF.пр(id).н)+' × '+Math.ceil(q*ПАРТИЯ/СКОР-1e-9)+'</span>').join('')+'</div><small>Расход пропорционален потоку, без запаса на запуск и округления промежуточных партий.</small></div>';
  const строки = сп => '<div class="fc-rows">' + сп.map(строкаРецепта).join('') + '</div>';
  EF.открыть(
    '<div class="fc-hd">' + EF.фишка(id) + '<div><h2 class="r' + п.р + '">' + эк(п.н) + '</h2>' +
      '<i>' + (делают.length ? делают.length + ' ' + (делают.length === 1 ? 'рецепт' : 'рецептов') : 'сырьё') +
      ((ПО_ВХОДУ[id] || []).length ? ' · идёт ещё в ' + ПО_ВХОДУ[id].length : '') + '</i></div></div>' +
    (делают.length
      ? '<div class="sec full"><div class="fc-sp"><span>Скорость на выходе</span><input class="inp num" type="number" min="0.1" step="0.5" value="' + СКОР + '" id="fspeed"><span>шт/мин</span></div>' +
          партия+'<div class="fc-flow">' + кол.map((к, i) => '<div class="fc-col"><small>' + ПОДП(i) + '</small>' +
            Object.entries(к).map(([x, у]) => узелСхемы(x, у)).join('') + '</div>').join('<span class="fc-a">→</span>') + '</div>' +
          '<div class="fc-kpi"><div><b>' + машинЦелых + '</b><span>машин</span></div><div><b>' + чис(итог.энергия, 0) + '</b><span>энергии</span></div>' +
            '<div><b>' + Object.keys(итог.сырьё).length + '</b><span>вида сырья</span></div><div class="ok"><b>' + чис(СКОР, 2) + '</b><span>шт/мин на выходе</span></div></div></div>'
      : '') +
    '<div class="sec full"><h4>Чем делают</h4>' + (делают.length ? строки(делают) : '<div class="hint">Это сырьё — добывается или выращивается.</div>') + '</div>' +
    (идёт.length ? '<div class="sec full"><h4>Куда идёт дальше<em>' + (ПО_ВХОДУ[id] || []).length + ' рецептов</em></h4>' + строки(идёт) + '</div>' : ''));
}

EF.раздел('fac', {
  имя: 'Рецепты', значок: '', буква: '⚙',
  async рисовать() {
    await данные();
    const все = Object.keys(ПО_ВЫХОДУ);
    const машины = [...new Set(Ф.рецепты.map(r => r.м))];
    EF.шапка('factory.recipes', 'Рецепты AIC', Ф.рецепты.length, 'рецептов');
    $('fbar').innerHTML = '<div class="fgrp"><i>машина</i>' + машины.map(m => '<button class="fb' + (СОСТ.машина === m ? ' on' : '') + '" data-fm="' + эк(m) + '">' +
      (машина(m).з ? '<img src="' + эк(машина(m).з) + '" alt="">' : '') + эк(машина(m).н) + '</button>').join('') + '</div>' +
      '<input class="srch" id="fq" placeholder="поиск предмета" value="' + эк(СОСТ.поиск) + '">';
    const тело = () => {
      const q = СОСТ.поиск.trim().toLowerCase();
      const сп = все.filter(id => (!q || EF.пр(id).н.toLowerCase().includes(q)) &&
        (!СОСТ.машина || ПО_ВЫХОДУ[id].some(r => r.м === СОСТ.машина)))
        .sort((a, b) => EF.пр(a).н.localeCompare(EF.пр(b).н, 'ru'));
      const c = $('hdcnt'); if (c) c.textContent = сп.length;
      if (!сп.length) return '<div class="empty">ничего не нашлось</div>';
      return '<div class="wide" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">' + сп.map(id => {
        const п = EF.пр(id), r = ПО_ВЫХОДУ[id][0];
        return '<div class="it go" data-fi="' + эк(id) + '">' + EF.фишка(id, null, true) + '<span><b class="r' + п.р + ' rt">' + эк(п.н) + '</b>' +
          '<i>' + эк(машина(r.м).н) + (ПО_ВЫХОДУ[id].length > 1 ? ' · рецептов ' + ПО_ВЫХОДУ[id].length : '') + '</i></span></div>';
      }).join('') + '</div>';
    };
    EF.телоФаб = тело;
    $('body').innerHTML = тело();
    EF.подвал('Рецепты, машины и энергопотребление — данные игры (endfieldtools.dev). Время — на одну партию; скорость считается по нему.');
  },
});
document.addEventListener('click', e => {
  const т = e.target.closest('[data-fi],[data-fm]');
  if (!т || !Ф) return;
  if (т.dataset.fi) { СКОР = 10; открыть(т.dataset.fi); return; }
  if (т.dataset.fm != null) { СОСТ.машина = СОСТ.машина === т.dataset.fm ? '' : т.dataset.fm; EF.перерисовать(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'fq' && EF.телоФаб) { СОСТ.поиск = e.target.value; $('body').innerHTML = EF.телоФаб(); }
});
document.addEventListener('change', e => {
  if(e.target.id==='fqty'&&ОТКР){ПАРТИЯ=Math.max(1,Math.ceil(+e.target.value||1));открыть(ОТКР)}
  if (e.target.id === 'fspeed' && ОТКР) { СКОР = Math.max(0.1, +e.target.value || 1); открыть(ОТКР); }
  if (e.target.dataset && e.target.dataset.frcp && ОТКР) { выбор[e.target.dataset.frcp] = e.target.value; открыть(ОТКР); }
});
})();

;
// Перековка снаряжения (с 27.10.2026, Endfield v14).
//
// Данные — data/ef-forge.json, его пишет build-ef-eft.py из решателя
// endfieldtools (guides/gear-artificing-solver-data.json). Две вкладки:
//   • «Вещь» — выбрал предмет: его доп. характеристики по уровням перековки
//     +0…+3, насколько значение близко к лучшему в этом слоте, гарант
//     попыток до каждого уровня и сколько стоит одна попытка;
//   • «Под характеристику» — выбрал, что нужно (шанс крита, УРН навыка…), —
//     лучшие вещи под неё в каждом слоте и как часто она вообще встречается.
// Проценты — оценки решателя по данным игры, не скрытые шансы сервера.

(function () {
'use strict';
const { $, эк } = EF;
let КОВ = null;
async function ков() { if (!КОВ) КОВ = await EF.грузить('ef-forge.json'); return КОВ; }

const ЧАСТЬ = { Body: 'Корпус', Hand: 'Руки', EDC: 'Модуль' };
const Ф = { режим: 'вещь', вещь: '', часть: '', поиск: '', стат: '' };
const вещьБД = id => EF.БАЗА.снаряжение.find(x => x.id === id) || null;
const предм = id => (EF.БАЗА.предметы || {})[id] || { н: id, з: '' };
const знак = (id, n) => {
  const п = предм(id);
  return '<span class="calop w">' + (п.з ? '<img src="' + эк(п.з) + '" alt="">' : '') + эк(п.н) + (n != null ? ' ×' + EF.чис(n) : '') + '</span>';
};

function цена(тех, раз) {
  if (!тех) return '—';
  return тех.пр.map(([id, n]) => знак(id, n * раз)).join('') + (тех.зол ? знак(тех.зол[0], тех.зол[1] * раз) : '');
}

function картВещи(К, id) {
  const в = К.вещи[id], б = вещьБД(id);
  if (!в) return '<div class="empty">Эту вещь перековать нельзя.</div>';
  const тех = (К.техники[в.ур] || []).find(т => т.осн) || (К.техники[в.ур] || [])[0];
  const г = (в.ст[0] && в.ст[0].г) || [];
  return '<div class="box brk"><b>' + (б ? '<img src="' + эк(б.значок) + '" alt="" width="40" height="40" style="vertical-align:middle;margin-right:8px">' + эк(б.имяРу) : эк(id)) + '</b>' +
    '<div class="say">' + эк(б ? б.частьРу + ' · с ' + б.сУровня + ' ур.' : '') + ' · рецепт ' + эк(в.ур) + '</div></div>' +
    EF.блок('Доп. характеристики', 'уровни перековки') +
    '<table class="tbl"><tr><th>характеристика</th><th>+0</th><th>+1</th><th>+2</th><th>+3</th><th title="значение относительно лучшей вещи этого слота">качество</th></tr>' +
    в.ст.map(s => '<tr><td>' + (s.топ ? '<b>' + эк(s.и) + '</b> ★' : эк(s.и)) + '</td>' +
      [0, 1, 2, 3].map(i => '<td>' + эк(s.з[i] != null ? s.з[i] : '—') + '</td>').join('') +
      '<td' + (s.кач >= 90 ? ' class="hot"' : '') + '>' + (s.кач != null ? Math.round(s.кач) + '%' : '—') + '</td></tr>').join('') + '</table>' +
    '<p class="hint">★ — лучшее значение этой характеристики среди вещей слота. Качество — насколько значение близко к лучшему.</p>' +
    EF.блок('Цена перековки', 'одна попытка и гарант') +
    '<table class="tbl"><tr><th>что</th><th>попыток</th><th>материалы</th></tr>' +
      '<tr><td>одна попытка</td><td>1</td><td>' + цена(тех, 1) + '</td></tr>' +
      г.map((n, i) => '<tr><td>гарант до +' + (i + 1) + '</td><td>' + n + '</td><td>' + цена(тех, n) + '</td></tr>').join('') +
    '</table><p class="hint">Гарант — сколько попыток в худшем случае до уровня. Обычно выходит раньше.</p>';
}

function списокВещей(К) {
  const q = Ф.поиск.trim().toLowerCase();
  const все = Object.keys(К.вещи).map(вещьБД).filter(Boolean)
    .filter(б => (!Ф.часть || б.частьРу === Ф.часть) && (!q || (б.имяРу + ' ' + б.имя).toLowerCase().indexOf(q) >= 0))
    .sort((a, b) => b.ранг - a.ранг || a.имяРу.localeCompare(b.имяРу));
  return '<div style="display:flex;flex-direction:column;gap:4px;max-height:70vh;overflow:auto">' +
    // плитка (29.10.2026, слова владельца): картинка вещи первой, название ниже мелко
    все.map(б => '<button class="tmi fgt' + (б.id === Ф.вещь ? ' on' : '') + '" data-fg-item="' + эк(б.id) + '">' +
      '<img src="img/item/' + эк(б.id) + '.webp" alt="" loading="lazy" data-nf="hide">' + '<b>' + эк(б.имяРу) + '</b>' +
      '<i>' + эк(б.частьРу + ' · ' + (К.вещи[б.id].ст.map(s => s.и).filter(x => !/атрибут/.test(x)).join(', '))) + '</i></button>').join('') +
    (все.length ? '' : '<div class="empty">Ничего не нашлось.</div>') + '</div>';
}

function подСтат(К) {
  const статы = [...new Set(К.лучшие.map(r => r.и))].sort((a, b) => a.localeCompare(b));
  if (!Ф.стат) Ф.стат = статы.find(x => /крит/.test(x)) || статы[0];
  const строки = К.лучшие.filter(r => r.и === Ф.стат);
  return '<div class="seg" style="flex-wrap:wrap;margin-bottom:14px">' + статы.map(с =>
      '<button class="' + (с === Ф.стат ? 'on' : '') + '" data-fg-stat="' + эк(с) + '">' + эк(с) + '</button>').join('') + '</div>' +
    '<table class="tbl"><tr><th>слот</th><th>лучшие вещи</th><th title="доля вещей слота, у которых эта характеристика бывает">встречается</th></tr>' +
    строки.map(r => '<tr><td>' + эк(ЧАСТЬ[r.часть] || r.часть) + '</td><td>' +
      r.вещи.map(id => { const б = вещьБД(id); return '<span class="calop w" data-fg-go="' + эк(id) + '">' + (б ? '<img src="' + эк(б.значок) + '" alt="">' + эк(б.имяРу) : эк(id)) + '</span>'; }).join('') +
      '</td><td>' + (r.пул != null ? r.пул.toFixed(1) + '%' : '—') + '</td></tr>').join('') + '</table>' +
    '<p class="hint">Клик по вещи — её перековка по уровням.</p>';
}

EF.раздел('forge', {
  имя: 'Перековка', буква: '⚒',
  async рисовать() {
    const К = await ков();
    EF.шапка('gear.artificing', 'Перековка', Object.keys(К.вещи).length, 'вещей');
    $('fbar').innerHTML = '<div class="seg"><button class="' + (Ф.режим === 'вещь' ? 'on' : '') + '" data-fg-mode="вещь">Вещь</button>' +
      '<button class="' + (Ф.режим === 'стат' ? 'on' : '') + '" data-fg-mode="стат">Под характеристику</button></div>' +
      (Ф.режим === 'вещь' ? '<div class="seg">' + ['', 'Корпус', 'Руки', 'Модуль'].map(ч =>
        '<button class="' + (ч === Ф.часть ? 'on' : '') + '" data-fg-part="' + ч + '">' + (ч || 'все') + '</button>').join('') + '</div>' +
        '<input class="inp" id="fgq" placeholder="поиск вещи" value="' + эк(Ф.поиск) + '" style="max-width:220px">' : '');
    $('body').innerHTML = Ф.режим === 'стат' ? подСтат(К)
      : '<div class="fggrid">' +
        '<div id="fglist">' + списокВещей(К) + '</div><div class="fgscr" id="fgcard">' + (Ф.вещь ? картВещи(К, Ф.вещь) : '<div class="empty">Выбери вещь в списке.</div>') + '</div></div>';
    EF.подвал('Данные — решатель перековки endfieldtools.dev (собран ' + эк(К.собрано) + '), с разрешения автора. Проценты — оценки по данным игры, а не скрытые шансы.');
    // Редизайн 28.10.2026 (п. 34): вещи — плитками, выбранная — окном по
    // центру (раскладка в design.css по html.dz-win). Закрыть — клик мимо окна
    // или Esc: выбор сбрасывается, список остаётся.
    document.documentElement.classList.toggle('dz-win', Ф.режим === 'вещь' && !!Ф.вещь);
  },
});
function закрытьОкно() {
  if (!document.documentElement.classList.contains('dz-win') || document.documentElement.dataset.tab !== 'forge') return;
  Ф.вещь = '';
  EF.перейти('forge');
}
document.addEventListener('click', e => {
  if (e.target.closest('#fgcard, [data-fg-item], [data-fg-go], [data-fg-mode], [data-fg-part], [data-fg-stat], .ehead, #sheet')) return;
  закрытьОкно();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') закрытьОкно(); });

document.addEventListener('click', e => {
  const т = e.target.closest('[data-fg-mode],[data-fg-part],[data-fg-item],[data-fg-stat],[data-fg-go]');
  if (!т) return;
  const д = т.dataset;
  if (д.fgMode) Ф.режим = д.fgMode;
  if (д.fgPart != null) Ф.часть = д.fgPart;
  if (д.fgItem) Ф.вещь = д.fgItem;
  if (д.fgStat) Ф.стат = д.fgStat;
  if (д.fgGo) { Ф.режим = 'вещь'; Ф.вещь = д.fgGo; Ф.часть = ''; Ф.поиск = ''; }
  EF.перейти('forge');
  // на телефоне карточка под списком — прокрутить к ней
  if ((д.fgItem || д.fgGo) && innerWidth <= 760) setTimeout(() => { const к = $('fgcard'); if (к) к.scrollIntoView({ behavior: 'smooth' }); }, 60);
});
document.addEventListener('input', e => {
  if (e.target.id !== 'fgq') return;
  Ф.поиск = e.target.value;
  ков().then(К => { const с = $('fglist'); if (с) с.innerHTML = списокВещей(К); });
});
})();
