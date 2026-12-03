import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, formatPKR, ProductCard, SafeImage } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import type { Category, Product, ProductVariant, Review } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, settings, addToCart, toggleWishlist, wishlistIds, notify } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);

  const [openSection, setOpenSection] = useState<'details' | 'shipping' | 'reviews'>('details');

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewCity, setReviewCity] = useState('Karachi');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setSelectedImage(0);
    setQuantity(1);
    (async () => {
      try {
        const res = await api.get<{
          product: Product;
          category: Category | null;
          reviews: Review[];
          related: Product[];
        }>(`/api/products/${slug}`);
        setProduct(res.product);
        setCategory(res.category);
        setReviews(res.reviews);
        setRelated(res.related);
        setSelectedVariant(res.product.variants?.[0] || null);
        document.title = `${res.product.name} | Rilli.com`;
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#F5E6D5]/70 rounded-2xl" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-4 w-32 bg-[#F5E6D5] rounded" />
            <div className="h-9 w-3/4 bg-[#F5E6D5] rounded" />
            <div className="h-24 w-full bg-[#F5E6D5]/60 rounded" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          title="Product Not Found"
          description="This item may have been archived or moved."
          actionLabel="Return to Catalogue"
          actionTo="/shop"
        />
      </main>
    );
  }

  const activeRegPrice = selectedVariant ? selectedVariant.price : product.regularPrice;
  const activeSalePrice = selectedVariant ? selectedVariant.salePrice : product.salePrice;
  const hasDiscount = Boolean(activeSalePrice && activeSalePrice > 0 && activeSalePrice < activeRegPrice);
  const finalPrice = hasDiscount ? activeSalePrice! : activeRegPrice;
  const discountPct = hasDiscount ? Math.round(((activeRegPrice - activeSalePrice!) / activeRegPrice) * 100) : 0;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;
  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;
  const isWished = wishlistIds.includes(product.id);

  const handleAdd = async (goToCheckout = false) => {
    if (activeStock <= 0 || busy) return;
    setBusy(true);
    try {
      await addToCart(product.id, selectedVariant?.id || null, quantity, !goToCheckout);
      if (goToCheckout) navigate('/checkout');
    } catch (err: any) {
      notify(err.message || 'Could not add product to cart', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('Please sign in to submit a review', 'info');
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post<{ review: Review; ratingAvg: number; ratingCount: number }>(
        `/api/products/${product.id}/reviews`,
        { rating: reviewRating, city: reviewCity, comment: reviewComment }
      );
      setReviews((prev) => [res.review, ...prev]);
      setProduct({ ...product, ratingAvg: res.ratingAvg, ratingCount: res.ratingCount });
      setReviewComment('');
      notify('Thank you! Your review has been published.', 'success');
    } catch (err: any) {
      notify(err.message || 'Failed to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      <nav className="text-xs text-[#6E5A54] flex items-center gap-1.5">
        <Link to="/" className="hover:text-[#800B18]">Home</Link>
        <span>›</span>
        <Link to="/shop" className="hover:text-[#800B18]">Products</Link>
        {category && (
          <>
            <span>›</span>
            <Link to={`/shop?category=${category.slug}`} className="hover:text-[#800B18]">
              {category.name}
            </Link>
          </>
        )}
        <span>›</span>
        <span className="text-[#800B18] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Gallery + Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#EAD8C3] p-2">
            <SafeImage
              src={product.images[selectedImage] || product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover rounded-lg"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedImage((i) => (i - 1 + product.images.length) % product.images.length)}
                className="p-2 rounded-lg border border-[#DECBB6] bg-white hover:bg-[#FFF7ED]"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex gap-2.5 overflow-x-auto flex-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                      selectedImage === idx ? 'border-[#800B18]' : 'border-[#EAD8C3]'
                    }`}
                  >
                    <SafeImage src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSelectedImage((i) => (i + 1) % product.images.length)}
                className="p-2 rounded-lg border border-[#DECBB6] bg-white hover:bg-[#FFF7ED]"
                aria-label="Next image"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-6 bg-white border border-[#EAD8C3] rounded-2xl p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#241B19] leading-tight">
              {product.name}
            </h1>
            <p className="text-sm text-[#5C4B46] mt-1">
              {product.shortDescription || category?.name} · <span className="font-mono text-xs">SKU: {activeSku}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="text-3xl font-bold text-[#800B18]">{formatPKR(finalPrice)}</span>
            {hasDiscount && (
              <>
                <span className="text-base text-[#8C7A74] line-through">{formatPKR(activeRegPrice)}</span>
                <span className="px-2 py-0.5 rounded bg-[#B31B24] text-white text-xs font-bold">
                  {discountPct}% OFF
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-[#4A3B37] leading-relaxed">{product.description}</p>

          {product.variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#241B19]">Select Option / Size:</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const selected = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(v);
                        setQuantity(1);
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                        selected
                          ? 'bg-[#800B18] text-white border-[#800B18]'
                          : 'bg-[#FFFDF9] text-[#241B19] border-[#DECBB6] hover:border-[#800B18]'
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="text-[#5C4B46]">Availability:</span>
            {activeStock > 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <Check className="w-3.5 h-3.5" /> In Stock ({activeStock} units)
              </span>
            ) : (
              <span className="text-red-700">Out of Stock</span>
            )}
          </div>

          {/* Inline Qty + Add to Cart, plus Full-width Buy Now */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-stretch gap-2.5">
              <div className="inline-flex items-center border border-[#DECBB6] rounded-lg bg-[#FDFBF7]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2.5 hover:bg-[#F5E6D5]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-sm font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  disabled={quantity >= activeStock}
                  onClick={() => setQuantity((q) => Math.min(activeStock, q + 1))}
                  className="px-3 py-2.5 hover:bg-[#F5E6D5] disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={activeStock <= 0 || busy}
                onClick={() => handleAdd(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#800B18] text-white text-sm font-semibold hover:bg-[#570812] disabled:opacity-45"
              >
                <ShoppingCart className="w-4 h-4" />
                {activeStock > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`px-3 rounded-lg border ${
                  isWished ? 'border-[#800B18] bg-[#FFF7ED] text-[#800B18]' : 'border-[#DECBB6] text-[#5C4B46]'
                }`}
                aria-label="Toggle wishlist"
              >
                <Heart className="w-4 h-4" fill={isWished ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button
              type="button"
              disabled={activeStock <= 0 || busy}
              onClick={() => handleAdd(true)}
              className="w-full py-3 rounded-lg bg-[#570812] text-[#FFF7ED] text-sm font-semibold hover:bg-[#241B19] disabled:opacity-45 transition-colors"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Accordion Sections matching Image 2 */}
      <div className="bg-white border border-[#EAD8C3] rounded-2xl divide-y divide-[#EAD8C3]">
        {/* Product Details */}
        <div>
          <button
            type="button"
            onClick={() => setOpenSection(openSection === 'details' ? 'shipping' : 'details')}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2.5 font-display text-base font-bold text-[#241B19]">
              <FileText className="w-4 h-4 text-[#800B18]" /> Product Details
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${openSection === 'details' ? 'rotate-180' : ''}`} />
          </button>
          {openSection === 'details' && (
            <div className="px-6 pb-5 text-sm space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF2E8]/60 p-4 rounded-xl">
                <div>
                  <span className="text-xs text-[#6E5A54]">Weight / Sizing:</span>{' '}
                  <strong className="text-[#241B19]">{selectedVariant?.weight || product.weightLabel}</strong>
                </div>
                {product.specifications.map((spec, idx) => (
                  <div key={idx}>
                    <span className="text-xs text-[#6E5A54]">{spec.key}:</span>{' '}
                    <strong className="text-[#241B19]">{spec.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Shipping Information */}
        <div>
          <button
            type="button"
            onClick={() => setOpenSection(openSection === 'shipping' ? 'reviews' : 'shipping')}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2.5 font-display text-base font-bold text-[#241B19]">
              <Truck className="w-4 h-4 text-[#800B18]" /> Shipping Information
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${openSection === 'shipping' ? 'rotate-180' : ''}`} />
          </button>
          {openSection === 'shipping' && (
            <div className="px-6 pb-5 text-sm text-[#4A3B37] space-y-1.5">
              <p>Dispatched from our Hyderabad, Sindh hub within 24 hours via TCS / Leopards / Trax.</p>
              <p>
                Free Nationwide Delivery on orders above{' '}
                <strong>{formatPKR(settings?.freeDeliveryThreshold || 5000)}</strong>. Standard rate Rs.{' '}
                {settings?.defaultDeliveryFee || 250} (city rates apply at checkout).
              </p>
            </div>
          )}
        </div>

        {/* Customer Reviews */}
        <div>
          <button
            type="button"
            onClick={() => setOpenSection('reviews')}
            className="w-full px-6 py-4 flex items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2.5 font-display text-base font-bold text-[#241B19]">
              <Star className="w-4 h-4 text-[#800B18]" fill="#800B18" /> Customer Reviews ({reviews.length})
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${openSection === 'reviews' ? 'rotate-180' : ''}`} />
          </button>
          {openSection === 'reviews' && (
            <div className="px-6 pb-6 space-y-5">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#6E5A54]">No reviews yet. Be the first to share your feedback.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div key={r.id} className="pb-3 border-b border-[#F2E7DB] last:border-0">
                      <div className="flex items-center justify-between text-xs text-[#6E5A54] mb-1">
                        <span className="font-semibold text-[#241B19]">
                          {r.userName} · {r.city} {r.verifiedPurchase ? '· Verified Buyer' : ''}
                        </span>
                        <span className="inline-flex gap-0.5 text-[#D89B2B]">
                          {Array.from({ length: r.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5" fill="#D89B2B" />
                          ))}
                        </span>
                      </div>
                      <p className="text-sm text-[#241B19]">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleReviewSubmit} className="pt-3 border-t border-[#EAD8C3] space-y-3 max-w-xl">
                <p className="text-xs font-bold text-[#241B19]">Write a Review</p>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="px-3 py-2 rounded-lg border border-[#DECBB6] text-xs"
                  >
                    <option value={5}>5 Stars — Exceptional</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Needs Improvement</option>
                  </select>
                  <input
                    type="text"
                    value={reviewCity}
                    onChange={(e) => setReviewCity(e.target.value)}
                    placeholder="City"
                    className="px-3 py-2 rounded-lg border border-[#DECBB6] text-xs"
                  />
                </div>
                <textarea
                  required
                  minLength={5}
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Your experience..."
                  className="w-full px-3 py-2 rounded-lg border border-[#DECBB6] text-xs"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 rounded-lg bg-[#800B18] text-white text-xs font-semibold hover:bg-[#570812]"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-[#570812]">Related Sindhi Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
