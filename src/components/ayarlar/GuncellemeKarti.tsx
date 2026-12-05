import type { FC } from 'react';
import { RefreshCw } from 'lucide-react';
import { AyarBolumu } from './AyarBolumu';
import { AyarSatiri } from './AyarSatiri';
import { Anahtar } from './Anahtar';
import { Dugme } from './Dugme';
import { at, sade, type AyarDili } from './ayarlar.i18n';

/**
 * GuncellemeKarti — «Hakkında» sekmesinin içindeki güncelleme kartı (ayrı sekme değil).
 * Durum makinesi uygulamadaki `updater.ts` içindedir (denetle → indiriliyor → yeniden başlat);
 * kart yalnız gösterir. `GuncellemeDurumu`, `updater.ts`'teki `UpdateState` ile yapısal olarak aynıdır.
 */
export type GuncellemeDurumu =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'none' }
  | { kind: 'available'; version: string }
  | { kind: 'downloading'; version: string; percent: number | null }
  | { kind: 'ready'; version: string }
  | { kind: 'error'; message: string };

export interface GuncellemeKartiProps {
  dil: AyarDili;
  durum: GuncellemeDurumu;
  otomatik: boolean;
  onOtomatik: (acik: boolean) => void;
  onDenetle: () => void;
  onYenidenBaslat: () => void;
}

const durumMetni = (dil: AyarDili, d: GuncellemeDurumu): string => {
  switch (d.kind) {
    case 'checking': return at(dil, 'denetleniyor');
    case 'none': return at(dil, 'guncel');
    case 'available': return at(dil, 'mevcut', sade(d.version));
    case 'downloading': return at(dil, 'indiriliyor', sade(d.version)) + (d.percent !== null ? ` ${d.percent}%` : '');
    case 'ready': return at(dil, 'hazir', sade(d.version));
    case 'error': return at(dil, 'guncellemeHatasi');
    default: return '';
  }
};

export const GuncellemeKarti: FC<GuncellemeKartiProps> = ({ dil, durum, otomatik, onOtomatik, onDenetle, onYenidenBaslat }) => {
  const mesgul = durum.kind === 'checking' || durum.kind === 'downloading';
  const metin = durumMetni(dil, durum);
  return (
    <AyarBolumu baslik={at(dil, 'guncelleme')}>
      <AyarSatiri etiket={at(dil, 'otomatikDenetim')} aciklama={at(dil, 'otomatikDenetimAciklama')}>
        <Anahtar acik={otomatik} onDegis={onOtomatik} etiket={at(dil, 'otomatikDenetim')} />
      </AyarSatiri>
      <AyarSatiri etiket={<span className={`tarus-ayar-durum${durum.kind === 'error' ? ' is-hata' : ''}`} role="status">{metin}</span>}>
        {durum.kind === 'ready'
          ? <Dugme gorunum="birincil" onClick={onYenidenBaslat}>{at(dil, 'yenidenBaslat')}</Dugme>
          : <Dugme simge={RefreshCw} disabled={mesgul} onClick={onDenetle}>{at(dil, 'denetle')}</Dugme>}
      </AyarSatiri>
      {durum.kind === 'downloading' && durum.percent !== null && (
        <div className="tarus-ayar-ilerleme" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={durum.percent}>
          <span style={{ width: `${durum.percent}%` }} />
        </div>
      )}
    </AyarBolumu>
  );
};
