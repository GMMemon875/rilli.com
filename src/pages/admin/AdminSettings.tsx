import React, { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';
import type { Banner, StoreSettings } from '../../types';

export function AdminSettings() {
  const { settings, integrations, refreshStoreData, notify } = useStore();
  const [form, setForm] = useState<StoreSettings | null>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = 'Admin Settings | Rilli.com';
    if (settings) setForm(settings);
  }, [settings]);

  if (!form) return <div className="p-6 text-sm text-[#6E5A54]">Loading settings...</div>;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/settings', form);
      await refreshStoreData();
      notify('Store settings and banners updated', 'success');
    } catch (err: any) {
      notify(err.message || 'Could not save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateBanner = (idx: number, patch: Partial<Banner>) => {
    const next = [...form.banners];
    next[idx] = { ...next[idx], ...patch };
    setForm({ ...form, banners: next });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#241B19]">Store Settings & Website Content</h1>
        <p className="text-xs text-[#6E5A54]">
          Configure delivery rates, bank instructions, homepage banners, and store availability
        </p>
      </div>

      {/* Integration Status Summary */}
      {integrations && (
        <div className="bg-white border border-[#E9DAC9] rounded-xl p-5 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-[#6E5A54]">Database Engine</p>
            <p className="font-semibold text-[#241B19] mt-0.5">
              {integrations.databaseMode === 'mongodb' ? 'MongoDB Atlas (Mongoose)' : 'Server Disk Store (Set MONGODB_URI for Atlas)'}
            </p>
          </div>
          <div>
            <p className="text-[#6E5A54]">Image Storage</p>
            <p className="font-semibold text-[#241B19] mt-0.5">
              {integrations.cloudinaryConfigured ? 'Cloudinary Connected' : 'Validated Memory/Data (Set CLOUDINARY_*)'}
            </p>
          </div>
          <div>
            <p className="text-[#6E5A54]">Payment Gateway</p>
            <p className="font-semibold text-[#241B19] mt-0.5">
              {integrations.paymentGatewayMode === 'live' ? 'Live Merchant Mode' : 'Sandbox Mode (Safepay / PayFast Ready)'}
            </p>
          </div>
          <div>
            <p className="text-[#6E5A54]">Email Notifications</p>
            <p className="font-semibold text-[#241B19] mt-0.5">
              {integrations.smtpConfigured ? 'SMTP Configured' : 'Server Log Only (Set SMTP_*)'}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-sm">
        <div className="bg-white border border-[#E9DAC9] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#241B19]">General & Contact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Store Name</label>
              <input
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tagline</label>
              <input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">Top Announcement Bar Text</label>
              <input
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Contact Email</label>
              <input
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Contact Phone</label>
              <input
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">Warehouse / Store Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E9DAC9] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#241B19]">Delivery & Checkout Rules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Default Delivery Fee (PKR)</label>
              <input
                type="number"
                value={form.defaultDeliveryFee}
                onChange={(e) => setForm({ ...form, defaultDeliveryFee: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Free Delivery Threshold (PKR)</label>
              <input
                type="number"
                value={form.freeDeliveryThreshold}
                onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tax % (0 if inclusive)</label>
              <input
                type="number"
                value={form.taxPercent}
                onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs pt-2">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.storeAvailable}
                onChange={(e) => setForm({ ...form, storeAvailable: e.target.checked })}
              />
              Store Accepting Orders
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.autoConfirmCod}
                onChange={(e) => setForm({ ...form, autoConfirmCod: e.target.checked })}
              />
              Auto-Confirm COD Orders
            </label>
          </div>
        </div>

        <div className="bg-white border border-[#E9DAC9] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#241B19]">Bank Transfer Instructions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Bank Name</label>
              <input
                value={form.bankDetails.bankName}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, bankName: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Account Title</label>
              <input
                value={form.bankDetails.accountTitle}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, accountTitle: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Account Number</label>
              <input
                value={form.bankDetails.accountNumber}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, accountNumber: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">IBAN</label>
              <input
                value={form.bankDetails.iban}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, iban: e.target.value } })}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] font-mono"
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E9DAC9] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#241B19]">Homepage Banners</h2>
          {form.banners.map((b, idx) => (
            <div key={b.id} className="border border-[#E9DAC9] rounded-xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#800B18]">Banner #{idx + 1}</span>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={b.isActive}
                    onChange={(e) => updateBanner(idx, { isActive: e.target.checked })}
                  />
                  Active
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={b.title}
                  onChange={(e) => updateBanner(idx, { title: e.target.value })}
                  placeholder="Banner Title"
                  className="px-3 py-2 rounded-lg border border-[#DCC7B1]"
                />
                <input
                  value={b.buttonText}
                  onChange={(e) => updateBanner(idx, { buttonText: e.target.value })}
                  placeholder="Button Label"
                  className="px-3 py-2 rounded-lg border border-[#DCC7B1]"
                />
                <input
                  value={b.subtitle}
                  onChange={(e) => updateBanner(idx, { subtitle: e.target.value })}
                  placeholder="Subtitle"
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#DCC7B1]"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
        >
          {saving ? 'Saving Settings...' : 'Save All Settings'}
        </button>
      </form>
    </div>
  );
}
