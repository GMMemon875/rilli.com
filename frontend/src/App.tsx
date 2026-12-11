import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { ToastContainer } from './components/CommonUI';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { StoreProvider } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/AuthPages';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AdminCategories } from './pages/admin/AdminCategories';
import { AdminCoupons } from './pages/admin/AdminCoupons';
import { AdminCustomers } from './pages/admin/AdminCustomers';
import { AdminInventory } from './pages/admin/AdminInventory';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOrders } from './pages/admin/AdminOrders';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminPayments } from './pages/admin/AdminPayments';
import { AdminProducts } from './pages/admin/AdminProducts';
import { AdminSettings } from './pages/admin/AdminSettings';

function StorefrontLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#241B19]">
      <Navbar />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
      <CartDrawer />
    </div>
  );
}

function NotFoundPage() {
  return (
    <main className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#800B18]">404 · Page Not Found</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#241B19]">
        We couldn’t find that page
      </h1>
      <p className="text-sm text-[#5C4B46]">
        The page you’re looking for may have moved or is no longer available. Explore our handcrafted Sindhi heritage collection below.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] transition-colors"
        >
          Back to Home
        </Link>
        <Link
          to="/shop"
          className="px-5 py-2.5 rounded-lg border border-[#800B18] text-[#800B18] text-sm font-semibold hover:bg-[#FFF7ED] transition-colors"
        >
          Browse Products
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="inventory" element={<AdminInventory />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="coupons" element={<AdminCoupons />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Routes>
        <ToastContainer />
      </StoreProvider>
    </BrowserRouter>
  );
}
