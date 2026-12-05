import type { FC } from 'react';
import { TarusCombobox } from '../ui/Combobox';

/**
 * Secim — Ayarlar sayfasındaki tek seçim denetimi (kabuğun `TarusCombobox`'u). Yerel `<select>` yok.
 * Sabit genişlik (`.tarus-ayar-secim`); sıra anlam taşıdığından varsayılan `sort={false}`.
 * Bağımlılık: `components/ui/Combobox.tsx` + `utils/turkce.ts` (kabuktan birebir kopya).
 */
export interface SecimSecenegi { value: string; label: string }

export interface SecimProps {
  deger: string;
  onDegis: (deger: string) => void;
  secenekler: SecimSecenegi[];
  /** Erişilebilir ad (satır etiketi). */
  etiket: string;
  devreDisi?: boolean;
  sirala?: boolean;
}

export const Secim: FC<SecimProps> = ({ deger, onDegis, secenekler, etiket, devreDisi = false, sirala = false }) => (
  <div className="tarus-ayar-secim">
    <TarusCombobox items={secenekler} value={deger} onChange={onDegis} ariaLabel={etiket} disabled={devreDisi} sort={sirala} />
  </div>
);
