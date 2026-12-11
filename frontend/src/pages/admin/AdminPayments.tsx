import { useEffect, useState } from 'react';
import { formatPKR } from '../../components/CommonUI';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';
import type { PaymentRecord, PaymentStatus } from '../../types';

export function AdminPayments() {
  const { notify } = useStore();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const load = async () => {
    try {
      const res = await api.get<{ payments?: PaymentRecord[] }>('/api/payments');
      setPayments(Array.isArray(res?.payments) ? res.payments : []);
    } catch {
      setPayments([]);
    }
  };

  useEffect(() => {
    document.title = 'Admin Payments | Rilli.com';
    load();
  }, []);

  const updateStatus = async (id: string, status: PaymentStatus) => {
    try {
      await api.patch(`/api/payments/${id}/status`, { status });
      notify(`Payment marked ${status}`, 'success');
      await load();
    } catch (err: any) {
      notify(err.message || 'Could not update payment status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#241B19]">Payment Transactions</h1>
        <p className="text-xs text-[#6E5A54]">
          Verify manual bank transfers, mark COD collections received, and inspect gateway transactions
        </p>
      </div>

      <div className="bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF7ED] border-b border-[#E9DAC9] text-[#5C4B46]">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Provider / Method</th>
                <th className="py-3 px-4">Transaction / Ref</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E7DB]">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6E5A54]">
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-[#800B18]">{p.orderNumber}</td>
                    <td className="py-3 px-4">{p.provider}</td>
                    <td className="py-3 px-4 font-mono">{p.transactionId || p.reference || '—'}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">{formatPKR(p.amount)}</td>
                    <td className="py-3 px-4 font-semibold">{p.status}</td>
                    <td className="py-3 px-4 tabular-nums">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-right">
                      <select
                        value={p.status}
                        onChange={(e) => updateStatus(p.id, e.target.value as PaymentStatus)}
                        className="px-2.5 py-1.5 rounded border border-[#DCC7B1] bg-white text-xs"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Awaiting Verification">Awaiting Verification</option>
                        <option value="Paid">Paid</option>
                        <option value="Failed">Failed</option>
                        <option value="Refunded">Refunded</option>
                        <option value="Partially Refunded">Partially Refunded</option>
                      </select>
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
