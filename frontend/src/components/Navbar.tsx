import {
  ChevronDown,
  Headphones,
  Heart,
  Home,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { RilliEmblem } from './CommonUI';

export function Navbar() {
  const { user, cart, categories, settings, setCartDrawerOpen, wishlistIds } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [productsMenuOpen, setProductsMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* 1. Dark Burgundy Top Utility Strip */}
      <div className="bg-[#570812] text-[#FFF7ED] text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-4">
          <p className="truncate font-medium">
            Welcome to {settings?.storeName || 'Rilli.com'} — Sindhi Heritage Store
          </p>
          <div className="hidden md:flex items-center gap-4 text-[#FFF7ED]/90 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#C99A45]" />
              Free Delivery Above Rs. {(settings?.freeDeliveryThreshold || 5000).toLocaleString()}
            </span>
            <span className="opacity-40">|</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C99A45]" />
              Cash on Delivery Available
            </span>
            <span className="opacity-40">|</span>
            <span className="inline-flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5 text-[#C99A45]" />
              24/7 Support
            </span>
          </div>
        </div>
      </div>

      {/* 2. White/Ivory Brand + Search + Account/Wishlist/Cart Bar */}
      <div className="bg-[#FFFDF9] border-b border-[#EAD8C3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4 lg:gap-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <RilliEmblem className="w-10 h-10 sm:w-11 sm:h-11 text-[#800B18]" />
            <div className="leading-none">
              <span className="font-display text-2xl sm:text-[28px] font-bold text-[#800B18] tracking-tight block">
                Rilli
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium text-[#570812] tracking-wide block mt-0.5">
                Sindhi Heritage Store
              </span>
            </div>
          </Link>

          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-xl items-stretch rounded-lg border border-[#DECBB6] bg-white overflow-hidden focus-within:border-[#800B18]"
          >
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for products..."
              className="flex-1 px-4 py-2 text-sm text-[#241B19] placeholder:text-[#8C7A74] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search products"
              className="px-4 bg-[#800B18] text-[#FFF7ED] hover:bg-[#570812] transition-colors flex items-center justify-center"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#C99A45] bg-[#FFF7ED] text-xs font-semibold text-[#570812] hover:bg-[#F5E6D5]"
              >
                Admin
              </Link>
            )}

            <Link
              to={user ? '/account' : '/login'}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#241B19] hover:text-[#800B18]"
            >
              <UserIcon className="w-4 h-4 text-[#800B18]" />
              <span>{user ? user.name.split(' ')[0] : 'Login / Register'}</span>
            </Link>

            <span className="hidden sm:inline-block h-4 w-[1px] bg-[#E2D3C1]" />

            <Link
              to={user ? '/account?tab=wishlist' : '/login'}
              aria-label="Wishlist"
              className="relative p-1.5 text-[#570812] hover:text-[#800B18]"
            >
              <Heart className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#800B18] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {wishlistIds.length}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping cart"
              className="relative p-1.5 text-[#570812] hover:text-[#800B18]"
            >
              <ShoppingCart className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#800B18] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cart.itemCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle mobile menu"
              className="md:hidden p-1.5 rounded-lg border border-[#DECBB6] text-[#570812]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Deep Maroon Category Navigation Bar with Ajrak Edge Trim */}
      <nav className="hidden md:block bg-[#800B18] text-[#FFF7ED] relative overflow-visible">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-11">
          <div className="flex items-center gap-1 h-full text-xs sm:text-sm font-medium">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `h-full inline-flex items-center gap-1.5 px-4 transition-colors whitespace-nowrap ${
                  isActive ? 'bg-[#640812] text-white font-semibold' : 'hover:bg-[#640812]/70'
                }`
              }
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </NavLink>

            <div
              className="relative h-full"
              onMouseEnter={() => setProductsMenuOpen(true)}
              onMouseLeave={() => setProductsMenuOpen(false)}
            >
              <NavLink
                to="/shop"
                className={({ isActive }) =>
                  `h-full inline-flex items-center gap-1 px-4 transition-colors whitespace-nowrap ${
                    isActive ? 'bg-[#640812] text-white font-semibold' : 'hover:bg-[#640812]/70'
                  }`
                }
              >
                <span>Products</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </NavLink>

              {productsMenuOpen && (
                <div className="absolute left-0 top-full w-56 bg-white text-[#241B19] border border-[#EAD8C3] rounded-b-xl shadow-xl py-2 z-50">
                  <Link
                    to="/shop"
                    onClick={() => setProductsMenuOpen(false)}
                    className="block px-4 py-2 text-xs font-semibold text-[#800B18] hover:bg-[#FFF7ED]"
                  >
                    All Sindhi Products
                  </Link>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/shop?category=${cat.slug}`}
                      onClick={() => setProductsMenuOpen(false)}
                      className="block px-4 py-2 text-xs hover:bg-[#FFF7ED] hover:text-[#800B18]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `h-full inline-flex items-center px-4 transition-colors whitespace-nowrap ${
                  isActive ? 'bg-[#640812] text-white font-semibold' : 'hover:bg-[#640812]/70'
                }`
              }
            >
              About Us
            </NavLink>

            <NavLink
              to="/track-order"
              className={({ isActive }) =>
                `h-full inline-flex items-center px-4 transition-colors whitespace-nowrap ${
                  isActive ? 'bg-[#640812] text-white font-semibold' : 'hover:bg-[#640812]/70'
                }`
              }
            >
              Track Order
            </NavLink>

            <NavLink
              to="/cart"
              className={({ isActive }) =>
                `h-full inline-flex items-center px-4 transition-colors whitespace-nowrap ${
                  isActive ? 'bg-[#640812] text-white font-semibold' : 'hover:bg-[#640812]/70'
                }`
              }
            >
              Cart
            </NavLink>
          </div>

          <div className="hidden lg:flex items-center h-full">
            <div className="w-40 h-full ajrak-pattern-band opacity-90 rounded-l-md" />
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#FFFDF9] border-b border-[#EAD8C3] p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex rounded-lg border border-[#DECBB6] overflow-hidden">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for products..."
              className="flex-1 px-3 py-2 text-sm focus:outline-none"
            />
            <button type="submit" className="px-3.5 bg-[#800B18] text-white">
              <Search className="w-4 h-4" />
            </button>
          </form>
          <div className="flex flex-col space-y-2 text-sm font-medium text-[#241B19]">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-1">Home</Link>
            <Link to="/shop" onClick={() => setMobileMenuOpen(false)} className="py-1">All Products</Link>
            <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="py-1">About Us</Link>
            <Link to="/track-order" onClick={() => setMobileMenuOpen(false)} className="py-1">Track Order</Link>
            <Link to={user ? '/account' : '/login'} onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#800B18] font-semibold">
              {user ? `Account (${user.name})` : 'Login / Register'}
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#570812] font-semibold">
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
