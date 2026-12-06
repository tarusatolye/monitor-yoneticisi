import type { CSSProperties, FC } from 'react';

/**
 * IlerlemeCubugu — tek ilerleme/seviye çubuğu (pil, ses seviyesi, indirme…). Yükseklik tek değer, köşe `--r-sm`.
 * Renk: `vurgu` (uygulama rengi), ya da ortak durum token'ları `--durum-dusuk/--durum-uyari/--durum-iyi`;
 * `otomatik` yüzdeden seçer (≤ DUSUK_ESIK düşük, ≤ UYARI_ESIK uyarı, üstü iyi).
 */
export const DUSUK_ESIK = 20;
export const UYARI_ESIK = 50;

export type IlerlemeDurumu = 'vurgu' | 'dusuk' | 'uyari' | 'iyi' | 'otomatik';

export const ilerlemeDurumu = (yuzde: number): Exclude<IlerlemeDurumu, 'vurgu' | 'otomatik'> =>
  yuzde <= DUSUK_ESIK ? 'dusuk' : yuzde <= UYARI_ESIK ? 'uyari' : 'iyi';

export interface IlerlemeCubuguProps {
  /** 0–100. */
  deger: number;
  durum?: IlerlemeDurumu;
  /** Erişilebilir ad. */
  etiket: string;
  className?: string;
}

export const IlerlemeCubugu: FC<IlerlemeCubuguProps> = ({ deger, durum = 'vurgu', etiket, className = '' }) => {
  const yuzde = Math.min(100, Math.max(0, deger));
  const d = durum === 'otomatik' ? ilerlemeDurumu(yuzde) : durum;
  return (
    <div
      className={`tarus-ayar-ilerleme-cubugu is-${d} ${className}`.trim()}
      role="progressbar" aria-label={etiket} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(yuzde)}
    >
      <span style={{ '--ilerleme': `${yuzde}%` } as CSSProperties} />
    </div>
  );
};
