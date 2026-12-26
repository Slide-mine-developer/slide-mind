// «Стеклянное» окно Slide-Mind: скачивание обновления и ошибки. Вид окна в renderer/glass.*
const { BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let win = null;
let state = {};
let onAction = null;

const alive = () => !!win && !win.isDestroyed();

// state: { mode: 'progress' | 'error', title, sub, points[], status, progress 0..1 | null, detail, buttons: [{ id, label, primary }], closable }
function openGlass(next, handler, parent) {
  const owner = parent && !parent.isDestroyed() ? parent : null;
  state = next;
  onAction = handler;
  if (alive()) {
    win.webContents.send('glass:state', state);
    win.show();
    return win;
  }
  win = new BrowserWindow({
    width: 760, height: 512, useContentSize: true,
    frame: false, resizable: false, maximizable: false, fullscreenable: false,
    parent: next.mode === 'error' ? owner || undefined : undefined,
    show: false, backgroundColor: '#0d0d0f', title: 'Slide-Mind',
    icon: path.join(__dirname, 'renderer', 'assets', process.platform === 'win32' ? 'icon.ico' : 'logo.png'),
    webPreferences: { preload: path.join(__dirname, 'glass-preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  const w = win;
  w.once('ready-to-show', () => { if (!w.isDestroyed()) w.show(); });
  // Alt+F4 и закрытие с панели задач считаем нажатием на крестик
  w.on('close', () => { const f = onAction; onAction = null; if (win === w) win = null; if (f) f('close'); });
  if (owner) owner.once('closed', () => { if (!w.isDestroyed()) w.close(); });
  w.loadFile(path.join(__dirname, 'renderer', 'glass.html'));
  return w;
}

function patchGlass(part) {
  state = { ...state, ...part };
  if (alive()) win.webContents.send('glass:state', state);
}

function closeGlass() {
  onAction = null;
  if (alive()) win.close();
}

const fromGlass = (e) => alive() && e.sender === win.webContents;
ipcMain.handle('glass:get', (e) => (fromGlass(e) ? state : null));
ipcMain.on('glass:action', (e, id) => {
  if (!fromGlass(e)) return;
  if (id === 'min') return win.minimize();
  if (id === 'close') return win.close();
  if (onAction) onAction(String(id));
});

module.exports = { openGlass, patchGlass, closeGlass, glassOpen: alive };
