/* Окно докладчика при показе на двух экранах. Слайды и заметки присылает главное окно (startPresent в renderer.js),
 * обратно уходят только нажатия: next, skip, prev, end */
const $ = (id) => document.getElementById(id);
const act = window.presenter.act;
let t0 = 0;

// Обратная сторона packNode из renderer.js: стили ставим через CSSOM, их CSP разрешает
function unpack(o) {
  if (typeof o === 'string') return document.createTextNode(o);
  const e = o.svg ? document.createElementNS('http://www.w3.org/2000/svg', o.tag) : document.createElement(o.tag);
  for (const [k, v] of o.attr) if (!/^on/i.test(k)) e.setAttribute(k, v);
  if (o.css) e.style.cssText = o.css;
  e.append(...o.kids.map(unpack));
  return e;
}

function tick() {
  const sec = t0 ? Math.max(0, Math.floor((Date.now() - t0) / 1000)) : 0;
  $('prTimer').textContent = [Math.floor(sec / 60), sec % 60].map((x) => String(x).padStart(2, '0')).join(':');
}
setInterval(tick, 500);

window.presenter.onState((s) => {
  if (s.cur) {
    document.documentElement.lang = s.lang;
    document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = I18N.t(s.lang, e.dataset.i18n); });
    t0 = s.t0; tick();
    $('prCurrent').replaceChildren(unpack(s.cur));
    $('prNext').replaceChildren(...(s.next ? [unpack(s.next)] : []));
    $('prNext').classList.toggle('hidden', !s.next); $('prEnd').classList.toggle('hidden', !!s.next);
    $('prCount').textContent = `${s.n} / ${s.total}`;
    $('prNotes').textContent = s.notes; $('prNotes').scrollTop = 0;
    $('prNotes').classList.toggle('hidden', !s.notes); $('prNoNotes').classList.toggle('hidden', !!s.notes);
  }
  // пункты, которых зрители ещё не видят, докладчику показываем бледно
  [...($('prCurrent').firstChild?.children || [])].forEach((e, i) => e.classList.toggle('pr-soon', !!s.hide[i]));
  $('prStep').textContent = s.step;
  $('prBack').disabled = !s.back; $('prFwd').disabled = !s.fwd;
});

$('prBack').addEventListener('click', () => act('prev'));
$('prFwd').addEventListener('click', () => act('next'));
$('prStop').addEventListener('click', () => act('end'));
document.addEventListener('keydown', (e) => {
  const reading = document.activeElement === $('prNotes') && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' '].includes(e.key);
  const pressing = document.activeElement?.tagName === 'BUTTON' && [' ', 'Enter'].includes(e.key); // кнопка сработает сама
  if (reading || pressing || e.ctrlKey || e.altKey) return;
  const id = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key) ? (e.shiftKey ? 'skip' : 'next')
    : ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key) ? 'prev' : e.key === 'Escape' ? 'end' : '';
  if (id) { e.preventDefault(); act(id); }
});
