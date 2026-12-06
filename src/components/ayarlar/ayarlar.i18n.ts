// Masaüstü Ayarlar kiti — uygulama bağımsız metinler (TR kaynak, EN). Etiketler Başlık Büyük Harfi.
// Kaynak: tarus-kabuk/masaustu/ayarlar/ayarlar.i18n.ts; uygulamalara BİREBİR kopyalanır.
// Uygulamaya özgü sekme adları ve satır metinleri uygulamanın kendi i18n dosyasında kalır.
export type AyarDili = 'tr' | 'en';

export const AYAR_TR = {
  tabTema: 'Tema',
  tabGenel: 'Genel',
  tabHakkinda: 'Hakkında',

  dil: 'Dil',
  dilAciklama: 'Arayüzün dilini seçer.',
  girisBaslat: 'Girişte Başlat',
  girisBaslatAciklama: 'Oturum açıldığında uygulama kendiliğinden başlar.',

  temaBaslik: 'Tema',
  temaAciklama: 'Uygulamanın renk düzenini seçer.',
  temaSistem: 'Sistem',
  temaKaranlik: 'Karanlık',
  temaModern: 'Modern Işık',
  temaSage: 'Adaçayı',
  temaOcean: 'Okyanus',
  temaForest: 'Orman',
  temaSunset: 'Günbatımı',
  temaViolet: 'Menekşe',
  temaSand: 'Kahve',

  guncelleme: 'Güncelleme',
  otomatikDenetim: 'Otomatik Denetim',
  otomatikDenetimAciklama: 'Açılışta ve günde bir kez yeni sürüm aranır.',
  denetle: 'Güncellemeleri Denetle',
  denetleniyor: 'Denetleniyor…',
  guncel: 'Uygulama güncel.',
  mevcut: '{v} sürümü var.',
  indiriliyor: '{v} indiriliyor',
  hazir: '{v} hazır. Kurmak için yeniden başlatın.',
  guncellemeHatasi: 'Güncelleme denetlenemedi.',
  yenidenBaslat: 'Yeniden Başlat',

  surum: 'Sürüm',
  lisans: 'Lisans',
  kaynakKodu: 'Kaynak Kodu',
  kullanimSozlesmesi: 'Kullanım Sözleşmesi',
  ucuncuTaraf: 'Üçüncü Taraf Yazılımlar',
  ayarDosyasi: 'Ayar Dosyası',
  ayarlarBolumu: 'Ayarlar Bölümü',
  menuAyarlar: 'Ayarlar',
  anaMenu: 'Ana Menü',
} as const;

export type AyarAnahtari = keyof typeof AYAR_TR;

export const AYAR_EN: Record<AyarAnahtari, string> = {
  tabTema: 'Theme',
  tabGenel: 'General',
  tabHakkinda: 'About',

  dil: 'Language',
  dilAciklama: 'Sets the language of the interface.',
  girisBaslat: 'Start at Login',
  girisBaslatAciklama: 'The app starts by itself when you sign in.',

  temaBaslik: 'Theme',
  temaAciklama: 'Sets the color scheme of the app.',
  temaSistem: 'System',
  temaKaranlik: 'Dark',
  temaModern: 'Modern Light',
  temaSage: 'Sage',
  temaOcean: 'Ocean',
  temaForest: 'Forest',
  temaSunset: 'Sunset',
  temaViolet: 'Violet',
  temaSand: 'Coffee',

  guncelleme: 'Update',
  otomatikDenetim: 'Automatic Check',
  otomatikDenetimAciklama: 'Looks for a new version at launch and once a day.',
  denetle: 'Check for Updates',
  denetleniyor: 'Checking…',
  guncel: 'The app is up to date.',
  mevcut: 'Version {v} is available.',
  indiriliyor: 'Downloading {v}',
  hazir: '{v} is ready. Restart to install.',
  guncellemeHatasi: 'Could not check for updates.',
  yenidenBaslat: 'Restart',

  surum: 'Version',
  lisans: 'License',
  kaynakKodu: 'Source Code',
  kullanimSozlesmesi: 'Terms of Use',
  ucuncuTaraf: 'Third-Party Software',
  ayarDosyasi: 'Settings File',
  ayarlarBolumu: 'Settings Section',
  menuAyarlar: 'Settings',
  anaMenu: 'Main Menu',
};

/** Kit metni. `{v}` yer tutucusu `v` ile doldurulur. */
export const at = (dil: AyarDili, anahtar: AyarAnahtari, v?: string): string => {
  const metin: string = dil === 'en' ? AYAR_EN[anahtar] : AYAR_TR[anahtar];
  return v === undefined ? metin : metin.replace('{v}', v);
};

/** Sürüm metinlerinde «v» öneki yok (masaüstü standardı §5). */
export const sade = (v: string): string => v.replace(/^v/i, '');
