import { Edit3, Plus, Trash2, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { SafeImage } from '../../components/CommonUI';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';
import type { Category } from '../../types';

export function AdminCategories() {
  const { notify, refreshStoreData } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('/src/assets/images/product_sindhi_rilli_1796295525225.jpg');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const load = async () => {
    try {
      const res = await api.get<{ categories?: Category[] }>('/api/categories?includeInactive=true');
      setCategories(Array.isArray(res?.categories) ? res.categories : []);
    } catch {
      setCategories([]);
    }
  };

  useEffect(() => {
    document.title = 'Admin Categories | Rilli.com';
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('image', file);
    try {
      const res = await api.post<{ url: string }>('/api/uploads/image', form);
      setImage(res.url);
      notify('Category image uploaded', 'success');
    } catch (err: any) {
      notify(err.message || 'Upload failed', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { name, description, image, displayOrder: Number(displayOrder), isActive };
      if (editingId) {
        await api.put(`/api/categories/${editingId}`, payload);
        notify('Category updated', 'success');
      } else {
        await api.post('/api/categories', payload);
        notify('Category added', 'success');
      }
      setEditingId(null);
      setName('');
      setDescription('');
      await load();
      await refreshStoreData();
    } catch (err: any) {
      notify(err.message || 'Could not save category', 'error');
    }
  };

  const handleDelete = async (cat: Category) => {
    try {
      await api.delete(`/api/categories/${cat.id}`);
      notify(`Category "${cat.name}" deleted`, 'info');
      await load();
      await refreshStoreData();
    } catch (err: any) {
      notify(err.message || 'Cannot delete category', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#241B19]">Category Management</h1>
        <p className="text-xs text-[#6E5A54]">Organize storefront categories and visibility</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-4 bg-white border border-[#E9DAC9] rounded-xl p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#241B19] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#800B18]" /> {editingId ? 'Edit Category' : 'Add Category'}
          </h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Category Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-xs font-semibold">Image URL</label>
              <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#800B18] cursor-pointer">
                <Upload className="w-3 h-3" /> Upload
                <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              </label>
            </div>
            <input
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-xs font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-semibold mb-1">Display Order</label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold pt-4">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Active
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-xs font-semibold hover:bg-[#570812]"
            >
              {editingId ? 'Save Category' : 'Create Category'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setDescription('');
                }}
                className="px-3 py-2.5 rounded-lg border border-[#DCC7B1] text-xs font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF7ED] border-b border-[#E9DAC9] text-[#5C4B46]">
              <tr>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Products</th>
                <th className="py-3 px-4 text-right">Order</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E7DB]">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-8 rounded overflow-hidden bg-[#F5E6D5]/40 shrink-0">
                        <SafeImage src={c.image} alt={c.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="font-semibold text-[#241B19]">{c.name}</p>
                        <p className="text-[11px] text-[#6E5A54] font-mono">/{c.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">{c.productCount ?? 0}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{c.displayOrder}</td>
                  <td className="py-3 px-4">
                    <span className={c.isActive ? 'text-emerald-700 font-semibold' : 'text-[#8C7A74]'}>
                      {c.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c.id);
                          setName(c.name);
                          setDescription(c.description);
                          setImage(c.image);
                          setDisplayOrder(c.displayOrder);
                          setIsActive(c.isActive);
                        }}
                        className="p-1.5 rounded hover:bg-[#F5E6D5]"
                        aria-label="Edit category"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="p-1.5 rounded hover:bg-red-50 text-red-700"
                        aria-label="Delete category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
