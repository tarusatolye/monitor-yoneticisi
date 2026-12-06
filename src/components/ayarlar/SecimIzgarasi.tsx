/**
 * SecimIzgarasi — seçenek grupları (giriş kaynağı, mod/profil, ön ayar…) için TEK desen.
 * Elle çip/pill yazılmaz. Eşit genişlik ve yükseklikte ızgara hücreleri; aktif hücre vurgu dolgusu + çerçeve.
 * Köşe `--r-sm` (düğmeyle aynı). Uzun etiket kırpılmaz, en çok iki satıra sığar.
 * `is-sistem` popup'ta aktif renk sistem vurgusudur (AccentColor), normal kabukta tema vurgusu.
 */
export interface SecimIzgaraSecenegi<T extends string | number = string> {
  deger: T;
  etiket: string;
  devreDisi?: boolean;
}

export interface SecimIzgarasiProps<T extends string | number = string> {
  secenekler: SecimIzgaraSecenegi<T>[];
  /** Seçili değer; `null`/`undefined` ise hiçbiri seçili değil (eylem düğmeleri: Modlar). */
  deger?: T | null;
  onSec: (deger: T) => void;
  /** 2 (varsayılan) veya 3 sütun. */
  sutun?: 2 | 3;
  /** Erişilebilir grup adı. */
  etiket?: string;
  className?: string;
}

export function SecimIzgarasi<T extends string | number = string>({
  secenekler, deger, onSec, sutun = 2, etiket, className = '',
}: SecimIzgarasiProps<T>) {
  const secimli = deger !== undefined && deger !== null;
  return (
    <div
      className={`tarus-secim-izgara is-${sutun} ${className}`.trim()}
      role={secimli ? 'radiogroup' : 'group'}
      aria-label={etiket}
    >
      {secenekler.map((s) => {
        const aktif = secimli && s.deger === deger;
        return (
          <button
            key={String(s.deger)} type="button" disabled={s.devreDisi}
            role={secimli ? 'radio' : undefined} aria-checked={secimli ? aktif : undefined}
            className={`tarus-secim-hucre${aktif ? ' is-aktif' : ''}`}
            onClick={() => onSec(s.deger)}
          >
            <span>{s.etiket}</span>
          </button>
        );
      })}
    </div>
  );
}
