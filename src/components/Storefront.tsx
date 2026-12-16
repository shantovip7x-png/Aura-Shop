import React, { useEffect, useState } from 'react';
import { MapPin, MessageCircle, Search, ShoppingBag, X, Download, ShieldCheck } from 'lucide-react';
import type { Language, Product, SiteSettings } from '../types/shop';
import { STRINGS, formatDigits, formatMoney } from '../lib/i18n';
import { SafeImage } from './SafeImage';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface StorefrontProps {
  settings: SiteSettings;
  products: Product[];
  activeCategory: string;
  searchQuery: string;
  showSearch: boolean;
  lang: Language;
  useBanglaDigits: boolean;
  onSelectCategory: (cat: string) => void;
  onSearchChange: (q: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export const Storefront: React.FC<StorefrontProps> = ({
  settings,
  products,
  activeCategory,
  searchQuery,
  showSearch,
  lang,
  useBanglaDigits,
  onSelectCategory,
  onSearchChange,
  onAddToCart,
  onSelectProduct,
}) => {
  const t = STRINGS[lang];
  const [bannerIndex, setBannerIndex] = useState(0);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const banners =
    settings.heroBanners && settings.heroBanners.length > 0
      ? settings.heroBanners
      : ['/src/assets/images/hero_pantry_banner_1797263853146.jpg'];

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  useEffect(() => {
    if (bannerIndex >= banners.length) setBannerIndex(0);
  }, [banners.length, bannerIndex]);

  const activeProducts = products.filter((p) => p.active !== false);

  const filteredProducts = activeProducts.filter((p) => {
    const matchesCat =
      activeCategory === 'All' ||
      (p.category || '').toLowerCase() === activeCategory.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.tag || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const comboProducts = activeProducts.filter((p) => p.tag === 'Combo Offer');

  return (
    <main className="pb-24">
      {/* Search Bar (Future-Ready & Live Filter) */}
      {showSearch && (
        <div className="bg-white border-b border-[#e0e0e0] px-4 py-2.5">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#757575] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-9 py-2 text-sm bg-[#f4f6f8] border border-[#e0e0e0] rounded-lg focus:outline-none focus:border-[#f68b1e]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 p-1 text-[#757575] hover:text-[#212121]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hero Banner Carousel */}
      <section className="bg-white p-3">
        <div className="relative w-full overflow-hidden rounded-lg shadow-[0_1px_3px_rgba(0,0,0,0.08)] bg-[#fff3e8] aspect-[16/7] max-h-[260px]">
          <SafeImage
            src={banners[bannerIndex]}
            alt="Aura Shop Promotion"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {banners.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setBannerIndex(idx)}
              aria-label={`Banner ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === bannerIndex ? 'w-5 bg-[#f68b1e]' : 'w-1.5 bg-[#d9d9d9]'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Featured Categories */}
      <section className="bg-white mt-2 px-4 py-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-[#212121]">{t.featuredCategories}</h2>
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className="text-xs font-semibold text-[#f68b1e] hover:underline"
          >
            {t.resetFilter}
          </button>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-1 no-scrollbar">
          {settings.categories.map((cat) => {
            const isSelected = activeCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(isSelected ? 'All' : cat.name)}
                className="flex flex-col items-center gap-1.5 min-w-[70px] shrink-0 group"
              >
                <div
                  className={`w-[60px] h-[60px] rounded-full p-1 bg-[#f4f6f8] border-2 overflow-hidden transition ${
                    isSelected ? 'border-[#f68b1e]' : 'border-transparent group-hover:border-[#f68b1e]/40'
                  }`}
                >
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                </div>
                <span
                  className={`text-[11px] font-semibold text-center leading-tight ${
                    isSelected ? 'text-[#f68b1e]' : 'text-[#212121]'
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* All / Filtered Products Grid */}
      <section className="bg-white mt-2 px-4 py-4" id="all-products">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-[#212121]">
            {activeCategory === 'All' ? t.allProducts : `${activeCategory} ${t.categoryProducts}`}
          </h2>
          <span className="text-xs font-semibold text-[#f68b1e] tabular-nums">
            {formatDigits(filteredProducts.length, useBanglaDigits)} {t.itemsCount}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#757575]">{t.noProductsFound}</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredProducts.map((product) => {
              const hasDiscount =
                product.oldPrice !== null &&
                Number(product.oldPrice) > Number(product.price);
              const discountPct = hasDiscount
                ? Math.round(
                    ((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) *
                      100
                  )
                : 0;

              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#e0e0e0] rounded-lg overflow-hidden flex flex-col hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="relative aspect-square w-full bg-[#fafaf9] overflow-hidden text-left"
                  >
                    {product.tag && (
                      <span className="absolute top-2 left-2 z-10 bg-[#f68b1e] text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {product.tag}
                      </span>
                    )}
                    {hasDiscount && (
                      <span className="absolute top-2 right-2 z-10 w-9 h-9 rounded-full bg-[#d32f2f] text-white text-[9px] font-bold flex flex-col items-center justify-center leading-tight tabular-nums">
                        <span>{t.saveLabel}</span>
                        <span>{formatDigits(discountPct, useBanglaDigits)}%</span>
                      </span>
                    )}
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="p-2.5 flex flex-col flex-1 justify-between">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="text-left"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-[#757575] mb-0.5">
                        {product.category || 'General'}
                      </div>
                      <h3 className="text-[13px] font-medium text-[#212121] leading-snug line-clamp-2 mb-2">
                        {product.name}
                      </h3>
                    </button>

                    <div>
                      <div className="flex items-baseline flex-wrap gap-1.5 mb-2.5 tabular-nums">
                        <span className="text-[15px] font-bold text-[#f68b1e]">
                          {formatMoney(product.price, useBanglaDigits)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-[#757575] line-through">
                            {formatMoney(Number(product.oldPrice), useBanglaDigits)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className="w-full min-h-[38px] border border-[#f68b1e] text-[#f68b1e] hover:bg-[#fff3e8] rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{t.addToCart}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Exclusive Combo Deals */}
      {comboProducts.length > 0 && (
        <section className="bg-[#fffcf8] mt-2 px-4 py-4 border-y border-[#fce4d1]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#212121]">{t.comboDeals}</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {comboProducts.map((product) => (
              <div
                key={`combo-${product.id}`}
                className="min-w-[164px] max-w-[164px] bg-white border border-[#e0e0e0] rounded-lg overflow-hidden flex flex-col shrink-0"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="relative aspect-square w-full bg-[#fafaf9]"
                >
                  <span className="absolute top-2 left-2 z-10 bg-[#e8f5e9] text-[#388e3c] text-[10px] font-bold px-2 py-0.5 rounded">
                    Combo
                  </span>
                  <SafeImage
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="p-2.5 flex flex-col flex-1 justify-between">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="text-left"
                  >
                    <h3 className="text-[13px] font-medium text-[#212121] line-clamp-2 mb-1.5">
                      {product.name}
                    </h3>
                  </button>
                  <div>
                    <div className="text-[15px] font-bold text-[#f68b1e] mb-2 tabular-nums">
                      {formatMoney(product.price, useBanglaDigits)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToCart(product)}
                      className="w-full min-h-[36px] border border-[#f68b1e] text-[#f68b1e] hover:bg-[#fff3e8] rounded text-xs font-semibold transition"
                    >
                      {t.addToCart}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-white mt-3 px-4 py-6 border-t border-[#e0e0e0]">
        <div className="mb-3">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt="Aura Shop"
              referrerPolicy="no-referrer"
              className="h-9 object-contain"
            />
          ) : (
            <div className="text-lg font-bold text-[#f68b1e]">AURA SHOP — আউরা শপ</div>
          )}
        </div>
        <p className="text-xs text-[#757575] leading-relaxed mb-4 max-w-xl">{t.footerDesc}</p>

        <div className="flex flex-col gap-2 text-xs text-[#212121] mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#f68b1e] shrink-0" />
            <span>{t.addressLabel}</span>
          </div>
          <a
            href="https://wa.me/8801964544142"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-[#388e3c] font-semibold hover:underline w-fit"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>{t.whatsappSupport}</span>
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[#f0f0f0] text-xs text-[#757575]">
          <a href="/privacy-policy.html" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-[#f68b1e]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.privacyPolicy}</span>
          </a>
          <a href="/account-deletion.html" target="_blank" rel="noopener noreferrer" className="hover:text-[#f68b1e]">
            {t.deleteAccount}
          </a>
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fff3e8] text-[#d87412] font-semibold hover:bg-[#f68b1e] hover:text-white transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.installApp}</span>
            </button>
          )}
          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fff3e8] text-[#d87412] font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.installApp}</span>
            </button>
          )}
        </div>
      </footer>

      {showIOSModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl">
            <h3 className="text-base font-bold text-[#212121] mb-2">Install Aura Shop</h3>
            <p className="text-sm text-[#757575] mb-4">
              Tap the Share button in Safari and select &ldquo;Add to Home Screen&rdquo; to install Aura Shop.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2.5 rounded-lg bg-[#f68b1e] text-white font-semibold text-sm"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
