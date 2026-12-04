# Parlaklık Yöneticisi

🇹🇷 **Türkçe** | [🇬🇧 English](README.en.md)

[![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-0.1.0-2c7be5?style=flat-square)](https://github.com/tarusatolye/parlaklik-yoneticisi/releases/tag/0.1.0)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%2010%2F11-0f172a?style=flat-square)](#)
[![Lisans](https://img.shields.io/badge/lisans-MIT-16a34a?style=flat-square)](LICENSE)

**Parlaklık Yöneticisi**, macOS ve Windows 10/11 için harici ve dahili ekranların **Parlaklık**, **Kontrast**, **Renk Sıcaklığı (Kelvin)** ve **Monitör Giriş Kaynağı (HDMI / DisplayPort / USB-C)** ayarlarını menü çubuğundan / sistem tepsisinden anında yöneten, **tek kod tabanlı** (Tauri 2 · Rust + React/TypeScript) hafif bir masaüstü uygulamasıdır. [Parla](https://github.com/tarusatolye/parla)'nın özelliklerini her iki platform için tek yerde toplar.

## Öne Çıkan Özellikler

- **Donanımsal DDC/CI Kontrolü**: Harici monitörlerin gerçek donanım parlaklığını (VCP `0x10`), kontrastını (`0x12`) ve giriş kaynağını (`0x60`) doğrudan kontrol eder. Windows'ta `dxva2.dll`, Apple Silicon'da `IOAVService` kullanılır.
- **Monitör Giriş Kaynağı Değiştirici**: `HDMI 1/2`, `DisplayPort 1/2`, `USB-C` arasında tek tıkla geçiş; her giriş için özel ad (`PS5`, `İş PC`) verme ve kullanılmayanları gizleme (Ayarlar → Ekranlar).
- **Dahili Ekran Desteği & Yazılımsal Yedek**: Dizüstü panellerini Windows'ta WMI, macOS'ta DisplayServices ile; DDC/CI desteklemeyen ekranları gamma tablosuyla yazılımsal karartarak yönetir.
- **Renk Sıcaklığı (2.700 K – 9.300 K)**: Ekran başına gamma tablosuyla sıcak kehribardan soğuk mavi tonlara anlık geçiş.
- **Tüm Ekranlar Ana Kontrolü**: Tek kaydırıcıyla bağlı bütün ekranların parlaklığını birlikte ayarlayın.
- **Modlar, Zamanlamalar, Uygulama Kuralları**: Film, Gün ışığı, Çalışma, Gece modları (düzenlenebilir, yenisi eklenebilir); saate göre otomatik değerler; öndeki uygulamaya göre profil.
- **Sade Açılır Pencere**: Tepsi simgesine tıklayınca içeriğe göre boyutlanan küçük pencere: Tüm ekranlar + ekran satırları + mod düğmeleri. Dil ve «girişte başlat» yalnızca **Ayarlar**'dadır.
- **Komut Satırı**: `--probe`, `--self-test`, `--set-brightness`, `--set-contrast`, `--set-temp`, `--apply-preset` (Parla ile aynı).
- **Taşınabilir Mod (Windows)**: `parlaklik-yoneticisi.exe` yanında `portable.flag` varsa tüm ayarlar `data` klasöründe saklanır.
- **Türkçe / English** arayüz ve 10 tema.

## Kurulum ve Derleme

Gereksinimler: Node.js 20+, Rust (stable), macOS 11+ veya Windows 10/11.

```bash
npm install
npm run tauri build -- --bundles app      # macOS: .app
npm run tauri build                       # Windows: MSI / NSIS
```

Geliştirme: `npm run tauri dev`. Tür denetimi: `npm run typecheck`.

## Komut Satırı

```bash
# macOS
"src-tauri/target/release/bundle/macos/Parlaklık Yöneticisi.app/Contents/MacOS/parlaklik-yoneticisi" --probe
"src-tauri/target/release/bundle/macos/Parlaklık Yöneticisi.app/Contents/MacOS/parlaklik-yoneticisi" --self-test
```

```powershell
# Windows
.\parlaklik-yoneticisi.exe --probe
.\parlaklik-yoneticisi.exe --set-brightness 60 --display "GS27F"
.\parlaklik-yoneticisi.exe --apply-preset Gece
```

`--probe` yalnızca okur; hiçbir değer yazmaz.

## Notlar

- macOS'ta DDC/CI şu an **Apple Silicon** içindir (Intel Mac'ler yazılımsal yedeğe düşer). Harici ekranlar kayıt defteri sırasıyla eşlenir.
- Windows'ta DDC/CI'nın olmadığı ekranlar için yazılımsal karartma gamma ramp ile yapılır ve sürücü kısıtı nedeniyle en fazla ~%50'ye kadar karartabilir.
- macOS'ta uygulama kuralları paket kimliğiyle (`org.videolan.vlc`), Windows'ta exe adıyla (`vlc.exe`) tanımlanır.

## Kullanım Sözleşmesi ve Lisans

- Kullanım koşulları ve sorumluluk reddi: [KULLANIM-SOZLESMESI.md](KULLANIM-SOZLESMESI.md)
- Açık kaynak lisansı: [LICENSE](LICENSE)
