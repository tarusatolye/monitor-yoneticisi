import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, MonitorOff, RotateCcw, Settings, Sun } from "lucide-react";
import {
  applyPreset, getDisplays, onEvent, openSettings, resetDisplay, resizePopup,
  setAllBrightness, setBrightness, setContrast, setInput, setTemperature
} from "../api/tauri";
import { presetLabel, t, tv } from "../i18n";
import type { Config, DisplayInfo } from "../types/app";
import { BosDurum, Dugme, Kart, Kaydirici, SecimIzgarasi, SimgeDugmesi, UygulamaKabugu } from "./ayarlar";

interface Props {
  config: Config;
  newVersion?: string | null;
}

export const Popup: React.FC<Props> = ({ config, newVersion }) => {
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
    onBasla: () => {
      dragging.current = true;
    },
    onBitir: () => {
      dragging.current = false;
    }
  };

  return (
    <div ref={shell} className="pm-kabuk-kok">
      <UygulamaKabugu
        kip="kompakt" uygulama={t(lang, "appTitle")} simge={<img src="/logo.png" alt="" />} surum=""
        baslikSag={<SimgeDugmesi simge={Settings} etiket={t(lang, "settings")} onClick={() => void openSettings()} />}
      >
      {displays.length > 1 && (
        <div className="pop-row pop-all">
          <div className="pop-row-head">
            <span className="pop-title"><Sun size={16} strokeWidth={2} /> {t(lang, "allDisplays")}</span>
            <span className="pop-value">{avg}%</span>
          </div>
          <Kaydirici
            min={0} max={100} deger={avg} etiket={t(lang, "allDisplays")}
            onDegis={onAll} {...dragProps}
          />
        </div>
      )}

      {displays.length === 0 && <BosDurum kompakt simge={MonitorOff} baslik={t(lang, "noDisplaysTitle")} aciklama={t(lang, "noDisplays")} />}

      {displays.map((d) => {
        const expanded = !!open[d.id];
        const hasDetails = true;
        return (
          <Kart
            key={d.id}
            baslik={d.name}
            sag={
              <span className="pop-meta">
                <span className={`tarus-badge ${d.mode === "ddc" ? "is-success" : "is-neutral"}`}>
                  {t(lang, d.mode === "ddc" ? "modeDdc" : d.mode === "builtin" ? "modeBuiltin" : "modeSoftware")}
                </span>
                <span className="pop-value">{d.brightness}%</span>
              </span>
            }
          >
            <Kaydirici
              min={0} max={100} deger={d.brightness} etiket={`${d.name} ${t(lang, "brightness")}`}
              onDegis={(v) => {
                patch(d.id, { brightness: v });
                void setBrightness(d.id, v);
              }}
              {...dragProps}
            />
            {hasDetails && (
              <Dugme
                simge={expanded ? ChevronUp : ChevronDown} className="pop-toggle" aria-expanded={expanded}
                onClick={() => setOpen((o) => ({ ...o, [d.id]: !expanded }))}
              >
                {t(lang, "details")}
              </Dugme>
            )}
            {expanded && (
              <div className="pop-details">
                {d.hasContrast && (
                  <label className="pop-field">
                    <span>{t(lang, "contrast")} <b>{d.contrast}%</b></span>
                    <Kaydirici
                      min={0} max={100} deger={d.contrast} etiket={`${d.name} ${t(lang, "contrast")}`}
                      onDegis={(v) => { patch(d.id, { contrast: v }); void setContrast(d.id, v); }}
                      {...dragProps}
                    />
                  </label>
                )}
                <label className="pop-field">
                  <span>{t(lang, "temperature")} <b>{d.temperature} K</b></span>
                  <Kaydirici
                    min={2700} max={9300} adim={100} deger={d.temperature} iz="sicaklik"
                    etiket={`${d.name} ${t(lang, "temperature")}`}
                    onDegis={(v) => { patch(d.id, { temperature: v }); void setTemperature(d.id, v); }}
                    {...dragProps}
                  />
                </label>
                {d.inputs.length > 0 && (
                  <div className="pop-field">
                    <span>{t(lang, "input")}</span>
                    <SecimIzgarasi
                      etiket={t(lang, "input")} sutun={2} deger={d.inputCode}
                      secenekler={d.inputs.map((i) => ({ deger: i.code, etiket: i.name }))}
                      onSec={(code) => { patch(d.id, { inputCode: code }); void setInput(d.id, code); }}
                    />
                  </div>
                )}
                {d.mode === "software" && !d.builtin && <div className="pop-note">{t(lang, "noDdc")}</div>}
                <Dugme simge={RotateCcw} className="pop-reset" onClick={() => void resetDisplay(d.id).then(setDisplays)}>{t(lang, "reset")}</Dugme>
              </div>
            )}
          </Kart>
        );
      })}

      {newVersion && (
        <Dugme gorunum="birincil" className="pop-guncelleme" onClick={() => void openSettings()}>
          {tv(lang, "updateBanner", newVersion)}
        </Dugme>
      )}

      <div className="pop-modes">
        <div className="pop-modes-head"><span>{t(lang, "modes")}</span></div>
        <SecimIzgarasi
          etiket={t(lang, "modes")} sutun={2}
          secenekler={config.presets.map((p) => ({ deger: p.id, etiket: presetLabel(lang, p) }))}
          onSec={(id) => void applyPreset(id).then(setDisplays)}
        />
      </div>
      </UygulamaKabugu>
    </div>
  );
};

