import { CheckCircle2, Package, Search, Truck, XCircle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatPKR, SafeImage } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';

interface TrackingResult {
  orderNumber: string;
  createdAt: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
  city: string;
  province: string;
  courierName: string;
  trackingNumber: string;
  statusHistory: { status: string; note: string; changedAt: string }[];
  items: { productName: string; variantLabel: string; quantity: number; lineTotal: number; image: string }[];
}

const STANDARD_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export function TrackOrderPage() {
  const { user, notify } = useStore();
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState('');
  const [tracking, setTracking] = useState<TrackingResult | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTracking = async (ordNo: string, mob: string) => {
    if (!ordNo.trim()) return;
    setLoading(true);
    try {
      const q = new URLSearchParams({ orderNumber: ordNo.trim() });
      if (mob.trim()) q.set('phone', mob.trim());
      const res = await api.get<{ tracking: TrackingResult }>(`/api/orders/track?${q.toString()}`);
      setTracking(res.tracking);
    } catch (err: any) {
      setTracking(null);
      notify(err.message || 'Could not locate order', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Track Your Order | Rilli.com';
    const initial = searchParams.get('order');
    if (initial && user) {
      fetchTracking(initial, '');
    }
  }, [searchParams, user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(orderNumber, phone);
  };

  const isTerminalNegative = tracking?.orderStatus === 'Cancelled' || tracking?.orderStatus === 'Returned';
  const currentStepIdx = tracking ? STANDARD_STEPS.indexOf(tracking.orderStatus) : -1;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#800B18]">
          Shipment Verification
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#241B19]">Track Your Order</h1>
        <p className="text-sm text-[#5C4B46] max-w-xl mx-auto">
          Enter your Rilli.com order number and registered mobile number (or sign in to your account) to inspect live dispatch progress.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E9DAC9] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (e.g. RLL-26A1B2C3)"
          className="sm:col-span-5 px-4 py-2.5 rounded-lg border border-[#DCC7B1] text-sm uppercase font-mono"
        />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={user ? 'Mobile (optional while signed in)' : 'Registered Mobile Number *'}
          className="sm:col-span-5 px-4 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
        >
          <Search className="w-4 h-4" />
          {loading ? '...' : 'Track'}
        </button>
      </form>

      {tracking && (
        <div className="bg-white border border-[#E9DAC9] rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F2E7DB] pb-5">
            <div>
              <p className="font-mono text-sm font-bold text-[#800B18]">{tracking.orderNumber}</p>
              <h2 className="font-display text-2xl font-bold text-[#241B19] mt-1">
                Status: {tracking.orderStatus}
              </h2>
              <p className="text-xs text-[#6E5A54] mt-1">
                Placed {new Date(tracking.createdAt).toLocaleString()} · Destination: {tracking.city}, {tracking.province}
              </p>
            </div>
            <div className="text-right text-sm tabular-nums">
              <p className="font-bold text-[#241B19]">{formatPKR(tracking.totalAmount)}</p>
              <p className="text-xs text-[#6E5A54]">Payment: {tracking.paymentStatus}</p>
            </div>
          </div>

          {isTerminalNegative ? (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
              <XCircle className="w-5 h-5 shrink-0" />
              <span>This order is marked as <strong>{tracking.orderStatus}</strong>.</span>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {STANDARD_STEPS.map((st, idx) => {
                const reached = currentStepIdx >= idx;
                return (
                  <div key={st} className="text-center space-y-2">
                    <div
                      className={`h-2 rounded-full ${
                        reached ? 'bg-[#800B18]' : 'bg-[#F5E6D5]'
                      }`}
                    />
                    <div className="flex flex-col items-center gap-1">
                      <CheckCircle2
                        className={`w-4 h-4 ${reached ? 'text-[#800B18]' : 'text-[#C8B8A8]'}`}
                      />
                      <span
                        className={`text-xs ${
                          reached ? 'font-semibold text-[#241B19]' : 'text-[#8C7A74]'
                        }`}
                      >
                        {st}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tracking.courierName && (
            <div className="flex items-center gap-3 bg-[#FFF7ED] border border-[#E9DAC9] rounded-xl p-4 text-sm">
              <Truck className="w-5 h-5 text-[#800B18] shrink-0" />
              <div>
                <span className="font-semibold text-[#241B19]">Courier: {tracking.courierName}</span>
                {tracking.trackingNumber && (
                  <span className="ml-3 font-mono text-xs text-[#570812]">
                    Tracking #: {tracking.trackingNumber}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-[#241B19]">Timeline History</h3>
            <div className="space-y-2.5">
              {tracking.statusHistory.map((h, i) => (
                <div key={i} className="flex items-start justify-between gap-4 text-xs border-b border-[#F2E7DB] pb-2">
                  <div>
                    <span className="font-semibold text-[#241B19]">{h.status}</span>
                    {h.note && <span className="text-[#5C4B46]"> — {h.note}</span>}
                  </div>
                  <span className="text-[#6E5A54] shrink-0 tabular-nums">
                    {new Date(h.changedAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-[#241B19] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#800B18]" /> Parcel Contents
            </h3>
            <div className="divide-y divide-[#F2E7DB]">
              {tracking.items.map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center gap-3 text-sm">
                  <div className="w-12 h-10 rounded overflow-hidden bg-[#F5E6D5]/40 shrink-0">
                    <SafeImage src={item.image} alt={item.productName} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#241B19] truncate">{item.productName}</p>
                    <p className="text-xs text-[#6E5A54]">{item.variantLabel} × {item.quantity}</p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatPKR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
