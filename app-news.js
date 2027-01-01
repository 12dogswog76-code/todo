// Лента новостей оболочки (app.html) и часы в шапке.
//
// Источник — открытые Telegram-каналы. Браузер сам читать t.me не может (нет
// CORS), поэтому идём через свой воркер: /api/tg?c=канал1,канал2 отдаёт по
// каждому каналу последние ~20 постов — дата, картинка, начало текста,
// ссылка. Полный текст остаётся в Telegram: в карточке превью и ссылка.
//
// Общий список каналов доступен для чтения и кэшируется в localStorage
// этого окна. Последний ответ тоже кладётся в localStorage — без сети лента
// показывает то, что было.
//
// «Новое» — посты свежее момента, когда ленту в последний раз видели:
// отметка ставится при уходе со страницы. Счётчик новых — на плитке игры.

(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const API = ['https://api.alextask.ru', 'https://alextask-push.12dogswog76.workers.dev'];
  const LS_CH = 'alextask_news_ch';
  const LS_CACHE = 'alextask_news_cache';
  const LS_SEEN = 'alextask_news_seen';
  const LS_F = 'alextask_news_filter';
  const LS_GLOB = 'alextask_news_glob';   // общий список каналов из воркера — копия на случай без сети
  // Удалить старую запись, не читая её значение.
  try { localStorage.removeItem('alextask_news_key'); } catch {}
  const ИГРЫ = { zzz: 'ZZZ', nte: 'NTE', ef: 'Endfield', x: 'Ещё' };
  const СВЕЖЕСТЬ = 15 * 60 * 1000;
  const ПОРЦИЯ = 12;

  const чит = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const пиши = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // ── часы ───────────────────────────────────────────────────────────────────
  const МЕС = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  const ДН = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
  function часы() {
    const d = new Date();
    $('clk').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    $('dt').textContent = ДН[d.getDay()] + ' · ' + d.getDate() + ' ' + МЕС[d.getMonth()];
  }
  часы(); setInterval(часы, 15000);

  // ── знак = F5 ──────────────────────────────────────────────────────────────
  // Клик по знаку: спросить у service worker свежую версию сайта (новый sw.js
  // сменит кэш, и ZZZ, NTE, Endfield откроются уже новыми), сбросить отметку
  // свежести ленты — после перезагрузки новости придут с сервера, — и
  // перезагрузить страницу, как F5.
  const знак = $('reload');
  if (знак) знак.onclick = async () => {
    if (знак.classList.contains('spin')) return;
    знак.classList.add('spin');
    try {
      const c = чит(LS_CACHE, null);
      if (c) { c.t = 0; пиши(LS_CACHE, c); }
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await Promise.race([reg.update(), new Promise(r => setTimeout(r, 2500))]);
      }
    } catch (e) {}
    location.reload();
  };

  // ── перенос из Chrome (только в окне alextask.exe) ─────────────────────────
  // Окно на WebView2 держит своё хранилище. Кнопка просит окно прочитать
  // localStorage Chrome с диска и положить сюда — отметки и коды облака.
  const wv = window.chrome && window.chrome.webview;
  if (wv) {
    const b = $('imp');
    b.hidden = false;
    b.onclick = () => {
      if (!confirm('Забрать данные сайта из Chrome? Ключи, которые есть в Chrome, заменят здешние. Дальше разделы синхронизируются через облако как обычно.')) return;
      b.disabled = true; b.textContent = 'переношу…';
      wv.postMessage('import-chrome');
    };
    // автозапуск с Windows (exe 2.1): окно само пишет ключ в реестр и отвечает
    const ав = $('auto');
    let авВкл = false;
    if (ав) {
      ав.hidden = false;
      ав.onclick = () => wv.postMessage(авВкл ? 'autostart:off' : 'autostart:on');
      wv.postMessage('autostart?');
    }
    wv.addEventListener('message', e => {
      let d; try { d = JSON.parse(e.data); } catch (x) { return; }
      if (d.autostart != null && ав) {
        авВкл = !!d.autostart;
        ав.textContent = 'Автозапуск: ' + (авВкл ? 'вкл' : 'выкл');
        ав.classList.toggle('ok', авВкл);
        return;
      }
      if (d.import == null) return;
      b.disabled = false;
      if (d.error) { b.textContent = 'не вышло: ' + d.error; return; }
      b.classList.add('ok');
      b.textContent = 'перенесено ' + d.import + ' · ' + d.profile;
      setTimeout(() => location.reload(), 1400);
    });
  }

  // ── каналы ─────────────────────────────────────────────────────────────────
  const СТАНДАРТ = { zzz: ['zenlessleak'], nte: ['MIU_VERSE'], ef: ['ArknightsEndfieldleaks'], x: [] };
  // Список каналов один на всех и лежит в воркере (/api/news/ch): любой, кто
  // открыл сайт или приложение, видит те же каналы. Пока общего списка нет
  // (воркер не обновлён или ещё не сохраняли) — свой старый из localStorage,
  // а у гостя — стандарт.
  const дополнить = к => { const н = {}; Object.keys(СТАНДАРТ).forEach(g => { н[g] = Array.isArray(к && к[g]) && к[g].length ? к[g].slice() : СТАНДАРТ[g].slice(); }); return н; };
  const глоб = чит(LS_GLOB, null);
  let каналы = дополнить(глоб && глоб.ch ? глоб.ch : чит(LS_CH, {}));
  const всеКаналы = () => Object.keys(ИГРЫ).reduce((a, g) => a.concat((каналы[g] || []).map(c => [g, c])), []);

  function настройкаОткрыть(on) {
    $('chset').classList.toggle('on', on);
    if (on) document.querySelectorAll('[data-ch]').forEach(i => {
      i.value = (каналы[i.dataset.ch] || []).map(c => '@' + c).join(', ');
    });
  }
  $('nSet').onclick = () => настройкаОткрыть(!$('chset').classList.contains('on'));
  $('chCancel').onclick = () => настройкаОткрыть(false);
  // Сверка с общим списком при каждом открытии: если владелец поменял каналы,
  // у всех остальных лента перестроится сама.
  async function общий() {
    for (const base of API) {
      try {
        const r = await fetch(base + '/api/news/ch', { cache: 'no-store', signal: AbortSignal.timeout(СРОК) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const d = await r.json();
        if (!d.ch) return;                       // общего списка ещё нет
        const н = дополнить(d.ch);
        пиши(LS_GLOB, { ch: d.ch, t: d.t });
        if (JSON.stringify(н) === JSON.stringify(каналы)) return;
        каналы = н;
        кеш = { t: 0, list: [] };
        забрать(false);
        return;
      } catch (e) {}
    }
  }

  // ── данные ─────────────────────────────────────────────────────────────────
  let кеш = чит(LS_CACHE, { t: 0, list: [] });   // list: [{g, ch, title, photo, error, posts:[]}]
  const видели = чит(LS_SEEN, {});
  let фильтр = чит(LS_F, 'all');
  let показано = ПОРЦИЯ;
  let идёт = false, повтор = false;

  // Оба адреса воркера сразу, кто первый ответил — тот и прав. Раньше шли по
  // очереди и без срока: api.alextask.ru из части сетей иногда висит минутами,
  // запрос не кончался, флаг «идёт» не снимался — и лента стояла на
  // «обновляю…», а кнопка «обновить» молча ничего не делала (27.10.2026).
  const СРОК = 12000;
  async function запрос(список, свежее) {
    const q = '/api/tg?c=' + encodeURIComponent(список.join(',')) + (свежее ? '&fresh=1' : '');
    const один = base => fetch(base + q, { cache: 'no-store', signal: AbortSignal.timeout(СРОК) }).then(async r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (!d.channels) throw new Error(d.error || 'воркер старый — нет /api/tg');
      return d.channels;
    });
    try { return await Promise.any(API.map(один)); }
    catch (e) { throw (e && e.errors && e.errors[0]) || e; }
  }

  async function забрать(свежее) {
    const пары = всеКаналы();
    if (!пары.length && !['fav','later'].includes(режим.value)) { кеш = { t: 0, list: [] }; нарисовать(); return; }
    // Пока идёт прошлый запрос, новый не запускаем, но запоминаем: список
    // каналов мог смениться (пришёл общий из воркера) — догоним после.
    if (идёт) { повтор = true; return; }
    идёт = true;
    $('nst').textContent = 'обновляю…';
    try {
      // по 8 каналов за запрос — столько воркер берёт за раз
      const имена = [...new Set(пары.map(p => p[1]))];
      const ответы = [];
      // Две порции одновременно. Порядок каналов восстанавливаем по имени.
      for (let i = 0; i < имена.length; i += 16) {
        const batch=[запрос(имена.slice(i,i+8),свежее)];
        if(i+8<имена.length)batch.push(запрос(имена.slice(i+8,i+16),свежее));
        for(const rows of await Promise.all(batch))ответы.push(...rows);
      }
      const поИмени = {};
      ответы.forEach(o => { поИмени[String(o.ch).toLowerCase()] = o; });
      кеш = { t: Date.now(), list: пары.map(([g, c]) => ({ g, ...(поИмени[c.toLowerCase()] || { ch: c, error: 'нет ответа', posts: [] }) })) };
      пиши(LS_CACHE, кеш);
    } catch (e) {
      $('nst').textContent = 'не обновилось: ' + (e && e.message || e) + (кеш.t ? ' · показано сохранённое' : '');
      идёт = false; нарисовать(true);
      if (повтор) { повтор = false; забрать(свежее); }
      return;
    }
    идёт = false;
    нарисовать();
    if (повтор) { повтор = false; забрать(свежее); }
  }

  // ── вывод ──────────────────────────────────────────────────────────────────
  function когда(iso) {
    const t = Date.parse(iso); if (!t) return '';
    const мин = Math.round((Date.now() - t) / 60000);
    if (мин < 1) return 'только что';
    if (мин < 60) return мин + ' мин назад';
    if (мин < 24 * 60) return Math.round(мин / 60) + ' ч назад';
    const d = new Date(t), сег = new Date(); сег.setHours(0, 0, 0, 0);
    if (t >= сег - 864e5) return 'вчера';
    return d.getDate() + ' ' + МЕС[d.getMonth()].slice(0, 3) + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  }
  const эл = (тег, кл, текст) => { const e = document.createElement(тег); if (кл) e.className = кл; if (текст != null) e.textContent = текст; return e; };
  const https = u => /^https:\/\//.test(u || '') ? u : '';

  function все() {
    const out = [];
    кеш.list.forEach(k => (k.posts || []).forEach(p => out.push({ ...p, g: k.g, chTitle: k.title || k.ch, chPhoto: k.photo })));
    // один пост мог прийти из двух каналов-репостов — дубли по ссылке убираем
    const был = new Set();
    return out.filter(p => !был.has(p.url) && был.add(p.url))
      .sort((a, b) => (Date.parse(b.t) || 0) - (Date.parse(a.t) || 0));
  }

  function playPost(url) {
    const dlg = эл('dialog');
    dlg.id = 'tgPlayer';
    const bar = эл('header'), link = эл('a', '', 'Открыть в Telegram ↗'), close = эл('button', '', 'Закрыть ×');
    link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    close.onclick = () => dlg.close();
    bar.append(link, close);
    const frame = эл('iframe');
    frame.title = 'Публикация Telegram';
    frame.allow = 'fullscreen; picture-in-picture';
    frame.src = url + '?embed=1&mode=tme&dark=1';
    dlg.append(bar, frame); document.body.appendChild(dlg);
    const resizePost = e => {
      if (e.source !== frame.contentWindow || e.origin !== 'https://t.me') return;
      let data = e.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch { return; }
      }
      if (data?.event !== 'resize' || !Number.isFinite(data.height) || data.height <= 0) return;
      frame.style.setProperty('--post-height', Math.ceil(data.height) + 'px');
    };
    window.addEventListener('message', resizePost);
    dlg.onclose = () => {
      window.removeEventListener('message', resizePost);
      dlg.remove();
    };
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    dlg.showModal();
  }
  function media(img, src, fail) {
    // Прокси проверяет Referer. При сбое одного домена пробуем второй.
    const u = new URL(src);
    const alt = API.find(base => base !== u.origin);
    // Превью роликов часто без расширения. Старый прокси принимает только .jpg/.png.
    const raw = API.includes(u.origin) && u.pathname === '/api/tgimg' && u.searchParams.get('u');
    if (raw && /^https:\/\/cdn\d*\.telesco\.pe\/file\/[a-zA-Z0-9_-]+$/.test(raw)) {
      img.referrerPolicy = 'no-referrer';
      img.onerror = fail;
      img.src = raw;
      return;
    }
    img.referrerPolicy = 'origin';
    img.onerror = () => {
      if (u.pathname === '/api/tgimg' && API.includes(u.origin) && alt && !img.dataset.retry) {
        img.dataset.retry = '1'; img.src = alt + u.pathname + u.search;
      } else fail();
    };
    img.src = u.href;
  }
  const подборки=чит('ax-news', {fav:{},later:{}}), открыл=new Set();
  const bar=эл('div','ax');
  $('news').before(bar);
  bar.innerHTML='<div class="rowx"><input class="fillx" type="search" placeholder="Поиск по тексту и каналам"><select aria-label="Формат"><option value="">Все форматы</option><option value="video">Видео</option><option value="photo">Фото</option><option value="text">Текст</option></select><select aria-label="Подборка"><option value="">Лента</option><option value="fav">Избранное</option><option value="later">На потом</option><option value="match">По подписке</option></select><label><input type="checkbox"> Скрыть спойлеры</label></div><details><summary>Подписка по словам и краткая сводка</summary><input style="width:100%" placeholder="Имена агентов, события, промокоды через запятую"><ol></ol></details>';
  const [поиск,скрыть,слова]=bar.querySelectorAll('input'),[формат,режим]=bar.querySelectorAll('select');
  слова.value=подборки.words||'';скрыть.checked=!!подборки.hide;
  bar.oninput=()=>{подборки.words=слова.value;подборки.hide=скрыть.checked;пиши('ax-news',подборки);показано=ПОРЦИЯ;нарисовать()};
  const темы=()=>слова.value.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
  const подходит=p=>темы().some(x=>(p.text||'').toLowerCase().includes(x));
  function выбрать(list) {
    const s=режим.value, seen=new Set(),words=поиск.value.toLowerCase().trim();
    if(!s){
      const later=Object.values(подборки.later).reverse();
      const fresh=new Map(list.map(p=>[p.url,p]));
      list=later.map(p=>fresh.get(p.url)||p).concat(list.filter(p=>!подборки.later[p.url]))
    }
    const out=(подборки[s]&&['fav','later'].includes(s)?Object.values(подборки[s]).reverse():list).filter(p=>{
      if(фильтр!=='all'&&p.g!==фильтр||s==='match'&&!подходит(p))return false;
      if(формат.value&&формат.value!==(p.video?'video':p.img?'photo':'text'))return false;
      const t=String(p.text||'').toLowerCase();
      if(!(t+' '+String(p.chTitle||'').toLowerCase()).includes(words))return false;
      const k=p.g+t.replace(/https?:\/\/\S+|\s+/g,'');
      if(!s&&k.length>64&&!подборки.later[p.url]){if(seen.has(k))return false;seen.add(k)}
      return true
    });
    bar.querySelector('ol').replaceChildren(...out.filter(p=>!скрыть.checked||!/спойлер|spoiler/i.test(p.text)).slice(0,5).map(p=>эл('li','',p.chTitle+' · '+String(p.text||'Медиа').split('\n')[0].slice(0,115))));
    return out;
  }
  function карточка(p) {
    const a = эл('a', 'nc');
    a.href = https(p.url) || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.dataset.g = p.g;
    const canPlay = /^https:\/\/t\.me\/[A-Za-z0-9_]+\/\d+$/.test(p.url);
    if (canPlay) a.onclick = e => {
      e.preventDefault();
      if (!a.classList.contains('spoilx') && !e.target.closest('button')) playPost(p.url);
    };
    const новый = Date.parse(p.t) > (видели[p.g] || 0) && (видели[p.g] || 0) > 0;
    if (новый) a.appendChild(эл('span', 'nw', 'NEW'));
    if (p.video || https(p.img)) {
      const im = эл('div', 'im');
      im.dataset.game = ИГРЫ[p.g] || 'Telegram';
      const fallback = () => p.video ? im.classList.add('fallback') : im.remove();
      a.appendChild(im);
      if (p.video) {
        fallback();
        im.appendChild(эл('span', 'play', canPlay ? 'Смотреть видео' : 'В Telegram'));
      }
      if (https(p.img)) {
        const cover = эл('img','cover'); cover.alt = ''; cover.loading = 'lazy';
        cover.onload = () => im.classList.remove('fallback');
        im.prepend(cover);
        media(cover, p.img, () => { cover.remove(); fallback(); });
      } else fallback();
    }
    const bd = эл('div', 'bd');
    const who = эл('div', 'who');
    const av = эл('span', 'av', (p.chTitle || '?').slice(0,1).toUpperCase());
    who.appendChild(av);
    if (https(p.chPhoto)) {
      const i = эл('img'); i.alt = '';
      i.onload = () => av.replaceChildren(i);
      media(i, p.chPhoto, () => i.remove());
    }
    who.appendChild(эл('span', 'gm', ИГРЫ[p.g] || p.g));

    who.appendChild(эл('span', '', p.chTitle));
    who.appendChild(эл('u', '', когда(p.t)));
    bd.appendChild(who);
    // первая строка поста обычно заголовок — её жирным, остальное превью
    const строки = String(p.text || '').split('\n');
    const заг = (строки.shift() || '').trim();
    if (заг) bd.appendChild(эл('div', 'h', заг.length > 140 ? заг.slice(0, 140) + '…' : заг));
    const тело = строки.join('\n').trim();
    if (тело) bd.appendChild(эл('div', 't', тело));

    bd.appendChild(эл('div', 'ft', canPlay ? 'Открыть пост →' : 'Открыть в Telegram →'));
    if(подборки.later[p.url]){
      bd.prepend(эл('strong','','Отложено · до просмотра'));
      a.addEventListener('click',ev=>{
        if(ev.target.closest('button')||a.classList.contains('spoilx'))return;
        delete подборки.later[p.url];пиши('ax-news',подборки);
        setTimeout(()=>нарисовать(),0)
      })
    }
    if(подходит(p))bd.append(эл('strong','','По подписке'));
    const control=(name,action)=>{const b=эл('button','axbtn',name);b.type='button';b.onclick=v=>{v.preventDefault();v.stopPropagation();action();нарисовать()};bd.append(b)};
    for(const [k,n] of [['fav','Избранное'],['later','На потом']])control(k==='later'&&подборки[k][p.url]?'Просмотрено':(подборки[k][p.url]?'✓ ':'+ ')+n,()=>{
      const bag=подборки[k];if(bag[p.url])delete bag[p.url];else bag[p.url]=p;
      пиши('ax-news',подборки)
    });
    if(скрыть.checked&&/спойлер|spoiler/i.test(p.text)&&!открыл.has(p.url)){
      a.classList.add('spoilx');control('Показать спойлер',()=>открыл.add(p.url))
    }
    a.appendChild(bd);
    return a;
  }

  function нарисовать(оставитьСтатус) {
    document.querySelectorAll('.chip[data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === фильтр));
    const box = $('news'); box.textContent = '';
    const пары = всеКаналы();
    // счётчики новых на плитках игр
    const список = все();
    let всегоНовых = 0;
    Object.keys(ИГРЫ).forEach(g => {
      const n = (видели[g] || 0) ? список.filter(p => p.g === g && Date.parse(p.t) > видели[g]).length : 0;
      всегоНовых += n;
      const b = document.querySelector('[data-new="' + g + '"]');
      if (b) { b.classList.toggle('on', n > 0); b.lastChild.textContent = n + ' ' + (n === 1 ? 'новость' : n < 5 ? 'новости' : 'новостей'); }
    });
    // окно alextask.exe рисует это число на значке в панели задач
    if (wv) try { wv.postMessage('{"news":' + всегоНовых + '}'); } catch (e) {}
    if (!пары.length && !['fav','later'].includes(режим.value)) {
      const e = эл('div', 'empty');
      e.textContent = 'Каналы пока не заданы.';
      box.appendChild(e); $('nMore').hidden = true;
      if (!оставитьСтатус) $('nst').textContent = '';
      return;
    }
    const видно = выбрать(список);
    видно.slice(0, показано).forEach(p => box.appendChild(карточка(p)));
    $('nMore').hidden = видно.length <= показано;
    if (!видно.length) {
      const e = эл('div', 'empty');
      e.textContent = список.length ? 'Нет совпадений. Проверь фильтры.' : кеш.t ? 'Постов нет — проверь имена каналов (кнопка «Каналы»).' : 'Загружаю…';
      box.appendChild(e);
    }
    if (!оставитьСтатус) {
      const ош = кеш.list.filter(k => k.error).map(k => '@' + k.ch + ': ' + k.error);
      $('nst').textContent = (кеш.t ? 'обновлено ' + когда(new Date(кеш.t).toISOString()) : '') +
        (ош.length ? ' · ' + ош.join('; ') : '');
    }
  }

  document.querySelectorAll('.chip[data-f]').forEach(b => b.onclick = () => {
    фильтр = b.dataset.f; пиши(LS_F, фильтр); показано = ПОРЦИЯ; нарисовать();
  });
  $('nMore').onclick = () => { показано += ПОРЦИЯ; нарисовать(); };
  $('nRefresh').onclick = () => забрать(true);

  // Отметка «видели»: при уходе со страницы. Первый заход ставит её сразу,
  // иначе вся лента разом оказалась бы «новой».
  function отметить() {
    const список = все();
    Object.keys(ИГРЫ).forEach(g => {
      const max = Math.max(0, ...список.filter(p => p.g === g).map(p => Date.parse(p.t) || 0));
      if (max) видели[g] = Math.max(видели[g] || 0, max);
    });
    пиши(LS_SEEN, видели);
  }
  addEventListener('pagehide', отметить);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') отметить(); });

  нарисовать();
  общий();
  if (всеКаналы().length && Date.now() - (кеш.t || 0) > СВЕЖЕСТЬ) забрать(false).then(() => {
    if (!Object.keys(видели).length) отметить();
  });
  // окно висит открытым — подтягиваем раз в 15 минут; вернулся в свёрнутое
  // окно или вкладку, а лента старше 15 минут — подтягиваем сразу
  // в окне exe — и спрятанным в трей: счётчик на значке должен жить
  setInterval(() => { if ((document.visibilityState === 'visible' || wv) && navigator.onLine) забрать(false); }, СВЕЖЕСТЬ);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.onLine && Date.now() - (кеш.t || 0) > СВЕЖЕСТЬ) забрать(false);
  });
})();

// Журнал оболочки. Новые записи добавляются сверху, версии отдельно для каждой платформы.
;(()=>{
 const root=document.querySelector('#root'),header=root?.querySelector('.hd')
 if(!header||document.getElementById('axRelease'))return
 const releases=[
  ['site','136','Обновления и история версий',['На главной видно, сколько места займёт загрузка. Можно посмотреть изменения и обновиться позже.','В настройках «Сегодня» появилась история версий.']],
  ['site','135','Помощник для пяти игр',['Выбери персонажа или назови его в вопросе. Помощник подскажет экипировку и отряды из гайда.','В NTE можно сравнить свои характеристики с рекомендациями.']],
  ['site','134','Silver Palace',['Для трёх событий добавлены иллюстрации и награды.']],
  ['windows','2.7.2','Обновления на главной',['Перед установкой видно размер обновления и список изменений. Во время загрузки отображается прогресс.']],
  ['windows','2.7.1','Silver Palace без интернета',['Все пять игр доступны сразу после установки. В Silver Palace можно открыть персонажей и сборки даже без сети.']],
  ['windows','2.7.0','Первый запуск без сети',['Страницы четырёх игр и изображения входят в установщик.']],
  ['windows','2.6.10','Загрузка по частям',['Приложение может получать крупные обновления прямо из окна AlexTask.']],
  ['android','1.2.0','Пять игр без сети',['В приложение встроены справочники и изображения пяти игр, включая Silver Palace. Онлайн-карты и новые данные требуют интернета.']]
 ]
 const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el}
 const button=(label,action)=>{const el=node('button',label);el.type='button';el.onclick=action;return el}
 const read=k=>{try{return localStorage.getItem('ax-release-'+k)}catch{return null}}
 const save=(k,v)=>{try{localStorage.setItem('ax-release-'+k,v)}catch{}}
 function cmp(a,b){
  const aa=a.split('.'),bb=b.split('.')
  for(let i=0;i<Math.max(aa.length,bb.length);i++){const d=Number(aa[i]||0)-Number(bb[i]||0);if(d)return d}
  return 0
 }
 const valid=v=>typeof v==='string'&&/^\d{1,5}(\.\d{1,5}){2,3}$/.test(v)
 const site=releases.find(r=>r[0]==='site')[1]
 const names={site:'Сайт',windows:'Windows',android:'Android'}
 const notice=node('section');notice.id='axRelease';notice.hidden=true
 const heading=node('strong'),info=node('div'),detail=node('div'),bar=node('progress'),actions=node('div',null,'axActions')
 info.append(heading,detail,bar);bar.max=100;bar.hidden=true;bar.setAttribute('aria-label','Загрузка обновления')
 detail.setAttribute('role','status')
 notice.append(info,actions);header.after(notice)
 const dialog=node('dialog');dialog.id='axChanges';dialog.setAttribute('aria-labelledby','axChangeTitle')
 const title=node('h2');title.id='axChangeTitle'
 const list=node('div',null,'axVersions'),foot=node('div',null,'axActions')
 dialog.append(title,list,foot);document.body.append(dialog)
 let platform,current,offer,busy=false,seenSite=read('site')
 const history=()=>show('История версий',releases.filter(([p,v])=>p==='site'||(p===platform&&cmp(v,current)<=0)))
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-ax-history]'))history()})
 function show(label,rows,canInstall=false){
  title.textContent=label;list.replaceChildren();foot.replaceChildren()
  for(const [p,v,caption,notes] of rows){
   const section=node('section')
   section.append(node('small',names[p]+' · '+v),node('h3',caption))
   const ul=node('ul')
   for(const note of notes)ul.append(node('li',note))
   section.append(ul);list.append(section)
  }
  if(canInstall&&!busy)foot.append(button('Обновить',()=>{dialog.close();install()}))
  foot.append(button('Закрыть',()=>dialog.close()))
  if(!dialog.open)dialog.showModal()
  list.scrollTop=0
 }
 const between=(p,a,b)=>releases.filter(([k,v])=>k===p&&cmp(v,a)>0&&cmp(v,b)<=0)
 function notes(p,a,b,extra){
  const rows=between(p,a,b)
  if(!rows.some(r=>cmp(r[1],b)===0))rows.unshift([p,b,'Обновление AlexTask',[extra||'Описание этой версии пока недоступно.']])
  return rows
 }
 function paint(){
  notice.hidden=false;actions.replaceChildren();bar.hidden=true
  if(!offer){
   if(seenSite===site){notice.hidden=true;return}
   heading.textContent='Что нового в AlexTask';detail.textContent=releases[0][2]
   actions.append(button('Посмотреть',()=>{show('Изменения на сайте',between('site',seenSite||'0',site));save('site',site);seenSite=site;paint()}))
   return
  }
  const {version,size,notes:extra}=offer
  heading.textContent='Доступно обновление AlexTask '+version
  detail.textContent=names[platform]+' · '+(size/1048576).toLocaleString('ru-RU',{maximumFractionDigits:1})+' МБ'
  actions.append(button('Обновить',install),button('Что нового?',()=>show('Что нового?',notes(platform,current,version,extra),true)))
 }
 function progress(n,text){
  bar.hidden=false
  if(Number.isFinite(n))bar.value=Math.min(100,Math.max(0,n));else bar.removeAttribute('value')
  detail.textContent=text||'Загружено '+Math.round(bar.value)+'%'
 }
 function finish(text){busy=false;paint();if(text)detail.textContent=text}
 async function install(){
  if(!offer||busy)return
  busy=true;actions.firstChild.disabled=true;progress(0,'Подготовка загрузки…')
  save(platform+'-pending',JSON.stringify({from:current,to:offer.version,notes:offer.notes}))
  try{
   if(platform==='windows'){window.chrome.webview.postMessage('ax-update-install:'+offer.version);return}
   await offer.install(progress);finish('Открой APK в загрузках и подтверди установку.')
  }catch{finish('Не удалось скачать обновление. Проверь подключение и повтори попытку.')}
 }
 window.axClientVersion=(p,v)=>{
  if(!['windows','android'].includes(p)||!valid(v))return
  const last=read(p)
  platform=p;current=v
  if(valid(last)&&cmp(v,last)>0){
   let pending
   try{pending=JSON.parse(read(p+'-pending'))}catch{}
   show('Установлена версия '+v,notes(p,last,v,pending?.to===v?pending.notes:null))
  }
  save(p,v)
 }
 window.axClientUpdate=d=>{
  if(!d||!valid(d.version)||!valid(d.current)||cmp(d.version,d.current)<=0||!Number.isSafeInteger(d.size)||d.size<=0||!['android','windows'].includes(d.platform))return
  window.axClientVersion(d.platform,d.current);offer=d;paint()
 }
 paint()
 const bridge=window.chrome?.webview
 if(bridge){
  bridge.addEventListener('message',e=>{
   const d=e.data
   if(d?.type!=='ax-update'||d.platform!=='windows'||!valid(d.current))return
   window.axClientVersion('windows',d.current)
   if(d.state==='available'){busy=false;window.axClientUpdate(d)}
   if(d.state==='current'){offer=null;busy=false;paint()}
   if(d.state==='error'&&offer)finish('Обновление прервано. Можно повторить попытку.')
   if(['downloading','installing'].includes(d.state)){
    if(!offer)window.axClientUpdate(d)
    if(!offer)return
    busy=true;actions.firstChild.disabled=true;progress(d.progress,d.state==='installing'?'Запуск установщика…':'Загрузка · '+d.progress+'%')
   }
  })
  const check=()=>{if(!busy)bridge.postMessage('ax-update?')}
  check();window.addEventListener('pageshow',e=>{if(e.persisted)check()})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
 }
})()
