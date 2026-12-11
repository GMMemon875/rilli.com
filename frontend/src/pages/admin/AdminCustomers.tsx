import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatPKR } from '../../components/CommonUI';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';

interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'active' | 'blocked';
  orderCount: number;
  totalSpent: number;
  createdAt: string;
}

export function AdminCustomers() {
  const { notify } = useStore();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get<{ customers?: AdminCustomer[] }>(`/api/admin/customers${q}`);
      setCustomers(Array.isArray(res?.customers) ? res.customers : []);
    } catch {
      setCustomers([]);
    }
  };

  useEffect(() => {
    document.title = 'Admin Customers | Rilli.com';
    load();
  }, [search]);

  const toggleStatus = async (c: AdminCustomer) => {
    const next = c.status === 'active' ? 'blocked' : 'active';
    try {
      await api.patch(`/api/admin/customers/${c.id}/status`, { status: next });
      notify(`${c.name} marked ${next}`, 'info');
      await load();
    } catch (err: any) {
      notify(err.message || 'Status update failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#241B19]">Customer Management</h1>
          <p className="text-xs text-[#6E5A54]">Registered shoppers, order counts, and account status</p>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6E5A54] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer..."
            className="pl-8 pr-3 py-2 rounded-lg border border-[#DCC7B1] text-xs bg-white w-60"
          />
        </div>
      </div>

      <div className="bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF7ED] border-b border-[#E9DAC9] text-[#5C4B46]">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Mobile</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Total Spent</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E7DB]">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#6E5A54]">
                    No registered customers yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#241B19]">{c.name}</p>
                      <p className="text-[11px] text-[#6E5A54]">{c.email}</p>
                    </td>
                    <td className="py-3 px-4">{c.phone}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{c.orderCount}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">{formatPKR(c.totalSpent)}</td>
                    <td className="py-3 px-4">
                      <span className={c.status === 'active' ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleStatus(c)}
                        className="px-3 py-1.5 rounded border border-[#DCC7B1] hover:bg-[#FFF7ED]"
                      >
                        {c.status === 'active' ? 'Block' : 'Unblock'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
