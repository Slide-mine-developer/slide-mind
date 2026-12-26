// Собирает окно установщика SetupUI.exe компилятором C#, который есть в каждой Windows 10 и 11
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

module.exports = function compileSetupUi() {
  const net = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319');
  const out = path.join(__dirname, 'SetupUI.exe');
  fs.rmSync(out, { force: true });
  try {
    execFileSync(path.join(net, 'csc.exe'), [
      '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001', `/out:${out}`,
      `/win32icon:${path.join(__dirname, '..', 'icon.ico')}`, `/win32manifest:${path.join(__dirname, 'app.manifest')}`,
      `/resource:${path.join(__dirname, 'bg.png')},bg.png`, `/resource:${path.join(__dirname, '..', '..', 'renderer', 'assets', 'logo-128.png')},icon.png`,
      `/lib:${path.join(net, 'WPF')}`, '/r:PresentationFramework.dll', '/r:PresentationCore.dll', '/r:WindowsBase.dll', '/r:System.Xaml.dll',
      path.join(__dirname, 'SetupUI.cs'),
    ], { encoding: 'utf8' });
  } catch (e) {
    throw new Error('Окно установщика не собралось:\n' + (e.stdout || e.message));
  }
  return out;
};
if (require.main === module) console.log(module.exports());
