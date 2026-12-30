// Показ на двух экранах: зрителям слайд (главное окно), докладчику отдельное окно с заметками. Вид окна в renderer/presenter.*
const { BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { pickScreens, seenBounds } = require('./features.js');

let show = null; // { win, main, back, ids }
const alive = () => !!show && !show.win.isDestroyed();

// true: окно докладчика открыто, а главное окно стоит на экране для зрителей
async function openPresenter(main) {
  closePresenter();
  const at = pickScreens(screen.getAllDisplays(), screen.getDisplayMatching(main.getBounds()).id);
  if (!at) return false;
  const win = new BrowserWindow({
    ...at.notes.bounds, fullscreen: true, show: false, autoHideMenuBar: true, backgroundColor: '#17120e', title: 'Slide-Mind',
    icon: path.join(__dirname, 'renderer', 'assets', process.platform === 'win32' ? 'icon.ico' : 'logo.png'),
    webPreferences: { preload: path.join(__dirname, 'presenter-preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  const s = show = { win, main, ids: [at.notes.id, at.slides.id], back: { bounds: main.getNormalBounds(), max: main.isMaximized(), full: main.isFullScreen() } };
  // закрыли окно докладчика сами: показ тоже заканчивается
  win.on('closed', () => { if (show !== s) return; show = null; if (!main.isDestroyed()) { main.webContents.send('present:act', 'end'); putBack(s); } });
  try { await win.loadFile(path.join(__dirname, 'renderer', 'presenter.html')); } catch { /* окно закрыли во время загрузки */ }
  if (show !== s || main.isDestroyed()) return false;
  if (s.back.full) { // окно на весь экран Windows на другой монитор не перенесёт
    await new Promise((ok) => { main.once('leave-full-screen', () => setTimeout(ok, 50)); main.setFullScreen(false); });
    if (show !== s || main.isDestroyed()) return false;
  }
  if (main.isMaximized()) main.unmaximize();
  const { x, y, width, height } = at.slides.workArea, spot = { x: x + 40, y: y + 40, width: Math.min(1280, width - 80), height: Math.min(840, height - 80) };
  // второй раз: при разном масштабе экранов Windows после переезда меняет размер окна
  main.setBounds(spot); main.setBounds(spot);
  main.setFullScreen(true); // не из страницы: ей нужен свежий щелчок мыши, а он мог устареть
  win.show(); win.focus();
  return true;
}

// Главное окно возвращается туда, где было до показа
function putBack({ main, back }) {
  if (main.isDestroyed()) return;
  const go = () => { if (main.isDestroyed()) return; const b = seenBounds(back.bounds, screen.getAllDisplays().map((d) => d.workArea)); main.setBounds(b); main.setBounds(b); if (back.max) main.maximize(); if (back.full) main.setFullScreen(true); };
  if (main.isFullScreen()) { main.once('leave-full-screen', () => setTimeout(go, 50)); main.setFullScreen(false); } else go();
}
function closePresenter() {
  const s = show; show = null;
  if (!s) return;
  if (!s.win.isDestroyed()) s.win.destroy();
  putBack(s);
}

const fromMain = (e) => !!show && !show.main.isDestroyed() && e.sender === show.main.webContents;
const fromNotes = (e) => alive() && e.sender === show.win.webContents;
ipcMain.handle('present:open', (e) => openPresenter(BrowserWindow.fromWebContents(e.sender)));
ipcMain.handle('present:close', (e) => { if (fromMain(e)) closePresenter(); });
ipcMain.on('present:state', (e, state) => { if (fromMain(e) && alive()) show.win.webContents.send('present:state', state); });
ipcMain.on('present:act', (e, id) => { if (fromNotes(e) && ['next', 'skip', 'prev', 'end'].includes(id)) show.main.webContents.send('present:act', id); });

// Отключили один из экранов: показ продолжается на оставшемся, окно вернётся на место в конце
function watchScreens() {
  screen.on('display-removed', (_e, d) => {
    if (!alive() || !show.ids.includes(d.id)) return;
    const s = show; show = null; s.win.destroy(); show = s; // без show обработчик closed не примет это за конец показа
    s.main.webContents.send('present:act', 'lost');
  });
}

module.exports = { closePresenter, watchScreens };
