import type { FC, ReactNode } from 'react';
import { AyarBolumu } from './AyarBolumu';
import { AyarSatiri } from './AyarSatiri';
import { at, sade, type AyarDili } from './ayarlar.i18n';

/**
 * HakkindaBolumu — «Hakkında» sekmesinin içeriği: simge, <Ad> («tarus» öneki yok), sürüm («v»siz), açıklama,
 * Kaynak Kodu (depo), Kullanım Sözleşmesi, Lisans, üçüncü taraf atıfları; en altta `guncelleme` yuvası
 * (GuncellemeKarti). «Hata bildir» yok (masaüstü standardı §3).
 */
export interface UcuncuTaraf { ad: string; lisans: string; url?: string }

export interface HakkindaBolumuProps {
  dil: AyarDili;
  /** Ürün adı, «tarus» öneksiz: «Monitör Yöneticisi». */
  uygulama: string;
  /** Uygulama simgesi (ör. `<img src="/logo.png" alt="" />`). */
  simge: ReactNode;
  surum: string;
  aciklama: ReactNode;
  /** Depo adresi: `https://github.com/tarusatolye/<depo>`. */
  depoUrl: string;
  /** Kullanım Sözleşmesi bağlantısı (depodaki KULLANIM-SOZLESMESI.md). */
  sozlesmeUrl: string;
  /** Lisans adı (varsayılan MIT). */
  lisans?: string;
  ucuncuTaraf?: UcuncuTaraf[];
  /** Dış bağlantı açıcı (Tauri: opener, Electron: shell.openExternal). Verilmezse `window.open`. */
  onBaglanti?: (url: string) => void;
  /** GuncellemeKarti yuvası. */
  guncelleme?: ReactNode;
}

export const HakkindaBolumu: FC<HakkindaBolumuProps> = ({
  dil, uygulama, simge, surum, aciklama, depoUrl, sozlesmeUrl, lisans = 'MIT', ucuncuTaraf = [], onBaglanti, guncelleme,
}) => {
  const ac = (url: string) => (onBaglanti ? onBaglanti(url) : window.open(url, '_blank', 'noopener'));
  const baglanti = (url: string, metin: string) => (
    <a className="tarus-ayar-baglanti" href={url} onClick={(e) => { e.preventDefault(); ac(url); }}>{metin}</a>
  );
  return (
    <>
      <AyarBolumu>
        <div className="tarus-ayar-kimlik">
          <div className="tarus-ayar-kimlik-simge">{simge}</div>
          <div className="tarus-ayar-kimlik-metin">
            <div className="tarus-ayar-kimlik-ad">{uygulama}</div>
            <div className="tarus-ayar-satir-aciklama">{at(dil, 'surum')} {sade(surum)}</div>
          </div>
        </div>
        <div className="tarus-ayar-aciklama-metni">{aciklama}</div>
        <AyarSatiri etiket={at(dil, 'kaynakKodu')} deger={baglanti(depoUrl, depoUrl.replace(/^https?:\/\//, ''))} />
        <AyarSatiri etiket={at(dil, 'kullanimSozlesmesi')} deger={baglanti(sozlesmeUrl, at(dil, 'kullanimSozlesmesi'))} />
        <AyarSatiri etiket={at(dil, 'lisans')} deger={lisans} />
      </AyarBolumu>
      {ucuncuTaraf.length > 0 && (
        <AyarBolumu baslik={at(dil, 'ucuncuTaraf')}>
          {ucuncuTaraf.map((u) => (
            <AyarSatiri key={u.ad} etiket={u.ad} deger={u.url ? baglanti(u.url, u.lisans) : u.lisans} />
          ))}
        </AyarBolumu>
      )}
      {guncelleme}
    </>
  );
};
