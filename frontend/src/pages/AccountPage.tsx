import { Heart, Lock, LogOut, MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { formatPKR, ProductCard } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import type { Address, Order, Product } from '../types';

type Tab = 'overview' | 'orders' | 'addresses' | 'wishlist' | 'security';

export function AccountPage() {
  const { user, logout, refreshUser, notify } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as Tab) || 'overview';
  const [tab, setTab] = useState<Tab>(initialTab);

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrFullName, setAddrFullName] = useState(user?.name || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrProvince, setAddrProvince] = useState('Sindh');
  const [addrCity, setAddrCity] = useState('Karachi');
  const [addrStreet, setAddrStreet] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    document.title = 'My Account | Rilli.com';
    if (!user) return;
    setProfileName(user.name);
    setProfilePhone(user.phone);
    api.get<{ orders?: Order[] }>('/api/orders/my').then((r) => setOrders(Array.isArray(r?.orders) ? r.orders : [])).catch(() => {});
    api.get<{ addresses?: Address[] }>('/api/addresses').then((r) => setAddresses(Array.isArray(r?.addresses) ? r.addresses : [])).catch(() => {});
    api.get<{ items?: Product[] }>('/api/wishlist').then((r) => setWishlistItems(Array.isArray(r?.items) ? r.items : [])).catch(() => {});
  }, [user]);

  if (!user) return <Navigate to="/login" replace />;

  const switchTab = (next: Tab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch('/api/auth/profile', { name: profileName, phone: profilePhone });
      await refreshUser();
      notify('Profile updated', 'success');
    } catch (err: any) {
      notify(err.message || 'Could not update profile', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{ address: Address }>('/api/addresses', {
        label: addrLabel,
        fullName: addrFullName,
        phone: addrPhone,
        province: addrProvince,
        city: addrCity,
        streetAddress: addrStreet,
        isDefault: addresses.length === 0,
      });
      setAddresses((prev) => [...prev, res.address]);
      setAddrStreet('');
      notify('Delivery address saved', 'success');
    } catch (err: any) {
      notify(err.message || 'Could not save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await api.delete(`/api/addresses/${id}`);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      notify('Address removed', 'info');
    } catch (err: any) {
      notify(err.message || 'Delete failed', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated successfully', 'success');
    } catch (err: any) {
      notify(err.message || 'Could not change password', 'error');
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E9DAC9] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#800B18]">Customer Portal</p>
          <h1 className="font-display text-3xl font-bold text-[#241B19]">Assalam-o-Alaikum, {user.name}</h1>
        </div>
        {user.role === 'admin' && (
          <Link
            to="/admin"
            className="px-4 py-2 rounded-lg bg-[#570812] text-[#FFF7ED] text-xs font-semibold hover:bg-[#800B18]"
          >
            Open Admin Dashboard
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#E9DAC9] rounded-2xl p-4 space-y-1">
          {[
            { id: 'overview', label: 'Account Overview', icon: UserIcon },
            { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
            { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
            { id: 'wishlist', label: `Wishlist (${wishlistItems.length})`, icon: Heart },
            { id: 'security', label: 'Password & Security', icon: Lock },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id as Tab)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  tab === item.id
                    ? 'bg-[#800B18] text-[#FFF7ED]'
                    : 'text-[#241B19] hover:bg-[#FFF7ED]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 mt-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </aside>

        <section className="lg:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="bg-white border border-[#E9DAC9] rounded-2xl p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-xl font-bold text-[#241B19]">Profile Details</h2>
              <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Email</label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E9DAC9] bg-[#FDFBF7] text-sm text-[#6E5A54]"
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
                  >
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'orders' && (
            <div className="bg-white border border-[#E9DAC9] rounded-2xl p-6 space-y-5">
              <h2 className="font-display text-xl font-bold text-[#241B19]">Order History</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-[#5C4B46]">You have not placed any orders yet.</p>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div key={ord.id} className="border border-[#E9DAC9] rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-sm font-bold text-[#800B18]">{ord.orderNumber}</span>
                          <span className="text-xs text-[#6E5A54] ml-3">
                            {new Date(ord.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-semibold">
                          <span>Order: {ord.orderStatus}</span>
                          <span className="text-[#6E5A54]">· Payment: {ord.paymentStatus}</span>
                          <span className="text-sm text-[#241B19] tabular-nums">{formatPKR(ord.totalAmount)}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(selectedOrder?.id === ord.id ? null : ord)}
                          className="text-xs font-semibold text-[#800B18] hover:underline"
                        >
                          {selectedOrder?.id === ord.id ? 'Hide Details' : 'View Order Details'}
                        </button>
                        <Link
                          to={`/track-order?order=${ord.orderNumber}`}
                          className="text-xs font-semibold text-[#241B19] hover:underline"
                        >
                          Track Shipment →
                        </Link>
                      </div>
                      {selectedOrder?.id === ord.id && (
                        <div className="pt-3 border-t border-[#F2E7DB] text-xs space-y-1.5 text-[#4A3B37]">
                          {ord.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between">
                              <span>
                                {item.productName} {item.variantLabel ? `(${item.variantLabel})` : ''} × {item.quantity}
                              </span>
                              <span className="tabular-nums font-semibold">{formatPKR(item.lineTotal)}</span>
                            </div>
                          ))}
                          <p className="pt-2 text-[#6E5A54]">
                            Deliver to: {ord.shippingAddress.streetAddress}, {ord.shippingAddress.city}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E9DAC9] rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#241B19]">Saved Delivery Addresses</h2>
                {addresses.length === 0 ? (
                  <p className="text-sm text-[#5C4B46]">No saved addresses yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div key={addr.id} className="border border-[#E9DAC9] rounded-xl p-4 flex justify-between gap-3">
                        <div className="text-sm space-y-1">
                          <p className="font-semibold text-[#241B19]">
                            {addr.label} {addr.isDefault ? '· Default' : ''}
                          </p>
                          <p className="text-xs text-[#5C4B46]">{addr.fullName} · {addr.phone}</p>
                          <p className="text-xs text-[#5C4B46]">
                            {addr.streetAddress}, {addr.city}, {addr.province}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-[#6E5A54] hover:text-red-700 self-start"
                          aria-label="Delete address"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={handleAddAddress} className="bg-white border border-[#E9DAC9] rounded-2xl p-6 space-y-4">
                <h3 className="font-display text-lg font-bold text-[#241B19] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#800B18]" /> Add New Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home / Office)"
                    className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={addrFullName}
                    onChange={(e) => setAddrFullName(e.target.value)}
                    placeholder="Recipient Name"
                    className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={addrProvince}
                    onChange={(e) => setAddrProvince(e.target.value)}
                    placeholder="Province"
                    className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="Street Address"
                    className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-xs font-semibold hover:bg-[#570812]"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#241B19]">Saved Wishlist</h2>
              {wishlistItems.length === 0 ? (
                <p className="text-sm text-[#5C4B46]">No items saved in your wishlist yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlistItems.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <form onSubmit={handleChangePassword} className="bg-white border border-[#E9DAC9] rounded-2xl p-6 space-y-4 max-w-md">
              <h2 className="font-display text-xl font-bold text-[#241B19]">Change Password</h2>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current Password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password (6+ chars)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
              >
                Update Password
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
