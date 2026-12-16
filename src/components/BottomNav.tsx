import React from 'react';
import { Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import type { Language } from '../types/shop';
import { STRINGS, formatDigits } from '../lib/i18n';

interface BottomNavProps {
  activeTab: 'home' | 'menu' | 'cart' | 'account';
  cartCount: number;
  isSignedIn: boolean;
  lang: Language;
  useBanglaDigits: boolean;
  onHome: () => void;
  onMenu: () => void;
  onCart: () => void;
  onAccount: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  cartCount,
  isSignedIn,
  lang,
  useBanglaDigits,
  onHome,
  onMenu,
  onCart,
  onAccount,
}) => {
  const t = STRINGS[lang];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#e0e0e0] pb-safe"
    >
      <div className="max-w-[600px] lg:max-w-5xl mx-auto grid grid-cols-4 h-[65px]">
        <button
          type="button"
          onClick={onHome}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            activeTab === 'home' ? 'text-[#f68b1e]' : 'text-[#757575]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="whitespace-nowrap">{t.navHome}</span>
        </button>

        <button
          type="button"
          onClick={onMenu}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            activeTab === 'menu' ? 'text-[#f68b1e]' : 'text-[#757575]'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="whitespace-nowrap">{t.navMenu}</span>
        </button>

        <button
          type="button"
          onClick={onCart}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            activeTab === 'cart' ? 'text-[#f68b1e]' : 'text-[#757575]'
          }`}
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#212121] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
              {formatDigits(cartCount, useBanglaDigits)}
            </span>
          </div>
          <span className="whitespace-nowrap">{t.navCart}</span>
        </button>

        <button
          type="button"
          onClick={onAccount}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            activeTab === 'account' ? 'text-[#f68b1e]' : 'text-[#757575]'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="whitespace-nowrap">
            {isSignedIn ? t.navProfile : t.navAccount}
          </span>
        </button>
      </div>
    </nav>
  );
};
