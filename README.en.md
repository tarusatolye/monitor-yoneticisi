# Parlaklık Yöneticisi

[🇹🇷 Türkçe](README.md) | 🇬🇧 **English**

[![Version](https://img.shields.io/badge/version-0.1.0-2c7be5?style=flat-square)](https://github.com/tarusatolye/parlaklik-yoneticisi/releases/tag/0.1.0)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%2010%2F11-0f172a?style=flat-square)](#)
[![License](https://img.shields.io/badge/license-MIT-16a34a?style=flat-square)](LICENSE)

**Parlaklık Yöneticisi** ("Brightness Manager") is a lightweight, **single-codebase** (Tauri 2 · Rust + React/TypeScript) desktop utility for macOS and Windows 10/11 that controls **Brightness**, **Contrast**, **Color Temperature (Kelvin)** and **Monitor Input Source (HDMI / DisplayPort / USB-C)** of external and built-in displays right from the menu bar / system tray. It brings the features of [Parla](https://github.com/tarusatolye/parla) to both platforms in one place.

## Key Features

- **Hardware DDC/CI Control**: Adjusts real hardware brightness (VCP `0x10`), contrast (`0x12`) and input source (`0x60`) of external monitors — via `dxva2.dll` on Windows and `IOAVService` on Apple Silicon.
- **Input Source Switcher**: One-click switching between `HDMI 1/2`, `DisplayPort 1/2` and `USB-C`; give each input a custom name (`PS5`, `Work PC`) and hide unused ones (Settings → Displays).
- **Built-in Displays & Software Fallback**: Laptop panels are controlled via WMI on Windows and DisplayServices on macOS; displays without DDC/CI are dimmed in software with a gamma table.
- **Color Temperature (2,700 K – 9,300 K)**: Per-display warmth from amber to cool blue using gamma tables.
- **All-Displays Master Control**: One slider adjusts the brightness of every connected display.
- **Modes, Schedules, App Rules**: Movie, Daylight, Work and Night modes (editable, add your own); time-based schedules; per-application rules for the frontmost app.
- **Minimal Popup**: Click the tray icon for a small, content-sized window: All displays + display rows + mode buttons. Language and "launch at login" live only in **Settings**.
- **Command Line**: `--probe`, `--self-test`, `--set-brightness`, `--set-contrast`, `--set-temp`, `--apply-preset` (same as Parla).
- **Portable Mode (Windows)**: When `portable.flag` exists next to `parlaklik-yoneticisi.exe`, all settings are stored in a local `data` folder.
- **Turkish / English** UI and 10 themes.

## Install & Build

Requirements: Node.js 20+, Rust (stable), macOS 11+ or Windows 10/11.

```bash
npm install
npm run tauri build -- --bundles app      # macOS: .app
npm run tauri build                       # Windows: MSI / NSIS
```

Development: `npm run tauri dev`. Type check: `npm run typecheck`.

## Command Line

```bash
# macOS
"src-tauri/target/release/bundle/macos/Parlaklık Yöneticisi.app/Contents/MacOS/parlaklik-yoneticisi" --probe
"src-tauri/target/release/bundle/macos/Parlaklık Yöneticisi.app/Contents/MacOS/parlaklik-yoneticisi" --self-test
```

```powershell
# Windows
.\parlaklik-yoneticisi.exe --probe
.\parlaklik-yoneticisi.exe --set-brightness 60 --display "GS27F"
.\parlaklik-yoneticisi.exe --apply-preset Night
```

`--probe` is read-only; it never writes any value.

## Notes

- DDC/CI on macOS currently targets **Apple Silicon** (Intel Macs fall back to software dimming). External displays are matched in registry order.
- On Windows, displays without DDC/CI are dimmed with a gamma ramp, which the driver limits to roughly 50 % darkening.
- App rules use the bundle ID on macOS (`org.videolan.vlc`) and the executable name on Windows (`vlc.exe`).

## User Agreement & License

- Terms & Disclaimer (TR): [KULLANIM-SOZLESMESI.md](KULLANIM-SOZLESMESI.md)
- Open-source license: [LICENSE](LICENSE)
