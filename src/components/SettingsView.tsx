import React, { useEffect, useState } from "react";
import { Info, Monitor, Moon, Settings as Cog, Clock, AppWindow, Plus, Trash2, Play } from "lucide-react";
import {
  applyPreset, getAppInfo, getDisplays, saveAppRules, saveDisplayProfile, savePresets, saveSchedules, updateSettings
} from "../api/tauri";
import { presetLabel, t } from "../i18n";
import {
  ALL, DEFAULT_PRESET_KEYS, type AppInfo, type AppRule, type Config, type DisplayInfo, type InputAlias, type Levels,
  type Preset, type Schedule, type ThemeId
} from "../types/app";

type Tab = "general" | "displays" | "modes" | "schedules" | "rules" | "about";

const THEMES: Array<{ id: ThemeId; key: string; color: string }> = [
  { id: "system", key: "themeSystem", color: "#475569" },
  { id: "dark", key: "themeDark", color: "#2563eb" },
  { id: "light", key: "themeLight", color: "#f8fafc" },
  { id: "emerald", key: "themeEmerald", color: "#10b981" },
  { id: "amethyst", key: "themeAmethyst", color: "#8b5cf6" },
  { id: "amber", key: "themeAmber", color: "#f59e0b" },
  { id: "rose", key: "themeRose", color: "#f43f5e" },
  { id: "ocean", key: "themeOcean", color: "#0ea5e9" },
  { id: "cyber", key: "themeCyber", color: "#06b6d4" },
  { id: "coffee", key: "themeCoffee", color: "#c08457" }
];

const KNOWN_INPUTS: Array<[number, string]> = [
  [0x0f, "DisplayPort 1"], [0x10, "DisplayPort 2"], [0x11, "HDMI 1"], [0x12, "HDMI 2"], [0x1b, "USB-C"]
];

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

interface Props {
  config: Config;
  reload: () => void;
}

export const SettingsView: React.FC<Props> = ({ config, reload }) => {
  const lang = config.settings.language;
  const [tab, setTab] = useState<Tab>("general");
  const [displays, setDisplays] = useState<DisplayInfo[]>([]);
  const [info, setInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    void getDisplays().then(setDisplays);
    void getAppInfo().then(setInfo);
  }, [tab]);

  const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "general", label: t(lang, "tabGeneral"), icon: <Cog size={15} /> },
    { id: "displays", label: t(lang, "tabDisplays"), icon: <Monitor size={15} /> },
    { id: "modes", label: t(lang, "tabModes"), icon: <Moon size={15} /> },
    { id: "schedules", label: t(lang, "tabSchedules"), icon: <Clock size={15} /> },
    { id: "rules", label: t(lang, "tabRules"), icon: <AppWindow size={15} /> },
    { id: "about", label: t(lang, "tabAbout"), icon: <Info size={15} /> }
  ];

  return (
    <div className="settings-shell">
      <aside className="settings-side">
        <div className="settings-brand">
          <img src="/logo.png" alt="" />
          <div>
            {t(lang, "appTitle")}
            <small>{info ? info.version : ""}</small>
          </div>
        </div>
        {tabs.map((x) => (
          <button key={x.id} type="button" className={`nav-item ${tab === x.id ? "active" : ""}`} onClick={() => setTab(x.id)}>
            <span className="nav-item-left">{x.icon}<span>{x.label}</span></span>
          </button>
        ))}
      </aside>
      <main className="settings-main">
        {tab === "general" && <General config={config} info={info} reload={reload} />}
        {tab === "displays" && <Displays lang={config.settings.language} displays={displays} setDisplays={setDisplays} config={config} />}
        {tab === "modes" && <Modes config={config} displays={displays} reload={reload} />}
        {tab === "schedules" && <Schedules config={config} displays={displays} reload={reload} />}
        {tab === "rules" && <Rules config={config} displays={displays} info={info} reload={reload} />}
        {tab === "about" && <About lang={lang} info={info} />}
      </main>
    </div>
  );
};

// ---------------------------------------------------------------- Genel

const Switch: React.FC<{ on: boolean; onChange: (v: boolean) => void }> = ({ on, onChange }) => (
  <button type="button" role="switch" aria-checked={on} className={`switch ${on ? "on" : ""}`} onClick={() => onChange(!on)}>
    <span className="switch-knob" />
  </button>
);

const General: React.FC<{ config: Config; info: AppInfo | null; reload: () => void }> = ({ config, info, reload }) => {
  const lang = config.settings.language;
  const s = config.settings;
  const save = (next: typeof s) => void updateSettings(next).then(reload);
  return (
    <div className="stack">
      <h2>{t(lang, "tabGeneral")}</h2>
      <div className="card stack">
        <div className="row-between">
          <span>{t(lang, "language")}</span>
          <select className="tarus-select" value={s.language} onChange={(e) => save({ ...s, language: e.target.value as "tr" | "en" })}>
            <option value="tr">Türkçe</option>
            <option value="en">English</option>
          </select>
        </div>
        <div>
          <div style={{ marginBottom: 8 }}>{t(lang, "theme")}</div>
          <div className="theme-grid">
            {THEMES.map((th) => (
              <button key={th.id} type="button" className={`theme-btn ${s.theme === th.id ? "active" : ""}`} onClick={() => save({ ...s, theme: th.id })}>
                <span className="theme-dot" style={{ background: th.color }} />
                {t(lang, th.key)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="card stack">
        <div className="row-between">
          <div>
            <div>{t(lang, "startAtLogin")}</div>
            <div className="muted">{t(lang, "startAtLoginDesc")}</div>
          </div>
          <Switch on={s.startAtLogin} onChange={(v) => save({ ...s, startAtLogin: v })} />
        </div>
      </div>
      {info && (
        <div className="muted">
          {t(lang, "dataLocation")}: <span className="mono">{info.configPath}</span>
          {info.portable && <div>{t(lang, "portableOn")}</div>}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- Ekranlar

const Displays: React.FC<{ lang: "tr" | "en"; displays: DisplayInfo[]; setDisplays: (d: DisplayInfo[]) => void; config: Config }> = ({ lang, displays, setDisplays, config }) => (
  <div className="stack">
    <h2>{t(lang, "tabDisplays")}</h2>
    {displays.length === 0 && <div className="muted">{t(lang, "noDisplays")}</div>}
    {displays.map((d) => (
      <DisplayCard key={d.id} d={d} lang={lang} config={config} setDisplays={setDisplays} />
    ))}
  </div>
);

const DisplayCard: React.FC<{ d: DisplayInfo; lang: "tr" | "en"; config: Config; setDisplays: (d: DisplayInfo[]) => void }> = ({ d, lang, config, setDisplays }) => {
  const prof = config.profiles[d.id];
  const [name, setName] = useState(prof?.customName ?? "");
  const [aliases, setAliases] = useState<InputAlias[]>(
    KNOWN_INPUTS.map(([code]) => {
      const a = prof?.inputAliases?.find((x) => x.code === code);
      return { code, name: a?.name ?? "", enabled: a?.enabled ?? true };
    })
  );
  const commit = (n: string, a: InputAlias[]) => void saveDisplayProfile(d.id, n, a).then(setDisplays);
  return (
    <div className="card stack">
      <div className="row-between">
        <strong>{d.systemName}</strong>
        <span className="muted">
          {t(lang, "controlMode")}: {t(lang, d.mode === "ddc" ? "modeDdc" : d.mode === "builtin" ? "modeBuiltin" : "modeSoftware")}
        </span>
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <input className="tarus-input" placeholder={t(lang, "customName")} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => commit(name, aliases)} />
        <span className="muted">{t(lang, "customNameHint")}</span>
      </div>
      {d.mode === "ddc" && (
        <div className="stack" style={{ gap: 8 }}>
          <span className="muted">{t(lang, "inputNames")}</span>
          {aliases.map((a, i) => (
            <div className="alias-row" key={a.code}>
              <span>{KNOWN_INPUTS[i][1]}</span>
              <input
                className="tarus-input" placeholder={KNOWN_INPUTS[i][1]} value={a.name}
                onChange={(e) => setAliases(aliases.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                onBlur={() => commit(name, aliases)}
              />
              <Switch on={a.enabled} onChange={(v) => { const next = aliases.map((x, j) => (j === i ? { ...x, enabled: v } : x)); setAliases(next); commit(name, next); }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- Ortak düzenleyiciler

const TargetSelect: React.FC<{ lang: "tr" | "en"; value: string; displays: DisplayInfo[]; onChange: (v: string) => void }> = ({ lang, value, displays, onChange }) => (
  <select className="tarus-select" value={value} onChange={(e) => onChange(e.target.value)}>
    <option value={ALL}>{t(lang, "allDisplaysTarget")}</option>
    {displays.map((d) => (
      <option key={d.id} value={d.id}>{d.name}</option>
    ))}
    {value !== ALL && !displays.some((d) => d.id === value) && <option value={value}>{value}</option>}
  </select>
);

const NumberOpt: React.FC<{ label: string; value: number | null; min: number; max: number; step?: number; def: number; lang: "tr" | "en"; onChange: (v: number | null) => void }> = ({ label, value, min, max, step, def, lang, onChange }) => (
  <label className="level">
    <input type="checkbox" checked={value !== null} onChange={(e) => onChange(e.target.checked ? def : null)} title={t(lang, "keep")} />
    <span>{label}</span>
    <input
      className="tarus-input num" type="number" min={min} max={max} step={step ?? 1} disabled={value === null} value={value ?? ""}
      onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))}
    />
  </label>
);

const LevelEditor: React.FC<{ lang: "tr" | "en"; v: Levels; onChange: (v: Levels) => void }> = ({ lang, v, onChange }) => (
  <div className="level-grid">
    <NumberOpt lang={lang} label={t(lang, "brightness") + " %"} value={v.brightness} min={0} max={100} def={70} onChange={(x) => onChange({ ...v, brightness: x })} />
    <NumberOpt lang={lang} label={t(lang, "contrast") + " %"} value={v.contrast} min={0} max={100} def={50} onChange={(x) => onChange({ ...v, contrast: x })} />
    <NumberOpt lang={lang} label={t(lang, "temperature") + " K"} value={v.temperature} min={2700} max={9300} step={100} def={6500} onChange={(x) => onChange({ ...v, temperature: x })} />
  </div>
);

// ---------------------------------------------------------------- Modlar

const Modes: React.FC<{ config: Config; displays: DisplayInfo[]; reload: () => void }> = ({ config, displays, reload }) => {
  const lang = config.settings.language;
  const [items, setItems] = useState<Preset[]>(config.presets);
  const persist = (next: Preset[]) => { setItems(next); void savePresets(next).then(reload); };
  const upd = (id: string, patch: Partial<Preset>) => persist(items.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  return (
    <div className="stack">
      <h2>{t(lang, "tabModes")}</h2>
      <div className="muted">{t(lang, "modesDesc")}</div>
      {items.map((p) => (
        <div className="card stack" key={p.id}>
          <div className="row-between">
            <input className="tarus-input" style={{ flex: 1 }} placeholder={presetLabel(lang, { key: p.key, name: "" }) || t(lang, "name")} value={p.name} onChange={(e) => setItems(items.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))} onBlur={() => persist(items)} />
            <button type="button" className="btn btn-sm" onClick={() => void applyPreset(p.id)}><Play size={12} /> {t(lang, "apply")}</button>
            {!DEFAULT_PRESET_KEYS.includes(p.key) && (
              <button type="button" className="icon-btn" title={t(lang, "delete")} onClick={() => persist(items.filter((x) => x.id !== p.id))}><Trash2 size={14} /></button>
            )}
          </div>
          <div className="row-between" style={{ justifyContent: "flex-start" }}>
            <span className="muted">{t(lang, "target")}</span>
            <TargetSelect lang={lang} value={p.target} displays={displays} onChange={(v) => upd(p.id, { target: v })} />
          </div>
          <LevelEditor lang={lang} v={p} onChange={(v) => upd(p.id, v)} />
        </div>
      ))}
      <div>
        <button type="button" className="btn" onClick={() => persist([...items, { id: uid(), key: "custom", name: t(lang, "newMode"), target: ALL, brightness: 70, contrast: null, temperature: 6500 }])}>
          <Plus size={14} /> {t(lang, "addPreset")}
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Zamanlamalar

const Schedules: React.FC<{ config: Config; displays: DisplayInfo[]; reload: () => void }> = ({ config, displays, reload }) => {
  const lang = config.settings.language;
  const [items, setItems] = useState<Schedule[]>(config.schedules);
  const persist = (next: Schedule[]) => { setItems(next); void saveSchedules(next).then(reload); };
  const upd = (id: string, patch: Partial<Schedule>) => persist(items.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  return (
    <div className="stack">
      <h2>{t(lang, "tabSchedules")}</h2>
      <div className="muted">{t(lang, "schedulesDesc")}</div>
      {items.length === 0 && <div className="muted">{t(lang, "noSchedules")}</div>}
      {items.map((s) => (
        <div className="card stack" key={s.id}>
          <div className="row-between">
            <div className="level-grid">
              <Switch on={s.enabled} onChange={(v) => upd(s.id, { enabled: v })} />
              <input className="tarus-input" type="time" value={s.time} onChange={(e) => upd(s.id, { time: e.target.value })} />
              <TargetSelect lang={lang} value={s.target} displays={displays} onChange={(v) => upd(s.id, { target: v })} />
            </div>
            <button type="button" className="icon-btn" title={t(lang, "delete")} onClick={() => persist(items.filter((x) => x.id !== s.id))}><Trash2 size={14} /></button>
          </div>
          <LevelEditor lang={lang} v={s} onChange={(v) => upd(s.id, v)} />
        </div>
      ))}
      <div>
        <button type="button" className="btn" onClick={() => persist([...items, { id: uid(), enabled: true, time: "20:00", target: ALL, brightness: 40, contrast: null, temperature: 4500 }])}>
          <Plus size={14} /> {t(lang, "addSchedule")}
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Uygulama kuralları

const Rules: React.FC<{ config: Config; displays: DisplayInfo[]; info: AppInfo | null; reload: () => void }> = ({ config, displays, info, reload }) => {
  const lang = config.settings.language;
  const [items, setItems] = useState<AppRule[]>(config.appRules);
  const persist = (next: AppRule[]) => { setItems(next); void saveAppRules(next).then(reload); };
  const upd = (id: string, patch: Partial<AppRule>) => persist(items.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const hint = info?.platform === "windows" ? t(lang, "appIdWin") : t(lang, "appIdMac");
  return (
    <div className="stack">
      <h2>{t(lang, "tabRules")}</h2>
      <div className="muted">{t(lang, "rulesDesc")}</div>
      {items.length === 0 && <div className="muted">{t(lang, "noRules")}</div>}
      {items.map((r) => (
        <div className="card stack" key={r.id}>
          <div className="row-between">
            <div className="level-grid" style={{ flex: 1 }}>
              <Switch on={r.enabled} onChange={(v) => upd(r.id, { enabled: v })} />
              <input className="tarus-input" style={{ flex: 1 }} placeholder={hint} value={r.appId} onChange={(e) => setItems(items.map((x) => (x.id === r.id ? { ...x, appId: e.target.value } : x)))} onBlur={() => persist(items)} />
              <TargetSelect lang={lang} value={r.target} displays={displays} onChange={(v) => upd(r.id, { target: v })} />
            </div>
            <button type="button" className="icon-btn" title={t(lang, "delete")} onClick={() => persist(items.filter((x) => x.id !== r.id))}><Trash2 size={14} /></button>
          </div>
          <LevelEditor lang={lang} v={r} onChange={(v) => upd(r.id, v)} />
        </div>
      ))}
      <div>
        <button type="button" className="btn" onClick={() => persist([...items, { id: uid(), enabled: true, appId: "", target: ALL, brightness: 80, contrast: null, temperature: 6500 }])}>
          <Plus size={14} /> {t(lang, "addRule")}
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Hakkında

const About: React.FC<{ lang: "tr" | "en"; info: AppInfo | null }> = ({ lang, info }) => (
  <div className="stack">
    <h2>{t(lang, "appTitle")}</h2>
    <div className="card stack">
      <p style={{ margin: 0 }}>{t(lang, "aboutDesc")}</p>
      <div className="muted">{t(lang, "version")}: {info?.version} · {t(lang, "platform")}: {info?.platform}</div>
      <div className="muted">{t(lang, "license")}</div>
      <div className="mono" style={{ color: "var(--link-blue)", fontSize: 12 }}>https://github.com/tarusatolye/parlaklik-yoneticisi</div>
      <div className="muted">tarus.tr</div>
    </div>
  </div>
);
