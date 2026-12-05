const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const kok = path.join(__dirname, '..');
const betik = path.join(kok, 'scripts', 'surum-esitle.cjs');
const DOSYALAR = ['package.json', 'src-tauri/tauri.conf.json', 'src-tauri/Cargo.toml', 'src-tauri/Cargo.lock'];

function kopya() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'surum-'));
  fs.mkdirSync(path.join(d, 'scripts'));
  fs.mkdirSync(path.join(d, 'src-tauri'));
  fs.copyFileSync(betik, path.join(d, 'scripts', 'surum-esitle.cjs'));
  for (const f of DOSYALAR) fs.copyFileSync(path.join(kok, f), path.join(d, f));
  return d;
}
const calistir = (d, ...a) => spawnSync(process.execPath, [path.join(d, 'scripts', 'surum-esitle.cjs'), ...a], { encoding: 'utf8' });

test('gerçek depo: türetilen dosyalar package.json ile uyumlu', () => {
  const r = calistir(kok, '--kontrol');
  assert.equal(r.status, 0, r.stderr);
});

test('uyuşmazlık --kontrol ile yakalanır, eşitleme düzeltir', () => {
  const d = kopya();
  const p = path.join(d, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(p, 'utf8'));
  pkg.version = '9.8.7';
  fs.writeFileSync(p, JSON.stringify(pkg));
  assert.equal(calistir(d, '--kontrol').status, 1);
  assert.equal(calistir(d).status, 0);
  assert.equal(calistir(d, '--kontrol').status, 0);
  assert.match(fs.readFileSync(path.join(d, 'src-tauri/tauri.conf.json'), 'utf8'), /"version": "9\.8\.7"/);
  assert.match(fs.readFileSync(path.join(d, 'src-tauri/Cargo.toml'), 'utf8'), /^version = "9\.8\.7"/m);
});

test('«v» önekli sürüm reddedilir', () => {
  const d = kopya();
  const p = path.join(d, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(p, 'utf8'));
  pkg.version = 'v1.0.0';
  fs.writeFileSync(p, JSON.stringify(pkg));
  assert.equal(calistir(d, '--kontrol').status, 1);
});
