import { Heart, ShoppingCart, Star, X } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function RilliEmblem({ className = 'w-11 h-11 text-[#800B18]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <polygon points="32,4 40,20 56,12 44,28 60,32 44,36 56,52 40,44 32,60 24,44 8,52 20,36 4,32 20,28 8,12 24,20" fill="currentColor" fillOpacity="0.08" />
      <polygon points="32,12 44,32 32,52 20,32" strokeWidth="1.6" />
      <polygon points="12,32 32,20 52,32 32,44" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="5" fill="currentColor" />
      <circle cx="32" cy="18" r="2" fill="currentColor" />
      <circle cx="32" cy="46" r="2" fill="currentColor" />
      <circle cx="18" cy="32" r="2" fill="currentColor" />
      <circle cx="46" cy="32" r="2" fill="currentColor" />
    </svg>
  );
}

export function OrnateHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center space-y-1.5">
      <div className="flex items-center justify-center gap-3">
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[#800B18]">
          <span className="w-16 h-[1px] bg-[#C99A45]/70" />
          <span className="text-[10px]">◆</span>
        </span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#570812] tracking-tight">
          {title}
        </h2>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[#800B18]">
          <span className="text-[10px]">◆</span>
          <span className="w-16 h-[1px] bg-[#C99A45]/70" />
        </span>
      </div>
      {subtitle && <p className="text-xs sm:text-sm text-[#5C4B46]">{subtitle}</p>}
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F5E6D5] via-[#FFF7ED] to-[#EDD6BE] text-[#570812] p-4 text-center ${className}`}
      >
        <RilliEmblem className="w-9 h-9 text-[#800B18]/65 mb-2" />
        <span className="text-xs font-medium tracking-wide text-[#570812]/80 line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, wishlistIds, notify } = useStore();
  const [adding, setAdding] = useState(false);

  const firstVariant = product.variants?.[0] || null;
  const regPrice = firstVariant ? firstVariant.price : product.regularPrice;
  const salePrice = firstVariant ? firstVariant.salePrice : product.salePrice;
  const hasDiscount = Boolean(salePrice && salePrice > 0 && salePrice < regPrice);
  const displayPrice = hasDiscount ? salePrice! : regPrice;
  const discountPct = hasDiscount ? Math.round(((regPrice - salePrice!) / regPrice) * 100) : 0;

  const totalStock = product.variants?.length
    ? product.variants.reduce((sum, v) => sum + v.stock, 0)
    : product.stock;
  const inStock = totalStock > 0;
  const isWished = wishlistIds.includes(product.id);

  const topTag = !inStock
    ? 'Sold Out'
    : hasDiscount
    ? `${discountPct}% OFF`
    : product.isNewArrival
    ? 'New'
    : product.isBestSeller
    ? 'Best Seller'
    : null;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, firstVariant?.id || null, 1, true);
    } catch (err: any) {
      notify(err.message || 'Could not add to cart', 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group flex flex-col bg-white border border-[#EAD8C3] rounded-xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-[4/3] rounded-lg bg-[#FAF2E8] overflow-hidden block"
      >
        <SafeImage
          src={product.images[0]}
          alt={product.name}
          fallbackTitle={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {topTag && (
          <span
            className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[11px] font-bold tracking-wide text-white ${
              !inStock ? 'bg-[#5C4B46]' : 'bg-[#B31B24]'
            }`}
          >
            {topTag}
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWished ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/95 border border-[#EAD8C3] flex items-center justify-center text-[#570812] hover:bg-[#800B18] hover:text-white transition-colors"
        >
          <Heart className="w-3.5 h-3.5" fill={isWished ? 'currentColor' : 'none'} />
        </button>
      </Link>

      <div className="pt-3 flex-1 flex flex-col justify-between text-center gap-2">
        <div>
          <Link to={`/product/${product.slug}`} className="block">
            <h3 className="font-display text-[15px] font-bold text-[#241B19] leading-snug line-clamp-2 group-hover:text-[#800B18] transition-colors">
              {product.name}
            </h3>
          </Link>

          <div className="flex items-baseline justify-center gap-2 mt-1.5 tabular-nums">
            {hasDiscount && (
              <span className="text-xs text-[#8C7A74] line-through">{formatPKR(regPrice)}</span>
            )}
            <span className="text-[15px] font-bold text-[#241B19]">{formatPKR(displayPrice)}</span>
          </div>

          <div className="flex items-center justify-center gap-1 mt-1 text-[11px] text-[#6E5A54]">
            <div className="flex items-center gap-0.5 text-[#D89B2B]">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Star
                  key={idx}
                  className="w-3 h-3"
                  fill={idx < Math.round(product.ratingAvg || 5) ? '#D89B2B' : 'none'}
                />
              ))}
            </div>
            <span className="tabular-nums">({product.ratingCount || 1})</span>
          </div>
        </div>

        <button
          type="button"
          disabled={!inStock || adding}
          onClick={handleQuickAdd}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#800B18] text-[#FFF7ED] text-xs font-semibold hover:bg-[#570812] disabled:opacity-45 disabled:cursor-not-allowed transition-colors mt-1"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          {adding ? 'Adding...' : inStock ? 'Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </article>
  );
}

export function SkeletonGrid({ count = 5 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white border border-[#EAD8C3] rounded-xl p-3 animate-pulse">
          <div className="aspect-[4/3] bg-[#F5E6D5]/70 rounded-lg" />
          <div className="pt-3 space-y-2">
            <div className="h-4 w-3/4 mx-auto bg-[#F5E6D5] rounded" />
            <div className="h-4 w-1/2 mx-auto bg-[#F5E6D5] rounded" />
            <div className="h-8 w-full bg-[#F5E6D5]/80 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-[#FFF7ED] border border-[#EAD8C3] rounded-xl p-10 text-center max-w-lg mx-auto">
      <h3 className="font-display text-xl font-semibold text-[#241B19] mb-2">{title}</h3>
      <p className="text-sm text-[#5C4B46] mb-5 leading-relaxed">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] transition-colors"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium ${
            t.type === 'error'
              ? 'bg-[#570812] text-[#FFF7ED] border-[#800B18]'
              : t.type === 'success'
              ? 'bg-[#241B19] text-[#FFF7ED] border-[#C99A45]/50'
              : 'bg-white text-[#241B19] border-[#E9DAC9]'
          }`}
        >
          <span>{t.text}</span>
          <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
            <X className="w-4 h-4 opacity-70 hover:opacity-100" />
          </button>
        </div>
      ))}
    </div>
  );
}
