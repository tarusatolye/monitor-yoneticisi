import type { FC } from 'react';
import { HakkindaBolumu, type HakkindaBolumuProps } from './HakkindaBolumu';
import { at } from './ayarlar.i18n';

/**
 * HakkindaSayfasi — yan menüdeki «Hakkında» öğesinin sayfası (ana pencere içeriği; ayrı pencere ve Ayarlar sekmesi değil).
 * Başlık + HakkindaBolumu; güncelleme kartı `guncelleme` yuvasına GuncellemeKarti olarak verilir.
 */
export const HakkindaSayfasi: FC<HakkindaBolumuProps> = (props) => (
  <div className="tarus-ayar-alan">
    <div className="tarus-ayar-icerik-kolon">
      <h2 className="tarus-ayar-baslik">{at(props.dil, 'tabHakkinda')}</h2>
      <HakkindaBolumu {...props} />
    </div>
  </div>
);
