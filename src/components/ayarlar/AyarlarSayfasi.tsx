import { useState, type FC, type ReactNode } from 'react';
import { at, sade, type AyarDili } from './ayarlar.i18n';
import { AYAR_IKON_BOYUTU, AYAR_IKON_CIZGI, sekmeSimgesi, type SekmeTuru } from './SekmeSimgeleri';

/**
 * AyarlarSayfasi — masaüstü Ayarlar iskeleti (masaüstü standardı §3A). Sol sekme çubuğu + sağda içerik.
 * Sekme sırası yapıyla sabitlenir: Tema → Genel → uygulamaya özgü (`ozel`) → Hakkında.
 * Güncelleme ayrı sekme değildir; Hakkında içinde GuncellemeKarti'dır.
 * Kayıt: anında. Kaydet/Vazgeç düğmesi ve modal yoktur; sayfa ayrı pencerede açılır (`AYAR_PENCERE`).
 */

/** Ayarlar penceresinin tek standart boyutu (px; tauri.conf.json / BrowserWindow ile birebir aynı). */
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
  /** Ürün adı, «tarus» öneksiz: «Monitör Yöneticisi». */
  uygulama: string;
  /** Sol üstteki uygulama simgesi. */
  simge: ReactNode;
  surum: string;
  /** `TemaBolumu`. */
  tema: ReactNode;
  /** `GenelBolumu`. */
  genel: ReactNode;
  /** Uygulamaya özgü sekmeler (Genel ile Hakkında arası, verilen sırayla). */
  ozel?: OzelSekme[];
  /** `HakkindaBolumu` (içinde GuncellemeKarti). */
  hakkinda: ReactNode;
  /** Açılışta seçili sekme (varsayılan: tema). */
  baslangic?: string;
  /** Sekme değişince (ör. donanım listesini yenilemek için). */
  onSekme?: (id: string) => void;
}

export const AyarlarSayfasi: FC<AyarlarSayfasiProps> = ({ dil, uygulama, simge, surum, tema, genel, ozel = [], hakkinda, baslangic = 'tema', onSekme }) => {
  const [aktif, setAktif] = useState(baslangic);
  const sekmeler: Array<{ id: string; tur: SekmeTuru; ad: string; icerik: ReactNode }> = [
    { id: 'tema', tur: 'tema', ad: at(dil, 'tabTema'), icerik: tema },
    { id: 'genel', tur: 'genel', ad: at(dil, 'tabGenel'), icerik: genel },
    ...ozel,
    { id: 'hakkinda', tur: 'hakkinda', ad: at(dil, 'tabHakkinda'), icerik: hakkinda },
  ];
  const secili = sekmeler.find((s) => s.id === aktif) ?? sekmeler[0];
  const sec = (id: string) => { setAktif(id); onSekme?.(id); };

  return (
    <div className="tarus-ayar-sayfa">
      <aside className="tarus-ayar-yan">
        <div className="tarus-ayar-marka">
          <div className="tarus-ayar-marka-simge">{simge}</div>
          <div className="tarus-ayar-marka-metin">
            tarus {uygulama}
            <small>{sade(surum)}</small>
          </div>
        </div>
        <nav role="tablist" aria-orientation="vertical" aria-label={at(dil, 'ayarlarBolumu')} className="tarus-ayar-sekmeler">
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
      </aside>
      <main className="tarus-ayar-icerik" role="tabpanel">
        <div className="tarus-ayar-icerik-kolon">
          <h2 className="tarus-ayar-baslik">{secili.ad}</h2>
          {secili.icerik}
        </div>
      </main>
    </div>
  );
};
