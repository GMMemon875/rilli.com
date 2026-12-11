import { Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatPKR, SafeImage } from '../../components/CommonUI';
import { useStore } from '../../context/StoreContext';
import { api } from '../../services/api';
import type { Category, Product, ProductVariant } from '../../types';

export function AdminProducts() {
  const { notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [regularPrice, setRegularPrice] = useState(0);
  const [salePrice, setSalePrice] = useState<string>('');
  const [weightLabel, setWeightLabel] = useState('');
  const [stock, setStock] = useState(10);
  const [imagesText, setImagesText] = useState('');
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [featuredPriority, setFeaturedPriority] = useState(10);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [uploading, setUploading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get<{ items?: Product[] }>('/api/products?includeUnpublished=true&limit=50'),
        api.get<{ categories?: Category[] }>('/api/categories?includeInactive=true'),
      ]);
      setProducts(Array.isArray(prodRes?.items) ? prodRes.items : []);
      setCategories(Array.isArray(catRes?.categories) ? catRes.categories : []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Admin Products | Rilli.com';
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSku('');
    setCategoryId(categories[0]?.id || '');
    setShortDescription('');
    setDescription('');
    setRegularPrice(1500);
    setSalePrice('');
    setWeightLabel('500g');
    setStock(20);
    setImagesText('/src/assets/images/product_sindhi_rilli_1796295525225.jpg');
    setVariants([]);
    setIsFeatured(false);
    setFeaturedPriority(10);
    setIsBestSeller(false);
    setIsNewArrival(true);
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setSku(p.sku);
    setCategoryId(p.categoryId);
    setShortDescription(p.shortDescription);
    setDescription(p.description);
    setRegularPrice(p.regularPrice);
    setSalePrice(p.salePrice ? String(p.salePrice) : '');
    setWeightLabel(p.weightLabel);
    setStock(p.stock);
    setImagesText(p.images.join('\n'));
    setVariants(p.variants || []);
    setIsFeatured(p.isFeatured);
    setFeaturedPriority(p.featuredPriority);
    setIsBestSeller(p.isBestSeller);
    setIsNewArrival(p.isNewArrival);
    setIsPublished(p.isPublished);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await api.post<{ url: string }>('/api/uploads/image', form);
      setImagesText((prev) => (prev.trim() ? `${prev.trim()}\n${res.url}` : res.url));
      notify('Image uploaded', 'success');
    } catch (err: any) {
      notify(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const images = imagesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!images.length) {
      notify('Please add at least one product image URL or upload an image', 'error');
      return;
    }

    const computedStock = variants.length ? variants.reduce((s, v) => s + Number(v.stock), 0) : Number(stock);
    const payload = {
      name,
      sku,
      categoryId,
      shortDescription,
      description,
      regularPrice: Number(regularPrice),
      salePrice: salePrice ? Number(salePrice) : null,
      weightLabel,
      stock: computedStock,
      images,
      variants: variants.map((v) => ({
        ...v,
        price: Number(v.price),
        salePrice: v.salePrice ? Number(v.salePrice) : null,
        stock: Number(v.stock),
      })),
      isFeatured,
      featuredPriority: Number(featuredPriority),
      isBestSeller,
      isNewArrival,
      isPublished,
    };

    try {
      if (editing) {
        await api.put(`/api/products/${editing.id}`, payload);
        notify('Product updated', 'success');
      } else {
        await api.post('/api/products', payload);
        notify('Product created', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      notify(err.message || 'Failed to save product', 'error');
    }
  };

  const handleDelete = async (p: Product) => {
    try {
      const res = await api.delete<{ archived?: boolean; deleted?: boolean }>(`/api/products/${p.id}`);
      notify(
        res.archived
          ? 'Product is referenced in past orders — safely unpublished instead of deleted.'
          : 'Product deleted from catalogue.',
        'info'
      );
      await loadData();
    } catch (err: any) {
      notify(err.message || 'Delete failed', 'error');
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `var_${Date.now()}_${prev.length}`,
        label: '500g',
        sku: `${sku || 'SKU'}-${prev.length + 1}`,
        price: Number(regularPrice) || 1000,
        salePrice: null,
        stock: 10,
        weight: '500g',
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#241B19]">Product Catalogue</h1>
          <p className="text-xs text-[#6E5A54]">Manage products, variants, featured priority, and pricing</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-xs font-semibold hover:bg-[#570812]"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="bg-white border border-[#E9DAC9] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF7ED] border-b border-[#E9DAC9] text-[#5C4B46]">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Visibility</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E7DB]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#6E5A54]">
                    Loading products...
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FDFBF7]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-9 rounded overflow-hidden bg-[#F5E6D5]/50 shrink-0">
                          <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <p className="font-semibold text-[#241B19]">{p.name}</p>
                          <p className="text-[11px] text-[#6E5A54]">
                            {p.isFeatured ? 'Featured · ' : ''}
                            {p.isBestSeller ? 'Best Seller · ' : ''}
                            {p.variants.length ? `${p.variants.length} variants` : 'Single option'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono">{p.sku}</td>
                    <td className="py-3 px-4">{p.category?.name || p.categoryId}</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatPKR(p.salePrice && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{p.stock}</td>
                    <td className="py-3 px-4">
                      <span className={p.isPublished ? 'text-emerald-700 font-semibold' : 'text-[#8C7A74]'}>
                        {p.isPublished ? 'Published' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded hover:bg-[#F5E6D5] text-[#241B19]"
                          aria-label="Edit product"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded hover:bg-red-50 text-red-700"
                          aria-label="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E9DAC9] pb-3">
              <h2 className="font-display text-xl font-bold text-[#241B19]">
                {editing ? `Edit: ${editing.name}` : 'Create New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Product Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">SKU *</label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Weight / Size Label</label>
                  <input
                    value={weightLabel}
                    onChange={(e) => setWeightLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Regular Price (PKR) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Sale Price (Optional)</label>
                  <input
                    type="number"
                    min={0}
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Base Stock (if no variants)</label>
                  <input
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Featured Display Priority</label>
                  <input
                    type="number"
                    value={featuredPriority}
                    onChange={(e) => setFeaturedPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Short Summary</label>
                <input
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Full Description *</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold">Product Image URLs (one per line) *</label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#800B18] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={imagesText}
                  onChange={(e) => setImagesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] font-mono text-xs"
                />
              </div>

              {/* Variants */}
              <div className="space-y-2 border-t border-[#F2E7DB] pt-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Product Variants (Weights / Sizes)</label>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="text-xs font-semibold text-[#800B18] hover:underline"
                  >
                    + Add Variant
                  </button>
                </div>
                {variants.map((v, idx) => (
                  <div key={v.id} className="grid grid-cols-5 gap-2 items-center">
                    <input
                      placeholder="Label (e.g. 500g)"
                      value={v.label}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx] = { ...v, label: e.target.value };
                        setVariants(next);
                      }}
                      className="px-2 py-1.5 rounded border border-[#DCC7B1] text-xs"
                    />
                    <input
                      placeholder="SKU"
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx] = { ...v, sku: e.target.value };
                        setVariants(next);
                      }}
                      className="px-2 py-1.5 rounded border border-[#DCC7B1] text-xs font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Price"
                      value={v.price}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx] = { ...v, price: Number(e.target.value) };
                        setVariants(next);
                      }}
                      className="px-2 py-1.5 rounded border border-[#DCC7B1] text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx] = { ...v, stock: Number(e.target.value) };
                        setVariants(next);
                      }}
                      className="px-2 py-1.5 rounded border border-[#DCC7B1] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setVariants(variants.filter((_, i) => i !== idx))}
                      className="text-xs text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-5 pt-2 text-xs">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                  Published
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                  Featured on Homepage
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} />
                  Best Seller
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} />
                  New Arrival
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E9DAC9]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#DCC7B1] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#800B18] text-[#FFF7ED] text-xs font-semibold hover:bg-[#570812]"
                >
                  {editing ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
