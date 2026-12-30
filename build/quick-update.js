/* Обновляет установленную программу прямо из этой папки, без установщика. Запускает quick-update.bat.
 * SLIDE_MIND_EXE и SLIDE_MIND_DATA передаёт кнопка в программе: какую копию обновить и где её данные. */
const fs = require('fs'), path = require('path');
const { spawn, spawnSync } = require('child_process');
const { compare, pack } = require('../devupdate.js');

const project = path.join(__dirname, '..');
const home = path.join(process.env.APPDATA, 'slide-mind');
const exe = process.env.SLIDE_MIND_EXE || path.join(process.env.LOCALAPPDATA, 'Programs', 'slide-mind', 'Slide-Mind.exe');
const data = process.env.SLIDE_MIND_DATA || home;
const asar = path.join(path.dirname(exe), 'resources', 'app.asar'), fresh = asar + '.new', old = asar + '.old';
const say = (s) => console.log(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Просим программу закрыться как обычно: она сама сохранит открытый проект
function closeApp() {
  const ps = `$p = @(Get-Process -Name Slide-Mind -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $env:SM_EXE })
$p | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { [void]$_.CloseMainWindow() }
$end = (Get-Date).AddSeconds(60)
while (@($p | Where-Object { -not $_.HasExited }).Count -and (Get-Date) -lt $end) { Start-Sleep -Milliseconds 150 }
exit @($p | Where-Object { -not $_.HasExited }).Count`;
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { env: { ...process.env, SM_EXE: exe }, stdio: 'ignore' });
  if (r.status !== 0) throw new Error('Программа не закрылась. Закройте её сами и запустите обновление ещё раз.');
}

// Антивирус может на секунду занять файл, поэтому пробуем несколько раз
async function rename(a, b) {
  for (let i = 0; ; i++) {
    try { return fs.renameSync(a, b); } catch (e) { if (i > 20) throw e; await sleep(250); }
  }
}

async function main() {
  if (!fs.existsSync(asar)) {
    // прошлое обновление оборвалось между двумя переименованиями: возвращаем прежнюю версию
    if (fs.existsSync(old)) fs.renameSync(old, asar);
    else throw new Error('Slide-Mind не установлен. Первый раз поставьте его через build-exe.bat.');
  }
  // По этой записи программа узнаёт, где папка проекта, и показывает кнопку «Обновить»
  fs.mkdirSync(data, { recursive: true });
  fs.writeFileSync(path.join(data, 'dev.json'), JSON.stringify({ project }));

  const electron = String(spawnSync(exe, ['-p', 'process.versions.electron'], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } }).stdout || '').trim();
  const d = compare(project, asar, electron);
  if (!d.changed.length && !d.stop) return say('Уже установлена последняя версия, обновлять нечего.');
  if (d.stop) throw new Error(`Изменились ${d.stop === 'deps' ? 'библиотеки' : 'версия Electron'}: здесь нужен полный установщик, запустите build-exe.bat.`);

  say(`Изменено файлов: ${d.changed.length}`);
  for (const f of d.changed.slice(0, 12)) say('  ' + f);
  if (d.changed.length > 12) say(`  и ещё ${d.changed.length - 12}`);
  pack(project, asar, fresh);
  if (compare(project, fresh).changed.length) throw new Error('Новая версия собралась с ошибкой, программа не тронута.');
  say('Закрываю программу...');
  closeApp();
  await rename(asar, old);
  try { await rename(fresh, asar); } catch (e) { fs.renameSync(old, asar); throw e; }
  try { fs.rmSync(old, { force: true }); } catch { /* удалится в следующий раз */ }

  const env = { ...process.env };
  delete env.SLIDE_MIND_EXE; delete env.SLIDE_MIND_DATA;
  spawn(exe, path.resolve(data) === path.resolve(home) ? [] : ['--user-data-dir=' + data], { env, cwd: path.dirname(exe), detached: true, stdio: 'ignore' }).unref();
  say(`Готово: Slide-Mind ${d.version} обновлён и открывается.`);
}

main().catch((e) => {
  try { fs.rmSync(fresh, { force: true }); } catch { /* не мешает */ }
  console.error('\nНе получилось: ' + (e && e.message || e));
  process.exitCode = 1;
});
