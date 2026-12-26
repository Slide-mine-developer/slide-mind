// Показывает состояние, которое прислал главный процесс (см. glass.js)
(() => {
  const $ = (id) => document.getElementById(id);
  let target = 0, shown = 0, frame = 0, buttonsKey = '';

  function place() {
    const px = 18 + (548 - 8) * shown; // ползунок не выходит за края дорожки
    $('fill').style.width = px + 'px';
    $('knob').style.left = px + 'px';
  }
  function step() {
    shown += (target - shown) * 0.14;
    if (Math.abs(target - shown) < 0.001) shown = target;
    place();
    frame = shown === target ? 0 : requestAnimationFrame(step);
  }

  function render(s) {
    if (!s) return;
    if (s.lang) document.documentElement.lang = s.lang;
    $('title').textContent = s.title || 'Slide-Mind';
    $('sub').textContent = s.sub || '';
    $('points').replaceChildren(...(s.points || []).map((p) => { const li = document.createElement('li'); li.textContent = p; return li; }));
    $('detail').textContent = s.detail || '';
    $('detail').hidden = !s.detail;
    $('prog').hidden = s.mode !== 'progress';
    $('status').textContent = s.status || '';
    $('min').hidden = s.mode === 'error';
    if (s.mode === 'progress') {
      const next = Math.max(0, Math.min(1, s.progress || 0));
      if (next < target) shown = next; // повторная попытка: начинаем заново
      target = next;
      $('track').setAttribute('aria-valuenow', String(Math.round(target * 100)));
      if (!frame) frame = requestAnimationFrame(step);
    }
    // кнопки не пересоздаём при каждом обновлении прогресса, чтобы не терять фокус
    const key = JSON.stringify(s.buttons || []);
    if (key !== buttonsKey) {
      buttonsKey = key;
      $('buttons').replaceChildren(...(s.buttons || []).map((b) => {
        const el = document.createElement('button');
        el.textContent = b.label;
        if (b.primary) el.className = 'primary';
        el.addEventListener('click', () => window.glass.act(b.id));
        return el;
      }));
      const main = $('buttons').querySelector('.primary');
      if (main) main.focus({ focusVisible: false });
    }
  }

  $('min').addEventListener('click', () => window.glass.act('min'));
  $('close').addEventListener('click', () => window.glass.act('close'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.glass.act('close'); });
  place();
  window.glass.onState(render);
  window.glass.get().then(render);
})();
