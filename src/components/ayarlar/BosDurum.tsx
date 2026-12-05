import type { FC, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/**
 * BosDurum — ortak boş durum bileşeni (karar 2026-12-05): ikon + başlık + tek cümle + isteğe bağlı birincil düğme.
 * Boş liste, sonuçsuz arama, henüz kayıt olmayan alan için; düz metin satırı yazılmaz.
 * `eylem` yalnız birincil bir `Dugme` alır. `kompakt` popup içindir (aynı yapı, sıkı ölçü).
 */
export interface BosDurumProps {
  simge: LucideIcon;
  baslik: string;
  /** Tek cümle. */
  aciklama?: ReactNode;
  /** İsteğe bağlı birincil düğme: `<Dugme gorunum="birincil">`. */
  eylem?: ReactNode;
  kompakt?: boolean;
  className?: string;
}

export const BosDurum: FC<BosDurumProps> = ({ simge: Simge, baslik, aciklama, eylem, kompakt = false, className = '' }) => (
  <div className={`tarus-bos-durum${kompakt ? ' is-kompakt' : ''} ${className}`.trim()} role="status">
    <div className="tarus-bos-durum-simge" aria-hidden="true"><Simge /></div>
    <p className="tarus-bos-durum-baslik">{baslik}</p>
    {aciklama && <p className="tarus-bos-durum-aciklama">{aciklama}</p>}
    {eylem && <div className="tarus-bos-durum-eylem">{eylem}</div>}
  </div>
);
