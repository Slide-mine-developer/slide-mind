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
  return { make };
});
