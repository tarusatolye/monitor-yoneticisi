import type { FC } from 'react';
import type { LucideIcon } from 'lucide-react';
import { at, type AyarDili } from './ayarlar.i18n';
import { AYAR_IKON_BOYUTU, AYAR_IKON_CIZGI, sekmeSimgesi } from './SekmeSimgeleri';

/**
 * YanMenu — ana pencerenin sol menüsü (UygulamaKabugu `yan` yuvası). Sıra yapıyla sabit, yukarıdan aşağıya:
 * uygulamaya özel öğeler (`ogeler`) → ayırıcı → «Ayarlar» → «Hakkında». Ayarlar ve Hakkında ayrı pencere değildir;
 * ana pencerenin içeriğini değiştirir. Uygulama yalnız kendi öğelerini verir; son ikisi kitten gelir.
 * Ayrılmış kimlikler: `ayarlar`, `hakkinda`.
 */
export const YAN_AYARLAR = 'ayarlar';
export const YAN_HAKKINDA = 'hakkinda';

export interface YanOge {
  id: string;
  ad: string;
  /** Sabit lucide ikonu (uygulamanın kendi öğesi için kabuğa eklenen tür ya da doğrudan ikon). */
  simge: LucideIcon;
  /** İsteğe bağlı küçük sayaç. */
  sayac?: number;
}

export interface YanMenuProps {
  dil: AyarDili;
  ogeler: YanOge[];
  aktif: string;
  onSec: (id: string) => void;
}

export const YanMenu: FC<YanMenuProps> = ({ dil, ogeler, aktif, onSec }) => {
  const dugme = (o: YanOge) => {
    const Simge = o.simge;
    return (
      <button
        key={o.id}
        type="button"
        aria-current={o.id === aktif ? 'page' : undefined}
        className={`tarus-yan-oge${o.id === aktif ? ' is-aktif' : ''}`}
        onClick={() => onSec(o.id)}
      >
        <Simge size={AYAR_IKON_BOYUTU} strokeWidth={AYAR_IKON_CIZGI} aria-hidden="true" />
        <span className="tarus-yan-oge-ad">{o.ad}</span>
        {o.sayac !== undefined && <span className="tarus-yan-oge-sayac">{o.sayac}</span>}
      </button>
    );
  };
  return (
    <nav className="tarus-yan-menu" aria-label={at(dil, 'anaMenu')}>
      <div className="tarus-yan-menu-ust">{ogeler.map(dugme)}</div>
      <div className="tarus-yan-menu-alt">
        {dugme({ id: YAN_AYARLAR, ad: at(dil, 'menuAyarlar'), simge: sekmeSimgesi('genel') })}
        {dugme({ id: YAN_HAKKINDA, ad: at(dil, 'tabHakkinda'), simge: sekmeSimgesi('hakkinda') })}
      </div>
    </nav>
  );
};
