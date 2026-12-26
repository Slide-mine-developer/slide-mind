// Вшивает иконку Slide-Mind в Slide-Mind.exe (без этого Windows показывает значок Electron).
// Работает без winCodeSign: берёт rcedit из node_modules. Если его нет, сборка не падает.
const path = require('path');
const fs = require('fs');

exports.default = async function afterPack(ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  require('./setup-ui/compile.js')();
  console.log('  • окно установщика собрано');
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const icon = path.join(ctx.packager.projectDir, 'build', 'icon.ico');
  if (!fs.existsSync(exe) || !fs.existsSync(icon)) return;
  try {
    const mod = await import('rcedit');
    const rcedit = mod.rcedit || mod.default || mod;
    await rcedit(exe, {
      icon,
      'version-string': { ProductName: 'Slide-Mind', FileDescription: 'Slide-Mind', CompanyName: 'Slide-Mind', LegalCopyright: 'Slide-Mind' },
      'file-version': ctx.packager.appInfo.version,
      'product-version': ctx.packager.appInfo.version,
    });
    console.log('  • иконка Slide-Mind вшита в exe');
  } catch (e) {
    console.log('  • иконку не вшили (' + (e && e.message) + '). Выполните: npm.cmd install');
  }
};
