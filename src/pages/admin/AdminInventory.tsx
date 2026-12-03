import React, { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';
import type { Product } from '../../types';

interface InventoryLog {
  id: string;
  productName: string;
  variantLabel: string;
  changeAmount: number;
  previousStock: number;
  newStock: number;
  reason: string;
  actorName: string;
  createdAt: string;
}

export function AdminInventory() {
  const { notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);

  const [adjustProductId, setAdjustProductId] = useState('');
  const [adjustVariantId, setAdjustVariantId] = useState<string>('');
  const [newStock, setNewStock] = useState(0);
  const [reason, setReason] = useState('Manual stock restock');

  const load = async () => {
    const res = await api.get<{ products: Product[]; logs: InventoryLog[] }>('/api/inventory');
    setProducts(res.products);
    setLogs(res.logs);
    if (!adjustProductId && res.products[0]) {
      setAdjustProductId(res.products[0].id);
      setAdjustVariantId(res.products[0].variants[0]?.id || '');
    }
  };

  useEffect(() => {
    document.title = 'Admin Inventory | Rilli.com';
    load();
  }, []);

  const selectedProduct = products.find((p) => p.id === adjustProductId);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/inventory/adjust', {
        productId: adjustProductId,
        variantId: adjustVariantId || null,
        newStock: Number(newStock),
        reason,
      });
      notify('Stock level updated and logged', 'success');
      await load();
    } catch (err: any) {
      notify(err.message || 'Stock adjustment failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#241B19]">Inventory & Stock Control</h1>
        <p className="text-xs text-[#6E5A54]">Adjust product or variant stock and inspect movement history</p>
      </div>

      <form onSubmit={handleAdjust} className="bg-white border border-[#E9DAC9] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs">
        <div>
          <label className="block font-semibold mb-1">Product</label>
          <select
            value={adjustProductId}
            onChange={(e) => {
              const p = products.find((x) => x.id === e.target.value);
              setAdjustProductId(e.target.value);
              setAdjustVariantId(p?.variants[0]?.id || '');
            }}
            className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] bg-white"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Variant</label>
          <select
            value={adjustVariantId}
            onChange={(e) => setAdjustVariantId(e.target.value)}
            disabled={!selectedProduct?.variants.length}
            className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] bg-white disabled:opacity-50"
          >
            {selectedProduct?.variants.length ? (
              selectedProduct.variants.map((v) => (
                <option key={v.id} value={v.id}>{v.label} (cur: {v.stock})</option>
              ))
            ) : (
              <option value="">Base Stock (cur: {selectedProduct?.stock ?? 0})</option>
            )}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">New Stock Qty</label>
          <input
            type="number"
            min={0}
            required
            value={newStock}
            onChange={(e) => setNewStock(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] tabular-nums"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Reason</label>
          <input
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
          />
        </div>

        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#800B18] text-[#FFF7ED] font-semibold hover:bg-[#570812]"
        >
          Apply Adjustment
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-[#FFF7ED] border-b border-[#E9DAC9] font-semibold text-xs text-[#241B19]">
            Current Stock Levels
          </div>
          <div className="divide-y divide-[#F2E7DB] text-xs">
            {products.map((p) => (
              <div key={p.id} className="p-4 space-y-1.5">
                <div className="flex justify-between font-semibold text-[#241B19]">
                  <span>{p.name}</span>
                  <span className={`tabular-nums ${p.stock <= 8 ? 'text-amber-700' : 'text-emerald-700'}`}>
                    Total: {p.stock}
                  </span>
                </div>
                {p.variants.length > 0 && (
                  <div className="pl-3 space-y-1 text-[#5C4B46]">
                    {p.variants.map((v) => (
                      <div key={v.id} className="flex justify-between">
                        <span>{v.label} ({v.sku})</span>
                        <span className="tabular-nums font-medium">{v.stock}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-[#FFF7ED] border-b border-[#E9DAC9] font-semibold text-xs text-[#241B19]">
            Inventory Movement History
          </div>
          <div className="divide-y divide-[#F2E7DB] text-xs max-h-[540px] overflow-y-auto">
            {logs.length === 0 ? (
              <p className="p-6 text-[#6E5A54]">No inventory movements logged yet.</p>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#241B19]">
                      {l.productName} {l.variantLabel ? `(${l.variantLabel})` : ''}
                    </p>
                    <p className="text-[#5C4B46]">{l.reason} · by {l.actorName}</p>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <p className={`font-bold ${l.changeAmount >= 0 ? 'text-emerald-700' : 'text-[#800B18]'}`}>
                      {l.changeAmount >= 0 ? `+${l.changeAmount}` : l.changeAmount}
                    </p>
                    <p className="text-[#6E5A54]">
                      {l.previousStock} → {l.newStock}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
