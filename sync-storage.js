// Общие проверки для облака задач и расходов. Идентификатор npoint остаётся секретом подключения.
const syncStorage = (() => {
  const options = {redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'};
  function current(storageKey, cfg) {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return JSON.stringify(saved) === JSON.stringify(cfg);
    } catch { return false; }
  }
  function endpoint(cfg, write) {
    if (typeof cfg?.np === 'string' && /^[a-z0-9]{6,64}$/i.test(cfg.np))
      return 'https://api.npoint.io/' + cfg.np;
    const bin = cfg?.bin || cfg?.b;
    if (!cfg?.np && typeof bin === 'string' && /^[a-z0-9]{6,64}$/i.test(bin) &&
        typeof (cfg.key || cfg.k) === 'string' && (cfg.key || cfg.k).trim())
      return 'https://api.jsonbin.io/v3/b/' + bin + (write ? '' : '/latest');
    throw Error('Некорректный код подключения');
  }
  async function read(cfg, kind) {
    const url = endpoint(cfg, false);
    const headers = cfg.np ? {} : {'X-Master-Key':cfg.key || cfg.k};
    const response = await fetch(url, {...options,headers,signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw Error('HTTP ' + response.status);
    const raw = await response.json();
    const record = cfg.np ? raw : raw?.record ?? raw;
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        (Object.keys(record).length && (!Array.isArray(record[kind]) ||
          ('tasks' in record && 'periods' in record))))
      throw Error('Неверный тип хранилища');
    return record;
  }
  return {current,endpoint,read,options};
})();
