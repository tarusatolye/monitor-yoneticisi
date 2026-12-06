import type { FC } from 'react';
import { Coffee, Flower2, Leaf, Monitor, Moon, Sun, Sunset, Trees, Waves, type LucideIcon } from 'lucide-react';
import { AyarBolumu } from './AyarBolumu';
import { AYAR_IKON_BOYUTU, AYAR_IKON_CIZGI } from './SekmeSimgeleri';
import { at, type AyarAnahtari, type AyarDili } from './ayarlar.i18n';

/**
 * TemaBolumu — «Tema» sekmesinin içeriği (her uygulamada ilk sekme). Tema kimlikleri kabuğun
 * `.theme-<id>` sınıflarıdır; mini palet karosu o sınıfın `--bg / --card / --accent` renklerinden gelir,
 * ikonlar web kitindeki `TemaSecici` ile ortaktır. «sistem» işletim sistemini izler.
 * Seçim anında kaydedilir (`onDegis`).
 */
export const AYAR_TEMALARI = ['system', 'karanlik', 'modern', 'sage', 'ocean', 'forest', 'sunset', 'violet', 'sand'] as const;
export type AyarTemaId = (typeof AYAR_TEMALARI)[number];

const AD: Record<AyarTemaId, AyarAnahtari> = {
  system: 'temaSistem', karanlik: 'temaKaranlik', modern: 'temaModern', sage: 'temaSage', ocean: 'temaOcean',
  forest: 'temaForest', sunset: 'temaSunset', violet: 'temaViolet', sand: 'temaSand',
};

const IKON: Record<AyarTemaId, LucideIcon> = {
  system: Monitor, karanlik: Moon, modern: Sun, sage: Leaf, ocean: Waves,
  forest: Trees, sunset: Sunset, violet: Flower2, sand: Coffee,
};

export interface TemaBolumuProps {
  dil: AyarDili;
  tema: string;
  onDegis: (tema: AyarTemaId) => void;
}

export const TemaBolumu: FC<TemaBolumuProps> = ({ dil, tema, onDegis }) => (
  <AyarBolumu baslik={at(dil, 'temaBaslik')} aciklama={at(dil, 'temaAciklama')}>
    <div className="tarus-ayar-tema-izgara" role="radiogroup" aria-label={at(dil, 'temaBaslik')}>
      {AYAR_TEMALARI.map((id) => {
        const Ikon = IKON[id];
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={tema === id}
            className={`tarus-ayar-tema${tema === id ? ' is-aktif' : ''}`}
            onClick={() => onDegis(id)}
          >
            <span className={`tarus-ayar-tema-karo ${id === 'system' ? 'is-sistem' : `theme-${id}`}`} aria-hidden="true">
              <span className="tarus-ayar-tema-kart" />
              <span className="tarus-ayar-tema-sag"><i /></span>
            </span>
            <Ikon size={AYAR_IKON_BOYUTU} strokeWidth={AYAR_IKON_CIZGI} aria-hidden="true" />
            <span>{at(dil, AD[id])}</span>
          </button>
        );
      })}
    </div>
  </AyarBolumu>
);
