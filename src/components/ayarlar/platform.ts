/**
 * platformSinifi — işletim sistemini `<html>` üzerine sınıf olarak yazar: `platform-mac` | `platform-win`
 * (başka sistemde sınıf eklenmez). Kit CSS'indeki sistem stili (`.tarus-kabuk.is-sistem`) bunlara bağlıdır.
 * Uygulama `main.tsx`'te render'dan önce bir kez çağırır.
 */
export type PlatformTuru = 'mac' | 'win' | 'diger';

export const platformSinifi = (): PlatformTuru => {
  const kaynak = `${navigator.platform} ${navigator.userAgent}`.toLowerCase();
  const tur: PlatformTuru = kaynak.includes('mac') ? 'mac' : kaynak.includes('win') ? 'win' : 'diger';
  if (tur !== 'diger') document.documentElement.classList.add(`platform-${tur}`);
  return tur;
};
