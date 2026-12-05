import type { LucideIcon } from 'lucide-react';
import {
  AppWindow, Archive, Bell, BatteryFull, Clock, Download, Info, Languages, Monitor, Moon, Palette, Puzzle,
  RefreshCw, Settings, Shield, SlidersHorizontal, Volume2,
} from 'lucide-react';

/**
 * Sekme türü → sabit lucide ikonu. Uygulama ikon seçmez; türü seçer. Tek kaynak: bu tablo.
 * Yeni tür gerekirse önce kabukta buraya eklenir, sonra uygulamalara kopyalanır.
 */
export const SEKME_SIMGELERI = {
  tema: Palette,
  genel: Settings,
  dil: Languages,
  guncelleme: RefreshCw,
  hakkinda: Info,
  ekranlar: Monitor,
  modlar: Moon,
  zamanlama: Clock,
  kurallar: AppWindow,
  eklenti: Puzzle,
  ses: Volume2,
  pil: BatteryFull,
  indirme: Download,
  sikistirma: Archive,
  bildirim: Bell,
  gizlilik: Shield,
  gelismis: SlidersHorizontal,
} as const satisfies Record<string, LucideIcon>;

export type SekmeTuru = keyof typeof SEKME_SIMGELERI;

/** Ayarlar sayfasındaki tek ikon boyutu (px, lucide `size`); CSS aynı ölçüyü `--sp-4` ile verir. */
export const AYAR_IKON_BOYUTU = 16;
/** Tek çizgi kalınlığı (marka standardı: uygulama içinde 2). */
export const AYAR_IKON_CIZGI = 2;

export const sekmeSimgesi = (tur: SekmeTuru): LucideIcon => SEKME_SIMGELERI[tur];
