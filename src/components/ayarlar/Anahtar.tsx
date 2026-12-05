import type { FC } from 'react';

/** Anahtar (switch): tek boyut. Anında kayıt: `onDegis` çağrısı ayarı hemen yazar. */
export interface AnahtarProps {
  acik: boolean;
  onDegis: (acik: boolean) => void;
  /** Erişilebilir ad; AyarSatiri içinde satır etiketi verilir. */
  etiket: string;
  devreDisi?: boolean;
}

export const Anahtar: FC<AnahtarProps> = ({ acik, onDegis, etiket, devreDisi = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={acik}
    aria-label={etiket}
    disabled={devreDisi}
    className={`tarus-ayar-anahtar${acik ? ' is-acik' : ''}`}
    onClick={() => onDegis(!acik)}
  >
    <span className="tarus-ayar-anahtar-topuz" />
  </button>
);
