import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, Settings, Sun } from "lucide-react";
import {
  applyPreset, getDisplays, onEvent, openSettings, resetDisplay, resizePopup,
  setAllBrightness, setBrightness, setContrast, setInput, setTemperature
} from "../api/tauri";
import { presetLabel, t } from "../i18n";
import type { Config, DisplayInfo } from "../types/app";

interface Props {
  config: Config;
}

export const Popup: React.FC<Props> = ({ config }) => {
  const lang = config.settings.language;
  const [displays, setDisplays] = useState<DisplayInfo[]>([]);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const dragging = useRef(false);
  const shell = useRef<HTMLDivElement>(null);

  const reload = useCallback(() => {
    if (dragging.current) return;
    void getDisplays().then(setDisplays);
  }, []);

  useEffect(() => {
    reload();
    let un: (() => void) | undefined;
    void onEvent("displays-changed", reload).then((u) => (un = u));
    const onFocus = () => reload();
    window.addEventListener("focus", onFocus);
    return () => {
      un?.();
      window.removeEventListener("focus", onFocus);
    };
  }, [reload]);

  // İçeriğe göre pencere boyutu
  useEffect(() => {
    const el = shell.current;
    if (!el) return;
    const send = () => void resizePopup(Math.ceil(el.getBoundingClientRect().height));
    const ro = new ResizeObserver(send);
    ro.observe(el);
    send();
    return () => ro.disconnect();
  }, []);

  const patch = (id: string, p: Partial<DisplayInfo>) =>
    setDisplays((list) => list.map((d) => (d.id === id ? { ...d, ...p } : d)));

  const avg = displays.length ? Math.round(displays.reduce((s, d) => s + d.brightness, 0) / displays.length) : 0;

  const onAll = (v: number) => {
    setDisplays((list) => list.map((d) => ({ ...d, brightness: v })));
    void setAllBrightness(v);
  };

  const dragProps = {
    onPointerDown: () => (dragging.current = true),
    onPointerUp: () => {
      dragging.current = false;
    }
  };

  return (
    <div className="pop" ref={shell}>
      {displays.length > 0 && (
        <div className="pop-row pop-all">
          <div className="pop-row-head">
            <span className="pop-title"><Sun size={14} /> {t(lang, "allDisplays")}</span>
            <span className="pop-value">{avg}%</span>
          </div>
          <input
            className="tarus-range" type="range" min={0} max={100} value={avg}
            onChange={(e) => onAll(Number(e.target.value))} {...dragProps}
          />
        </div>
      )}

      {displays.length === 0 && <div className="pop-empty">{t(lang, "noDisplays")}</div>}

      {displays.map((d) => {
        const expanded = !!open[d.id];
        const hasDetails = true;
        return (
          <div className="pop-card" key={d.id}>
            <div className="pop-row-head">
              <span className="pop-title">{d.name}</span>
              <span className="pop-meta">
                <span className={`badge ${d.mode === "ddc" ? "badge-success" : "badge-muted"}`}>
                  {t(lang, d.mode === "ddc" ? "modeDdc" : d.mode === "builtin" ? "modeBuiltin" : "modeSoftware")}
                </span>
                <span className="pop-value">{d.brightness}%</span>
              </span>
            </div>
            <input
              className="tarus-range" type="range" min={0} max={100} value={d.brightness}
              onChange={(e) => {
                const v = Number(e.target.value);
                patch(d.id, { brightness: v });
                void setBrightness(d.id, v);
              }}
              {...dragProps}
            />
            {hasDetails && (
              <button
                type="button" className="pop-toggle"
                onClick={() => setOpen((o) => ({ ...o, [d.id]: !expanded }))}
                aria-expanded={expanded}
              >
                {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span>{t(lang, "details")}</span>
              </button>
            )}
            {expanded && (
              <div className="pop-details">
                {d.hasContrast && (
                  <label className="pop-field">
                    <span>{t(lang, "contrast")} <b>{d.contrast}%</b></span>
                    <input
                      className="tarus-range" type="range" min={0} max={100} value={d.contrast}
                      onChange={(e) => { const v = Number(e.target.value); patch(d.id, { contrast: v }); void setContrast(d.id, v); }}
                      {...dragProps}
                    />
                  </label>
                )}
                <label className="pop-field">
                  <span>{t(lang, "temperature")} <b>{d.temperature} K</b></span>
                  <input
                    className="tarus-range temp-range" type="range" min={2700} max={9300} step={100} value={d.temperature}
                    onChange={(e) => { const v = Number(e.target.value); patch(d.id, { temperature: v }); void setTemperature(d.id, v); }}
                    {...dragProps}
                  />
                </label>
                {d.inputs.length > 0 && (
                  <div className="pop-field">
                    <span>{t(lang, "input")}</span>
                    <div className="pop-chips">
                      {d.inputs.map((i) => (
                        <button
                          key={i.code} type="button"
                          className={`chip ${d.inputCode === i.code ? "active" : ""}`}
                          onClick={() => { patch(d.id, { inputCode: i.code }); void setInput(d.id, i.code); }}
                        >
                          {i.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {d.mode === "software" && !d.builtin && <div className="pop-note">{t(lang, "noDdc")}</div>}
                <button
                  type="button" className="btn btn-sm pop-reset"
                  onClick={() => void resetDisplay(d.id).then(setDisplays)}
                >
                  <RotateCcw size={12} /> {t(lang, "reset")}
                </button>
              </div>
            )}
          </div>
        );
      })}

      <div className="pop-modes">
        <div className="pop-modes-head">
          <span>{t(lang, "modes")}</span>
          <button type="button" className="icon-btn" title={t(lang, "settings")} onClick={() => void openSettings()}>
            <Settings size={14} />
          </button>
        </div>
        <div className="pop-mode-grid">
          {config.presets.map((p) => (
            <button key={p.id} type="button" className="btn" onClick={() => void applyPreset(p.id).then(setDisplays)}>
              {presetLabel(lang, p)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

