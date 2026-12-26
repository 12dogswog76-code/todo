// деньги — весь код страницы.
//
// Вынесен из money.html отдельным файлом: пока скрипт лежал внутри страницы,
// политике безопасности приходилось разрешать инлайн-скрипты, а это
// ровно та лазейка, через которую работает подстановка чужого кода.
// Загружается с defer — к моменту выполнения разметка уже разобрана.

const LSM = alexLocal.key('alexey_money_v1');
const JB = 'https://api.jsonbin.io/v3/b';
// npoint.io — основное хранилище. В отличие от jsonbin не требует ключа и
// открывается там, где jsonbin закрыт. Старые подключения через jsonbin
// продолжают работать: какое хранилище выбрано, видно по полю sync.np.
const NP = 'https://api.npoint.io';
const PUSH_API = 'https://alextask-push.12dogswog76.workers.dev';
const VAPID_PUB = 'BNrmwMyHC1OFDhFuQZtwHAzbjdeqCzgs4kyy-gGRGpgHPTAMjvPRyGRyKgiryVJAykh2q10MwHMzSadX-2Rx150';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Math.round(n).toLocaleString('ru-RU');
const $ = id => document.getElementById(id);

const DEFAULT_GROUPS = ['Подписки','Кредиты/рассрочки','Долги','Быт/связь','Налоги','Накопления','Прочее'];
const PALETTE = ['#b197fc','#ff8f8f','#ffa94d','#66d9e8','#ffd95e','#8fd6a8','#a3a8b8','#ff8fce','#7fb8ff','#e8eaf0'];
function gcolor(g) {
  if (data.groupColors && data.groupColors[g]) return data.groupColors[g];
  const i = data.groups.indexOf(g);
  return PALETTE[(i === -1 ? 6 : i) % PALETTE.length];
}

let data = { v: 2, periods: [], templates: [], goals: [], groups: DEFAULT_GROUPS.slice(), mod: 0 };
try { const d = JSON.parse(localStorage.getItem(LSM)); if (d && d.periods) data = d; } catch (e) {}
if (!Array.isArray(data.groups) || !data.groups.length) data.groups = DEFAULT_GROUPS.slice();
if (!Array.isArray(data.goals)) data.goals = [];
if (!Array.isArray(data.templates)) data.templates = [];
if (!data.groupColors || typeof data.groupColors !== 'object') data.groupColors = {};
// миграция: если нигде нет поля paid — считаем все прошлые периоды оплаченными
function migratePaid(d) {
  const noPaid = d.periods.every(p => p.items.every(i => i.paid === undefined));
  if (noPaid && d.periods.length) {
    d.periods.forEach((p, idx) => { if (idx < d.periods.length - 1) p.items.forEach(i => { i.paid = true; }); });
  }
}
migratePaid(data);
const M_STEMS = [['январ',0],['феврал',1],['март',2],['апрел',3],['мая',4],['май',4],['июн',5],['июл',6],['август',7],['сентябр',8],['октябр',9],['ноябр',10],['декабр',11]];
function firstMonth(title) {
  const t = (title || '').toLowerCase();
  let best = null, pos = 1e9;
  M_STEMS.forEach(pair => { const i = t.indexOf(pair[0]); if (i >= 0 && i < pos) { pos = i; best = pair[1]; } });
  return best;
}
function migrateYears(d) {
  if (!d.periods.length || d.periods.every(p => p.year)) return;
  let year = 2025, lastM = null;
  d.periods.forEach(p => {
    let m = null, yExp = null;
    const dm = (p.title || '').match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (dm) { m = parseInt(dm[2], 10) - 1; yExp = parseInt(dm[3], 10); }
    else m = firstMonth(p.title);
    if (yExp) year = yExp;
    else if (m != null && lastM != null && (lastM - m) > 6) year++; // декабрь -> январь
    if (m != null) lastM = m;
    if (!p.year) p.year = year;
  });
}
migrateYears(data);
let openYears = new Set();
{ const ys = data.periods.map(p => p.year).filter(Boolean); if (ys.length) openYears.add(Math.max(...ys)); else openYears.add(new Date().getFullYear()); }
const openIds = new Set();
let editMode = localStorage.getItem(LSM + '_edit') === '1';
let theme = localStorage.getItem(LSM + '_theme') || 'dark';

let sync = null;
try { sync = JSON.parse(localStorage.getItem(LSM + '_sync')); } catch (e) {}
let pushT = null;
function setDot(c, t) { const d = $('cloudDot'); d.className = c || ''; d.title = t || 'облако не подключено'; }
function save() {
  data.mod = Date.now();
  localStorage.setItem(LSM, JSON.stringify(data));
  if (sync) { clearTimeout(pushT); pushT = setTimeout(cloudPull, 1000); }
  scheduleRem();
}
// адрес, заголовки и метод — своё для каждого хранилища
function cloudUrl(forWrite) { return syncStorage.endpoint(sync,forWrite); }
function cloudHead() {
  return (sync && sync.np) ? { 'Content-Type': 'application/json' }
                           : { 'Content-Type': 'application/json', 'X-Master-Key': sync.k };
}
// таймаут: синхронизация идёт при открытии страницы, и зависший запрос
// иначе держит её целиком
function abortIn(ms) { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; }

async function cloudPush() {
  if (!alexLocal.current() || !sync || !syncStorage.current(LSM+'_sync',sync)) return;
  setDot('syncing', 'отправка…');
  try {
    const r = await fetch(cloudUrl(true), { ...syncStorage.options, method: sync.np ? 'POST' : 'PUT',
      headers: cloudHead(), body: JSON.stringify(data), signal: abortIn(12000) });
    if (!r.ok) throw new Error(r.status);
    setDot('ok', 'синхронизировано ' + new Date().toTimeString().slice(0, 5));
  } catch (e) { setDot('err', 'ошибка отправки (' + (e.name === 'AbortError' ? 'нет ответа' : e.message) + ')'); }
}
// Сначала читаем актуальную запись. Соседние окна выполняют полный цикл по очереди.
let syncQueue=Promise.resolve();
function cloudPull(force=false){
  const cfg=sync;
  const job=()=>cfg&&cfg===sync?syncRound(cfg,force):undefined;
  const run=()=>navigator.locks?navigator.locks.request('ax-periods',job):job();
  syncQueue=syncQueue.then(run,run);
  return syncQueue;
}
window.addEventListener('online',()=>{if(sync)cloudPull()});
async function syncRound(cfg,force){
  setDot('syncing', 'загрузка…');
  try {
    if(!syncStorage.current(LSM+'_sync',cfg))throw Error('Облако изменено в другой вкладке. Обнови страницу.');
    const rec = await syncStorage.read(cfg,'periods');
    if(!alexLocal.current() || cfg!==sync || !syncStorage.current(LSM+'_sync',cfg))return;
    const adopt=rec.periods&&(force?rec.periods.length>0:(rec.mod||0)>(data.mod||0));
    if (adopt) {
      localStorage.setItem(LSM+'_before_sync',JSON.stringify(data));
      data = rec; migratePaid(data); migrateYears(data); localStorage.setItem(LSM, JSON.stringify(data)); renderAll();
    } else if (rec && (rec.mod || 0) < (data.mod || 0)) { clearTimeout(pushT); return cloudPush(); }
    setDot('ok', 'синхронизировано ' + new Date().toTimeString().slice(0, 5));
  } catch (e) { setDot('err', 'ошибка загрузки (' + e.message + ')'); }
}

function planSum(p) { return p.items.reduce((s, i) => s + (i.amount || 0), 0); }
function paidSum(p) { return p.items.reduce((s, i) => s + (i.paid ? (i.amount || 0) : 0), 0); }
function unpaidSum(p) { return planSum(p) - paidSum(p); }
function curPeriod() { const arr = data.periods.filter(p => !p.plan); return arr.length ? arr[arr.length - 1] : null; }
function uid(pre) { return pre + Date.now() + Math.floor(Math.random() * 999); }

/* авто-название нового периода: 1–15 или 15–30 текущего месяца */
const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function autoPeriodTitle() {
  const d = new Date();
  const m = MONTHS[d.getMonth()];
  return d.getDate() < 15 ? ('1–15 ' + m) : ('15–30 ' + m);
}
function nextPeriodTitle() {
  const d = new Date();
  if (d.getDate() < 15) return '15–30 ' + MONTHS[d.getMonth()];
  return '1–15 ' + MONTHS[(d.getMonth() + 1) % 12];
}
function nextPeriodYear() { const d = new Date(); return (d.getDate() >= 15 && d.getMonth() === 11) ? d.getFullYear() + 1 : d.getFullYear(); }
function updateNewBtn() {
  const curT = autoPeriodTitle(), nextT = nextPeriodTitle();
  const curY = new Date().getFullYear(), nextY = nextPeriodYear();
  const hasCur = data.periods.some(p => !p.plan && p.title === curT && (p.year || curY) === curY);
  const hasNext = data.periods.some(p => p.title === nextT && (p.year || curY) === nextY);
  $('newPeriod').disabled = hasCur;
  $('newPeriod').textContent = hasCur ? '✓ Текущий период «' + curT + '» уже создан' : '➕ Новый период «' + curT + '» (заполнится постоянными)';
  $('planBtn').disabled = hasNext;
  $('planBtn').textContent = hasNext ? '✓ Будущий «' + nextT + '» уже запланирован' : '📝 Запланировать будущий «' + nextT + '» — прикинуть траты заранее';
}

/* выбор группы: select со всеми группами + «➕ новая…» */
function makeGroupSel(value, onChange) {
  const sel = document.createElement('select'); sel.className = 'gsel';
  const fill = () => {
    sel.innerHTML = data.groups.map(g => '<option' + (g === value ? ' selected' : '') + '>' + esc(g) + '</option>').join('') + '<option value="__new">➕ новая…</option>';
  };
  fill();
  sel.onchange = () => {
    if (sel.value === '__new') {
      const inp = document.createElement('input'); inp.className = 'mini'; inp.style.width = '110px'; inp.placeholder = 'новая группа';
      sel.replaceWith(inp); inp.focus();
      const done = () => {
        const n = inp.value.trim();
        if (n && !data.groups.includes(n)) { data.groups.push(n); save(); }
        const v = n || value;
        inp.replaceWith(sel); value = v; fill(); sel.value = v;
        if (n) onChange(v);
      };
      inp.onkeydown = e => { if (e.key === 'Enter') done(); if (e.key === 'Escape') { inp.value = ''; done(); } };
      inp.onblur = done;
      return;
    }
    value = sel.value; onChange(sel.value);
  };
  return sel;
}

function fillNames() {
  const set = new Set();
  data.templates.forEach(t => set.add(t.name));
  data.periods.forEach(p => p.items.forEach(i => set.add(i.name)));
  $('names').innerHTML = [...set].map(n => '<option value="' + esc(n) + '">').join('');
}
function guessGroup(name) {
  const t = data.templates.find(x => x.name.toLowerCase() === name.toLowerCase());
  if (t && t.group) return t.group;
  const seen = {};
  data.periods.forEach(p => p.items.forEach(i => { if (i.name.toLowerCase() === name.toLowerCase() && i.group) seen[i.group] = (seen[i.group] || 0) + 1; }));
  let best = null, bc = 0;
  Object.keys(seen).forEach(g => { if (seen[g] > bc) { bc = seen[g]; best = g; } });
  return best || 'Прочее';
}

/* двухшаговая кнопка удаления (без всплывающих окон) */
function twoStepDel(btn, label, fn) {
  btn.onclick = e => {
    e.stopPropagation();
    if (!btn.dataset.c) {
      btn.dataset.c = '1'; btn.textContent = 'точно?'; btn.classList.add('confirm');
      setTimeout(() => { if (btn.isConnected) { delete btn.dataset.c; btn.textContent = label; btn.classList.remove('confirm'); } }, 3000);
      return;
    }
    fn(e);
  };
}

function groupChips(p) {
  const by = {};
  p.items.forEach(i => { by[i.group || 'Прочее'] = (by[i.group || 'Прочее'] || 0) + (i.amount || 0); });
  return Object.keys(by).sort((a, b) => by[b] - by[a]).map(g =>
    '<span class="gchip"><span class="gdot" style="background:' + gcolor(g) + '"></span>' + esc(g) + ': ' + fmt(by[g]) + ' ₽</span>').join('');
}

function renderSummary() {
  const p = curPeriod();
  const box = $('summary');
  if (!p) { box.innerHTML = '<div class="hint" style="margin:0">Пока нет периодов. Нажми «➕ Новый период» или импортируй данные (внизу «↕ Импорт»).</div>'; $('topline').textContent = ''; return; }
  const paid = paidSum(p), plan = planSum(p), left = plan - paid, rest = (p.income || 0) - paid;
  box.innerHTML = '<b>Текущий период: ' + esc(p.title) + '</b>' +
    '<div class="sumgrid" style="margin-top:10px">' +
    '<div><div class="lbl">Поступило</div><div class="val pos">' + fmt(p.income || 0) + ' ₽</div></div>' +
    '<div><div class="lbl">Выплачено ✓</div><div class="val neg">' + fmt(paid) + ' ₽</div></div>' +
    '<div><div class="lbl">Ещё к оплате</div><div class="val mid">' + fmt(left) + ' ₽</div></div>' +
    '<div><div class="lbl">Остаток сейчас</div><div class="val ' + (rest >= 0 ? 'pos' : 'neg') + '">' + fmt(rest) + ' ₽</div></div>' +
    '</div><div class="grouprow">' + groupChips(p) + '</div>';
  $('topline').textContent = 'Периодов: ' + data.periods.length + ' · постоянных: ' + data.templates.length + ' · целей: ' + data.goals.length;
}

function detParts(it) {
  const parts = [];
  if (it.day) parts.push('день ' + it.day);
  if (it.total) parts.push('всего ' + it.total);
  if (it.remaining) parts.push('осталось ' + it.remaining);
  if (it.perYear) parts.push(it.perYear === '∞' ? '∞ каждый месяц' : it.perYear + ' в год');
  return parts;
}
const editItems = new Set(); // точечное редактирование отдельных строк
let dragItemId = null; // перетаскивание строк внутри периода
function pickGroupColor(g, ev) {
  document.querySelectorAll('.miniask').forEach(x => x.remove());
  const box = document.createElement('div'); box.className = 'miniask';
  box.innerHTML = 'Цвет группы <b>«' + esc(g) + '»</b> (и её названий):';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:7px;margin-top:9px';
  PALETTE.forEach(c => {
    const sw = document.createElement('button');
    sw.style.cssText = 'width:26px;height:26px;border-radius:50%;border:2px solid ' + (gcolor(g) === c ? '#fff' : 'transparent') + ';background:' + c + ';cursor:pointer;padding:0';
    sw.onclick = () => { data.groupColors[g] = c; save(); renderAll(); box.remove(); };
    row.appendChild(sw);
  });
  box.appendChild(row);
  document.body.appendChild(box);
  const x = Math.min((ev && ev.clientX) || innerWidth / 2, innerWidth - 300);
  const y = Math.min((ev && ev.clientY) || innerHeight / 2, innerHeight - 150);
  box.style.left = Math.max(8, x - 130) + 'px';
  box.style.top = (y + 12) + 'px';
  setTimeout(() => { document.addEventListener('click', function h(e2) { if (!box.contains(e2.target)) { box.remove(); document.removeEventListener('click', h); } }); }, 100);
}
let expItems = new Set(); // развёрнутая инфа на телефоне
function askRemoveTpl(tpl, ev) {
  document.querySelectorAll('.miniask').forEach(x => x.remove());
  const box = document.createElement('div'); box.className = 'miniask';
  box.innerHTML = 'Убрать <b>«' + esc(tpl.name) + '»</b> и из постоянных платежей?';
  const row = document.createElement('div'); row.className = 'mrow';
  const yes = document.createElement('button'); yes.className = 'yes'; yes.textContent = 'Да, убрать';
  const no = document.createElement('button'); no.className = 'no'; no.textContent = 'Нет';
  yes.onclick = () => { data.templates = data.templates.filter(x => x.id !== tpl.id); save(); renderTpl(); box.remove(); };
  no.onclick = () => box.remove();
  row.append(yes, no); box.appendChild(row);
  document.body.appendChild(box);
  const x = Math.min((ev && ev.clientX) || innerWidth / 2, innerWidth - 280);
  const y = Math.min((ev && ev.clientY) || innerHeight / 2, innerHeight - 120);
  box.style.left = Math.max(8, x - 120) + 'px';
  box.style.top = (y + 14) + 'px';
  setTimeout(() => { document.addEventListener('click', function h(e2) { if (!box.contains(e2.target)) { box.remove(); document.removeEventListener('click', h); } }); }, 100);
  setTimeout(() => box.remove(), 12000);
}
function itemEl(p, it) {
  if (!editMode && !editItems.has(it.id)) {
    const w = document.createElement('div'); w.className = 'item' + (it.paid ? ' paid' : '');
    const row = document.createElement('div'); row.className = 'vgrid';
    const chk = document.createElement('button'); chk.className = 'paychk' + (it.paid ? ' on' : ''); chk.textContent = '✓'; chk.title = it.paid ? 'Оплачено — снять отметку' : 'Отметить как оплаченное';
    chk.onclick = () => { it.paid = !it.paid || undefined; save(); renderAll(); };
    const nm = document.createElement('span'); nm.className = 'vname'; nm.title = it.name;
    const dparts = detParts(it);
    const expanded = expItems.has(it.id);
    nm.innerHTML = '<div style="color:' + gcolor(it.group) + '">' + esc(it.name) + '</div>' + (dparts.length && !expanded ? '<div class="msub">' + esc(dparts.join(' · ')) + '</div>' : '');
    const toggleExp = () => { if (expanded) expItems.delete(it.id); else expItems.add(it.id); renderPeriods(); };
    w.onclick = ev => {
      if (window.innerWidth > 760) return;
      if (ev.target.closest('button') || ev.target.closest('select') || ev.target.closest('input') || ev.target.closest('.gchip') || ev.target.closest('.draghandle')) return;
      toggleExp();
    };
    const dh = document.createElement('span'); dh.className = 'draghandle'; dh.textContent = '⠿'; dh.title = 'Перетащить строку';
    w.dataset.iid = it.id;
    dh.draggable = true;
    dh.ondragstart = e => { dragItemId = it.id; try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', it.id); } catch (err) {} };
    dh.ondragend = () => { dragItemId = null; document.querySelectorAll('.item.dragover').forEach(x => x.classList.remove('dragover')); };
    dh.style.touchAction = 'none';
    dh.onpointerdown = e => {
      if (e.pointerType === 'mouse') return; // мышь идёт через обычный drag&drop
      e.preventDefault();
      dragItemId = it.id;
      const clean = () => document.querySelectorAll('.item.dragover').forEach(x => x.classList.remove('dragover'));
      const move = ev => {
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const row2 = el && el.closest ? el.closest('.item[data-iid]') : null;
        clean();
        if (row2 && row2.dataset.iid !== String(dragItemId)) row2.classList.add('dragover');
      };
      const up = ev => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const row2 = el && el.closest ? el.closest('.item[data-iid]') : null;
        clean();
        if (row2 && row2.dataset.iid && row2.dataset.iid !== String(dragItemId)) {
          const from = p.items.findIndex(x => String(x.id) === String(dragItemId));
          const to = p.items.findIndex(x => String(x.id) === row2.dataset.iid);
          if (from >= 0 && to >= 0) { const m = p.items.splice(from, 1)[0]; p.items.splice(to, 0, m); save(); }
        }
        dragItemId = null;
        renderPeriods();
      };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    };
    w.ondragover = e => { if (dragItemId && dragItemId !== it.id) { e.preventDefault(); w.classList.add('dragover'); } };
    w.ondragleave = () => w.classList.remove('dragover');
    w.ondrop = e => {
      e.preventDefault(); w.classList.remove('dragover');
      if (!dragItemId || dragItemId === it.id) return;
      const from = p.items.findIndex(x => x.id === dragItemId);
      const to = p.items.findIndex(x => x.id === it.id);
      if (from < 0 || to < 0) return;
      const m = p.items.splice(from, 1)[0];
      p.items.splice(to, 0, m);
      dragItemId = null;
      save(); renderPeriods();
    };
    const gb = document.createElement('span'); gb.className = 'gchip vgrp c-grp vcell'; gb.style.justifySelf = 'end'; gb.style.cursor = 'pointer'; gb.title = 'Нажми — сменить цвет группы';
    gb.innerHTML = '<span class="gdot" style="background:' + gcolor(it.group) + '"></span>' + esc(it.group || 'Прочее');
    gb.onclick = ev => { ev.stopPropagation(); pickGroupColor(it.group || 'Прочее', ev); };
    const cTot = document.createElement('span'); cTot.className = 'vcell c-tot'; cTot.textContent = it.total || '—';
    const cRem = document.createElement('span'); cRem.className = 'vcell c-rem'; cRem.textContent = it.remaining || '—';
    let cPy;
    if (it.perYear === '∞') { cPy = document.createElement('span'); cPy.className = 'vinf c-py'; cPy.textContent = '∞'; cPy.title = 'Каждый месяц, без конца'; }
    else { cPy = document.createElement('span'); cPy.className = 'vcell c-py'; cPy.textContent = it.perYear ? (it.perYear + '/год') : '—'; }
    const cDay = document.createElement('span'); cDay.className = 'vcell c-day'; cDay.textContent = it.day || '—';
    const am = document.createElement('span'); am.className = 'vsum'; am.style.textAlign = 'right'; am.textContent = fmt(it.amount || 0) + ' ₽';
    const ed = document.createElement('button'); ed.className = 'rowedit'; ed.textContent = '✎'; ed.title = 'Изменить эту строку';
    ed.onclick = () => { editItems.add(it.id); renderPeriods(); };
    row.append(chk, nm, dh, gb, cTot, cRem, cPy, cDay, am, ed);
    w.appendChild(row);
    if (expanded) {
      const mx = document.createElement('div'); mx.className = 'mexp';
      mx.innerHTML = '<span class="gchip vgrp" style="cursor:pointer"><span class="gdot" style="background:' + gcolor(it.group) + '"></span>' + esc(it.group || 'Прочее') + '</span>' +
        '<span>📅 день: <b>' + esc(it.day || '—') + '</b></span>' +
        '<span>всего: <b>' + esc(it.total || '—') + '</b></span>' +
        '<span>осталось: <b>' + esc(it.remaining || '—') + '</b></span>' +
        '<span>платежей/год: <b>' + (it.perYear === '∞' ? '∞ каждый месяц' : esc(it.perYear || '—')) + '</b></span>';
      mx.querySelector('.gchip').onclick = ev => { ev.stopPropagation(); pickGroupColor(it.group || 'Прочее', ev); };
      w.appendChild(mx);
    }
    return w;
  }
  const w = document.createElement('div'); w.className = 'item' + (it.paid ? ' paid' : '');
  const row = document.createElement('div'); row.className = 'irow';
  // галочка «оплачено»
  const chk = document.createElement('button'); chk.className = 'paychk' + (it.paid ? ' on' : ''); chk.textContent = '✓'; chk.title = it.paid ? 'Оплачено — снять отметку' : 'Отметить как оплаченное';
  chk.onclick = () => { it.paid = !it.paid || undefined; save(); renderAll(); };
  // название — обычное текстовое поле
  const nm = document.createElement('input'); nm.className = 'nmfield'; nm.value = it.name; nm.title = 'Название — правь прямо здесь';
  nm.onchange = () => { if (nm.value.trim()) { it.name = nm.value.trim(); save(); fillNames(); } else nm.value = it.name; };
  // группа
  const gs = makeGroupSel(it.group || 'Прочее', v => { it.group = v; save(); renderSummary(); });
  // сумма
  const am = document.createElement('input'); am.className = 'amt isum'; am.type = 'number'; am.value = it.amount || 0; am.title = 'Сумма ₽';
  am.onchange = () => { it.amount = parseFloat(am.value) || 0; save(); renderSummary(); renderPeriodsHeadOnly(); };
  // удалить (двухшагово)
  const del = document.createElement('button'); del.className = 'xbtn'; del.textContent = '✕';
  twoStepDel(del, '✕', ev => {
    p.items = p.items.filter(x => x.id !== it.id); save(); renderAll();
    const tpl = data.templates.find(tt => tt.name.toLowerCase() === it.name.toLowerCase());
    if (tpl) askRemoveTpl(tpl, ev);
  });
  row.append(chk, nm, gs, am, del);
  if (!editMode) {
    const okb = document.createElement('button'); okb.className = 'rowedit'; okb.textContent = '✔'; okb.title = 'Готово';
    okb.onclick = () => { editItems.delete(it.id); renderPeriods(); };
    row.appendChild(okb);
  }
  w.appendChild(row);
  // детали: день выплаты, всего, осталось, платежей в год (∞)
  const det = document.createElement('div'); det.className = 'idet';
  const mk = (lbl, key, width, title) => {
    const l = document.createElement('label'); l.title = title;
    const i2 = document.createElement('input'); i2.className = 'mini'; if (width) i2.style.width = width;
    i2.value = it[key] || ''; i2.placeholder = '—';
    i2.onchange = () => { it[key] = i2.value.trim() || undefined; save(); };
    l.append(lbl + ' ', i2);
    return l;
  };
  det.append(
    mk('📅 день', 'day', '48px', 'День выплаты — число месяца, когда платишь (из твоей таблицы «Дата выплат»)'),
    mk('всего', 'total', '76px', 'Полная сумма кредита/рассрочки (если есть)'),
    mk('осталось', 'remaining', '76px', 'Сколько осталось выплатить'),
  );
  const infWrap = document.createElement('label'); infWrap.title = 'Сколько платежей в год. ∞ — плачу постоянно (каждый месяц без конца)';
  const py = document.createElement('input'); py.className = 'mini'; py.style.width = '44px'; py.placeholder = '—';
  py.value = (it.perYear === '∞') ? '' : (it.perYear || '');
  const inf = document.createElement('button'); inf.className = 'infbtn' + (it.perYear === '∞' ? ' on' : ''); inf.textContent = '∞'; inf.title = 'Бесконечно (каждый месяц)';
  py.onchange = () => { it.perYear = py.value.trim() || undefined; inf.classList.remove('on'); save(); };
  inf.onclick = () => {
    if (it.perYear === '∞') { it.perYear = undefined; inf.classList.remove('on'); }
    else { it.perYear = '∞'; py.value = ''; inf.classList.add('on'); }
    save();
  };
  infWrap.append('платежей/год ', py, inf);
  det.appendChild(infWrap);
  w.appendChild(det);
  return w;
}

function renderPeriodsHeadOnly() { renderPeriods(); } // упрощённо: перерисовать список

function renderPeriods() {
  const box = $('plist'); box.innerHTML = '';
  const nowY = new Date().getFullYear();
  const years = [...new Set(data.periods.map(p => p.year || nowY))].sort((a, b) => b - a);
  years.forEach(y => {
    const list = data.periods.filter(p => (p.year || nowY) === y).reverse();
    const yh = document.createElement('div'); yh.className = 'yearhead';
    yh.innerHTML = '<span>' + (openYears.has(y) ? '▾' : '▸') + ' 📁 ' + y + '</span><span class="cnt">' + list.length + ' пер.</span><span class="line"></span>';
    yh.onclick = () => { if (openYears.has(y)) openYears.delete(y); else openYears.add(y); renderPeriods(); };
    box.appendChild(yh);
    if (!openYears.has(y)) return;
    renderPeriodCards(list, box);
  });
}
function renderPeriodCards(arr, box) {
  arr.forEach(p => {
    const needInc = !p.plan && !(p.income > 0) && p.items.length > 0;
    const card = document.createElement('div'); card.className = 'card period' + (openIds.has(p.id) ? ' open' : '') + (p.plan ? ' plan' : '') + (needInc ? ' dim' : '');
    const paid = paidSum(p), plan = planSum(p);
    const head = document.createElement('div'); head.className = 'phead';
    head.innerHTML = '<b>' + esc(p.title) + '</b>' +
      (p.plan
        ? '<span class="planbadge">📝 план</span><span class="rest">трат на ' + fmt(plan) + ' ₽</span>'
        : '<span class="inc">+' + fmt(p.income || 0) + '</span><span class="spent">✓ ' + fmt(paid) + '</span>' +
          (plan - paid > 0.5 ? '<span class="rest">ждёт ' + fmt(plan - paid) + '</span>' : '') +
          '<span class="rest">= ' + fmt((p.income || 0) - paid) + ' ₽</span>') +
      '<span class="sp"></span><span class="parrow">' + (openIds.has(p.id) ? '▲' : '▼') + '</span>';
    head.onclick = () => { if (openIds.has(p.id)) openIds.delete(p.id); else openIds.add(p.id); renderPeriods(); };
    card.appendChild(head);

    const bd = document.createElement('div'); bd.className = 'pbody';
    if (editMode) {
      const top = document.createElement('div'); top.className = 'addrow'; top.style.marginTop = '0';
      const tIn = document.createElement('input'); tIn.className = 'nm'; tIn.value = p.title; tIn.title = 'Название периода';
      const iIn = document.createElement('input'); iIn.className = 'amt'; iIn.type = 'number'; iIn.value = p.income || 0; iIn.title = 'Поступило ₽';
      tIn.onchange = () => { p.title = tIn.value.trim() || p.title; save(); renderAll(); };
      iIn.onchange = () => { p.income = parseFloat(iIn.value) || 0; save(); renderAll(); };
      const incLbl = document.createElement('span'); incLbl.className = 'hint'; incLbl.style.margin = '0'; incLbl.textContent = 'поступило:';
      top.append(tIn, incLbl, iIn);
      bd.appendChild(top);
    }
    if (needInc) {
      const ni = document.createElement('div'); ni.className = 'needinc';
      const nb = document.createElement('b'); nb.textContent = '💸 Внеси поступившую сумму:';
      const niIn = document.createElement('input'); niIn.className = 'amt'; niIn.type = 'number'; niIn.placeholder = '₽';
      const ok = document.createElement('button'); ok.className = 'act'; ok.textContent = '✓';
      const applyInc = () => { const v = parseFloat(niIn.value); if (!isNaN(v) && v > 0) { p.income = v; save(); renderAll(); } };
      ok.onclick = applyInc;
      niIn.onkeydown = e => { if (e.key === 'Enter') applyInc(); };
      ni.append(nb, niIn, ok);
      bd.appendChild(ni);
      setTimeout(() => { if (niIn.isConnected && openIds.has(p.id)) niIn.focus(); }, 60);
    }
    if (p.plan) {
      const start = document.createElement('button'); start.className = 'act'; start.style.marginTop = '8px';
      start.textContent = '▶ Начать период (деньги пришли)';
      start.title = 'Период станет текущим: впиши поступившую сумму и отмечай оплаты галочками';
      start.onclick = () => { delete p.plan; data.periods = data.periods.filter(x => x.id !== p.id).concat([p]); save(); renderAll(); };
      bd.appendChild(start);
    }

    // строки: сначала неоплаченные, оплаченные — внизу (зачёркнутые)
    const itemsBox = document.createElement('div'); itemsBox.className = 'pitems';
    if (!editMode && p.items.length) {
      const hd = document.createElement('div'); hd.className = 'vhead';
      hd.innerHTML = '<span></span><span>Название</span><span class="h-drag"></span><span>Группа</span><span>Всего</span><span>Осталось</span><span>Раз/год</span><span>День</span><span>Сумма</span><span></span>';
      itemsBox.appendChild(hd);
    }
    const sorted = p.items.slice().sort((a, b) => (a.paid ? 1 : 0) - (b.paid ? 1 : 0));
    sorted.forEach(it => itemsBox.appendChild(itemEl(p, it)));
    if (!editMode && p.items.length) {
      const num = v => { if (v == null) return 0; const n = parseFloat(String(v).replace(/[\s\u00a0]/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
      const sTot = p.items.reduce((a, i) => a + num(i.total), 0);
      const sRem = p.items.reduce((a, i) => a + num(i.remaining), 0);
      const ft = document.createElement('div'); ft.className = 'vfoot';
      ft.innerHTML = '<span></span><span>Итого</span><span class="h-drag"></span><span></span><span>' + (sTot ? fmt(sTot) : '—') + '</span><span>' + (sRem ? fmt(sRem) : '—') + '</span><span></span><span></span><span>' + fmt(plan) + ' ₽</span><span></span>';
      itemsBox.appendChild(ft);
    }
    bd.appendChild(itemsBox);

    // добавление строки: название, группа, сумма, день (только в режиме изменений)
    const add = document.createElement('div'); add.className = 'addrow';
    if (!editMode) add.style.display = 'none';
    const nm = document.createElement('input'); nm.className = 'nm'; nm.placeholder = 'расход…'; nm.setAttribute('list', 'names');
    let addGroup = 'Прочее';
    const gs = makeGroupSel('Прочее', v => { addGroup = v; });
    const amt = document.createElement('input'); amt.className = 'amt'; amt.type = 'number'; amt.placeholder = '₽';
    const dayI = document.createElement('input'); dayI.className = 'mini'; dayI.style.width = '52px'; dayI.placeholder = 'день'; dayI.title = 'День выплаты (число месяца), необязательно';
    const btn = document.createElement('button'); btn.className = 'act'; btn.textContent = '＋';
    nm.onchange = () => { const g = guessGroup(nm.value.trim()); addGroup = g; gs.value = g; };
    const doAdd = () => {
      const n = nm.value.trim(); const a = parseFloat(amt.value);
      if (!n || isNaN(a)) return;
      p.items.push({ id: uid('i'), name: n, amount: a, group: addGroup, day: dayI.value.trim() || undefined });
      nm.value = ''; amt.value = ''; dayI.value = '';
      save(); renderAll();
    };
    btn.onclick = doAdd;
    [amt, dayI].forEach(el => el.onkeydown = e => { if (e.key === 'Enter') doAdd(); });
    add.append(nm, gs, amt, dayI, btn);
    bd.appendChild(add);

    const fill = document.createElement('button'); fill.className = 'ghost'; fill.style.marginTop = '8px';
    if (!editMode) fill.style.display = 'none';
    fill.textContent = '⤓ Добавить постоянные платежи';
    fill.onclick = () => {
      let added = 0;
      data.templates.forEach(t => {
        if (!p.items.some(i => i.name.toLowerCase() === t.name.toLowerCase())) {
          p.items.push({ id: uid('i'), name: t.name, amount: t.amount || 0, group: t.group || 'Прочее', day: t.day || undefined, total: t.total || undefined, remaining: t.remaining || undefined, perYear: t.perYear || undefined });
          added++;
        }
      });
      if (added) { save(); renderAll(); }
    };
    bd.appendChild(fill);
    const delP = document.createElement('button'); delP.className = 'xbtn delper'; delP.style.cssText = 'display:block; margin:10px 0 0 auto;';
    delP.textContent = '🗑'; delP.title = 'Удалить период (два нажатия)';
    twoStepDel(delP, '🗑', () => { data.periods = data.periods.filter(x => x.id !== p.id); save(); renderAll(); });
    bd.appendChild(delP);
    card.appendChild(bd);
    box.appendChild(card);
  });
}

const editTpls = new Set(); // точечное редактирование постоянных
function renderTpl() {
  const box = $('tplList'); box.innerHTML = '';
  const addrow = $('tplName') ? $('tplName').parentElement : null;
  if (addrow) addrow.style.display = ''; // добавление видно всегда
  if (!editMode && data.templates.length) {
    const hd = document.createElement('div'); hd.className = 'vhead';
    hd.innerHTML = '<span></span><span>Название</span><span class="h-drag"></span><span>Группа</span><span>Всего</span><span>Осталось</span><span>Раз/год</span><span>День</span><span>Сумма</span><span></span>';
    box.appendChild(hd);
  }
  data.templates.forEach(t => {
    if (!editMode && !editTpls.has(t.id)) {
      const w = document.createElement('div'); w.className = 'item';
      const row = document.createElement('div'); row.className = 'vgrid';
      const dot = document.createElement('span'); dot.style.textAlign = 'center';
      dot.innerHTML = '<span class="gdot" style="background:' + gcolor(t.group) + '; margin:0"></span>';
      const nm = document.createElement('span'); nm.className = 'vname'; nm.title = t.name;
      const tparts = detParts(t);
      nm.innerHTML = '<div style="color:' + gcolor(t.group) + '">' + esc(t.name) + '</div>' + (tparts.length ? '<div class="msub">' + esc(tparts.join(' · ')) + '</div>' : '');
      const dh = document.createElement('span');
      const gb = document.createElement('span'); gb.className = 'gchip vgrp c-grp vcell'; gb.style.justifySelf = 'end'; gb.style.cursor = 'pointer'; gb.title = 'Нажми — сменить цвет группы';
      gb.innerHTML = '<span class="gdot" style="background:' + gcolor(t.group) + '"></span>' + esc(t.group || 'Прочее');
      gb.onclick = ev => { ev.stopPropagation(); pickGroupColor(t.group || 'Прочее', ev); };
      const cTot = document.createElement('span'); cTot.className = 'vcell c-tot'; cTot.textContent = t.total || '—';
      const cRem = document.createElement('span'); cRem.className = 'vcell c-rem'; cRem.textContent = t.remaining || '—';
      let cPy;
      if (t.perYear === '∞') { cPy = document.createElement('span'); cPy.className = 'vinf c-py'; cPy.textContent = '∞'; cPy.title = 'Каждый месяц, без конца'; }
      else { cPy = document.createElement('span'); cPy.className = 'vcell c-py'; cPy.textContent = t.perYear ? (t.perYear + '/год') : '—'; }
      const cDay = document.createElement('span'); cDay.className = 'vcell c-day'; cDay.textContent = t.day || '—';
      const am = document.createElement('span'); am.className = 'vsum'; am.style.textAlign = 'right'; am.textContent = fmt(t.amount || 0) + ' ₽';
      const ed = document.createElement('button'); ed.className = 'rowedit'; ed.textContent = '✎'; ed.title = 'Изменить этот платёж';
      ed.onclick = () => { editTpls.add(t.id); renderTpl(); };
      row.append(dot, nm, dh, gb, cTot, cRem, cPy, cDay, am, ed);
      w.appendChild(row);
      box.appendChild(w);
      return;
    }
    const row = document.createElement('div'); row.className = 'rowline';
    const dot = document.createElement('span'); dot.className = 'gdot'; dot.style.background = gcolor(t.group);
    const nm = document.createElement('input'); nm.className = 'nmfield'; nm.value = t.name; nm.title = 'Название — правь прямо здесь';
    nm.onchange = () => { if (nm.value.trim()) { t.name = nm.value.trim(); save(); fillNames(); } else nm.value = t.name; };
    const aIn = document.createElement('input'); aIn.className = 'amt'; aIn.type = 'number'; aIn.value = t.amount || 0; aIn.title = 'Сумма ₽';
    aIn.onchange = () => { t.amount = parseFloat(aIn.value) || 0; save(); };
    const dIn = document.createElement('input'); dIn.className = 'mini'; dIn.style.width = '52px'; dIn.value = t.day || ''; dIn.placeholder = 'день'; dIn.title = 'День выплаты (число месяца)';
    dIn.onchange = () => { t.day = dIn.value.trim(); save(); };
    const gs = makeGroupSel(t.group || 'Прочее', v => { t.group = v; save(); renderTpl(); });
    const del = document.createElement('button'); del.className = 'xbtn'; del.textContent = '✕';
    twoStepDel(del, '✕', () => { data.templates = data.templates.filter(x => x.id !== t.id); save(); renderTpl(); });
    row.append(dot, nm, aIn, dIn, gs, del);
    if (!editMode) {
      const okb = document.createElement('button'); okb.className = 'rowedit'; okb.textContent = '✔'; okb.title = 'Готово';
      okb.onclick = () => { editTpls.delete(t.id); renderTpl(); };
      row.appendChild(okb);
    }
    box.appendChild(row);
    const det = document.createElement('div'); det.className = 'idet'; det.style.paddingLeft = '18px';
    const mkd = (lbl, key, width, title) => {
      const l = document.createElement('label'); l.title = title;
      const i2 = document.createElement('input'); i2.className = 'mini'; i2.style.width = width;
      i2.value = t[key] || ''; i2.placeholder = '—';
      i2.onchange = () => { t[key] = i2.value.trim() || undefined; save(); };
      l.append(lbl + ' ', i2);
      return l;
    };
    det.append(
      mkd('всего', 'total', '76px', 'Полная сумма кредита/рассрочки'),
      mkd('осталось', 'remaining', '76px', 'Сколько осталось выплатить')
    );
    const iw = document.createElement('label'); iw.title = 'Платежей в год. ∞ — постоянная плата (каждый месяц без конца)';
    const py = document.createElement('input'); py.className = 'mini'; py.style.width = '44px'; py.placeholder = '—';
    py.value = (t.perYear === '∞') ? '' : (t.perYear || '');
    const inf = document.createElement('button'); inf.className = 'infbtn' + (t.perYear === '∞' ? ' on' : ''); inf.textContent = '∞';
    py.onchange = () => { t.perYear = py.value.trim() || undefined; inf.classList.remove('on'); save(); };
    inf.onclick = () => { if (t.perYear === '∞') { t.perYear = undefined; inf.classList.remove('on'); } else { t.perYear = '∞'; py.value = ''; inf.classList.add('on'); } save(); };
    iw.append('платежей/год ', py, inf);
    det.appendChild(iw);
    box.appendChild(det);
  });
  const gbx = $('tplGroupBox'); gbx.innerHTML = '';
  let tplGroup = 'Прочее';
  gbx.appendChild(makeGroupSel('Прочее', v => { tplGroup = v; }));
  $('tplAdd').onclick = () => {
    const n = $('tplName').value.trim(); if (!n) return;
    data.templates.push({ id: uid('t'), name: n, amount: parseFloat($('tplAmt').value) || 0, day: $('tplDay').value.trim(), group: tplGroup });
    $('tplName').value = ''; $('tplAmt').value = ''; $('tplDay').value = '';
    save(); renderTpl(); fillNames();
  };
}

function renderGoals() {
  // строка «новая цель» живёт последней карточкой сетки (редизайн, п. 44) —
  // берём её до очистки, иначе innerHTML унесёт её вместе с полями
  const box = $('goalList'), add = $('goalNew'); box.innerHTML = '';
  data.goals.forEach(g => {
    const d = document.createElement('div'); d.className = 'goal';
    const pct = g.target > 0 ? Math.min(100, Math.round((g.saved || 0) / g.target * 100)) : 0;
    const headHTML = document.createElement('div'); headHTML.style.cssText = 'display:flex; gap:8px; align-items:center; flex-wrap:wrap';
    const gname = document.createElement('input'); gname.className = 'nmfield'; gname.value = g.name;
    gname.onchange = () => { if (gname.value.trim()) { g.name = gname.value.trim(); save(); } else gname.value = g.name; };
    const info = document.createElement('span'); info.textContent = fmt(g.saved || 0) + ' / ' + fmt(g.target || 0) + ' ₽ (' + pct + '%)';
    const ring = document.createElement('div'); ring.className = 'gring'; ring.style.setProperty('--p', pct); ring.textContent = pct + '%';
    headHTML.append(ring, gname, info);
    const bar = document.createElement('div'); bar.className = 'gbar'; bar.innerHTML = '<div class="gfill" style="width:' + pct + '%"></div>';
    const row = document.createElement('div'); row.className = 'addrow';
    const inp = document.createElement('input'); inp.className = 'amt'; inp.type = 'number'; inp.placeholder = '＋ ₽';
    const plus = document.createElement('button'); plus.className = 'act'; plus.textContent = '＋';
    const minus = document.createElement('button'); minus.className = 'ghost'; minus.textContent = '−';
    const tgt = document.createElement('input'); tgt.className = 'amt'; tgt.type = 'number'; tgt.value = g.target || 0; tgt.title = 'Цель ₽';
    tgt.onchange = () => { g.target = parseFloat(tgt.value) || 0; save(); renderGoals(); };
    const del = document.createElement('button'); del.className = 'xbtn'; del.style.marginLeft = 'auto'; del.textContent = '✕';
    twoStepDel(del, '✕', () => { data.goals = data.goals.filter(x => x.id !== g.id); save(); renderGoals(); });
    const apply = mult => { const v = parseFloat(inp.value); if (isNaN(v) || v <= 0) return; g.saved = Math.max(0, (g.saved || 0) + mult * v); inp.value = ''; save(); renderGoals(); };
    plus.onclick = () => apply(1);
    minus.onclick = () => apply(-1);
    inp.onkeydown = e => { if (e.key === 'Enter') apply(1); };
    const tl = document.createElement('span'); tl.className = 'hint'; tl.style.margin = '0'; tl.textContent = 'цель:';
    row.append(inp, plus, minus, tl, tgt, del);
    d.append(headHTML, bar, row);
    box.appendChild(d);
  });
  if (add) box.appendChild(add);
}
$('goalAdd').onclick = () => {
  const n = $('goalName').value.trim(); const t = parseFloat($('goalTarget').value);
  if (!n || isNaN(t)) return;
  data.goals.push({ id: uid('g'), name: n, target: t, saved: 0 });
  $('goalName').value = ''; $('goalTarget').value = '';
  save(); renderGoals();
};

function renderChart() {
  const box = $('chart'); box.innerHTML = '';
  const arr = data.periods.slice(-14);
  const mx = Math.max(1, ...arr.map(p => Math.max(p.income || 0, planSum(p))));
  arr.forEach(p => {
    const w = document.createElement('div'); w.style.flex = '1'; w.style.minWidth = '30px';
    const bars = document.createElement('div'); bars.className = 'cbar';
    const bi = document.createElement('div'); bi.className = 'bi'; bi.style.height = Math.round((p.income || 0) / mx * 70) + '%'; bi.title = '+' + fmt(p.income || 0);
    const bs = document.createElement('div'); bs.className = 'bs'; bs.style.height = Math.round(planSum(p) / mx * 70) + '%'; bs.title = '−' + fmt(planSum(p));
    bars.append(bi, bs);
    const l = document.createElement('div'); l.className = 'clbl'; l.textContent = p.title;
    w.append(bars, l);
    box.appendChild(w);
  });
  const p = curPeriod();
  $('gbreak').innerHTML = p ? '<div class="grouprow" style="margin-top:0">' + groupChips(p) + '</div>' : '<div class="hint">Нет данных</div>';
}

function renderAll() { renderSummary(); renderPeriods(); renderTpl(); renderGoals(); renderChart(); fillNames(); updateNewBtn(); }

$('newPeriod').onclick = () => {
  const curY = new Date().getFullYear();
  if (data.periods.some(x => !x.plan && x.title === autoPeriodTitle() && (x.year || curY) === curY)) return;
  const p = { id: uid('p'), title: autoPeriodTitle(), income: 0, items: [], year: curY };
  openYears.add(curY);
  data.templates.forEach(t => p.items.push({ id: uid('i'), name: t.name, amount: t.amount || 0, group: t.group || 'Прочее', day: t.day || undefined, total: t.total || undefined, remaining: t.remaining || undefined, perYear: t.perYear || undefined }));
  data.periods.push(p);
  openIds.add(p.id);
  save(); renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
$('planBtn').onclick = () => {
  const nY = nextPeriodYear();
  if (data.periods.some(x => x.title === nextPeriodTitle() && (x.year || nY) === nY)) return;
  const p = { id: uid('p'), title: nextPeriodTitle(), income: 0, items: [], plan: true, year: nY };
  openYears.add(nY);
  data.templates.forEach(t => p.items.push({ id: uid('i'), name: t.name, amount: t.amount || 0, group: t.group || 'Прочее', day: t.day || undefined, total: t.total || undefined, remaining: t.remaining || undefined, perYear: t.perYear || undefined }));
  data.periods.push(p);
  openIds.add(p.id);
  save(); renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
$('editModeBtn').onclick = () => {
  editMode = !editMode;
  localStorage.setItem(LSM + '_edit', editMode ? '1' : '');
  $('editModeBtn').classList.toggle('on', editMode);
  renderAll();
};
$('editModeBtn').classList.toggle('on', editMode);

document.querySelectorAll('.tabs button[data-tab]').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('.tabs button[data-tab]').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    ['periods', 'fixed', 'goals', 'chart', 'spend', 'budget', 'games'].forEach(t => { $('tab-' + t).style.display = (b.dataset.tab === t) ? '' : 'none'; });
    if (b.dataset.tab === 'spend') { renderSpend(); spendPull(); }
    if (b.dataset.tab === 'chart') renderChart();
    if (b.dataset.tab === 'budget') renderBudget();
    if (b.dataset.tab === 'games') renderGames();
  };
});

function applyTheme() { document.body.classList.toggle('light', theme === 'light'); $('themeBtn').textContent = theme === 'light' ? '🌙 Тема' : '☀️ Тема'; }
$('themeBtn').onclick = () => { theme = theme === 'light' ? 'dark' : 'light'; localStorage.setItem(LSM + '_theme', theme); applyTheme(); };
applyTheme();

function syncUI() {
  const on = !!(sync && (sync.np || (sync.k && sync.b)));
  $('syncKey').style.display = on ? 'none' : '';
  $('syncConnect').style.display = on ? 'none' : '';
  $('syncCopy').style.display = on ? '' : 'none';
  $('syncNow').style.display = on ? '' : 'none';
  $('syncOff').style.display = on ? '' : 'none';
  if ($('npHowMoney')) $('npHowMoney').style.display = on ? 'none' : '';
  $('syncInfo').innerHTML = on
    ? 'Облако подключено ✓ Хранилище: ' + (sync.np ? 'npoint' : 'jsonbin') +
      '. Скопируй код подключения и вставь на другом устройстве.'
    : 'Отдельное хранилище для денег — задачи и ZZZ его не затрут.<br>' +
      'На первом устройстве создай хранилище на npoint.io и вставь ссылку, на остальных — код подключения.';
}
$('syncBtn').onclick = () => { $('ioPanel2').classList.remove('open'); $('syncPanel2').classList.toggle('open'); syncUI(); };
$('ioBtn').onclick = () => { $('syncPanel2').classList.remove('open'); $('ioPanel2').classList.toggle('open'); };
$('syncConnect').onclick = async () => {
  const v = $('syncKey').value.trim();
  if (!v) { $('syncMsg').textContent = 'Вставь ключ или код.'; return; }
  let conf = null;
  const parse = o => (o && o.np) ? { np: o.np } : ((o && o.k && o.b) ? { k: o.k, b: o.b } : null);
  try { conf = parse(JSON.parse(atob(v))); } catch (e) {}
  if (!conf && v[0] === '{') { try { conf = parse(JSON.parse(v)); } catch (e) {} }
  // ссылка на npoint или просто его идентификатор
  if (!conf) {
    const m = v.match(/^(?:https:\/\/)?(?:(?:api|www)\.)?npoint\.io\/(?:docs\/)?([0-9a-zA-Z]{6,64})\/?(?:[?#].*)?$/i);
    if (m) conf = { np: m[1] };
    else if (/^[0-9a-f]{16,40}$/i.test(v)) conf = { np: v };
  }
  const previous = sync;
  const unchanged = () => alexLocal.current() && sync===previous && syncStorage.current(LSM+'_sync',previous);
  const notifySync = message => { $('syncMsg').textContent=message; };
  if (!unchanged()) {notifySync('Привязка изменилась. Обнови страницу.');return;}
  if (conf) {
    notifySync('Проверяю хранилище…');
    try {
      await syncStorage.read(conf,'periods');
      if (!unchanged()) throw Error('Привязка изменилась. Обнови страницу.');
      localStorage.setItem(LSM+'_sync',JSON.stringify(conf));
      sync=conf;
    } catch (e) {
      notifySync('Подключение не изменено. '+e.message);
      return;
    }
    syncUI(); $('syncMsg').textContent = 'Подключаюсь…';
    // если в хранилище пусто, cloudPull сам отправит туда локальные данные —
    // так первое подключение не стирает то, что уже введено
    await cloudPull(true);
    $('syncMsg').textContent = $('cloudDot').title;
    return;
  }
  $('syncMsg').textContent = 'Создаю хранилище…';
  try {
    if (!v.startsWith('$')) {notifySync('Проверь ссылку или код подключения.');return;}
    const r = await fetch(JB, { ...syncStorage.options, signal:abortIn(12000), method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Master-Key': v, 'X-Bin-Private':'true', 'X-Bin-Name': 'alextask-money' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const created = { k: v, b: j.metadata.id };
    syncStorage.endpoint(created,false);
    if(!unchanged()){notifySync('Привязка изменилась. Обнови страницу.');return;}
    localStorage.setItem(LSM+'_sync',JSON.stringify(created));
    sync=created;
    syncUI(); $('syncMsg').textContent = 'Хранилище создано ✓ Скопируй код подключения для других устройств.';
    setDot('ok', 'синхронизировано');
  } catch (e) { $('syncMsg').textContent = 'Не получилось (' + e.message + '). Проверь ключ.'; }
};
$('syncCopy').onclick = async () => {
  if(!syncStorage.current(LSM+'_sync',sync)){alert('Привязка изменилась. Обнови страницу.');return;}

  const code = btoa(JSON.stringify(sync));
  try { await navigator.clipboard.writeText(code); $('syncMsg').textContent = 'Код скопирован ✓'; }
  catch (e) { $('syncKey').style.display = ''; $('syncKey').value = code; $('syncKey').select(); document.execCommand('copy'); $('syncMsg').textContent = 'Код в поле выше — скопируй.'; }
};
$('syncNow').onclick = async () => { await cloudPull(); $('syncMsg').textContent = $('cloudDot').title; };
$('syncOff').onclick = () => {
  if(!syncStorage.current(LSM+'_sync',sync)){alert('Привязка изменилась. Обнови страницу.');return;}
 sync = null; localStorage.removeItem(LSM + '_sync'); syncUI(); setDot('', ''); };

$('expBtn').onclick = () => {
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'мои-деньги-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
};
$('impFile').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const d = JSON.parse(rd.result);
      if (!d || !Array.isArray(d.periods)) { $('ioMsg').textContent = 'Файл не похож на данные денег.'; return; }
      if (!confirm('Заменить текущие данные данными из файла? (периодов: ' + d.periods.length + ')')) return;
      if (!Array.isArray(d.groups) || !d.groups.length) d.groups = DEFAULT_GROUPS.slice();
      if (!Array.isArray(d.goals)) d.goals = [];
      if (!Array.isArray(d.templates)) d.templates = [];
      if (!d.groupColors || typeof d.groupColors !== 'object') d.groupColors = {};
      migratePaid(d); migrateYears(d);
      data = d; save(); renderAll();
      $('ioMsg').textContent = 'Импортировано ✓ (периодов: ' + d.periods.length + ')';
    } catch (err) { $('ioMsg').textContent = 'Не удалось прочитать файл.'; }
  };
  rd.readAsText(f);
  e.target.value = '';
};

/* --- Напоминания о выплатах (push через Cloudflare, даже при закрытом сайте) --- */
let mpushOn = localStorage.getItem(LSM + '_mpush') === '1';
let lastRemM = {}; try { lastRemM = JSON.parse(localStorage.getItem(LSM + '_rem')) || {}; } catch (e) {}
function urlB64ToU8(b64) { const pad = '='.repeat((4 - b64.length % 4) % 4); const b = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/'); const raw = atob(b); const u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); return u; }
// Ключ уведомлений: кто его знает, тот может слать сюда push. Math.random
// предсказуем по нескольким выданным значениям, поэтому берём системный
// генератор.
function randKey(n) {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const b = new Uint8Array(n);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b);
  else for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
  let out = ''; for (let i = 0; i < n; i++) out += abc[b[i] % abc.length];
  return out;
}
function ensureNKey() {
  if (!data.nKey) { data.nKey = 'mk' + randKey(14); save(); }
  return data.nKey;
}
function payDate(day) {
  day = parseInt(day, 10); if (!day || day < 1) return null;
  const now = new Date();
  const mk = (y, m) => { const last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(day, last), 10, 0, 0); };
  let d = mk(now.getFullYear(), now.getMonth());
  if (d.getTime() < now.getTime() - 2 * 3600000) d = mk(now.getFullYear(), now.getMonth() + 1);
  return d;
}
function remindItems() {
  const p = curPeriod(); if (!p || !data.nKey) return [];
  const out = [];
  p.items.forEach(it => {
    if (it.paid) return;
    const pd = payDate(it.day); if (!pd) return;
    let at = pd.getTime() - 86400000; // за день, в 10:00
    if (at < Date.now()) {
      if (pd.getTime() > Date.now()) at = Date.now() + 90000; // выплата скоро — напомним через полторы минуты
      else return;
    }
    out.push({ id: 'm_' + it.id, at, title: '💰 Завтра выплата: ' + it.name, body: (it.amount ? fmt(it.amount) + ' ₽' : '') + (it.day ? ' · ' + it.day + '-го' : '') });
  });
  return out;
}
function syncRem() {
  if (!data.nKey) return;
  const want = {}; remindItems().forEach(r => { want[r.id] = r; });
  Object.keys(lastRemM).forEach(id => {
    if (!want[id]) {
      fetch(PUSH_API + '/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pushKey: data.nKey, taskId: id }) }).catch(() => {});
      delete lastRemM[id];
    }
  });
  Object.keys(want).forEach(id => {
    const r = want[id]; const sig = r.at + '|' + r.title + '|' + r.body;
    if (lastRemM[id] !== sig) {
      fetch(PUSH_API + '/schedule', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pushKey: data.nKey, taskId: id, at: r.at, title: r.title, body: r.body, url: 'https://alextask.ru/money.html' }) }).catch(() => {});
      lastRemM[id] = sig;
    }
  });
  try { localStorage.setItem(LSM + '_rem', JSON.stringify(lastRemM)); } catch (e) {}
}
let remT = null;
function scheduleRem() { if (!data.nKey) return; clearTimeout(remT); remT = setTimeout(syncRem, 1500); }
function mpushUI() {
  $('mpushOn').style.display = mpushOn ? 'none' : '';
  $('mpushOff').style.display = mpushOn ? '' : 'none';
}
$('notifBtn').onclick = () => { $('syncPanel2').classList.remove('open'); $('ioPanel2').classList.remove('open'); $('notifPanel').classList.toggle('open'); mpushUI(); };
$('mpushOn').onclick = async () => {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) { $('mpushMsg').textContent = 'Этот браузер не поддерживает push.'; return; }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { $('mpushMsg').textContent = 'Нет разрешения на уведомления.'; return; }
    await navigator.serviceWorker.register('sw.js');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VAPID_PUB) });
    ensureNKey();
    const r = await fetch(PUSH_API + '/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), pushKey: data.nKey }) });
    if (!r.ok) { $('mpushMsg').textContent = 'Ошибка воркера: ' + r.status; return; }
    mpushOn = true; localStorage.setItem(LSM + '_mpush', '1');
    lastRemM = {}; syncRem();
    mpushUI(); $('mpushMsg').textContent = 'Включено ✓ За день до каждой выплаты придёт push на это устройство.';
  } catch (e) { $('mpushMsg').textContent = 'Не удалось: ' + (e.message || e); }
};
$('mpushOff').onclick = async () => {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub && data.nKey) await fetch(PUSH_API + '/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint, pushKey: data.nKey }) }).catch(() => {});
  } catch (e) {}
  mpushOn = false; localStorage.setItem(LSM + '_mpush', '');
  mpushUI(); $('mpushMsg').textContent = 'Выключено на этом устройстве.';
};
mpushUI();
if (data.nKey) setTimeout(syncRem, 3000);

{ const cp = curPeriod(); if (cp) openIds.add(cp.id); }
renderAll(); syncUI();
if (sync) cloudPull();
setInterval(() => { if (sync && !document.hidden) cloudPull(); }, 45000);
window.addEventListener('focus', () => { if (sync) cloudPull(); });
window.addEventListener('pagehide', () => { if (sync) { clearTimeout(pushT); cloudPull(); } });

// ── бюджет по группам (с 27.10.2026) ────────────────────────────────────────
// data.budget = { группа: лимит в месяц }. «Потрачено» — сумма строк этой
// группы во всех периодах текущего месяца (месяц — по названию периода, как в
// migrateYears); оплаченные (✓) — отдельно, темнее.
function monthPeriods() {
  const d = new Date(), m = d.getMonth(), y = d.getFullYear();
  return data.periods.filter(p => !p.plan && firstMonth(p.title) === m && (p.year || y) === y);
}
function renderBudget() {
  if (!data.budget) data.budget = {};
  const box = $('budgetList'); box.innerHTML = '';
  const пер = monthPeriods();
  (data.groups || DEFAULT_GROUPS).forEach(g => {
    const план = пер.reduce((s, p) => s + p.items.filter(i => (i.group || 'Прочее') === g).reduce((a, i) => a + (i.amount || 0), 0), 0);
    const опл = пер.reduce((s, p) => s + p.items.filter(i => (i.group || 'Прочее') === g && i.paid).reduce((a, i) => a + (i.amount || 0), 0), 0);
    const лим = data.budget[g] || 0;
    const row = document.createElement('div'); row.className = 'goal';
    const pct = лим > 0 ? Math.min(100, Math.round(план / лим * 100)) : 0, ppct = лим > 0 ? Math.min(100, Math.round(опл / лим * 100)) : 0;
    const over = лим > 0 && план > лим;
    row.innerHTML = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:' + gcolor(g) + '">' + esc(g) + '</b>' +
      '<span>' + fmt(план) + (лим ? ' / ' + fmt(лим) + ' ₽' + (over ? ' — <b style="color:#ff8f8f">сверх на ' + fmt(план - лим) + '</b>' : ' · осталось ' + fmt(лим - план)) : ' ₽ · лимит не задан') + '</span></div>' +
      (лим ? '<div class="gbar" style="position:relative"><div class="gfill" style="width:' + pct + '%;opacity:.45' + (over ? ';background:#ff8f8f' : '') + '"></div>' +
        '<div class="gfill" style="position:absolute;left:0;top:0;width:' + ppct + '%' + (over ? ';background:#ff8f8f' : '') + '"></div></div>' : '');
    const inp = document.createElement('input'); inp.className = 'amt'; inp.type = 'number'; inp.placeholder = 'лимит ₽'; inp.value = лим || '';
    inp.onchange = () => { const v = parseFloat(inp.value) || 0; if (v) data.budget[g] = v; else delete data.budget[g]; save(); renderBudget(); };
    const r2 = document.createElement('div'); r2.className = 'addrow'; r2.append(inp); row.appendChild(r2);
    box.appendChild(row);
  });
  if (!пер.length) box.insertAdjacentHTML('afterbegin', '<div class="hint">В этом месяце периодов ещё нет — «Потрачено» появится, когда заведёшь период.</div>');
}

// ── донат в игры (с 27.10.2026) ─────────────────────────────────────────────
// data.games = [{ id, date:'ГГГГ-ММ-ДД', game, amount, what }] — отдельный учёт,
// с периодами не смешивается. Итог по каждой игре за этот месяц, год и всё время.
function renderGames() {
  if (!data.games) data.games = [];
  if (!$('gmDate').value) $('gmDate').value = new Date().toISOString().slice(0, 10);
  const сейчас = new Date(), мес = сейчас.toISOString().slice(0, 7), год = String(сейчас.getFullYear());
  const игры = [...new Set(data.games.map(x => x.game))];
  const сум = (f) => data.games.filter(f).reduce((s, x) => s + (x.amount || 0), 0);
  const ячП = 'style="text-align:right"';
  $('gmSum').innerHTML = игры.length ? '<table style="width:100%;border-collapse:collapse"><tr><th style="text-align:left">игра</th><th ' + ячП + '>этот месяц</th><th ' + ячП + '>' + год + '</th><th ' + ячП + '>всего</th></tr>' +
    игры.map(g => '<tr><td>' + esc(g) + '</td><td ' + ячП + '>' + fmt(сум(x => x.game === g && x.date.slice(0, 7) === мес)) + '</td>' +
      '<td ' + ячП + '>' + fmt(сум(x => x.game === g && x.date.slice(0, 4) === год)) + '</td><td ' + ячП + '>' + fmt(сум(x => x.game === g)) + '</td></tr>').join('') +
    '<tr><td><b>итого</b></td><td ' + ячП + '><b>' + fmt(сум(x => x.date.slice(0, 7) === мес)) + '</b></td><td ' + ячП + '><b>' + fmt(сум(x => x.date.slice(0, 4) === год)) + '</b></td><td ' + ячП + '><b>' + fmt(сум(() => true)) + '</b></td></tr></table>'
    : '<div class="hint">Покупок пока нет.</div>';
  const box = $('gmList'); box.innerHTML = '';
  data.games.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60).forEach(x => {
    const r = document.createElement('div'); r.className = 'addrow';
    r.dataset.game = x.game; // точка цвета игры — в design.css (п. 44)
    r.innerHTML = '<span style="min-width:80px">' + esc(x.date.split('-').reverse().join('.')) + '</span><b class="gmname" style="min-width:70px">' + esc(x.game) + '</b>' +
      '<span style="min-width:80px;text-align:right">' + fmt(x.amount) + ' ₽</span><span class="hint" style="margin:0;flex:1">' + esc(x.what || '') + '</span>';
    const del = document.createElement('button'); del.className = 'xbtn'; del.textContent = '✕';
    twoStepDel(del, '✕', () => { data.games = data.games.filter(y => y.id !== x.id); save(); renderGames(); });
    r.appendChild(del); box.appendChild(r);
  });
}
$('gmAdd').onclick = () => {
  const v = parseFloat($('gmAmt').value);
  if (isNaN(v) || v <= 0) return;
  if (!data.games) data.games = [];
  data.games.push({ id: uid('d'), date: $('gmDate').value || new Date().toISOString().slice(0, 10), game: $('gmGame').value, amount: v, what: $('gmWhat').value.trim().slice(0, 80) });
  $('gmAmt').value = ''; $('gmWhat').value = '';
  save(); renderGames();
};

// ── траты из уведомлений банка (с 27.10.2026) ───────────────────────────────
// Телефон (MacroDroid) пересылает уведомления банка в воркер, тот разбирает
// сумму и магазин и держит во входящих money:inbox. Здесь забираем их по ключу
// (ссылка money.html#mkey=<ключ> из бота, команда /moneylink) в data.spend и
// подтверждаем — воркер удаляет. Категория: сначала запомненная для магазина
// (data.spendMap), потом по словам в названии. Игры («Игры») сами попадают и
// в «Донат». id траты = id из входящих: два устройства не задвоят.
const LS_MKEY = LSM + '_mkey';
const binding = globalThis.inboxBinding?.(LS_MKEY,'mkey');
const SP_CATS = ['Продукты', 'Кафе и доставка', 'Транспорт', 'Маркетплейсы', 'Подписки', 'Игры', 'Связь', 'Здоровье', 'Дом', 'Одежда', 'Переводы', 'Поступления', 'Прочее'];
const SP_RULES = [
  [/вкусвилл|пят[её]роч|pyaterochka|перекр[её]ст|perekrestok|магнит|magnit|лента|lenta|ашан|auchan|дикси|dixy|метро кэш|глобус|spar|самбери|азбука вкуса|лавка/i, 'Продукты'],
  [/еда|eda|delivery|самокат|кофе|coffee|кафе|cafe|ресторан|бургер|burger|kfc|rostic|вкусно|додо|dodo|шоколадниц|starbucks|кулинар|пицц|pizza|суши|sushi/i, 'Кафе и доставка'],
  [/такси|taxi|uber|метро|metro|транспорт|тройка|troika|ржд|rzd|аэрофлот|азс|лукойл|lukoil|газпромнефть|роснефть|shell|каршер|делимобиль|ситидрайв|самокат-шеринг|whoosh|urent|go\b/i, 'Транспорт'],
  [/ozon|озон|wildberries|вайлдберри|wb\b|маркет|market|aliexpress|алиэкспресс|lamoda|мегамаркет/i, 'Маркетплейсы'],
  [/плюс|plus|кинопоиск|kinopoisk|spotify|youtube|apple\.com|itunes|google|яндекс музык|ivi|okko|wink|premier|telegram premium|boosty|patreon/i, 'Подписки'],
  [/steam|hoyoverse|mihoyo|hoyolab|playstation|xbox|nintendo|xsolla|codashop|epic games|gryphline|hypergryph|perfect world|game/i, 'Игры'],
  [/мтс|mts|билайн|beeline|мегафон|megafon|теле2|tele2|t2\b|yota|ростелеком|интернет|дом\.ру/i, 'Связь'],
  [/аптек|apteka|клиник|стоматолог|здоров|медси|инвитро|гемотест|eapteka/i, 'Здоровье'],
  [/леруа|leroy|икеа|ikea|hoff|obi|жкх|жку|квартплат|мосэнерго|электроэнерг/i, 'Дом'],
  [/zara|uniqlo|h&m|спортмастер|befree|gloria|o'stin|adidas|nike|ламода/i, 'Одежда'],
];
function spendCat(x) {
  if (x.sign > 0) return 'Поступления';
  const k = String(x.merchant || '').toLowerCase();
  if (data.spendMap && data.spendMap[k]) return data.spendMap[k];
  if (/^(перевод|перевели)|[а-я]+ [а-я]\.?$/i.test(x.merchant || '')) return 'Переводы';
  const r = SP_RULES.find(([re]) => re.test(k));
  return r ? r[1] : 'Прочее';
}
let spendBusy = false;
async function spendPull() {
  const k = binding?.key();
  const say = t => { const s = $('spSay'); if (s) s.textContent = t; };
  if (!k) { say('не подключено: в боте /moneylink — открой ссылку оттуда'); return; }
  if (spendBusy) return;
  const cfg = sync;
  const stored = localStorage.getItem(LSM+'_sync');
  if (stored !== (cfg ? JSON.stringify(cfg) : null)) return;
  spendBusy = true;
  const current = () => alexLocal.current() && k === binding.key() && cfg === sync &&
    stored === localStorage.getItem(LSM+'_sync');
  try {
    if (!await binding.verify(PUSH_API + '/api/money/inbox', {'X-Money-Key': k}, k, current) || !current()) return;
    const r = await fetch(PUSH_API + '/api/money/inbox?binding=1', { headers: { 'X-Money-Key': k }, redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store', signal: abortIn(12000) });
    const d = await r.json();
    if (!current()) return;
    if (r.status === 403) binding.reject();
    if (!r.ok || !d?.ok || !Array.isArray(d.list) || !d.list.every(x=>Number.isSafeInteger(x?.id) && x.id>0)) {
      say('Не удалось получить расходы. Проверь подключение.');
      return;
    }
    if (!await binding.accept(d.profile,k,current) || !current()) return;
    if (!data.spend) data.spend = [];
    let n = 0;
    (d.list || []).forEach(x => {
      if (data.spend.some(y => y.id === x.id)) return;
      const rec = { id: x.id, t: x.t, amount: x.amount, sign: x.sign, merchant: x.merchant || '', balance: x.balance };
      rec.cat = spendCat(rec);
      data.spend.push(rec);
      // игры — заодно в «Донат»
      if (rec.cat === 'Игры' && rec.sign < 0) {
        if (!data.games) data.games = [];
        data.games.push({ id: 'n' + rec.id, date: new Date(rec.t).toISOString().slice(0, 10), game: 'Другое', amount: rec.amount, what: rec.merchant + ' (из уведомления)' });
      }
      n++;
    });
    if (n) { save(); renderSpend(); }
    else if (d.list.length) {
      // После ошибки записи в памяти могут остаться ещё не сохранённые операции.
      const saved = JSON.parse(localStorage.getItem(LSM) || '{}');
      if (!d.list.every(x=>saved.spend?.some(y=>y.id===x.id))) save();
    }
    if (!current()) return;
    if ((d.list || []).length) await fetch(PUSH_API + '/api/money/inbox/ack?binding=1', { method: 'POST', redirect:'error', referrerPolicy:'no-referrer',
      headers: { 'Content-Type': 'application/json', 'X-Money-Key': k }, body: JSON.stringify({ ids: d.list.map(x => x.id) }) });
    say(n ? 'новых: ' + n : 'новых нет · ' + new Date().toTimeString().slice(0, 5));
  } catch (e) { say('не вышло: ' + e.message); } finally { spendBusy = false; }
}
function renderSpend() {
  if (!data.spend) data.spend = [];
  const месяцы = [...new Set(data.spend.map(x => new Date(x.t).toISOString().slice(0, 7)))].sort().reverse();
  const тек = new Date().toISOString().slice(0, 7);
  if (!месяцы.includes(тек)) месяцы.unshift(тек);
  const sel = $('spMonth');
  const выбран = sel.value || тек;
  sel.innerHTML = месяцы.map(m => '<option value="' + m + '"' + (m === выбран ? ' selected' : '') + '>' + MONTHS[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + '</option>').join('');
  const мес = data.spend.filter(x => new Date(x.t).toISOString().slice(0, 7) === выбран);
  const расход = мес.filter(x => x.sign < 0), приход = мес.filter(x => x.sign > 0);
  const сумма = l => l.reduce((s, x) => s + x.amount, 0);
  const поКат = {};
  расход.forEach(x => { поКат[x.cat] = (поКат[x.cat] || 0) + x.amount; });
  const всего = сумма(расход) || 1;
  const цвет = c => PALETTE[SP_CATS.indexOf(c) % PALETTE.length] || '#a3a8b8';
  $('spSum').innerHTML = '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:8px"><span>потрачено <b>' + fmt(сумма(расход)) + ' ₽</b></span>' +
    '<span>поступило <b style="color:#8fd6a8">' + fmt(сумма(приход)) + ' ₽</b></span><span class="hint" style="margin:0">операций ' + мес.length + '</span></div>' +
    Object.entries(поКат).sort((a, b) => b[1] - a[1]).map(([c, s]) =>
      '<div style="display:flex;align-items:center;gap:8px;margin:3px 0"><span style="min-width:130px">' + esc(c) + '</span>' +
      '<div class="gbar" style="flex:1;margin:0"><div class="gfill" style="width:' + Math.round(s / всего * 100) + '%;background:' + цвет(c) + '"></div></div>' +
      '<span style="min-width:90px;text-align:right">' + fmt(s) + ' ₽</span></div>').join('');
  const box = $('spList'); box.innerHTML = '';
  мес.slice().sort((a, b) => b.t - a.t).forEach(x => {
    const r = document.createElement('div'); r.className = 'addrow';
    const д = new Date(x.t);
    r.innerHTML = '<span style="min-width:92px" class="hint">' + String(д.getDate()).padStart(2, '0') + '.' + String(д.getMonth() + 1).padStart(2, '0') + ' ' + д.toTimeString().slice(0, 5) + '</span>' +
      '<span style="flex:1;min-width:120px">' + esc(x.merchant || '—') + '</span>' +
      '<b style="min-width:90px;text-align:right;color:' + (x.sign > 0 ? '#8fd6a8' : 'inherit') + '">' + (x.sign > 0 ? '+' : '−') + fmt(x.amount) + ' ₽</b>';
    const s = document.createElement('select'); s.className = 'gsel';
    s.innerHTML = SP_CATS.map(c => '<option' + (c === x.cat ? ' selected' : '') + '>' + c + '</option>').join('');
    s.onchange = () => {
      x.cat = s.value;
      // запомнить для этого магазина и разнести на его прошлые траты
      if (!data.spendMap) data.spendMap = {};
      const k = String(x.merchant || '').toLowerCase();
      if (k) { data.spendMap[k] = s.value; data.spend.forEach(y => { if (String(y.merchant || '').toLowerCase() === k && y.sign < 0) y.cat = s.value; }); }
      save(); renderSpend();
    };
    const del = document.createElement('button'); del.className = 'xbtn'; del.textContent = '✕';
    twoStepDel(del, '✕', () => { data.spend = data.spend.filter(y => y.id !== x.id); save(); renderSpend(); });
    r.append(s, del); box.appendChild(r);
  });
  if (!мес.length) box.innerHTML = '<div class="hint">В этом месяце трат из уведомлений нет.</div>';
}
$('spMonth').onchange = renderSpend;
$('spPull').onclick = spendPull;
// забирать и без открытой вкладки: при входе, при возврате, раз в 10 минут
spendPull();
setInterval(spendPull, 10 * 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') spendPull(); });
