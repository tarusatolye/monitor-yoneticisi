import React, { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { getConfig, isTauriRuntime, onEvent } from "./api/tauri";
import { Popup } from "./components/Popup";
import { SettingsView } from "./components/SettingsView";
import type { Config, ThemeId } from "./types/app";

function resolveTheme(theme: ThemeId): string {
  if (theme === "system") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  return theme;
}

function windowLabel(): string {
  if (isTauriRuntime()) return getCurrentWindow().label;
  return new URLSearchParams(window.location.search).get("view") === "settings" ? "settings" : "main";
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<Config | null>(null);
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
    const apply = () => document.documentElement.setAttribute("data-theme", resolveTheme(config.settings.theme));
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [config?.settings.theme]);

  useEffect(() => {
    document.documentElement.lang = config?.settings.language ?? "tr";
    document.body.classList.toggle("is-popup", label === "main");
  }, [config?.settings.language, label]);

  if (!config) return null;
  return label === "settings" ? (
    <SettingsView config={config} reload={load} />
  ) : (
    <Popup config={config} />
  );
};
