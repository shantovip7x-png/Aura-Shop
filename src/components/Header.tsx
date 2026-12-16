import React from 'react';
import { Menu, ShoppingCart, Search } from 'lucide-react';
import type { Language } from '../types/shop';
import { formatDigits } from '../lib/i18n';

interface HeaderProps {
  logoUrl: string;
  cartCount: number;
  lang: Language;
  useBanglaDigits: boolean;
  onToggleLang: () => void;
  onOpenMenu: () => void;
  onOpenCart: () => void;
  onResetHome: () => void;
  onToggleSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  logoUrl,
  cartCount,
  lang,
  useBanglaDigits,
  onToggleLang,
  onOpenMenu,
  onOpenCart,
  onResetHome,
  onToggleSearch,
}) => {
  return (
    <header className="sticky top-0 z-40 h-14 bg-white border-b border-[#e0e0e0] px-4 flex items-center justify-between pt-safe">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[#212121] hover:bg-[#f4f6f8] active:scale-95 transition"
        >
          <Menu className="w-6 h-6" />
        </button>

        <button
          type="button"
          onClick={onResetHome}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0"
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Aura Shop"
              referrerPolicy="no-referrer"
              className="h-8 w-auto max-w-[140px] object-contain"
            />
          ) : (
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#f68b1e] flex items-center justify-center shrink-0">
                <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
                  <path
                    d="M16 7C12 12 10 17 16 24C22 17 20 12 16 7Z"
                    fill="#ffffff"
                  />
                  <path d="M16 10V23" stroke="#f68b1e" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="text-[17px] font-bold tracking-tight text-[#212121]">
                {lang === 'bn' ? 'আউরা শপ' : 'AURA SHOP'}
              </span>
            </div>
          )}
        </button>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleSearch}
          aria-label="Search products"
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#212121] hover:bg-[#f4f6f8] transition"
        >
          <Search className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleLang}
          className="px-2.5 py-1.5 rounded-lg border border-[#e0e0e0] text-xs font-semibold text-[#212121] hover:bg-[#fff3e8] hover:border-[#f68b1e] transition whitespace-nowrap shrink-0"
        >
          {lang === 'bn' ? 'EN' : 'বাংলা'}
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          aria-label="Open cart"
          className="relative min-w-[44px] min-h-[44px] -mr-1 flex items-center justify-center rounded-lg text-[#212121] hover:bg-[#f4f6f8] transition"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#f68b1e] text-white text-[10px] font-bold flex items-center justify-center border border-white tabular-nums">
            {formatDigits(cartCount, useBanglaDigits)}
          </span>
        </button>
      </div>
    </header>
  );
};
