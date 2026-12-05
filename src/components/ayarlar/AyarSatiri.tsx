import type { FC, ReactNode } from 'react';

/**
 * AyarSatiri — tek satır iskeleti: solda etiket (altında açıklama), sağda denetim.
 * Denetim: `Anahtar`, `Secim`, `Dugme` ya da uygulamanın TarusMetinKutusu gibi kabuk denetimi.
 * Satırlar `AyarBolumu` içinde ince çizgiyle ayrılır.
 */
export interface AyarSatiriProps {
  etiket: ReactNode;
  aciklama?: ReactNode;
  /** Sağdaki denetim. Verilmezse satır yalnız bilgi satırıdır (`deger` ile). */
  children?: ReactNode;
  /** Bilgi satırı: denetim yerine salt okunur değer (ör. sürüm). */
  deger?: ReactNode;
}

export const AyarSatiri: FC<AyarSatiriProps> = ({ etiket, aciklama, children, deger }) => (
  <div className="tarus-ayar-satir">
    <div className="tarus-ayar-satir-metin">
      <div className="tarus-ayar-satir-etiket">{etiket}</div>
      {aciklama && <div className="tarus-ayar-satir-aciklama">{aciklama}</div>}
    </div>
    {(children ?? deger) !== undefined && <div className="tarus-ayar-satir-denetim">{children ?? <span className="tarus-ayar-satir-deger">{deger}</span>}</div>}
  </div>
);
