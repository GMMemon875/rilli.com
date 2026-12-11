import { Eye, Search, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatPKR } from '../../components/CommonUI';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';
import type { Order, OrderStatus } from '../../types';

const STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

export function AdminOrders() {
  const { notify } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [selected, setSelected] = useState<Order | null>(null);

  const [nextStatus, setNextStatus] = useState<OrderStatus>('Confirmed');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const loadOrders = async () => {
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (statusFilter !== 'all') q.set('status', statusFilter);
      if (paymentFilter !== 'all') q.set('paymentMethod', paymentFilter);
      const res = await api.get<{ orders?: Order[] }>(`/api/orders?${q.toString()}`);
      setOrders(Array.isArray(res?.orders) ? res.orders : []);
    } catch {
      setOrders([]);
    }
  };

  useEffect(() => {
    document.title = 'Admin Orders | Rilli.com';
    loadOrders();
  }, [search, statusFilter, paymentFilter]);

  const openOrder = (o: Order) => {
    setSelected(o);
    setNextStatus(o.orderStatus);
    setCourierName(o.courierName || '');
    setTrackingNumber(o.trackingNumber || '');
    setInternalNotes(o.internalNotes || '');
    setStatusNote('');
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      const res = await api.patch<{ order: Order }>(`/api/orders/${selected.id}/status`, {
        orderStatus: nextStatus,
        courierName,
        trackingNumber,
        internalNotes,
        note: statusNote,
      });
      setSelected(res.order);
      notify(`Order ${res.order.orderNumber} updated to ${nextStatus}`, 'success');
      await loadOrders();
    } catch (err: any) {
      notify(err.message || 'Failed to update order', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#241B19]">Order Management</h1>
          <p className="text-xs text-[#6E5A54]">Process orders, dispatch couriers, and manage status history</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6E5A54] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order #, name, mobile..."
              className="pl-8 pr-3 py-2 rounded-lg border border-[#DCC7B1] text-xs bg-white w-52"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-xs bg-white"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#DCC7B1] text-xs bg-white"
          >
            <option value="all">All Payments</option>
            <option value="cod">Cash on Delivery</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="safepay_sandbox">Safepay</option>
            <option value="payfast_sandbox">PayFast</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF7ED] border-b border-[#E9DAC9] text-[#5C4B46]">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Order Status</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E7DB]">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6E5A54]">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FDFBF7]">
                    <td className="py-3 px-4 font-mono font-semibold text-[#800B18]">{o.orderNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#241B19]">{o.customerName}</p>
                      <p className="text-[11px] text-[#6E5A54]">{o.customerPhone}</p>
                    </td>
                    <td className="py-3 px-4">{o.shippingAddress.city}</td>
                    <td className="py-3 px-4">
                      <span className="uppercase">{o.paymentMethod.replace('_sandbox', '')}</span> · {o.paymentStatus}
                    </td>
                    <td className="py-3 px-4 font-semibold">{o.orderStatus}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatPKR(o.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openOrder(o)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#DCC7B1] hover:bg-[#FFF7ED]"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Inspector Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 text-sm">
            <div className="flex items-center justify-between border-b border-[#E9DAC9] pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#800B18]">{selected.orderNumber}</p>
                <h2 className="font-display text-xl font-bold text-[#241B19]">Order Details & Fulfillment</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FFF7ED] p-4 rounded-xl text-xs">
              <div className="space-y-1">
                <p className="font-semibold text-[#241B19]">Customer & Address</p>
                <p>{selected.shippingAddress.fullName} · {selected.shippingAddress.phone}</p>
                <p>{selected.shippingAddress.email}</p>
                <p>{selected.shippingAddress.streetAddress}, {selected.shippingAddress.city}, {selected.shippingAddress.province}</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[#241B19]">Payment Summary</p>
                <p>Method: {selected.paymentMethod} · Payment Status: <strong>{selected.paymentStatus}</strong></p>
                {selected.bankTransferRef && <p>Bank Ref: {selected.bankTransferRef}</p>}
                <p className="tabular-nums">Total: <strong>{formatPKR(selected.totalAmount)}</strong></p>
              </div>
            </div>

            <div className="border border-[#E9DAC9] rounded-xl p-4 space-y-2 text-xs">
              <p className="font-semibold text-[#241B19]">Line Items</p>
              {selected.items.map((item, idx) => (
                <div key={idx} className="flex justify-between py-1 border-b border-[#F2E7DB] last:border-0">
                  <span>
                    {item.productName} {item.variantLabel ? `(${item.variantLabel})` : ''} × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">{formatPKR(item.lineTotal)}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleUpdateOrder} className="space-y-3 border-t border-[#E9DAC9] pt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Order Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] bg-white"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Courier Service</label>
                  <input
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="TCS / Leopards / Trax"
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tracking Number</label>
                  <input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="CN-9283741"
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Customer-visible status note"
                  className="px-3 py-2 rounded-lg border border-[#DCC7B1]"
                />
                <input
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Internal staff note"
                  className="px-3 py-2 rounded-lg border border-[#DCC7B1]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] font-semibold hover:bg-[#570812]"
              >
                Save Order Update
              </button>
            </form>

            <div className="space-y-2 text-xs border-t border-[#F2E7DB] pt-3">
              <p className="font-semibold text-[#241B19]">Status History</p>
              {selected.statusHistory.map((h, i) => (
                <div key={i} className="flex justify-between text-[#5C4B46]">
                  <span>
                    <strong>{h.status}</strong> — {h.note} (by {h.changedBy})
                  </span>
                  <span className="tabular-nums">{new Date(h.changedAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
