import { Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatPKR } from '../../components/CommonUI';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';
import type { Coupon } from '../../types';

export function AdminCoupons() {
  const { notify } = useStore();
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  const [code, setCode] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(1000);
  const [maxDiscount, setMaxDiscount] = useState(1500);
  const [usageLimit, setUsageLimit] = useState(100);
  const [perCustomerLimit, setPerCustomerLimit] = useState(1);
  const [expiryDate, setExpiryDate] = useState(
    new Date(Date.now() + 86400000 * 60).toISOString().slice(0, 10)
  );

  const load = async () => {
    try {
      const res = await api.get<{ coupons?: Coupon[] }>('/api/coupons');
      setCoupons(Array.isArray(res?.coupons) ? res.coupons : []);
    } catch {
      setCoupons([]);
    }
  };

  useEffect(() => {
    document.title = 'Admin Coupons | Rilli.com';
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/coupons', {
        code: code.trim().toUpperCase(),
        type,
        value: Number(value),
        minOrderAmount: Number(minOrderAmount),
        maxDiscount: Number(maxDiscount),
        startDate: new Date().toISOString(),
        expiryDate: new Date(`${expiryDate}T23:59:59Z`).toISOString(),
        usageLimit: Number(usageLimit),
        perCustomerLimit: Number(perCustomerLimit),
        isActive: true,
      });
      setCode('');
      notify('Coupon created', 'success');
      await load();
    } catch (err: any) {
      notify(err.message || 'Could not create coupon', 'error');
    }
  };

  const toggleActive = async (c: Coupon) => {
    await api.put(`/api/coupons/${c.id}`, { isActive: !c.isActive });
    await load();
  };

  const remove = async (id: string) => {
    await api.delete(`/api/coupons/${id}`);
    notify('Coupon removed', 'info');
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#241B19]">Discounts & Coupon Codes</h1>
        <p className="text-xs text-[#6E5A54]">Create percentage or fixed coupons enforced on the backend</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleCreate} className="lg:col-span-4 bg-white border border-[#E9DAC9] rounded-xl p-5 space-y-3 text-xs">
          <h2 className="font-display text-lg font-bold text-[#241B19] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#800B18]" /> New Coupon
          </h2>
          <div>
            <label className="block font-semibold mb-1">Coupon Code *</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="EID20"
              className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] font-mono uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Discount Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] bg-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (PKR)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Value</label>
              <input
                type="number"
                min={1}
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Min Order (PKR)</label>
              <input
                type="number"
                min={0}
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Max Discount (PKR)</label>
              <input
                type="number"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Total Usage Limit</label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Per-Customer Limit</label>
              <input
                type="number"
                min={1}
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Expiry Date</label>
            <input
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] font-semibold hover:bg-[#570812]"
          >
            Create Coupon
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF7ED] border-b border-[#E9DAC9] text-[#5C4B46]">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Benefit</th>
                <th className="py-3 px-4">Min Order</th>
                <th className="py-3 px-4 text-right">Usage</th>
                <th className="py-3 px-4">Expiry</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E7DB]">
              {coupons.map((c) => {
                const expired = new Date(c.expiryDate).getTime() < Date.now();
                return (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-mono font-bold text-[#800B18]">{c.code}</td>
                    <td className="py-3 px-4">
                      {c.type === 'percentage' ? `${c.value}% Off` : `${formatPKR(c.value)} Off`}
                    </td>
                    <td className="py-3 px-4 tabular-nums">{formatPKR(c.minOrderAmount)}</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {c.usedCount} / {c.usageLimit}
                    </td>
                    <td className="py-3 px-4 tabular-nums">{c.expiryDate.slice(0, 10)}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className={`font-semibold ${
                          expired ? 'text-red-700' : c.isActive ? 'text-emerald-700' : 'text-[#8C7A74]'
                        }`}
                      >
                        {expired ? 'Expired' : c.isActive ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button type="button" onClick={() => remove(c.id)} className="text-red-700 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
