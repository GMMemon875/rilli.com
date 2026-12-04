import { AlertTriangle, DollarSign, Package, ShoppingCart, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPKR, SafeImage } from '../../components/CommonUI';
import { api } from '../../services/api';
import type { Order, Product } from '../../types';

interface OverviewResponse {
  metrics: {
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    totalRevenue: number;
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    lowStockCount: number;
  };
  statusDistribution: Record<string, number>;
  salesSeries: { date: string; revenue: number; orders: number }[];
  recentOrders: Order[];
  bestSellers: Product[];
  recentCustomers: { id: string; name: string; email: string; phone: string; createdAt: string }[];
  lowStockProducts: Product[];
  dbMode: string;
}

export function AdminOverview() {
  const [range, setRange] = useState<'today' | '7d' | '30d' | '6m' | 'custom'>('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Admin Dashboard | Rilli.com';
    setLoading(true);
    const params = new URLSearchParams({ range });
    if (range === 'custom' && from) params.set('from', from);
    if (range === 'custom' && to) params.set('to', to);

    api
      .get<OverviewResponse>(`/api/admin/overview?${params.toString()}`)
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, [range, from, to]);

  const series = data?.salesSeries || [];
  const maxRev = Math.max(1, ...series.map((s) => s.revenue));
  const maxBestSales = Math.max(1, ...(data?.bestSellers.map((b) => b.salesCount) || [1]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#241B19]">Dashboard</h1>
          <p className="text-xs text-[#6E5A54]">
            Live database metrics · Engine: {data?.dbMode || 'Connecting...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-white border border-[#E5E2DC] rounded-lg">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
                { id: '6m', label: '6 Months' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  range === opt.id ? 'bg-[#800B18] text-white' : 'text-[#5C4B46] hover:bg-[#FAF2E8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DECBB6] text-xs bg-white"
              />
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#DECBB6] text-xs bg-white"
              />
            </div>
          )}
        </div>
      </div>

      {loading || !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white border border-[#E5E2DC] rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Top 4 KPI Cards with icon circles matching reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E5E2DC] rounded-xl p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-red-50 text-[#800B18] flex items-center justify-center shrink-0">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#6E5A54]">Total Orders</p>
                <p className="text-2xl font-bold text-[#241B19] tabular-nums">{data.metrics.totalOrders}</p>
              </div>
            </div>

            <div className="bg-white border border-[#E5E2DC] rounded-xl p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#6E5A54]">Total Customers</p>
                <p className="text-2xl font-bold text-[#241B19] tabular-nums">{data.metrics.totalCustomers}</p>
              </div>
            </div>

            <div className="bg-white border border-[#E5E2DC] rounded-xl p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#6E5A54]">Total Products</p>
                <p className="text-2xl font-bold text-[#241B19] tabular-nums">{data.metrics.totalProducts}</p>
              </div>
            </div>

            <div className="bg-white border border-[#E5E2DC] rounded-xl p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#6E5A54]">Total Sales</p>
                <p className="text-2xl font-bold text-[#241B19] tabular-nums">
                  {formatPKR(data.metrics.totalRevenue)}
                </p>
              </div>
            </div>
          </div>

          {/* Secondary Status Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white border border-[#E5E2DC] rounded-lg px-4 py-2.5 flex justify-between">
              <span className="text-[#6E5A54]">Pending / Confirmed</span>
              <strong className="tabular-nums">{data.metrics.pendingOrders}</strong>
            </div>
            <div className="bg-white border border-[#E5E2DC] rounded-lg px-4 py-2.5 flex justify-between">
              <span className="text-[#6E5A54]">Delivered Orders</span>
              <strong className="tabular-nums text-emerald-700">{data.metrics.deliveredOrders}</strong>
            </div>
            <div className="bg-white border border-[#E5E2DC] rounded-lg px-4 py-2.5 flex justify-between">
              <span className="text-[#6E5A54]">Cancelled Orders</span>
              <strong className="tabular-nums text-red-700">{data.metrics.cancelledOrders}</strong>
            </div>
            <div className="bg-white border border-[#E5E2DC] rounded-lg px-4 py-2.5 flex justify-between">
              <span className="text-[#6E5A54]">Low Stock Alerts</span>
              <strong className="tabular-nums text-amber-700">{data.metrics.lowStockCount}</strong>
            </div>
          </div>

          {/* Sales Overview Line/Area Chart + Recent Orders */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#241B19]">Sales Overview</h2>
                <span className="text-xs text-[#6E5A54] tabular-nums">{series.length} active day(s)</span>
              </div>

              {series.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#6E5A54]">
                  Place a test order from the storefront to populate live revenue trends.
                </div>
              ) : (
                <div className="space-y-2">
                  <svg viewBox="0 0 600 180" className="w-full h-44 overflow-visible">
                    <line x1="0" y1="160" x2="600" y2="160" stroke="#EAD8C3" strokeWidth="1" />
                    <line x1="0" y1="90" x2="600" y2="90" stroke="#F3ECE3" strokeWidth="1" strokeDasharray="4 4" />
                    <line x1="0" y1="20" x2="600" y2="20" stroke="#F3ECE3" strokeWidth="1" strokeDasharray="4 4" />
                    {(() => {
                      const pts = series.map((pt, i) => {
                        const x = series.length === 1 ? 300 : (i / (series.length - 1)) * 560 + 20;
                        const y = 155 - (pt.revenue / maxRev) * 130;
                        return { x, y, pt };
                      });
                      const poly = pts.map((p) => `${p.x},${p.y}`).join(' ');
                      return (
                        <>
                          {pts.length > 1 && (
                            <polyline
                              fill="none"
                              stroke="#800B18"
                              strokeWidth="2.5"
                              points={poly}
                            />
                          )}
                          {pts.map((p, idx) => (
                            <g key={idx}>
                              <circle cx={p.x} cy={p.y} r="4.5" fill="#800B18" stroke="#FFF" strokeWidth="1.5" />
                              <text
                                x={p.x}
                                y="176"
                                textAnchor="middle"
                                fontSize="10"
                                fill="#6E5A54"
                              >
                                {p.pt.date.slice(5)}
                              </text>
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#241B19]">Recent Orders</h2>
                <Link to="/admin/orders" className="text-xs font-semibold text-[#800B18] hover:underline">
                  View All →
                </Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <p className="text-sm text-[#6E5A54]">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-[#F2E7DB] text-xs">
                  {data.recentOrders.slice(0, 6).map((o) => (
                    <div key={o.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono font-bold text-[#241B19]">{o.orderNumber}</span>
                        <span className="text-[#6E5A54] ml-2">{o.customerName}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="tabular-nums font-semibold">{formatPKR(o.totalAmount)}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            o.orderStatus === 'Delivered'
                              ? 'bg-emerald-50 text-emerald-700'
                              : o.orderStatus === 'Cancelled'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {o.orderStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Row: Top Products + Low Stock Alert */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#241B19]">Top Products</h2>
              <div className="space-y-3">
                {data.bestSellers.map((p) => {
                  const pct = Math.max(10, Math.round((p.salesCount / maxBestSales) * 100));
                  return (
                    <div key={p.id} className="flex items-center gap-3 text-xs">
                      <div className="w-9 h-8 rounded overflow-hidden bg-[#FAF2E8] shrink-0">
                        <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <span className="w-44 truncate font-semibold text-[#241B19]">{p.name}</span>
                      <div className="flex-1 h-2 bg-[#F2E7DB] rounded-full overflow-hidden">
                        <div className="h-full bg-[#800B18] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-10 text-right font-bold tabular-nums">{p.salesCount}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#241B19] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Low Stock Alert
                </h2>
                <Link to="/admin/inventory" className="text-xs font-semibold text-[#800B18] hover:underline">
                  Restock →
                </Link>
              </div>
              {data.lowStockProducts.length === 0 ? (
                <p className="text-sm text-[#6E5A54]">All inventory items are comfortably stocked.</p>
              ) : (
                <div className="space-y-3">
                  {data.lowStockProducts.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex items-center gap-3 text-xs">
                      <div className="w-9 h-8 rounded overflow-hidden bg-[#FAF2E8] shrink-0">
                        <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[#241B19] truncate">{p.name}</p>
                        <p className="text-red-700 font-bold tabular-nums">Only {p.stock} left</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
