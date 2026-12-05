import type { ButtonHTMLAttributes, FC, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AYAR_IKON_BOYUTU, AYAR_IKON_CIZGI } from './SekmeSimgeleri';

/**
 * Dugme — Ayarlar sayfasındaki tek düğme. Tek boyut (yükseklik `--sp-8`), üç görünüm:
 * birincil (ana eylem), ikincil (varsayılan), tehlike (silme/sıfırlama).
 * `SimgeDugmesi` aynı yükseklikte kare, yalnız ikonlu düğmedir (ör. satır silme).
 */
export type DugmeGorunumu = 'birincil' | 'ikincil' | 'tehlike';

export interface DugmeProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  gorunum?: DugmeGorunumu;
  simge?: LucideIcon;
  type?: 'button' | 'submit';
  children: ReactNode;
}

export const Dugme: FC<DugmeProps> = ({ gorunum = 'ikincil', simge: Simge, type = 'button', className = '', children, ...rest }) => (
  <button type={type} className={`tarus-ayar-dugme is-${gorunum} ${className}`.trim()} {...rest}>
    {Simge && <Simge size={AYAR_IKON_BOYUTU} strokeWidth={AYAR_IKON_CIZGI} aria-hidden="true" />}
    <span>{children}</span>
  </button>
);

export interface SimgeDugmesiProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'> {
  simge: LucideIcon;
  /** Zorunlu erişilebilir ad (görünür etiket yok). */
  etiket: string;
  gorunum?: Exclude<DugmeGorunumu, 'birincil'>;
}

export const SimgeDugmesi: FC<SimgeDugmesiProps> = ({ simge: Simge, etiket, gorunum = 'ikincil', className = '', ...rest }) => (
  <button type="button" title={etiket} aria-label={etiket} className={`tarus-ayar-dugme is-simge is-${gorunum} ${className}`.trim()} {...rest}>
    <Simge size={AYAR_IKON_BOYUTU} strokeWidth={AYAR_IKON_CIZGI} aria-hidden="true" />
  </button>
);
