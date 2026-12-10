#!/usr/bin/env node
'use strict';

import fs from 'fs';
import path from 'path';
import { pathToFileURL, fileURLToPath } from 'url';
import { createRequire } from 'module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

const failures = [];
const warnings = [];

function fail(msg) {
  failures.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}
function ok(msg) {
  console.log('OK', msg);
}

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

const idRe = /getElementById\(\s*['"]([^'"]+)['"]\s*\)/g;
const ids = new Set();
let m;
while ((m = idRe.exec(js))) ids.add(m[1]);
const missingIds = [...ids].filter(id => !new RegExp(`\\bid=["']${id}["']`).test(html));
if (missingIds.length) fail(`HTML eksik id: ${missingIds.join(', ')}`);
else ok(`${ids.size} getElementById hedefi HTML'de var`);

for (const file of ['index.html', 'style.css', 'script.js', 'assets/logo.png', 'assets/app-icon.ico', 'electron/main.js', 'electron/preload.js']) {
  if (!fs.existsSync(path.join(root, file))) fail(`Dosya yok: ${file}`);
}
ok('Temel dosyalar mevcut');

const photoBlock = js.match(/const PHOTO_FILES = \{[\s\S]*?\n\};/);
if (photoBlock) {
  const roomKeys = [...photoBlock[0].matchAll(/^\s*(\d+):/gm)].map(x => x[1]);
  for (const no of roomKeys) {
    const files = [...photoBlock[0].matchAll(new RegExp(`${no}:\\s*\\[([^\\]]+)\\]`, 'g'))][0];
    if (!files) continue;
    const names = [...files[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
    const pad = String(no).padStart(2, '0');
    for (const name of names) {
      const rel = `assets/rooms/oda-${pad}/${name}.jpg`;
      if (!fs.existsSync(path.join(root, rel))) fail(`Görsel yok: ${rel}`);
    }
  }
  ok('Oda galeri görselleri tamam');
}

for (let i = 1; i <= 14; i += 1) {
  const pad = String(i).padStart(2, '0');
  const hero = path.join(root, `assets/rooms/oda-${pad}/hero.jpg`);
  if (!fs.existsSync(hero)) fail(`Hero yok: oda-${pad}`);
}
ok('14 oda hero.jpg kontrolü');

// electron.exe yalnızca Windows'ta beklenir; diğer sistemlerde uyarı olarak geçilir.
const report = process.platform === 'win32' ? fail : warn;
if (!fs.existsSync(path.join(root, 'node_modules/electron/dist/electron.exe'))) {
  report('electron.exe eksik — Masaustu.bat veya scripts/ensure-electron.ps1 çalıştırın');
} else ok('electron.exe hazır');

const pathTxt = path.join(root, 'node_modules/electron/path.txt');
if (!fs.existsSync(pathTxt)) report('electron path.txt eksik — postinstall veya ensure-electron çalıştırın');
else ok('electron path.txt hazır');

const { JSDOM } = (await (async () => {
  try {
    return await import('jsdom');
  } catch {
    warn('jsdom yok — mantık testleri atlandı (opsiyonel)');
    return null;
  }
})()) || {};

if (JSDOM) {
  const htmlWithScript = html.replace(
    '</body>',
    `<script type="text/javascript">\n${js}\n</script>\n</body>`,
  );
  const dom = new JSDOM(htmlWithScript, {
    url: pathToFileURL(path.join(root, 'index.html')).href,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  await new Promise(r => setTimeout(r, 1500));
  const login = dom.window.document.getElementById('login');
  const app = dom.window.document.getElementById('app');
  if (!login || !app) fail('login/app DOM bulunamadı');
  else ok('DOM login/app yüklendi');

  const form = dom.window.document.getElementById('login-form');
  if (form) {
    const user = form.querySelector('[name="username"]');
    const pass = form.querySelector('[name="password"]');
    user.value = 'admin';
    pass.value = 'atalife';
    form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(r => setTimeout(r, 1200));
    if (dom.window.document.documentElement.dataset.screen !== 'app') {
      const err = dom.window.document.getElementById('login-error');
      fail(`Giriş başarısız: ${err && !err.hidden ? err.textContent : 'bilinmeyen'}`);
    } else ok('admin/atalife ile giriş simülasyonu');
  }
}

console.log('\n--- Özet ---');
warnings.forEach(w => console.log('UYARI:', w));
if (failures.length) {
  failures.forEach(f => console.error('HATA:', f));
  process.exit(1);
}
console.log('Tüm kontroller geçti (' + warnings.length + ' uyarı).');
process.exit(0);