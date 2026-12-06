import { useState, type FC, type ReactNode } from 'react';
import { at, type AyarDili } from './ayarlar.i18n';
import { AYAR_IKON_BOYUTU, AYAR_IKON_CIZGI, sekmeSimgesi, type SekmeTuru } from './SekmeSimgeleri';

/**
 * AyarlarSayfasi — masaüstü Ayarlar sayfası (masaüstü standardı §3A). Ana pencerenin içeriği olarak
 * (UygulamaKabugu içinde, yan menüdeki «Ayarlar» öğesi) açılır; ayrı pencere değildir. Üstte sekme şeridi,
 * altında içerik. Sekme sırası yapıyla sabit: Tema → Genel → uygulamaya özgü (`ozel`).
 * «Hakkında» sekme değildir: yan menüde ayrı öğedir (HakkindaSayfasi). Güncelleme kartı oradadır.
 * Kayıt: anında. Kaydet/Vazgeç düğmesi ve modal yoktur.
 */

/** Ana pencerenin (tam kip) standart boyutu (px; tauri.conf.json / BrowserWindow ile birebir aynı). */
export const AYAR_PENCERE = { genislik: 780, yukseklik: 600, enAzGenislik: 680, enAzYukseklik: 480 } as const;

export interface OzelSekme {
  id: string;
  /** İkonu belirleyen tür (SekmeSimgeleri). */
  tur: SekmeTuru;
  ad: string;
  icerik: ReactNode;
}

export interface AyarlarSayfasiProps {
  dil: AyarDili;
  /** `TemaBolumu`. */
  tema: ReactNode;
  /** `GenelBolumu`. */
  genel: ReactNode;
  /** Uygulamaya özgü sekmeler (Genel'den sonra, verilen sırayla). */
  ozel?: OzelSekme[];
  /** Açılışta seçili sekme (varsayılan: tema). */
  baslangic?: string;
  /** Sekme değişince (ör. donanım listesini yenilemek için). */
  onSekme?: (id: string) => void;
}

export const AyarlarSayfasi: FC<AyarlarSayfasiProps> = ({ dil, tema, genel, ozel = [], baslangic = 'tema', onSekme }) => {
  const [aktif, setAktif] = useState(baslangic);
  const sekmeler: Array<{ id: string; tur: SekmeTuru; ad: string; icerik: ReactNode }> = [
    { id: 'tema', tur: 'tema', ad: at(dil, 'tabTema'), icerik: tema },
    { id: 'genel', tur: 'genel', ad: at(dil, 'tabGenel'), icerik: genel },
    ...ozel,
  ];
  const secili = sekmeler.find((s) => s.id === aktif) ?? sekmeler[0];
  const sec = (id: string) => { setAktif(id); onSekme?.(id); };

  return (
    <div className="tarus-ayar-sayfa">
      <nav role="tablist" aria-label={at(dil, 'ayarlarBolumu')} className="tarus-ayar-sekmeler">
        {sekmeler.map((s) => {
          const Simge = sekmeSimgesi(s.tur);
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === secili.id}
              className={`tarus-ayar-sekme${s.id === secili.id ? ' is-aktif' : ''}`}
              onClick={() => sec(s.id)}
            >
              <Simge size={AYAR_IKON_BOYUTU} strokeWidth={AYAR_IKON_CIZGI} aria-hidden="true" />
              <span>{s.ad}</span>
            </button>
          );
        })}
      </nav>
      <div className="tarus-ayar-icerik" role="tabpanel">
        <div className="tarus-ayar-icerik-kolon">{secili.icerik}</div>
      </div>
    </div>
  );
};
