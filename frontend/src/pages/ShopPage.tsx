import { LayoutGrid, List, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, formatPKR, ProductCard, SafeImage, SkeletonGrid } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import type { Product } from '../types';

const PRICE_BUCKETS = [
  { id: 'all', label: 'All Prices', min: '', max: '' },
  { id: '0-1000', label: 'Rs. 0 – 1,000', min: '0', max: '1000' },
  { id: '1001-2000', label: 'Rs. 1,001 – 2,000', min: '1001', max: '2000' },
  { id: '2001-3500', label: 'Rs. 2,001 – 3,500', min: '2001', max: '3500' },
  { id: '3501+', label: 'Rs. 3,501+', min: '3501', max: '' },
];

export function ShopPage() {
  const { categories, addToCart, notify } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [priceBucket, setPriceBucket] = useState('all');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('inStock') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCategory(searchParams.get('category') || 'all');
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    document.title = 'Our Products | Rilli.com — Sindhi Heritage Store';
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (category && category !== 'all') params.set('category', category);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (inStockOnly) params.set('inStock', 'true');
        params.set('sort', sort);
        params.set('page', String(page));
        params.set('limit', '9');

        const res = await api.get<{
          items?: Product[];
          pagination?: { total?: number; totalPages?: number };
        }>(`/api/products?${params.toString()}`);

        if (!controller.signal.aborted) {
          setProducts(Array.isArray(res?.items) ? res.items : []);
          setTotal(res?.pagination?.total ?? 0);
          setTotalPages(Math.max(1, res?.pagination?.totalPages ?? 1));
        }
      } catch {
        // Handled cleanly
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [search, category, minPrice, maxPrice, inStockOnly, sort, page]);

  const applyCategory = (slug: string) => {
    setCategory(slug);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  const selectBucket = (bucketId: string) => {
    setPriceBucket(bucketId);
    const b = PRICE_BUCKETS.find((x) => x.id === bucketId);
    if (b) {
      setMinPrice(b.min);
      setMaxPrice(b.max);
      setPage(1);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setPriceBucket('all');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <nav className="text-xs text-[#6E5A54] flex items-center gap-1.5 mb-4">
        <Link to="/" className="hover:text-[#800B18]">Home</Link>
        <span>›</span>
        <span className="text-[#800B18] font-medium">Products</span>
      </nav>

      <div className="border-b border-[#EAD8C3] pb-5 mb-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#570812]">
            {category === 'all'
              ? 'Our Products'
              : categories.find((c) => c.slug === category)?.name || 'Our Products'}
          </h1>
          <p className="text-sm text-[#5C4B46] mt-1">
            Explore our authentic Sindhi products · <span className="tabular-nums">{total}</span> items
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6E5A54] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search catalogue..."
              className="pl-9 pr-3 py-2 rounded-lg bg-white border border-[#DECBB6] text-xs sm:text-sm w-48 sm:w-56 focus:outline-none focus:border-[#800B18]"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#5C4B46] font-medium hidden sm:inline">Sort by:</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort products"
              className="px-3 py-2 rounded-lg bg-white border border-[#DECBB6] text-xs sm:text-sm text-[#241B19] focus:outline-none focus:border-[#800B18]"
            >
              <option value="newest">Latest First</option>
              <option value="featured">Featured</option>
              <option value="popular">Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <div className="inline-flex border border-[#DECBB6] rounded-lg overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 ${viewMode === 'grid' ? 'bg-[#800B18] text-white' : 'text-[#5C4B46]'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 ${viewMode === 'list' ? 'bg-[#800B18] text-white' : 'text-[#5C4B46]'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Filter Sidebar matching reference */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-[#EAD8C3] rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#F2E7DB] pb-3">
              <h2 className="font-display text-base font-bold text-[#241B19]">Categories</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#800B18] hover:underline"
              >
                Reset
              </button>
            </div>

            <div className="space-y-1 text-sm">
              <button
                type="button"
                onClick={() => applyCategory('all')}
                className={`w-full text-left px-3 py-1.5 rounded-lg flex justify-between ${
                  category === 'all' ? 'bg-[#FFF7ED] text-[#800B18] font-bold' : 'text-[#241B19] hover:bg-[#FAF2E8]'
                }`}
              >
                <span>All Products</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => applyCategory(cat.slug)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg flex justify-between ${
                    category === cat.slug
                      ? 'bg-[#FFF7ED] text-[#800B18] font-bold'
                      : 'text-[#241B19] hover:bg-[#FAF2E8]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="text-xs text-[#6E5A54] tabular-nums">({cat.productCount ?? 0})</span>
                </button>
              ))}
            </div>

            <div className="pt-4 border-t border-[#F2E7DB] space-y-2.5">
              <h3 className="font-display text-sm font-bold text-[#241B19]">Price Range</h3>
              <div className="space-y-1.5 text-xs">
                {PRICE_BUCKETS.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 cursor-pointer text-[#241B19]">
                    <input
                      type="radio"
                      name="priceBucket"
                      checked={priceBucket === b.id}
                      onChange={() => selectBucket(b.id)}
                      className="text-[#800B18] focus:ring-[#800B18]"
                    />
                    <span>{b.label}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <input
                  type="number"
                  min={0}
                  placeholder="Min PKR"
                  value={minPrice}
                  onChange={(e) => {
                    setPriceBucket('custom');
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded border border-[#DECBB6] text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max PKR"
                  value={maxPrice}
                  onChange={(e) => {
                    setPriceBucket('custom');
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1.5 rounded border border-[#DECBB6] text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#F2E7DB] space-y-2">
              <h3 className="font-display text-sm font-bold text-[#241B19]">Availability</h3>
              <label className="flex items-center gap-2 text-xs text-[#241B19] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded border-[#DECBB6] text-[#800B18]"
                />
                In Stock Only
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid / List */}
        <section className="lg:col-span-9 space-y-8">
          {loading ? (
            <SkeletonGrid count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try clearing your price filters or searching with another keyword."
              actionLabel="Reset All Filters"
              onAction={resetFilters}
            />
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {products.map((product) => {
                const v = product.variants?.[0] || null;
                const reg = v ? v.price : product.regularPrice;
                const sale = v ? v.salePrice : product.salePrice;
                const price = sale && sale < reg ? sale : reg;
                return (
                  <div
                    key={product.id}
                    className="bg-white border border-[#EAD8C3] rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center"
                  >
                    <Link to={`/product/${product.slug}`} className="w-full sm:w-44 aspect-[4/3] rounded-lg overflow-hidden bg-[#FAF2E8] shrink-0">
                      <SafeImage src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                    </Link>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <p className="text-xs text-[#800B18] font-semibold">{product.category?.name}</p>
                      <Link to={`/product/${product.slug}`} className="font-display text-lg font-bold text-[#241B19] hover:text-[#800B18] block">
                        {product.name}
                      </Link>
                      <p className="text-xs text-[#5C4B46] line-clamp-2">{product.shortDescription}</p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3">
                      <span className="text-lg font-bold text-[#241B19] tabular-nums">{formatPKR(price)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          addToCart(product.id, v?.id || null, 1, true).catch((err) =>
                            notify(err.message, 'error')
                          )
                        }
                        className="px-4 py-2 rounded-lg bg-[#800B18] text-white text-xs font-semibold hover:bg-[#570812] whitespace-nowrap"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pNum = idx + 1;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`w-9 h-9 rounded-lg text-xs font-semibold tabular-nums border ${
                      page === pNum
                        ? 'bg-[#800B18] text-white border-[#800B18]'
                        : 'bg-white text-[#241B19] border-[#DECBB6] hover:bg-[#FFF7ED]'
                    }`}
                  >
                    {pNum}
                  </button>
                );
              })}
              {page < totalPages && (
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 h-9 rounded-lg border border-[#DECBB6] bg-white text-xs font-semibold hover:bg-[#FFF7ED]"
                >
                  →
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
