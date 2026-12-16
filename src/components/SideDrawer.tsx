import React from 'react';
import { ChevronRight, Globe, ShieldCheck, User as UserIcon, Wrench } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CategoryItem, Language } from '../types/shop';
import { STRINGS } from '../lib/i18n';

interface SideDrawerProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  categories: CategoryItem[];
  lang: Language;
  useBanglaDigits: boolean;
  onClose: () => void;
  onSelectCategory: (cat: string) => void;
  onOpenAccount: () => void;
  onToggleLang: () => void;
  onToggleDigits: () => void;
  onOpenAdmin: () => void;
}

export const SideDrawer: React.FC<SideDrawerProps> = ({
  open,
  user,
  isAdmin,
  categories,
  lang,
  useBanglaDigits,
  onClose,
  onSelectCategory,
  onOpenAccount,
  onToggleLang,
  onToggleDigits,
  onOpenAdmin,
}) => {
  const t = STRINGS[lang];
  const displayName = user ? user.displayName || user.email?.split('@')[0] || 'Customer' : t.helloGuest;

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-black/50 transition-opacity duration-200 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />
      <aside
        aria-label="Navigation menu"
        className={`fixed top-0 left-0 bottom-0 z-50 w-[280px] bg-white flex flex-col shadow-2xl transition-transform duration-200 overflow-y-auto ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* User Header */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenAccount();
          }}
          className="bg-[#f68b1e] text-white px-4 py-5 flex items-center gap-3 text-left w-full"
        >
          <div className="w-10 h-10 rounded-full bg-white text-[#f68b1e] flex items-center justify-center shrink-0">
            <UserIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold truncate">{displayName}</div>
            <div className="text-xs opacity-90 truncate">
              {user ? user.email : t.tapSignIn}
            </div>
          </div>
        </button>

        {/* Language & Numeral Preferences */}
        <div className="px-4 py-3 border-b border-[#e0e0e0] space-y-2 bg-[#fafaf9]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#757575] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ভাষা' : 'Language'}
            </span>
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2.5 py-1 rounded border border-[#e0e0e0] bg-white text-xs font-semibold text-[#212121]"
            >
              {lang === 'bn' ? 'বাংলা → English' : 'English → বাংলা'}
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#757575]">{t.banglaDigitsToggle}</span>
            <button
              type="button"
              onClick={onToggleDigits}
              className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                useBanglaDigits
                  ? 'bg-[#fff3e8] border-[#f68b1e] text-[#d87412]'
                  : 'bg-white border-[#e0e0e0] text-[#757575]'
              }`}
            >
              {useBanglaDigits ? 'ON (১২৩)' : 'OFF (123)'}
            </button>
          </div>
        </div>

        {/* Category Navigation */}
        <div className="p-3 flex-1">
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onClose();
            }}
            className="w-full flex items-center justify-between px-2 py-3 text-sm font-bold text-[#212121] border-b border-[#f0f0f0] hover:text-[#f68b1e]"
          >
            <span>{t.allProducts}</span>
            <ChevronRight className="w-4 h-4 text-[#757575]" />
          </button>

          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => {
                onSelectCategory(cat.name);
                onClose();
              }}
              className="w-full flex items-center justify-between px-2 py-3 text-sm text-[#212121] border-b border-[#f0f0f0] hover:text-[#f68b1e]"
            >
              <span>{cat.name}</span>
              <ChevronRight className="w-4 h-4 text-[#757575]" />
            </button>
          ))}

          <a
            href="/privacy-policy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between px-2 py-3 text-xs text-[#757575] hover:text-[#f68b1e] mt-2"
          >
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {t.privacyPolicy}
            </span>
            <ChevronRight className="w-4 h-4" />
          </a>
        </div>

        {/* Admin Panel Button — Strictly hidden from non-admin users */}
        {isAdmin && (
          <div className="p-4 border-t border-[#e0e0e0] mt-auto">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="w-full py-2.5 px-3 rounded-lg bg-[#fff3e8] border border-[#f68b1e]/40 text-[#d87412] font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#f68b1e] hover:text-white transition"
            >
              <Wrench className="w-4 h-4" />
              <span>{t.openAdminPanel}</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
