/**
 * TarusCombobox — Tüm combobox ihtiyaçları için tek bileşen.
 *
 * - createPortal → body (overflow clip yok)
 * - Tema token'ları portal paneline kopyalanır (okyanus/modern/karanlık)
 * - options: string[]  VEYA  items: { value, label }[]
 * - Türkçe locale ile filtre ve sıralama (sayı duyarlı: "2" < "10"); boş ('') ve 'ALL'
 *   seçenekleri en üstte kalır; `sort={false}` ölçek ve süreç sırasını korur (dönem, süre, öncelik, durum akışı)
 * - `formatLabel` saklanan değeri değiştirmeden gösterimi düzeltir
 *
 * Kaynak: ozluk/tarus-kabuk/components/ui/Combobox.tsx (Pusula'nın sürümü +
 * standarttaki sort / formatLabel, STANDARTLAR §16 tarusCombobox).
 * Uygulamalara birebir kopyalanır; değişiklik önce kabukta yapılır.
 * 2026-10-03: Pusula'nın `id`, `ariaLabel`, `aria-labelledby`, `aria-disabled`
 * ekleri ve nesne `options` (eski PortalCombobox) birleştirildi.
 * 2026-10-07 (kabuk 0.6.14): `onSearchChange` — yazılan arama metni dışarı verilir
 * (sunucu araması için; Not proje seçicisi önceden sarmalayıcının `onInput`unu okuyordu).
 * 2026-10-15 (kabuk 0.18.1): süzme `utils/turkce.ts` `katla` ile (kopyalanırken turkce.ts de kopyalanır).
 * 2026-11-05: `ComboboxItem.soluk` — kayıtta duran pasif personel listede soluk görünür.
 */
import React, { useState, useEffect, useMemo, useRef, useCallback, useId } from 'react';
import ReactDOM from 'react-dom';
import { katla } from '../../utils/turkce';
import { ChevronDown, Search, Check, X, Plus } from 'lucide-react';

/** `soluk`: seçilebilir ama gözden düşmüş öğe (örn. kayıtta duran pasif personel). */
export type ComboboxItem = { value: string; label: string; soluk?: boolean };

interface ComboboxProps {
  /** Basit string listesi (value === label) */
  /** Düz metin ya da `{ value, label }` (eski PortalCombobox biçimi). */
  options?: readonly (string | { value: string; label: string })[];
  /** value/label ayrımı (proje id + başlık vb.) */
  items?: ComboboxItem[];
  value: string;
  onChange: (val: string) => void;
  label?: string;
  placeholder?: string;
  icon?: React.ElementType;
  required?: boolean;
  allowCreate?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'inline' | 'toolbar';
  size?: 'default' | 'comfortable';
  /** Seçenekleri Türkçe alfabetik sırala (varsayılan: true). Sırası anlam taşıyan listelerde `false`. */
  sort?: boolean;
  /** Seçeneğin görünen hali; saklanan/`onChange` ile dönen değer değişmez. */
  formatLabel?: (label: string) => string;
  /** Tetikleyiciye `id` (dışarıdaki `<label htmlFor>` için). */
  id?: string;
  /** Görünür etiket yokken erişilebilir ad (STANDARTLAR §18b). */
  ariaLabel?: string;
  /** Arama metni her değiştiğinde (yazma, temizleme, kapanınca boş) çağrılır; sunucu araması için. */
  onSearchChange?: (metin: string) => void;
}

const DROPDOWN_MAX_H = 208;

function resolveThemeEl(): HTMLElement {
  // html'de tema sınıfı (App.tsx) — body/portal için en güvenilir kaynak
  const html = document.documentElement;
  if (html.className.includes('theme-')) return html;
  const nested = document.querySelector('[class*="theme-"]') as HTMLElement | null;
  return nested || html;
}

/** Tema CSS değişkenlerini portal paneline taşı (body'ye basılsa bile bozulmasın) */
function themeVarsFrom(el: HTMLElement): React.CSSProperties {
  const cs = getComputedStyle(el);
  const pick = (name: string, fallback: string) =>
    (cs.getPropertyValue(name).trim() || fallback);

  // Fallback'ler Karanlık (varsayılan tema) değerleri — asla beyaz panel olmasın.
  // Bunlar yalnızca CSS henüz yüklenmemişse devreye girer; tek doğruluk kaynağı index.css.
  const popupBg = pick('--popup-bg', pick('--modal-bg', pick('--card-bg', '#242429')));
  const text = pick('--text-primary', pick('--text', '#f3f4f6'));
  const border = pick('--border-color', pick('--border', 'rgba(255,255,255,0.13)'));
  const accent = pick('--accent', '#2563eb');
  const accentLt = pick('--accent-lt', '#60a5fa');
  const muted = pick('--muted2', '#b8bcc4');
  const card2 = pick('--card-2', 'rgba(255,255,255,0.05)');
  const inputBg = pick('--input-bg', 'rgba(255,255,255,0.08)');
  const cardBg = pick('--card-bg', pick('--card', '#242429'));
  const danger = pick('--danger', '#ef4444');
  const elev2 = pick('--elev-2', '0 16px 48px rgba(0,0,0,0.45)');

  return {
    ['--popup-bg' as any]: popupBg,
    ['--modal-bg' as any]: pick('--modal-bg', popupBg),
    ['--card-bg' as any]: cardBg,
    ['--card-2' as any]: card2,
    ['--input-bg' as any]: inputBg,
    ['--text-primary' as any]: text,
    ['--muted2' as any]: muted,
    ['--accent' as any]: accent,
    ['--accent-lt' as any]: accentLt,
    ['--border-color' as any]: border,
    ['--danger' as any]: danger,
    ['--elev-2' as any]: elev2,
    backgroundColor: popupBg,
    background: popupBg,
    color: text,
  };
}

export const TarusCombobox: React.FC<ComboboxProps> = ({
  options,
  items,
  value,
  onChange,
  label,
  placeholder = 'Seçim yapın veya arayın...',
  icon: Icon,
  required,
  allowCreate = false,
  disabled = false,
  variant = 'default',
  size = 'default',
  sort = true,
  formatLabel,
  id,
  ariaLabel,
  onSearchChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQueryState] = useState('');
  const setQuery = (metin: string) => {
    setQueryState(metin);
    onSearchChange?.(metin);
  };
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropStyle, setDropStyle] = useState<React.CSSProperties>({});
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const labelId = useId();

  const normalized: ComboboxItem[] = useMemo(() => {
    const liste = items && items.length ? items : (options || []).map(o => (typeof o === 'string' ? { value: o, label: o } : { value: String(o.value ?? ''), label: String(o.label ?? o.value ?? '') }));
    const gosterim = formatLabel ? liste.map(i => ({ ...i, label: formatLabel(i.label) })) : liste;
    if (!sort) return gosterim;
    // "Seçiniz", "Tüm ..." gibi boş ('') ve tümü ('ALL') seçenekleri sıralamaya girmez, en üstte kalır.
    const sabit = gosterim.filter(i => i.value === '' || i.value === 'ALL');
    const diger = gosterim.filter(i => i.value !== '' && i.value !== 'ALL');
    return [...sabit, ...diger.sort((a, b) => a.label.localeCompare(b.label, 'tr', { numeric: true, sensitivity: 'base' }))];
  }, [items, options, sort, formatLabel]);

  const selectedLabel = useMemo(() => {
    const hit = normalized.find(i => i.value === value);
    return hit?.label || value || '';
  }, [normalized, value]);

  const filtered = useMemo(() => {
    // Türkçe duyarsız (kabuk 0.18.1): «i» «İmar»ı, «isik» «Işık»ı bulur.
    const q = katla(query).trim();
    if (!q) return normalized;
    return normalized.filter(i => katla(i.label).includes(q));
  }, [normalized, query]);

  const calcPosition = useCallback(() => {
    if (!containerRef.current) return;
    // Tetikleyici ölçülür, sarmalayıcı değil: ızgara satırında uzayan sarmalayıcının altı listeyi kutudan
    // uzağa açıyordu (kullanıcı 2026-11-17, Pafta render «1 km ileride açılıyor»).
    const rect = (triggerRef.current ?? containerRef.current).getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const dropH = Math.min(DROPDOWN_MAX_H, filtered.length * 32 + 16);
    const openAbove = spaceBelow < dropH && spaceAbove > spaceBelow;
    const themeEl = resolveThemeEl();

    setDropStyle({
      position: 'fixed',
      left: rect.left,
      width: Math.max(rect.width, 160),
      zIndex: 99999,
      ...themeVarsFrom(themeEl),
      border: `1px solid ${getComputedStyle(themeEl).getPropertyValue('--border-color').trim() || 'rgba(255,255,255,0.13)'}`,
      borderRadius: 'var(--r-md, 10px)',
      boxShadow: 'var(--elev-2)',
      overflow: 'hidden',
      ...(openAbove
        ? { bottom: window.innerHeight - rect.top + 4, top: 'auto' }
        : { top: rect.bottom + 4, bottom: 'auto' }),
    });
  }, [filtered.length]);

  const open = () => {
    if (disabled) return;
    calcPosition();
    setActiveIndex(Math.max(0, normalized.findIndex(item => item.value === value)));
    setIsOpen(true);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const close = () => {
    setIsOpen(false);
    setQuery('');
    setActiveIndex(-1);
  };

  const select = (val: string) => {
    onChange(val);
    close();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!containerRef.current?.contains(t) && !dropdownRef.current?.contains(t)) {
        close();
      }
    };
    const onScroll = () => calcPosition();
    document.addEventListener('pointerdown', handler, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('pointerdown', handler, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [isOpen, calcPosition]);

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) { open(); return; }
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex(current => filtered.length ? (current + direction + filtered.length) % filtered.length : -1);
      return;
    }
    if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      const option = filtered[activeIndex] ?? filtered[0];
      if (option) select(option.value);
    }
  };

  const triggerClass = variant === 'toolbar'
    ? `tarus-toolbar-input tarus-toolbar-combobox w-full flex items-center justify-between cursor-pointer ${
        disabled ? 'opacity-40 cursor-not-allowed' : isOpen ? '!border-[var(--accent)]' : ''
      }`
    : variant === 'default'
    ? `w-full h-[38px] bg-[var(--input-bg)] border border-[var(--border-color)] rounded-[var(--r-sm,8px)] flex items-center justify-between transition-all cursor-pointer box-border ${size === 'comfortable' ? '!h-10' : ''} ${
        disabled ? 'opacity-40 cursor-not-allowed' :
        isOpen ? 'border-[var(--accent)]/60 tarus-focus-ring' : 'hover:border-[var(--accent)]/40'
      }`
    : `w-full h-[38px] flex items-center justify-between border-b transition-all cursor-pointer ${
        isOpen ? 'border-[var(--accent)]/60' : 'border-[var(--border-color)] hover:border-[var(--accent)]/40'
      }`;

  return (
    <div className={`tarus-combobox w-full ${label ? 'grid gap-0' : ''}`} ref={containerRef}>
      {label && (
        <label id={labelId} className="tarus-field-label block text-nano font-bold text-[var(--muted2)] ml-1 tracking-normal">
          {label}{required && <span className="text-danger ml-0.5">*</span>}
        </label>
      )}

      <div ref={triggerRef} className={triggerClass} onClick={() => isOpen ? close() : open()} onKeyDown={onTriggerKeyDown} role="combobox" id={id} aria-label={ariaLabel} aria-labelledby={label && !ariaLabel ? labelId : undefined} aria-disabled={disabled || undefined} aria-controls={listboxId} aria-activedescendant={isOpen && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined} aria-expanded={isOpen} aria-haspopup="listbox" tabIndex={disabled ? -1 : 0}>
        <div className={`flex items-center gap-xs flex-1 min-w-0 h-full ${variant === 'toolbar' ? 'px-m' : variant === 'default' ? 'px-m' : 'py-xs'}`}>
          {Icon && <Icon size={14} className={`shrink-0 ${isOpen ? 'text-[var(--accent-lt)]' : 'text-[var(--muted2)]'} transition-colors`} />}
          {isOpen ? (
            <input
              autoFocus
              type="text"
              value={query}
              ref={inputRef}
              onChange={e => { setQuery(e.target.value); setActiveIndex(0); }}
              onClick={e => e.stopPropagation()}
              className="flex-1 bg-transparent outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--muted2)] min-w-0 w-0"
              placeholder="Aramak için yazın..."
            />
          ) : (
            <span className={`text-xs truncate ${selectedLabel ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--muted2)]'}`}>
              {selectedLabel || placeholder}
            </span>
          )}
        </div>
        <div className={`flex items-center gap-xs ${variant === 'toolbar' || variant === 'default' ? 'pr-m' : 'pr-xs'}`}>
          {isOpen && query && (
            <button
              type="button"
              onMouseDown={e => { e.preventDefault(); setQuery(''); }}
              className="p-0.5 hover:bg-[var(--card-2)] rounded text-[var(--muted2)] hover:text-danger transition-colors"
            >
              <X size={11} />
            </button>
          )}
          <ChevronDown
            size={14}
            className={`text-[var(--muted2)] transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {isOpen && ReactDOM.createPortal(
        <div
          ref={dropdownRef}
          style={dropStyle}
          data-portal-combobox=""
          id={listboxId}
          role="listbox"
          className="portal-combobox-panel animate-in fade-in duration-100"
        >
          <div className="overflow-y-auto custom-scroll py-1" style={{ maxHeight: DROPDOWN_MAX_H }}>
            {filtered.length === 0 ? (
              allowCreate && query ? (
                <button
                  type="button"
                  onMouseDown={e => { e.preventDefault(); select(query); }}
                  className="w-full text-left px-m py-xs text-xs text-[var(--accent-lt)] hover:bg-[var(--accent)]/10 flex items-center gap-xs transition-colors"
                >
                  <Plus size={12} /> &ldquo;{query}&rdquo; ekle
                </button>
              ) : (
                <div className="px-m py-m text-center text-nano text-[var(--muted2)] italic flex flex-col items-center gap-xs">
                  <Search size={16} className="opacity-20" />
                  Sonuç bulunamadı
                </div>
              )
            ) : (
              filtered.map((opt, index) => (
                <button
                  type="button"
                  key={opt.value}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={opt.value === value}
                  onMouseDown={e => { e.preventDefault(); select(opt.value); }}
                  className={`w-full text-left px-m py-xs text-xs flex items-center justify-between transition-colors ${
                    opt.value === value
                      ? 'text-[var(--accent-lt)] font-bold bg-[var(--accent)]/15'
                      : index === activeIndex
                        ? 'bg-[var(--card-2)] text-[var(--text-primary)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--accent)]/10'
                  }`}
                >
                  <span className={`truncate ${opt.soluk ? 'opacity-50 italic' : ''}`}>{opt.label}</span>
                  {opt.value === value && <Check size={11} className="shrink-0 ml-xs text-[var(--accent-lt)]" />}
                </button>
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

/** Eski ad; `PortalCombobox` kullanan uygulamalar kopyayı güncelleyince kırılmasın. */
export const PortalCombobox = TarusCombobox;

export default TarusCombobox;

