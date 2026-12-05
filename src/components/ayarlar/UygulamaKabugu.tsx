import type { FC, ReactNode } from 'react';

/**
 * UygulamaKabugu — beş masaüstü uygulamasının ana pencere kabuğu (karar 2026-12-05: tek kabuk).
 * Yuvalar: başlık (simge + ad, sağda `baslikSag`), araç çubuğu (`arac`), yan panel (`yan`), içerik, durum çubuğu (`durum`).
 * Boş yuva çizilmez. `kip`:
 *  - `tam`      (varsayılan): pencere boyu kadar; yan panel solda; içerik kayar.
 *  - `kompakt`  (popup, ör. Monitör/Batarya 340 px): aynı bileşenler sıkı ölçüde; yan panel çizilmez;
 *               yükseklik içeriğe göre (pencere ölçülen yükseklikten boyutlanır); genişliği uygulama verir.
 * Vurgu rengi uygulama token'ından (`--uygulama-renk`) gelir; kit CSS'i `--accent`'i kabuk kapsamında buna bağlar.
 * Uygulamaya özgü stil `app.css`'te yazılır; `tarus-kabuk-*` sınıfları ezilmez.
 */
export type KabukKipi = 'tam' | 'kompakt';

export interface UygulamaKabuguProps {
  /** Ürün adı, «tarus» öneksiz: «Batarya Yöneticisi». */
  uygulama: string;
  /** Uygulama simgesi (ör. `<img src="/logo.png" alt="" />`). */
  simge: ReactNode;
  kip?: KabukKipi;
  /** Başlığın sağındaki yuva (kompakt kipte araçlar buraya konur). */
  baslikSag?: ReactNode;
  /** Araç çubuğu yuvası (SimgeDugmesi grubu, arama…). Yalnız `tam` kipte ayrı satır; kompaktta başlığın altında. */
  arac?: ReactNode;
  /** Yan panel yuvası (yalnız `tam` kip). */
  yan?: ReactNode;
  /** Durum çubuğu yuvası (sürüm, durum, sayaçlar). */
  durum?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const UygulamaKabugu: FC<UygulamaKabuguProps> = ({
  uygulama, simge, kip = 'tam', baslikSag, arac, yan, durum, className = '', children,
}) => (
  <div className={`tarus-kabuk is-${kip} ${className}`.trim()}>
    <header className="tarus-kabuk-baslik">
      <div className="tarus-kabuk-marka-simge">{simge}</div>
      <div className="tarus-kabuk-marka-ad">{uygulama}</div>
      {baslikSag && <div className="tarus-kabuk-baslik-sag">{baslikSag}</div>}
    </header>
    {arac && <div className="tarus-kabuk-arac">{arac}</div>}
    <div className="tarus-kabuk-govde">
      {yan && kip === 'tam' && <aside className="tarus-kabuk-yan">{yan}</aside>}
      <main className="tarus-kabuk-icerik">{children}</main>
    </div>
    {durum && <footer className="tarus-kabuk-durum">{durum}</footer>}
  </div>
);
