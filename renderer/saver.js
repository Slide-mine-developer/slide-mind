/* Очередь сохранения проектов. Помнит сам изменённый проект, а не «текущий»: можно уйти в другой, и правка не потеряется.
 * Без экрана и Electron, запись передаётся снаружи. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SAVER = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  // write(проект) возвращает { id, updated }
  function make(write) {
    const dirty = new Set();
    let tail = Promise.resolve();
    const run = async () => {
      const list = [...dirty]; let err = null;
      dirty.clear();
      for (const d of list) {
        try { const r = await write(d); d.id = r.id; d.updated = r.updated; }
        catch (e) { dirty.add(d); err = err || e; } // правка остаётся в очереди до следующей попытки
      }
      if (err) throw err;
    };
    // Записи идут строго по одной: иначе новый проект без id сохранился бы дважды
    const save = () => (tail = tail.then(run, run));
    return {
      mark: (d) => { dirty.add(d); },
      drop: (d) => { dirty.delete(d); },
      clean: () => !dirty.size,
      save,
      // До конца: вместе с правками, сделанными во время записи
      flush: async () => { do await save(); while (dirty.size); },
    };
  }
  /* Ответ ИИ приходит через полминуты, а проект к этому времени могли закрыть, открыть заново или уйти в другой.
   * Кладём его туда, откуда спросили. edit(проект) вносит правку и возвращает false, если класть некуда.
   * Итог: 'open' — проект на экране, 'disk' — записано в файл, null — проекта или места в нём уже нет */
  async function land(d, edit, { current, flush, load, write }) {
    const open = () => { const c = current(); return c && (c === d || (d.id && c.id === d.id)) ? c : null; };
    const put = (p, where) => (edit(p) === false ? null : where);
    if (!open()) await flush(); // последние правки закрытого проекта должны быть в файле до чтения
    if (open()) return put(open(), 'open');
    let p;
    try { p = await load(d.id); } catch { return null; } // проект удалён
    if (!put(p, 'disk')) return null;
    const r = await write(p), c = open();
    // проект открыли во время записи и прочитали ещё без ответа
    return c && c.updated !== r.updated ? put(c, 'open') : 'disk';
  }
  return { make, land };
});
