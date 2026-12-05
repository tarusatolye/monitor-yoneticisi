// turkce.ts — tarus-kabuk 0.18.1 (2026-10-15). Türkçe metin eşleşmesi ve sıralaması.
//
// JS'in `toLowerCase()`'i Türkçe bilmez: «İnşaat» → «i̇nşaat» (noktalı i, «in» bulunmaz),
// «IŞIK» → «işik» («ışık» bulunmaz). Varsayılan `sort()` / `<` karşılaştırması da kod
// noktasına göre dizer, «Çarşamba», «Şirket», «Ü…» Z'den sonraya düşer. Arama kutusu,
// combobox ve liste süzgeçleri `katla` / `trIcerir`, sıralamalar `trKarsilastir` kullanır
// (STANDARTLAR §16 «Eşleşme»).
//
// Kaynak: ozluk/tarus-kabuk/web/utils/turkce.ts (birebir kopya).

/**
 * Katlama tablosu (kabuk 0.16.0, kullanıcı kararı 2026-10-14: «isik» «Işık»ı bulur).
 * Sunucu aynı tabloyu kullanır (STANDARTLAR §16 «Eşleşme»; Pusula `Backend/arama/katlama.py`):
 * aranan metin de veri de katlanır, sonra «içerir» sorulur. Tablodaki karakter
 * karşılığına, öteki her karakter küçük harfine iner. Başka aksan katlanmaz
 * (sunucuyla aynı sonuç için; «é» «e» olmaz).
 */
export const KATLAMA_KAYNAK = 'IİıŞşÇçĞğÖöÜüÂâÎîÛû';
export const KATLAMA_HEDEF = 'iiissccggoouuaaiiuu';

/**
 * Karşılaştırma anahtarı: NFC, sonra karakter karakter `KATLAMA_KAYNAK` → `KATLAMA_HEDEF`,
 * tabloda olmayan karakter küçük harf («ISIK», «Işık», «işık» → «isik»; «Çağ» → «cag»;
 * «Kâğıthane» → «kagithane»). Karakter sayısı korunur (vurgulama buna dayanır).
 * `null` / `undefined` boş metin, sayı metne çevrilir.
 */
export function katla(metin: unknown): string {
  let sonuc = '';
  for (const c of String(metin ?? '').normalize('NFC')) {
    const i = KATLAMA_KAYNAK.indexOf(c);
    sonuc += i >= 0 ? KATLAMA_HEDEF[i] : c.toLowerCase();
  }
  return sonuc;
}

/** Katlanmış `metin` katlanmış `aranan`'ı içeriyor mu (aranan baştan/sondan kırpılır; boş aranan her şeyi bulur). */
export function trIcerir(metin: unknown, aranan: unknown): boolean {
  return katla(metin).includes(katla(aranan).trim());
}

/** Türkçe alfabe sırası (Ç C'den, Ş S'den sonra; büyük/küçük farksız; «Kat 2» «Kat 10»dan önce). */
export const trSiralayici = new Intl.Collator('tr', { sensitivity: 'base', numeric: true });

/** `sort` karşılaştırıcısı: `liste.sort(trKarsilastir)`, `(a, b) => trKarsilastir(a.ad, b.ad)`. */
export function trKarsilastir(a: unknown, b: unknown): number {
  return trSiralayici.compare(String(a ?? ''), String(b ?? ''));
}

/** Yeni dizi döner: `trSirala(adlar)`, `trSirala(kisiler, k => k.ad)`. */
export function trSirala<T>(liste: readonly T[], anahtar?: (x: T) => unknown): T[] {
  const al = anahtar ?? ((x: T) => x);
  return [...liste].sort((a, b) => trKarsilastir(al(a), al(b)));
}
