import type { FC, ReactNode } from 'react';

/**
 * Kart — popup/sayfa içi kart (ekran kartı, mod grubu…). Köşe `--r-md`; zemin ve çizgi temadan ya da `is-sistem`'den gelir.
 * İsteğe bağlı başlık yuvası (`baslik`, sağında `sag`). Elle `.card`/`.pop-card` yazılmaz.
 */
export interface KartProps {
  baslik?: ReactNode;
  /** Başlığın sağındaki yuva (rozet, düğme). */
  sag?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const Kart: FC<KartProps> = ({ baslik, sag, className = '', children }) => (
  <section className={`tarus-ayar-kart ${className}`.trim()}>
    {(baslik || sag) && (
      <header className="tarus-ayar-kart-bas">
        <div className="tarus-ayar-kart-baslik">{baslik}</div>
        {sag && <div className="tarus-ayar-kart-sag">{sag}</div>}
      </header>
    )}
    {children}
  </section>
);
