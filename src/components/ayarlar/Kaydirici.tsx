import type { CSSProperties, FC } from 'react';

/**
 * Kaydirici — tek kaydırıcı (parlaklık, kontrast, sıcaklık, ses/EQ bandı, aralık…). `<input type="range">` elle yazılmaz.
 * Kabuğun `.tarus-kaydirici` görünümünü kullanır (iz 4, topuz 16); dolu kısım (`--kaydirici-dolu`) burada hesaplanır.
 * Klavye: ok tuşları, Home/End, PageUp/PageDown (yerel range davranışı). `is-sistem` popup'ta vurgu sistem vurgusudur.
 * `iz="sicaklik"`: renk sıcaklığı gradyanı (`--kaydirici-iz-sicaklik`; veri rengi, kitte tanımlı).
 */
export interface KaydiriciProps {
  deger: number;
  onDegis: (deger: number) => void;
  min?: number;
  max?: number;
  adim?: number;
  /** Zorunlu erişilebilir ad. */
  etiket: string;
  /** Özel iz: `sicaklik` = renk sıcaklığı gradyanı. Varsayılan: vurgu dolgulu düz iz. */
  iz?: 'sicaklik';
  devreDisi?: boolean;
  /** Sürükleme başlangıcı/bitişi (örn. donanıma yazmayı sürükleme sırasında seyreltmek için). */
  onBasla?: () => void;
  onBitir?: () => void;
  className?: string;
}

export const Kaydirici: FC<KaydiriciProps> = ({
  deger, onDegis, min = 0, max = 100, adim = 1, etiket, iz, devreDisi = false, onBasla, onBitir, className = '',
}) => {
  const oran = max === min ? 0 : Math.min(100, Math.max(0, ((deger - min) / (max - min)) * 100));
  return (
    <input
      type="range"
      className={`tarus-kaydirici${iz ? ` is-iz-${iz}` : ''} ${className}`.trim()}
      min={min} max={max} step={adim} value={deger} disabled={devreDisi} aria-label={etiket}
      style={{ '--kaydirici-dolu': `${oran}%` } as CSSProperties}
      onChange={(e) => onDegis(Number(e.target.value))}
      onPointerDown={onBasla} onPointerUp={onBitir} onPointerCancel={onBitir}
      onKeyUp={onBitir}
    />
  );
};
