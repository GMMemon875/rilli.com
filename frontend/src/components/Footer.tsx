import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import { RilliEmblem } from './CommonUI';

export function Footer() {
  const { settings, categories, notify } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>('/api/settings/newsletter', { email });
      notify(res.message, 'success');
      setEmail('');
    } catch (err: any) {
      notify(err.message || 'Could not subscribe', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#570812] text-[#FFF7ED] mt-14">
      <div className="ajrak-pattern-band h-4 w-full" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <RilliEmblem className="w-9 h-9 text-[#C99A45]" />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#FFF7ED] leading-none">
                {settings?.storeName || 'Rilli.com'}
              </h3>
              <p className="text-[11px] text-[#C99A45]">Sindhi Heritage Store</p>
            </div>
          </div>
          <p className="text-sm text-[#FFF7ED]/80 leading-relaxed mb-3">
            {settings?.tagline || 'Bringing Sindhi Heritage to Every Home'}. Authentic crafts and pure desi foods sourced directly from artisans and farms across Sindh.
          </p>
          <p className="text-xs text-[#FFF7ED]/70">
            {settings?.address || 'Hyderabad, Sindh, Pakistan'}
          </p>
        </div>

        <div>
          <h4 className="font-display text-base font-semibold mb-4 text-[#F5E6D5]">Categories</h4>
          <ul className="space-y-2 text-sm text-[#FFF7ED]/80">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link to={`/shop?category=${cat.slug}`} className="hover:text-[#C99A45] transition-colors">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-display text-base font-semibold mb-4 text-[#F5E6D5]">Customer Care</h4>
          <ul className="space-y-2 text-sm text-[#FFF7ED]/80">
            <li>
              <Link to="/track-order" className="hover:text-[#C99A45] transition-colors">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link to="/account" className="hover:text-[#C99A45] transition-colors">
                My Account & Orders
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-[#C99A45] transition-colors">
                About Us & Contact
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-[#C99A45] transition-colors">
                Store Admin Panel
              </Link>
            </li>
            <li className="pt-2 text-xs text-[#FFF7ED]/70">
              {settings?.contactPhone} · {settings?.contactEmail}
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-base font-semibold mb-4 text-[#F5E6D5]">Newsletter</h4>
          <p className="text-sm text-[#FFF7ED]/80 mb-4 leading-relaxed">
            Get seasonal updates on Khairpur Khajoor, pure Sidr honey, and handcrafted Sindhi Rilli.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#FFF7ED]/10 border border-[#FFF7ED]/25 text-sm text-[#FFF7ED] placeholder:text-[#FFF7ED]/50 focus:outline-none focus:border-[#C99A45]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#C99A45] text-[#241B19] text-xs font-bold hover:bg-[#dcb161] transition-colors whitespace-nowrap shrink-0"
            >
              {submitting ? 'Joining...' : 'Join'}
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-[#FFF7ED]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FFF7ED]/70">
          <p>© {new Date().getFullYear()} Rilli.com — Sindhi Heritage Store. All Rights Reserved.</p>
          <p>Cash on Delivery · Bank Transfer · Safepay & PayFast Ready</p>
        </div>
      </div>
    </footer>
  );
}
