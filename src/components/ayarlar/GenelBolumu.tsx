import type { FC, ReactNode } from 'react';
import { AyarBolumu } from './AyarBolumu';
import { AyarSatiri } from './AyarSatiri';
import { Anahtar } from './Anahtar';
import { Secim } from './Secim';
import { at, type AyarDili } from './ayarlar.i18n';

/**
 * GenelBolumu — «Genel» sekmesinin değişmez çekirdeği: Dil ve Girişte Başlat (yalnız Ayarlar'da; ana pencerede yok).
 * Uygulamanın genel ayarları (`ek`) bu iki satırın altına AyarSatiri olarak eklenir.
 */
export interface GenelBolumuProps {
  dil: AyarDili;
  onDil: (dil: AyarDili) => void;
  giristeBaslat: boolean;
  onGiristeBaslat: (acik: boolean) => void;
  /** Uygulamaya özgü genel satırlar (ör. Tepsiye Küçült). */
  ek?: ReactNode;
  /** Ayar dosyasının yolu (isteğe bağlı bilgi satırı). */
  ayarDosyasi?: string;
}

export const GenelBolumu: FC<GenelBolumuProps> = ({ dil, onDil, giristeBaslat, onGiristeBaslat, ek, ayarDosyasi }) => (
  <AyarBolumu>
    <AyarSatiri etiket={at(dil, 'dil')} aciklama={at(dil, 'dilAciklama')}>
      <Secim
        deger={dil}
        onDegis={(v) => onDil(v === 'en' ? 'en' : 'tr')}
        etiket={at(dil, 'dil')}
        secenekler={[{ value: 'tr', label: 'Türkçe' }, { value: 'en', label: 'English' }]}
      />
    </AyarSatiri>
    <AyarSatiri etiket={at(dil, 'girisBaslat')} aciklama={at(dil, 'girisBaslatAciklama')}>
      <Anahtar acik={giristeBaslat} onDegis={onGiristeBaslat} etiket={at(dil, 'girisBaslat')} />
    </AyarSatiri>
    {ek}
    {ayarDosyasi && <AyarSatiri etiket={at(dil, 'ayarDosyasi')} deger={<span className="tarus-ayar-mono">{ayarDosyasi}</span>} />}
  </AyarBolumu>
);
