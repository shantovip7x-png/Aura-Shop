import React, { useState } from 'react';
import { MessageSquare, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import type { Language, Product } from '../types/shop';
import { STRINGS, formatDigits, formatMoney } from '../lib/i18n';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  lang: Language;
  useBanglaDigits: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
  onOrderViaChat: (product: Product, qty: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  lang,
  useBanglaDigits,
  onClose,
  onAddToCart,
  onOrderViaChat,
}) => {
  const [qty, setQty] = useState(1);
  const t = STRINGS[lang];

  if (!product) return null;

  const hasDiscount =
    product.oldPrice !== null && Number(product.oldPrice) > Number(product.price);
  const discountPct = hasDiscount
    ? Math.round(
        ((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) * 100
      )
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-[520px] max-h-[90dvh] rounded-t-2xl sm:rounded-2xl overflow-y-auto shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur px-4 py-3 border-b border-[#e0e0e0] flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#757575]">
            {product.category}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product detail"
            className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-full hover:bg-[#f4f6f8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative aspect-square w-full bg-[#fafaf9]">
          {product.tag && (
            <span className="absolute top-3 left-3 z-10 bg-[#f68b1e] text-white text-xs font-semibold px-3 py-1 rounded-full">
              {product.tag}
            </span>
          )}
          {hasDiscount && (
            <span className="absolute top-3 right-3 z-10 bg-[#d32f2f] text-white text-xs font-bold px-2.5 py-1 rounded-full tabular-nums">
              {t.saveLabel} {formatDigits(discountPct, useBanglaDigits)}%
            </span>
          )}
          <SafeImage src={product.image} alt={product.name} className="w-full h-full object-cover" />
        </div>

        <div className="p-4 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#212121] leading-snug">{product.name}</h2>
            {product.code && (
              <p className="text-xs text-[#757575] mt-0.5">Code: {product.code}</p>
            )}
            <div className="flex items-baseline gap-2.5 mt-2 tabular-nums">
              <span className="text-2xl font-bold text-[#f68b1e]">
                {formatMoney(product.price, useBanglaDigits)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-[#757575] line-through">
                  {formatMoney(Number(product.oldPrice), useBanglaDigits)}
                </span>
              )}
            </div>
          </div>

          {product.description && (
            <p className="text-sm text-[#424242] leading-relaxed">{product.description}</p>
          )}

          {/* Quantity Selector */}
          <div className="flex items-center justify-between py-3 border-y border-[#e0e0e0]">
            <span className="text-sm font-semibold text-[#212121]">{t.quantity}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-9 h-9 rounded-lg border border-[#e0e0e0] flex items-center justify-center hover:bg-[#f4f6f8]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-bold text-base tabular-nums">
                {formatDigits(qty, useBanglaDigits)}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(99, q + 1))}
                aria-label="Increase quantity"
                className="w-9 h-9 rounded-lg border border-[#e0e0e0] flex items-center justify-center hover:bg-[#f4f6f8]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Primary & Secondary Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onAddToCart(product, qty);
                onClose();
              }}
              className="w-full min-h-[46px] rounded-lg bg-[#f68b1e] hover:bg-[#d87412] text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t.addToCart}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOrderViaChat(product, qty);
              }}
              className="w-full min-h-[46px] rounded-lg border border-[#f68b1e] text-[#f68b1e] hover:bg-[#fff3e8] font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{t.orderViaChat}</span>
            </button>
          </div>

          {/* Future-Ready Verified Buyer Reviews Section */}
          <div className="pt-2 border-t border-[#f0f0f0]">
            <div className="flex items-center justify-between text-xs text-[#757575]">
              <span className="font-semibold text-[#212121]">{t.reviewsTitle}</span>
              <span className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-[#f68b1e] fill-[#f68b1e]" />
                <span>
                  {lang === 'bn' ? 'যাচাইকৃত ক্রেতা রেটিং' : 'Verified Buyer Reviews'}
                </span>
              </span>
            </div>
            <p className="text-xs text-[#757575] mt-1.5">
              {lang === 'bn'
                ? 'অর্ডার সম্পন্ন করার পর ক্রেতারা এখানে পণ্য সম্পর্কে রিভিউ দিতে পারবেন।'
                : 'Reviews from verified buyers appear here after completed orders.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
