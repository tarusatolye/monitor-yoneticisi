import type { FC } from 'react';
import { AyarBolumu } from './AyarBolumu';
import { at, type AyarAnahtari, type AyarDili } from './ayarlar.i18n';

/**
 * TemaBolumu — «Tema» sekmesinin içeriği (her uygulamada ilk sekme). Tema kimlikleri kabuğun
 * `.theme-<id>` sınıflarıdır; renk örneği o sınıfın `--accent`'inden gelir. «sistem» işletim sistemini izler.
 * Seçim anında kaydedilir (`onDegis`).
 */
export const AYAR_TEMALARI = ['system', 'karanlik', 'modern', 'sage', 'ocean', 'forest', 'sunset', 'violet', 'sand'] as const;
export type AyarTemaId = (typeof AYAR_TEMALARI)[number];

const AD: Record<AyarTemaId, AyarAnahtari> = {
  system: 'temaSistem', karanlik: 'temaKaranlik', modern: 'temaModern', sage: 'temaSage', ocean: 'temaOcean',
  forest: 'temaForest', sunset: 'temaSunset', violet: 'temaViolet', sand: 'temaSand',
};

export interface TemaBolumuProps {
  dil: AyarDili;
  tema: string;
  onDegis: (tema: AyarTemaId) => void;
}

export const TemaBolumu: FC<TemaBolumuProps> = ({ dil, tema, onDegis }) => (
  <AyarBolumu baslik={at(dil, 'temaBaslik')} aciklama={at(dil, 'temaAciklama')}>
    <div className="tarus-ayar-tema-izgara" role="radiogroup" aria-label={at(dil, 'temaBaslik')}>
      {AYAR_TEMALARI.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={tema === id}
          className={`tarus-ayar-tema${tema === id ? ' is-aktif' : ''}`}
          onClick={() => onDegis(id)}
        >
          <span className={`tarus-ayar-tema-nokta ${id === 'system' ? 'is-sistem' : `theme-${id}`}`} />
          {at(dil, AD[id])}
        </button>
      ))}
    </div>
  </AyarBolumu>
);
