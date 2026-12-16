import React from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import type { CartMap, Language, Product } from '../types/shop';
import { STRINGS, formatDigits, formatMoney } from '../lib/i18n';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  cart: CartMap;
  products: Product[];
  lang: Language;
  useBanglaDigits: boolean;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  cart,
  products,
  lang,
  useBanglaDigits,
  onClose,
  onUpdateQty,
  onCheckout,
}) => {
  const t = STRINGS[lang];
  const entries = Object.entries(cart).filter(([, qty]) => qty > 0);
  const byId = (id: string) => products.find((p) => String(p.id) === String(id));
  const subtotal = entries.reduce(
    (sum, [id, qty]) => sum + (Number(byId(id)?.price) || 0) * qty,
    0
  );

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-black/50 transition-opacity duration-200 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />
      <aside
        aria-label={t.yourCart}
        className={`fixed top-0 right-0 bottom-0 z-50 w-full max-w-[400px] bg-white flex flex-col shadow-2xl transition-transform duration-200 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-4 py-3.5 border-b border-[#e0e0e0] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#212121]">{t.yourCart}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-full hover:bg-[#f4f6f8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {entries.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#757575]">{t.cartEmpty}</div>
          ) : (
            <div className="divide-y divide-[#e0e0e0]">
              {entries.map(([id, qty]) => {
                const product = byId(id);
                if (!product) return null;
                return (
                  <div key={id} className="py-3 flex gap-3">
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-16 rounded border border-[#e0e0e0] object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-[#212121] line-clamp-2">
                        {product.name}
                      </div>
                      <div className="text-sm font-bold text-[#f68b1e] mt-0.5 tabular-nums">
                        {formatMoney(product.price, useBanglaDigits)}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(id, -1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 rounded border border-[#e0e0e0] flex items-center justify-center hover:bg-[#f4f6f8]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-sm font-semibold w-5 text-center tabular-nums">
                            {formatDigits(qty, useBanglaDigits)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(id, 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 rounded border border-[#e0e0e0] flex items-center justify-center hover:bg-[#f4f6f8]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onUpdateQty(id, -qty)}
                          aria-label="Remove item"
                          className="p-1.5 text-[#757575] hover:text-[#d32f2f]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#e0e0e0] bg-white pb-safe">
          <div className="flex items-center justify-between text-base font-bold mb-3 tabular-nums">
            <span>{t.subtotal}</span>
            <span className="text-[#f68b1e]">{formatMoney(subtotal, useBanglaDigits)}</span>
          </div>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={() => {
              onClose();
              onCheckout();
            }}
            className="w-full min-h-[48px] rounded-lg bg-[#f68b1e] hover:bg-[#d87412] disabled:opacity-40 text-white font-bold text-sm transition"
          >
            {t.proceedCheckout}
          </button>
        </div>
      </aside>
    </>
  );
};
