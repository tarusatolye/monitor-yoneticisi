import type { FC, ReactNode } from 'react';

/** AyarBolumu — kart. İsteğe bağlı başlık ve açıklama; içinde `AyarSatiri` listesi. */
export interface AyarBolumuProps {
  baslik?: ReactNode;
  aciklama?: ReactNode;
  children: ReactNode;
}

export const AyarBolumu: FC<AyarBolumuProps> = ({ baslik, aciklama, children }) => (
  <section className="tarus-ayar-bolum">
    {(baslik || aciklama) && (
      <header className="tarus-ayar-bolum-bas">
        {baslik && <h3 className="tarus-ayar-bolum-baslik">{baslik}</h3>}
        {aciklama && <div className="tarus-ayar-satir-aciklama">{aciklama}</div>}
      </header>
    )}
    <div className="tarus-ayar-bolum-govde">{children}</div>
  </section>
);
