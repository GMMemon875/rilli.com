import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Headphones,
  RefreshCw,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrnateHeading, ProductCard, RilliEmblem, SafeImage, SkeletonGrid } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import type { Product, Review } from '../types';

type ShowcaseTab = 'featured' | 'bestsellers' | 'new' | 'offers';

export function HomePage() {
  const { categories, settings, notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('featured');
  const [heroIdx, setHeroIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  useEffect(() => {
    document.title = 'Rilli.com — Sindhi Heritage Store | Discover the Rich Culture of Sindh';
    (async () => {
      try {
        const res = await api.get<{ items?: Product[] }>('/api/products?limit=24');
        const items = Array.isArray(res?.items) ? res.items : [];
        setProducts(items);
        if (items[0]?.slug) {
          const detail = await api.get<{ reviews?: Review[] }>(`/api/products/${items[0].slug}`);
          setReviews(Array.isArray(detail?.reviews) ? detail.reviews.slice(0, 3) : []);
        }
      } catch {
        // Handled cleanly
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const safeProducts = Array.isArray(products) ? products : [];
  const safeCategories = Array.isArray(categories) ? categories : [];
  const activeBanners = Array.isArray(settings?.banners) ? settings.banners.filter((b) => b.isActive) : [];
  const defaultSlides = [
    {
      id: 'hero_1',
      title: 'Discover the Rich Culture of Sindh',
      subtitle: 'Traditional Products, Now Online',
      buttonText: 'Shop Now',
      buttonLink: '/shop',
      image: '/src/assets/images/hero_sindhi_heritage_1796295523202.jpg',
      isActive: true,
    },
    {
      id: 'hero_2',
      title: 'Hand-Stitched Tharparkar Rilli',
      subtitle: 'Crafted by Rural Women Artisans Across Sindh',
      buttonText: 'Shop Rilli',
      buttonLink: '/shop?category=sindhi-rilli',
      image: '/src/assets/images/product_sindhi_rilli_1796295525225.jpg',
      isActive: true,
    },
  ];
  const slides = activeBanners.length > 0 ? activeBanners : defaultSlides;
  const currentSlide = slides[heroIdx % slides.length];

  const filteredShowcase = safeProducts.filter((p) => {
    if (activeTab === 'featured') return p.isFeatured;
    if (activeTab === 'bestsellers') return p.isBestSeller;
    if (activeTab === 'new') return p.isNewArrival;
    if (activeTab === 'offers') return Boolean(p.salePrice && p.salePrice < p.regularPrice);
    return true;
  });

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      const res = await api.post<{ message: string }>('/api/settings/newsletter', { email: newsletterEmail });
      notify(res.message, 'success');
      setNewsletterEmail('');
    } catch (err: any) {
      notify(err.message || 'Subscription failed', 'error');
    }
  };

  return (
    <main className="bg-[#FDFBF7]">
      {/* 1. Panoramic Ajrak-Framed Heritage Hero */}
      <section className="ajrak-hero-bg border-b border-[#EAD8C3] relative overflow-hidden">
        {/* Subtle Ajrak corner ornaments */}
        <RilliEmblem className="hidden lg:block w-28 h-28 text-[#800B18]/15 absolute -top-6 -left-6 pointer-events-none" />
        <RilliEmblem className="hidden lg:block w-28 h-28 text-[#800B18]/15 absolute -bottom-6 -left-6 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5 relative z-10">
            <p className="text-xs font-semibold tracking-wider text-[#570812]">
              Sindhi Tradition · Delivered Across Pakistan
            </p>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold text-[#6E0914] leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              {currentSlide.title}
            </h1>
            <p className="text-base sm:text-lg font-medium text-[#241B19]">
              {currentSlide.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to={currentSlide.buttonLink || '/shop'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] shadow-sm transition-colors"
              >
                {currentSlide.buttonText || 'Shop Now'} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track-order"
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-[#800B18]/50 text-[#570812] text-sm font-semibold hover:bg-white/60 transition-colors"
              >
                Track Order
              </Link>
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-2 pt-2">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Hero slide ${idx + 1}`}
                    onClick={() => setHeroIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === heroIdx % slides.length ? 'w-6 bg-[#800B18]' : 'w-2 bg-[#800B18]/30'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 relative">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border-2 border-[#FFF7ED] shadow-lg">
              <SafeImage
                src={currentSlide.image}
                alt={currentSlide.title}
                className="w-full h-full object-cover"
              />
            </div>

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setHeroIdx((i) => (i - 1 + slides.length) % slides.length)}
                  aria-label="Previous slide"
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#241B19]/60 text-white items-center justify-center hover:bg-[#800B18]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeroIdx((i) => (i + 1) % slides.length)}
                  aria-label="Next slide"
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#241B19]/60 text-white items-center justify-center hover:bg-[#800B18]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 2. Shop by Categories (5 Horizontal Heritage Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-10 space-y-7">
        <OrnateHeading title="Shop by Categories" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {safeCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group bg-[#F7EBDC] border border-[#EAD8C3] rounded-xl p-3 flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md transition-all"
            >
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-white/80 mb-3">
                <SafeImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-1">
                <div>
                  <h3 className="font-display text-[15px] font-bold text-[#241B19] group-hover:text-[#800B18]">
                    {cat.name}
                  </h3>
                  <span className="text-[11px] font-semibold text-[#800B18] inline-flex items-center gap-1">
                    Shop Now <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
                <span className="w-7 h-7 rounded-full bg-[#800B18] text-white flex items-center justify-center shrink-0 group-hover:bg-[#570812]">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Products 5-Column Showcase + Collection Tabs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <OrnateHeading title="Featured Products" />

        <div className="flex flex-wrap items-center justify-center gap-2">
          {(
            [
              { id: 'featured', label: 'Featured' },
              { id: 'bestsellers', label: 'Best Sellers' },
              { id: 'new', label: 'New Arrivals' },
              { id: 'offers', label: 'Special Offers' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#800B18] text-[#FFF7ED] border-[#800B18]'
                  : 'bg-white text-[#570812] border-[#EAD8C3] hover:bg-[#FFF7ED]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonGrid count={5} />
        ) : safeProducts.length === 0 ? (
          <div className="bg-white border border-[#EAD8C3] rounded-xl p-10 text-center space-y-2">
            <p className="font-display text-lg font-bold text-[#241B19]">Sindhi Heritage Catalog Loading</p>
            <p className="text-xs text-[#6E5A54]">
              Connect MongoDB Atlas (`MONGODB_URI` in backend/.env) to load and manage your Sindhi heritage catalog.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {(filteredShowcase.length > 0 ? filteredShowcase : safeProducts).slice(0, 5).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="text-center pt-2">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg border border-[#800B18] text-[#800B18] text-xs font-semibold hover:bg-[#800B18] hover:text-white transition-colors"
          >
            Explore All Products <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* 4. Trust Bar Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-[#FAF0E4] border border-[#EAD8C3] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#800B18]/10 text-[#800B18] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#241B19]">Secure Payments</h3>
              <p className="text-xs text-[#5C4B46]">COD, Bank Transfer & Online Gateway</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#800B18]/10 text-[#800B18] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#241B19]">Fast Delivery</h3>
              <p className="text-xs text-[#5C4B46]">Nationwide courier across Pakistan</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#800B18]/10 text-[#800B18] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#241B19]">24/7 Support</h3>
              <p className="text-xs text-[#5C4B46]">Always here for order assistance</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#800B18]/10 text-[#800B18] flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#241B19]">Easy Returns</h3>
              <p className="text-xs text-[#5C4B46]">7 Days Return & Quality Guarantee</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Verified Reviews & Newsletter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {reviews.length > 0 && (
          <div className="space-y-6">
            <OrnateHeading title="Trusted Across Pakistan" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.map((rev) => (
                <blockquote key={rev.id} className="bg-white border border-[#EAD8C3] rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center gap-1 text-[#D89B2B]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5" fill="#D89B2B" />
                    ))}
                  </div>
                  <p className="text-sm text-[#241B19] leading-relaxed">"{rev.comment}"</p>
                  <footer className="text-xs text-[#6E5A54] pt-2 border-t border-[#F2E7DB]">
                    <span className="font-semibold text-[#241B19]">{rev.userName}</span> · {rev.city}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        )}

        <div className="bg-[#FFF7ED] border border-[#EAD8C3] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-xl font-bold text-[#570812]">Join the Rilli.com Heritage Dispatch</h3>
            <p className="text-xs sm:text-sm text-[#5C4B46] mt-1">
              Get seasonal harvest alerts for Khairpur Khajoor, wild Sidr honey, and limited artisan Rilli quilts.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[360px]">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-2.5 rounded-lg bg-white border border-[#DECBB6] text-sm focus:outline-none focus:border-[#800B18]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] whitespace-nowrap"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
