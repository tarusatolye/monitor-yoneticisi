// Sürüm tek kaynaktan gelir: package.json "version" (masaüstü standardı §5).
//   node scripts/surum-esitle.cjs            → türetilen dosyaları package.json'a eşitler
//   node scripts/surum-esitle.cjs --kontrol  → hiçbir şey yazmaz; uyuşmazlıkta hata verir (çıkış kodu 1)
// `npm version` sırasında (version kancası) eşitler, `npm run build` öncesinde (prebuild) denetler.
// Sürüm biçimi A.B.C; «v» öneki yok:  npm version 0.2.0 --tag-version-prefix=
// Türetilenler: src-tauri/tauri.conf.json "version", src-tauri/Cargo.toml [package] version,
// src-tauri/Cargo.lock (bu paketin girdisi).
const fs = require('fs');
const path = require('path');

const kok = path.join(__dirname, '..');
const kontrolModu = process.argv.includes('--kontrol');
const pkg = JSON.parse(fs.readFileSync(path.join(kok, 'package.json'), 'utf8'));
const hatalar = [];
const yazilanlar = [];

if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) hatalar.push(`package.json sürümü A.B.C olmalı ("v" öneki yok): "${pkg.version}"`);

function esitle(gorece, donustur, aciklama) {
  const p = path.join(kok, gorece);
  if (!fs.existsSync(p)) { hatalar.push(`${gorece}: dosya yok`); return; }
  const eski = fs.readFileSync(p, 'utf8');
  const yeni = donustur(eski);
  if (yeni === null) { hatalar.push(`${gorece}: ${aciklama} bulunamadı`); return; }
  if (yeni === eski) return;
  if (kontrolModu) hatalar.push(`${gorece}: ${aciklama} package.json (${pkg.version}) ile uyuşmuyor — "npm run surum-esitle" çalıştırın`);
  else { fs.writeFileSync(p, yeni); yazilanlar.push(gorece); }
}

esitle('src-tauri/tauri.conf.json', (s) => (/^(\s*"version":\s*")[^"]*(")/m.test(s)
  ? s.replace(/^(\s*"version":\s*")[^"]*(")/m, `$1${pkg.version}$2`) : null), '"version" alanı');

esitle('src-tauri/Cargo.toml', (s) => (/^\[package\][\s\S]*?^version\s*=\s*"[^"]*"/m.test(s)
  ? s.replace(/(^\[package\][\s\S]*?^version\s*=\s*")[^"]*(")/m, `$1${pkg.version}$2`) : null), '[package] version');

esitle('src-tauri/Cargo.lock', (s) => {
  const re = new RegExp(`(name = "${pkg.name}"\\r?\\nversion = ")[^"]*(")`);
  return re.test(s) ? s.replace(re, `$1${pkg.version}$2`) : null;
}, `"${pkg.name}" paket girdisi`);

if (hatalar.length) {
  console.error('Sürüm uyuşmazlığı:\n - ' + hatalar.join('\n - '));
  process.exit(1);
}
if (yazilanlar.length) console.log(`Sürüm ${pkg.version} → ${yazilanlar.join(', ')}`);
else if (kontrolModu) console.log(`Sürüm ${pkg.version}: tüm dosyalar uyumlu`);
