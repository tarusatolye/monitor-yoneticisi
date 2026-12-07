import React, { useEffect, useState } from "react";
import { Keyboard, X } from "lucide-react";
import { Dugme, SimgeDugmesi } from "./ayarlar";
import { t } from "../i18n";
import type { LanguageId } from "../types/app";

const DEGISTIRICILER = ["ControlLeft", "ControlRight", "ShiftLeft", "ShiftRight", "AltLeft", "AltRight", "MetaLeft", "MetaRight"];

const GOSTERIM: Record<string, string> = {
  Control: "Ctrl", Shift: "Shift", Alt: "Alt", Super: "⌘", Command: "⌘", CommandOrControl: "Ctrl",
  PrintScreen: "PrtSc", Space: "Space", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→"
};

export function kisayolGoster(k: string): string[] {
  if (!k) return [];
  return k.split("+").map((p) => GOSTERIM[p] ?? p.replace(/^Digit/, "").replace(/^Key/, ""));
}

function olaydanKisayol(e: KeyboardEvent): string | null {
  if (DEGISTIRICILER.includes(e.code)) return null;
  const parcalar: string[] = [];
  if (e.ctrlKey) parcalar.push("Control");
  if (e.altKey) parcalar.push("Alt");
  if (e.shiftKey) parcalar.push("Shift");
  if (e.metaKey) parcalar.push("Super");
  const yalnizTus = /^(F\d{1,2}|PrintScreen|Pause|ScrollLock)$/.test(e.code);
  if (parcalar.length === 0 && !yalnizTus) return null;
  parcalar.push(e.code);
  return parcalar.join("+");
}

interface Props {
  lang: LanguageId;
  deger: string;
  onDegis: (k: string) => Promise<void>;
}

export const KisayolKutusu: React.FC<Props> = ({ lang, deger, onDegis }) => {
  const [dinle, setDinle] = useState(false);
  const [hata, setHata] = useState("");

  useEffect(() => {
    if (!dinle) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "Escape") { setDinle(false); return; }
      const k = olaydanKisayol(e);
      if (!k) return;
      setDinle(false);
      setHata("");
      void onDegis(k).catch((err) => setHata(`${t(lang, "shortcutError")}${String(err)}`));
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [dinle, onDegis, lang]);

  return (
    <div className="mon-kisayol">
      <div className="mon-kisayol-satir">
        <span className="mon-tuslar">
          {dinle ? <em>{t(lang, "shortcutListen")}</em>
            : deger ? kisayolGoster(deger).map((p, i) => <kbd key={i}>{p}</kbd>)
            : <em>{t(lang, "shortcutOff")}</em>}
        </span>
        <Dugme simge={Keyboard} onClick={() => { setHata(""); setDinle((d) => !d); }}>{t(lang, "shortcutChange")}</Dugme>
        {deger && (
          <SimgeDugmesi
            simge={X} etiket={t(lang, "shortcutClear")}
            onClick={() => { setHata(""); setDinle(false); void onDegis("").catch((err) => setHata(`${t(lang, "shortcutError")}${String(err)}`)); }}
          />
        )}
      </div>
      {hata && <p className="mon-hata">{hata}</p>}
    </div>
  );
};
