// Одна локальная история на профиль браузера. Ключ в ссылке проверяем до записи.
function inboxBinding(field, tag) {
  const scope=globalThis.alexLocal;
  const marker = scope ? scope.key('alextask_inbox_profile_v1') : 'alextask_inbox_profile_v1';
  const hash = /^#(inbox|mkey)=([0-9a-f]{32})$/.exec(location.hash);
  let pending = hash && hash[1] === tag ? hash[2] : null;
  if (pending) history.replaceState(null, '', location.pathname + location.search);
  const read = key => localStorage.getItem(key);
  let initial = read(field);
  let bound = read(marker);
  const unchanged = () => read(field) === initial && (!bound || read(marker) === bound);

  function bind(profile, key, current) {
    if (scope && (!scope.current() || scope.profile!==profile)) return false;
    if (!current() || !unchanged() || key !== (pending || initial)) return false;
    if (profile !== 'owner' && !/^[a-f0-9]{32}$/.test(profile)) return false;
    // До разделения профилей подключить можно было только владельца.
    const saved = read(marker) || ((read('alexey_todo_v1_inbox_key') || read('alexey_money_v1_mkey')) ? 'owner' : null);
    if (saved && saved !== profile) {
      if (pending) alert('Эта ссылка принадлежит другому пользователю. Открой её в отдельном профиле браузера. Текущая привязка сохранена.');
      pending = null;
      return false;
    }
    if (pending && initial && initial !== pending &&
        !confirm('Ссылка проверена. Заменить ключ этого профиля на устройстве?')) {
      pending = null;
      return false;
    }
    if (!current() || !unchanged()) return false;
    if (!read(marker)) localStorage.setItem(marker, profile);
    if (read(marker) !== profile) return false;
    if (pending && pending !== initial) localStorage.setItem(field, pending);
    initial = key;
    bound = profile;
    pending = null;
    return unchanged();
  }
  return {
    key: () => unchanged() ? pending || initial : null,
    reject() {
      if (pending) alert('Ссылка недействительна или отозвана. Предыдущая привязка сохранена.');
      pending = null;
    },
    async verify(base, headers, key, current) {
      if (!pending) return current();
      const response = await fetch(base + '/binding?binding=1', {
        headers, redirect:'error', referrerPolicy:'no-referrer', cache:'no-store',
        signal:AbortSignal.timeout(12000)
      });
      if (!current()) return false;
      if (response.status === 403) this.reject();
      if (!response.ok) return false;
      const result = await response.json();
      return result?.ok && await this.accept(result.profile, key, current) && current();
    },
    async accept(profile, key, current) {
      // Worker 61 до разделения профилей возвращал только список владельца.
      if (profile === undefined && !pending && scope?.profile === 'owner' &&
          read('ax_shared_v1') !== '1' && key === initial) profile = 'owner';
      if (navigator.locks) return navigator.locks.request('alextask-inbox-binding', () => bind(profile, key, current));
      if (!read(marker) && profile !== 'owner') {
        if (pending) alert('Для подключения дополнительного профиля нужен браузер с поддержкой Web Locks.');
        pending = null;
        return false;
      }
      return bind(profile, key, current);
    }
  };
}
