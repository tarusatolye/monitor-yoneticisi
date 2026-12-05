import React, { useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { getConfig, isTauriRuntime, onEvent, updateSettings } from "./api/tauri";
import { checkForUpdate, gunGectiMi } from "./updater";
import { Popup } from "./components/Popup";
import { SettingsView } from "./components/SettingsView";
import type { Config, ThemeId } from "./types/app";

const THEME_CLASSES = ["karanlik", "modern", "sage", "ocean", "forest", "sunset", "violet", "sand"];
// Eski tema kimlikleri (kabuk geçişinden önce kaydedilmiş ayarlar) → kabuk temaları
const LEGACY_THEMES: Record<string, string> = {
  dark: "karanlik", light: "modern", emerald: "forest", amethyst: "violet",
  amber: "sunset", rose: "sunset", cyber: "ocean", coffee: "sand"
};

function resolveTheme(theme: ThemeId | string): string {
  if (theme === "system") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "modern" : "karanlik";
  }
  const t = LEGACY_THEMES[theme] ?? theme;
  return THEME_CLASSES.includes(t) ? t : "karanlik";
}

function windowLabel(): string {
  if (isTauriRuntime()) return getCurrentWindow().label;
  return new URLSearchParams(window.location.search).get("view") === "settings" ? "settings" : "main";
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<Config | null>(null);
  const configRef = useRef<Config | null>(null);
  configRef.current = config;
  const [newVersion, setNewVersion] = useState<string | null>(null);
  const label = windowLabel();

  const load = () => void getConfig().then(setConfig);

  useEffect(() => {
    load();
    let un: (() => void) | undefined;
    void onEvent("config-changed", load).then((u) => (un = u));
    return () => un?.();
  }, []);

  useEffect(() => {
    if (!config) return;
    const apply = () => {
      const root = document.documentElement;
      THEME_CLASSES.forEach((c) => root.classList.remove(`theme-${c}`));
      root.classList.add(`theme-${resolveTheme(config.settings.theme)}`);
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [config?.settings.theme]);

  useEffect(() => {
    document.documentElement.lang = config?.settings.language ?? "tr";
    document.body.classList.toggle("is-popup", label === "main");
  }, [config?.settings.language, label]);

  // Otomatik güncelleme denetimi: yalnız açılır pencerede (her zaman yüklü); açılışta ve günde bir.
  // Ağ isteği arka planda, arayüzü bekletmez; hata sessizce yutulur (elle denetim Ayarlar'dadır).
  const auto = config?.settings.autoUpdateCheck;
  useEffect(() => {
    if (label !== "main" || !auto || !isTauriRuntime()) return;
    const run = () => {
      const cur = configRef.current;
      if (!cur || !cur.settings.autoUpdateCheck || !gunGectiMi(cur.settings.lastUpdateCheck)) return;
      void checkForUpdate()
        .then((u) => {
          setNewVersion(u ? u.version : null);
          return updateSettings({ ...cur.settings, lastUpdateCheck: Date.now() });
        })
        .catch(() => undefined);
    };
    const first = window.setTimeout(run, 5000);
    const every = window.setInterval(run, 60 * 60 * 1000);
    return () => { window.clearTimeout(first); window.clearInterval(every); };
  }, [label, auto]);

  if (!config) return null;
  return label === "settings" ? (
    <SettingsView config={config} reload={load} />
  ) : (
    <Popup config={config} newVersion={newVersion} />
  );
};
