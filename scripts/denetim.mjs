#!/usr/bin/env node
// Masaüstü standart denetimi (tarus-kabuk/masaustu/STANDART.md). Bağımlılıksız Node betiği.
//   node denetim.mjs <uygulama-klasoru> [--ozet] [--kit]
// Uygulamanın `src` klasörünü tarar, ihlalleri satır satır listeler. Çıkış kodu: 0 temiz, 1 ihlal var.
// UYARI satırları çıkış kodunu etkilemez. `--kit`: kitin kendi dosyalarını tarar (kopya denetimi yapılmaz).
// Kopya: bu dosya uygulamaya `scripts/denetim.mjs` olarak BİREBİR kopyalanır; package.json: "denetim": "node scripts/denetim.mjs .".
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, dirname, basename, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const OZET = argv.includes('--ozet');
const KIT = argv.includes('--kit');
const uygKlasor = resolve(argv.find((a) => !a.startsWith('--')) ?? '.');
const buDosya = fileURLToPath(import.meta.url);

// ---------------------------------------------------------------- kit konumu
function kitKoku() {
  const adaylar = [process.env.TARUS_KABUK, resolve(dirname(buDosya), '..')];
  let d = uygKlasor;
  for (let i = 0; i < 6; i++) { adaylar.push(join(d, '_ozluk/ozluk/tarus-kabuk'), join(d, 'ozluk/tarus-kabuk')); d = dirname(d); }
  return adaylar.filter(Boolean).find((k) => existsSync(join(k, 'masaustu/ayarlar')) && existsSync(join(k, 'web/css/tarus.css')));
}
const KABUK = kitKoku();
if (!KABUK) { console.error('Kit bulunamadı (TARUS_KABUK ortam değişkeni ya da _ozluk/ozluk/tarus-kabuk).'); process.exit(2); }

// ---------------------------------------------------------------- yardımcılar
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
function yuru(klasor, uzantilar, acc = []) {
  if (!existsSync(klasor)) return acc;
  for (const ad of readdirSync(klasor)) {
    if (ad === 'node_modules' || ad.startsWith('.') || ad === 'dist' || ad === 'build') continue;
    const p = join(klasor, ad);
    if (statSync(p).isDirectory()) yuru(p, uzantilar, acc);
    else if (uzantilar.some((u) => ad.endsWith(u))) acc.push(p);
  }
  return acc;
}
/** Yorumları siler, satır sayısını korur. */
const yorumsuz = (s, css) => {
  let o = s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  if (!css) o = o.replace(/(^|[^:'"`\\])\/\/.*$/gm, (m, a) => a);
  return o;
};
const satirNo = (s, i) => s.slice(0, i).split('\n').length;

// Kit dosyaları (kopya denetimi ve tarama dışı bırakma)
const KIT_DOSYALARI = [
  ...yuru(join(KABUK, 'masaustu/ayarlar'), ['.ts', '.tsx', '.css']),
  join(KABUK, 'masaustu/denetim.mjs'),
  join(KABUK, 'web/components/ui/Combobox.tsx'),
  join(KABUK, 'web/utils/turkce.ts'),
  ...['tarus', 'tarus-taban', 'tarus-bilesen', 'tarus-tema-yamasi', 'tarus-atomik', 'tailwind'].map((a) => join(KABUK, `web/css/${a}.css`)),
].filter(existsSync);
const KIT_AD = new Set([...KIT_DOSYALARI.map((p) => basename(p)), 'tw.css']);  // tw.css: Tailwind giriş dosyası (içe aktarım satırları)

const ihlaller = [];
const uyarilar = [];
const ekle = (liste, dosya, satir, kod, mesaj) => liste.push({ dosya, satir, kod, mesaj });

// ---------------------------------------------------------------- tanımlı değişkenler (token)
const tanimli = new Set();
const degiskenTopla = (s) => { for (const m of s.matchAll(/(--[\w-]+)\s*:/g)) tanimli.add(m[1]); for (const m of s.matchAll(/['"`](--[\w-]+)['"`]\s*:/g)) tanimli.add(m[1]); };
for (const p of yuru(join(KABUK, 'web/css'), ['.css'])) degiskenTopla(readFileSync(p, 'utf8'));
for (const p of yuru(join(KABUK, 'masaustu'), ['.css', '.tsx'])) degiskenTopla(readFileSync(p, 'utf8'));
const SISTEM_DEGISKEN = /^--(tw-|radix-|tauri)/;
// Sistem renk anahtar sözcükleri hex değildir; CanvasText/AccentColor serbest.

// ---------------------------------------------------------------- tarama
const src = KIT ? join(KABUK, 'masaustu/ayarlar') : join(uygKlasor, 'src');
if (!existsSync(src)) { console.error(`src bulunamadı: ${src}`); process.exit(2); }
const rel = (p) => relative(KIT ? KABUK : uygKlasor, p).split(sep).join('/');
const hepsi = yuru(src, ['.css', '.ts', '.tsx']);
const kullanimDosyalari = hepsi.filter((p) => KIT || !(KIT_AD.has(basename(p)) && /(components\/ayarlar|styles|components\/ui|utils)\//.test(p.split(sep).join('/'))));
// Kit kopyaları (uygulamada) taranmaz; hash ile denetlenir. Uygulamanın kendi dosyaları taranır.

const PROP_RADIUS = /^border(-(top|bottom)-(left|right))?-radius$/;
const RENK_FN = /\b(rgba?|hsla?|hwb|oklch|lab|lch)\(/i;
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const YAPI_CIP = /(^|[\s"'`.])(chip|cip|badge|rozet|pill|tag|card|kart|panel-kart|theme-btn|mod-btn)(?=[\s"'`.:{,]|$)|-(chip|cip|badge|rozet|card|kart)\b/;

for (const dosya of kullanimDosyalari) {
  const ham = readFileSync(dosya, 'utf8');
  const css = dosya.endsWith('.css');
  const metin = yorumsuz(ham, css);
  const r = rel(dosya);
  const satirlar = metin.split('\n');
  const kitDosyasi = KIT_DOSYALARI.includes(dosya);

  // ---- CSS bildirimleri
  if (css) {
    for (const m of metin.matchAll(/(?:^|[;{}\s])((?:--)?[a-zA-Z-][\w-]*)\s*:\s*([^;{}]*)/g)) {
      const prop = m[1]; const deger = m[2].trim(); if (!deger) continue;
      const n = satirNo(metin, m.index + m[0].indexOf(prop));
      const dsz = deger.replace(/url\([^)]*\)/g, '');
      if (PROP_RADIUS.test(prop)) {
        if (!KIT && /var\(--r-pill\)|9999px|\b50%|\b100px/.test(deger)) ekle(ihlaller, r, n, 'R2', `pill yalnız anahtar/topuz/kaydırıcı (kit bileşeni): ${prop}: ${deger}`);
        else if (!/^(0|inherit|initial|unset)$/.test(deger) && !/^(var\(--r-[a-z0-9]+\)\s*)+$/.test(deger)) ekle(ihlaller, r, n, 'R1', `köşe yarıçapı token değil: ${prop}: ${deger}`);
      }
      if (prop === 'font-size' && !/^(inherit|initial|unset|var\(--fs-[a-z0-9]+\))$/.test(deger)) ekle(ihlaller, r, n, 'F1', `yazı boyutu token değil: ${deger}`);
      if (prop === 'font-weight' && !/^(inherit|initial|unset|400|500|600|normal|var\([^)]*\))$/.test(deger)) ekle(ihlaller, r, n, 'F2', `yazı ağırlığı 400/500/600 dışı: ${deger}`);
      if (/^(padding|margin|gap|row-gap|column-gap)(-|$)/.test(prop) && /(^|[^\w-])[1-9]\d*(\.\d+)?px/.test(dsz)) ekle(ihlaller, r, n, 'S1', `boşluk sabit px (--sp-*): ${prop}: ${deger}`);
      if (/^(transition|animation)(-duration)?$/.test(prop) && /\d+(\.\d+)?m?s\b/.test(dsz.replace(/var\([^)]*\)/g, ''))) ekle(ihlaller, r, n, 'H1', `süre token değil (--t-*): ${prop}: ${deger}`);
      // C1 istisnaları: `:root` içindeki --uygulama-renk (zorunlu) ve kitte tanımlı veri-rengi token'ları (--kaydirici-iz-*, --veri-*)
      const kok = metin.slice(0, m.index).split('{').length > 1 ? /:root\s*$/.test(metin.slice(0, m.index).slice(metin.slice(0, m.index).lastIndexOf('}') + 1, metin.slice(0, m.index).lastIndexOf('{')).trim()) : false;
      const renkIstisna = (prop === '--uygulama-renk' && kok) || (KIT && /^--(kaydirici-iz|veri)-/.test(prop));
      if (!renkIstisna && (!kitDosyasi || KIT)) {
        if ((HEX.test(dsz) && !/^[#.]/.test(prop)) || RENK_FN.test(dsz)) ekle(ihlaller, r, n, 'C1', `sabit renk: ${prop}: ${deger}`);
      }
      if (/!important/.test(deger)) ekle(ihlaller, r, n, 'I1', `!important: ${prop}`);
    }
    // sınıf seçicileri: elle çip/rozet/kart
    for (const m of metin.matchAll(/\.([a-zA-Z][\w-]*)/g)) {
      const ad = m[1];
      if (/^tarus-/.test(ad) || /^\d/.test(ad)) continue;
      if (YAPI_CIP.test(` ${ad}`) && /(^|-)(chip|cip|badge|rozet|pill|tag|card|kart)(-|$)/.test(ad)) ekle(ihlaller, r, satirNo(metin, m.index), 'B2', `elle bileşen sınıfı .${ad} (kit bileşeni kullan)`);
    }
  }

  // ---- değişken kullanımı (css + tsx)
  for (const m of metin.matchAll(/var\(\s*(--[\w-]+)/g)) {
    if (!tanimli.has(m[1]) && !SISTEM_DEGISKEN.test(m[1])) ekle(ihlaller, r, satirNo(metin, m.index), 'V1', `tanımsız değişken ${m[1]} (kabukta/kitte yok)`);
  }
  // uygulamanın kendi ürettiği token
  if (!kitDosyasi) for (const m of metin.matchAll(/(^|[;{\s])(--(?!uygulama-renk\b|tw-|ayar-|kabuk-|bos-)[\w-]+)\s*:/g)) {
    if (css) ekle(uyarilar, r, satirNo(metin, m.index), 'W2', `uygulamaya özgü token ${m[2]} (yalnız --uygulama-renk önerilir)`);
  }

  if (!css) {
    // ---- TSX: sabit renk, Tailwind, style, elle bileşen
    const tsx = dosya.endsWith('.tsx');
    if (!kitDosyasi || KIT) {
      for (const m of metin.matchAll(/['"`]\s*(#[0-9a-fA-F]{3,8})\s*['"`]|['"`][^'"`\n]*\b(rgba?|hsla?)\([^'"`\n]*['"`]/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'C1', `sabit renk: ${m[0].trim().slice(0, 50)}`);
    }
    for (const m of metin.matchAll(/\b(?:min-|max-)?(?:text|rounded|bg|border|p[xytrbl]?|m[xytrbl]?|w|h|gap|font|leading|tracking|shadow|top|left|right|bottom|size|ring|outline|inset)-\[[^\]\s]+\]/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'T1', `Tailwind keyfî değer ${m[0]}`);
    for (const m of metin.matchAll(/\b(?:text|bg|border|ring|fill|stroke|from|to|via|divide|outline)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?:\/\d+)?\b/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'T2', `Tailwind sabit renk ${m[0]} (token kullan)`);
    for (const m of metin.matchAll(/\brounded(?:-(?:t|b|l|r|tl|tr|bl|br))?-(?:full|none|xs|sm|md|lg|xl|2xl|3xl)\b|\brounded\b(?!-)/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'T3', `Tailwind köşe sınıfı ${m[0]} (kit bileşeni/token)`);
    for (const m of metin.matchAll(/\b(?:font-(?:bold|extrabold|black|thin|light|semibold)|text-(?:xs|sm|base|lg|xl|[2-9]xl))\b/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'T4', `Tailwind yazı sınıfı ${m[0]} (--fs-*, 400/500/600)`);
    for (const m of metin.matchAll(/style=\{\{([\s\S]*?)\}\}/g)) {
      const iceri = m[1]; const n = satirNo(metin, m.index);
      for (const k of iceri.matchAll(/\b(color|background(?:Color)?|borderRadius|fontSize|fontWeight|fontFamily|padding\w*|margin\w*|gap|border\w*|boxShadow|fill|stroke)\s*:\s*([^,}]+)/g)) {
        if (/^(['"`]?var\(--)/.test(k[2].trim())) continue;
        ekle(ihlaller, r, n, 'Y1', `style içinde ${k[1]}: ${k[2].trim().slice(0, 40)} (token/kit sınıfı)`);
      }
    }
    if (tsx && !kitDosyasi) {
      for (const m of metin.matchAll(/<button\b/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'B1', 'elle <button> (Dugme / SimgeDugmesi / YanMenu / SecimIzgarasi)');
      for (const m of metin.matchAll(/<select\b/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'B3', 'yerel <select> (Secim)');
      for (const m of metin.matchAll(/<input\b[^>]*type=["'](?:checkbox|range|radio)["']/g)) ekle(ihlaller, r, satirNo(metin, m.index), 'B4', 'yerel checkbox/range/radio (Anahtar / Kaydirici)');
      for (const m of metin.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{'([^']*)'\})/g)) {
        for (const s of (m[1] ?? m[2] ?? m[3] ?? '').split(/\s+/)) {
          if (!s || /^tarus-|\$\{/.test(s)) continue;
          if (/(^|-)(chip|cip|badge|rozet|pill|tag|card|kart)(-|$)/.test(s)) ekle(ihlaller, r, satirNo(metin, m.index), 'B2', `elle bileşen sınıfı ${s} (kit bileşeni kullan)`);
        }
      }
    }
  }
}

// ---------------------------------------------------------------- yapı (uygulama)
if (!KIT) {
  const tsxler = kullanimDosyalari.filter((p) => /\.tsx?$/.test(p));
  const hepsiMetin = tsxler.map((p) => readFileSync(p, 'utf8')).join('\n');
  const kabuk = /<UygulamaKabugu\b/.test(hepsiMetin);
  const yalnizKompakt = kabuk && !/<UygulamaKabugu\b(?![^>]*kip=["']kompakt["'])/.test(hepsiMetin);
  const eksik = (kod, ad, ok) => { if (!ok) ekle(ihlaller, 'src', 0, kod, `${ad} yok`); };
  eksik('Y2', '<UygulamaKabugu> kullanımı (ana pencere kabuğu)', kabuk);
  if (kabuk) {
    eksik('Y3', 'UygulamaKabugu `surum` prop\'u (durum çubuğu: sürüm · tarus.tr · özel)', /<UygulamaKabugu\b[^>]*\bsurum=/.test(hepsiMetin));
    eksik('Y4', '<HakkindaSayfasi> (yan menüde Hakkında)', /<HakkindaSayfasi\b/.test(hepsiMetin));
    eksik('Y5', '<AyarlarSayfasi> (yan menüde Ayarlar)', /<AyarlarSayfasi\b/.test(hepsiMetin));
    if (!yalnizKompakt) eksik('Y6', '<YanMenu> (özel öğeler → Ayarlar → Hakkında)', /<YanMenu\b/.test(hepsiMetin));
    if (/kip=["']kompakt["']/.test(hepsiMetin)) eksik('Y7', 'platformSinifi() çağrısı (sistem stili, main.tsx)', /platformSinifi\s*\(/.test(hepsiMetin));
  }
  const mainCss = tsxler.filter((p) => /main\.tsx$/.test(p)).map((p) => readFileSync(p, 'utf8')).join('\n');
  eksik('Y8', 'main.tsx içinde tarus-masaustu-ayarlar.css içe aktarımı', /tarus-masaustu-ayarlar\.css/.test(mainCss));
}

// ---------------------------------------------------------------- kopya (hash)
if (!KIT) {
  const uygDosyalari = [...yuru(src, ['.ts', '.tsx', '.css']), ...yuru(join(uygKlasor, 'scripts'), ['.mjs'])];
  const ada = new Map(); for (const p of uygDosyalari) { const a = basename(p); if (!ada.has(a)) ada.set(a, p); }
  for (const kp of KIT_DOSYALARI) {
    const ad = basename(kp); const up = ada.get(ad);
    if (!up) ekle(ihlaller, rel(uygKlasor + '/src'), 0, 'K1', `kit dosyası uygulamada yok: ${ad}`);
    else if (hash(up) !== hash(kp)) ekle(ihlaller, rel(up), 0, 'K2', `kit ile birebir değil: ${ad} (kopya farklı)`);
  }
  // ---- stil dosyası boyutu
  for (const p of yuru(src, ['.css'])) {
    const ad = basename(p); if (KIT_AD.has(ad)) continue;
    const n = readFileSync(p, 'utf8').split('\n').length;
    if (ad !== 'app.css') ekle(uyarilar, rel(p), 0, 'W1', `app.css dışında uygulama stil dosyası (${n} satır); kit dosyaları ve app.css dışında stil olmamalı`);
    else if (n > 200) ekle(uyarilar, rel(p), 0, 'W1', `app.css ${n} satır (>200)`);
  }
}

// ---------------------------------------------------------------- çıktı
const sirala = (a, b) => a.dosya.localeCompare(b.dosya) || a.satir - b.satir;
if (!OZET) {
  for (const x of ihlaller.sort(sirala)) console.log(`${x.dosya}:${x.satir}  [${x.kod}] ${x.mesaj}`);
  for (const x of uyarilar.sort(sirala)) console.log(`${x.dosya}:${x.satir}  (uyarı ${x.kod}) ${x.mesaj}`);
}
const say = {}; for (const x of ihlaller) say[x.kod] = (say[x.kod] ?? 0) + 1;
console.log(`\n${basename(uygKlasor)}: ${ihlaller.length} ihlal, ${uyarilar.length} uyarı  ` + Object.entries(say).sort().map(([k, v]) => `${k}=${v}`).join(' '));
process.exit(ihlaller.length ? 1 : 0);
