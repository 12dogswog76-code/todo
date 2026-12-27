// Сначала определяем владельца локальных данных, затем запускаем личные разделы.
(() => {
  const marker = 'alextask_inbox_profile_v1';
  const shared = 'ax_shared_v1', tab = 'ax_tab_v1';
  const money = document.documentElement.dataset.sec === 'money';
  const section = money ? 'money' : 'todo';
  const tag = money ? 'mkey' : 'inbox';
  const field = money ? 'alexey_money_v1_mkey' : 'alexey_todo_v1_inbox_key';
  const read = key => localStorage.getItem(key);
  const valid = id => id === 'owner' || (typeof id === 'string' && /^[a-f0-9]{32}$/.test(id));
  const scoped = (profile,key) => profile === 'owner' ? key : 'ax_user_' + profile + ':' + key;
  const isShared = () => read(shared) === '1';
  const command = money ? '/moneylink' : '/tasklink';
  const login = 'Открой личную ссылку из Telegram. Команда для этого раздела — ' + command + '.';
  const root = document.querySelector('.wrap');
  const originalHash = location.hash;
  const link = /^#(inbox|mkey)=/.test(originalHash);
  if (link) history.replaceState(null,'',location.pathname+location.search);
  const generation = id => scoped(id,'ax_logout_v1');
  const session = () => {
    if (!isShared()) return 'owner';
    const id=sessionStorage.getItem(tab);
    if (!valid(id) || read(scoped(id,marker))!==id) return null;
    return sessionStorage.getItem(tab+'_generation')===read(generation(id)) ? id : null;
  };
  const oldKeys = () => read('alexey_todo_v1_inbox_key') || read('alexey_money_v1_mkey');
  const hasHistory = () => ['alexey_todo_v1','alexey_money_v1','alexey_todo_v1_sync','alexey_money_v1_sync']
    .some(k=>read(k)!==null);
  function notice(message) {
    const box=document.createElement('main');
    box.className='wrap';
    const title=document.createElement('h1'), text=document.createElement('p'), home=document.createElement('a');
    title.textContent=money?'Мои деньги':'Мои дела';
    text.textContent=message;
    home.href='./app.html'; home.textContent='К разделам';
    box.append(title,text,home);
    document.body.replaceChildren(box);
  }
  async function identify() {
    if (!link) return session();
    const match=/^#(inbox|mkey)=([0-9a-f]{32})$/.exec(originalHash);
    if (!match || match[1]!==tag) return null;
    const secret=match[2];
    const before=session();
    const base='https://alextask-push.12dogswog76.workers.dev/api/'+section+'/inbox';
    const options={
      headers:{[money?'X-Money-Key':'X-Inbox-Key']:secret},
      redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(12000)
    };
    let response=await fetch(base+'/binding?binding=1',options);
    // У прежнего Worker единственная очередь владельца. Проверяем ключ на его штатном GET.
    const legacy=response.status===404 && !isShared();
    if (legacy) response=await fetch(base+'?binding=1',options);
    if (!response.ok) return null;
    const result=await response.json();
    const ok=result?.ok===true;
    const profile=legacy && !Object.hasOwn(result,'profile') && Array.isArray(result.list)
      ? 'owner' : result?.profile;
    if (!ok || !valid(profile)) return null;
    function bind() {
      if (before!==session()) return null;
      if (profile!=='owner' && !isShared() && !oldKeys() && hasHistory()) {
        notice('На устройстве есть история без привязки. Сначала подключи её владельца или открой ссылку в отдельном профиле браузера.');
        return false;
      }
      const key=scoped(profile,field), old=read(key);
      if (old && old!==secret && !confirm('Ссылка проверена. Заменить ключ этого профиля на устройстве?')) return null;
      if (profile!=='owner' && !isShared()) {
        if (oldKeys() && !confirm('Включить режим общего устройства? Для входа в новой вкладке понадобится личная ссылка Telegram. Данные прежнего профиля сохранятся.')) return null;
        localStorage.setItem(shared,'1');
      }
      localStorage.setItem(scoped(profile,marker),profile);
      localStorage.setItem(key,secret);
      if (isShared()) {
        const stamp=read(generation(profile));
        if (stamp) sessionStorage.setItem(tab+'_generation',stamp);
        else sessionStorage.removeItem(tab+'_generation');
        sessionStorage.setItem(tab,profile);
      }
      return profile;
    }
    if (navigator.locks) return navigator.locks.request('alextask-inbox-binding',bind);
    return profile==='owner' && !isShared() ? bind() : null;
  }
  function start(profile) {
    if (profile===false) return;
    if (!valid(profile) || session()!==profile) return notice(login);
    const key=name=>scoped(profile,name);
    if (read(key(marker)) && read(key(marker))!==profile) return notice(login);
    const sharedAtStart=isShared();
    const current=()=>isShared()===sharedAtStart && session()===profile;
    globalThis.alexLocal=Object.freeze({profile,key,current});
    function check() {
      if (!current()) {
        document.body.hidden=true;
        location.reload();
      }
    }
    addEventListener('pageshow',check);
    addEventListener('storage',e=>{if(e.key===shared || e.key===generation(profile) || e.key===key(marker) || e.key===null)check()});
    addEventListener('pagehide',e=>{if(e.persisted)document.body.hidden=true});
    addEventListener('pageshow',e=>{if(e.persisted && current())document.body.hidden=false});
    if (isShared()) {
      const exit=document.createElement('button');
      exit.textContent='Выйти из профиля';
      exit.onclick=()=>{
        document.body.hidden=true;
        sessionStorage.removeItem(tab);
        sessionStorage.removeItem(tab+'_generation');
        try {localStorage.setItem(generation(profile),crypto.randomUUID())}
        catch {alert('Выход выполнен только в этой вкладке. Закрой остальные вкладки с личными данными.')}
        location.replace('./app.html');
      };
      root.querySelector('h1').append(exit);
    }
    const files=money ? ['money-app.js?v=10','finance.js?v=3'] : ['todo-app.js?v=14','work.js?v=1'];
    for (const file of [...files,'menu.js?v=7','install.js?v=3','states.js?v=1','home.js?v=13']) {
      const script=document.createElement('script');
      script.async=false;
      script.src=file;
      // menu.js создаёт ссылку в приложении. Прямому входу из браузера тоже нужен возврат.
      if (file.startsWith('menu.js')) script.onload=script.onerror=()=>{
        if(window.alextaskTitlebar===true) return;
        const header=root.querySelector(money?'h1':'.topbar');
        if(!header || header.querySelector('.dz-back')) return;
        const home=document.createElement('a');
        home.className='dz-back'; home.href='app.html'; home.textContent='← К разделам';
        header.prepend(home);
      };
      if (file===files[0]) script.onerror=()=>notice('Не удалось загрузить раздел. Обнови страницу после восстановления сети.');
      document.body.append(script);
    }
    root.hidden=false;
  }
  addEventListener('hashchange',()=>{if(/^#(inbox|mkey)=/.test(location.hash))location.reload()});
  root.hidden=true;
  identify().then(start).catch(()=>notice('Не удалось проверить профиль. Проверь подключение и доступ к хранилищу браузера. '+login));
})();
