import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit2, Minus, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatPKR } from '../../lib/format';
import { useToast } from '../../contexts/ToastContext';
import { PageLoader } from '../../components/BrandLoader';
import type { Category, Product } from '../../types';

interface ProductFormState {
  name: string;
  urdu_name: string;
  sku: string;
  description: string;
  price: string;
  compare_at_price: string;
  category_id: string;
  image_url: string;
  sizes: string;
  colors: string;
  stock: string;
  badge: string;
  is_featured: boolean;
  is_active: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  urdu_name: '',
  sku: '',
  description: '',
  price: '',
  compare_at_price: '',
  category_id: '',
  image_url: '/images/nike-running.jpg',
  sizes: '6, 7, 8, 9, 10',
  colors: 'Black',
  stock: '20',
  badge: '',
  is_featured: false,
  is_active: true,
};

const SIZE_PRESETS = [
  { label: 'Men (7–11)', value: '7, 8, 9, 10, 11' },
  { label: 'Women (5–9)', value: '5, 6, 7, 8, 9' },
  { label: 'Kids (1–5)', value: '1, 2, 3, 4, 5' },
];

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const modalRef = useRef<HTMLDialogElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (catFilter !== 'all') params.set('category', catFilter);
      const [prodRes, catRes] = await Promise.all([
        apiRequest<{ products: Product[] }>(`/api/admin/products?${params.toString()}`),
        apiRequest<{ categories: Category[] }>('/api/admin/categories'),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [search, catFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const d = modalRef.current;
    if (!d) return;
    if (modalOpen && !d.open) d.showModal();
    else if (!modalOpen && d.open) d.close();
  }, [modalOpen]);

  const openAdd = useCallback(() => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0] ? String(categories[0].id) : '1',
    });
    setModalOpen(true);
  }, [categories]);

  useEffect(() => {
    if (searchParams.get('add') === '1' && !loading) {
      openAdd();
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, loading, openAdd]);

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      urdu_name: p.urdu_name || '',
      sku: p.sku || '',
      description: p.description || '',
      price: String(p.price),
      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : '',
      category_id: String(p.category_id),
      image_url: p.image_url,
      sizes: p.sizes.join(', '),
      colors: p.colors.join(', '),
      stock: String(p.stock),
      badge: p.badge || '',
      is_featured: p.is_featured,
      is_active: p.is_active,
    });
    setModalOpen(true);
  };

  const quickUpdateProduct = async (
    p: Product,
    patch: Partial<{ stock: number; is_active: boolean; is_featured: boolean }>,
    msg: string
  ) => {
    const nextStock = patch.stock !== undefined ? Math.max(0, patch.stock) : p.stock;
    const nextActive = patch.is_active !== undefined ? patch.is_active : p.is_active;
    const nextFeatured = patch.is_featured !== undefined ? patch.is_featured : p.is_featured;

    setProducts((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? { ...item, stock: nextStock, is_active: nextActive, is_featured: nextFeatured }
          : item
      )
    );

    try {
      await apiRequest(`/api/admin/products/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: p.name,
          urdu_name: p.urdu_name,
          sku: p.sku,
          description: p.description,
          price: p.price,
          compare_at_price: p.compare_at_price,
          category_id: p.category_id,
          image_url: p.image_url,
          sizes: p.sizes,
          colors: p.colors,
          stock: nextStock,
          badge: p.badge,
          is_featured: nextFeatured,
          is_active: nextActive,
        }),
      });
      showToast(msg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Quick update failed', 'error');
      void loadData();
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, image_url: res.url }));
      showToast('Image uploaded successfully');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        urdu_name: form.urdu_name,
        sku: form.sku,
        description: form.description,
        price: Number(form.price),
        compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
        category_id: Number(form.category_id),
        image_url: form.image_url,
        sizes: form.sizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        colors: form.colors
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        stock: Number(form.stock) || 0,
        badge: form.badge,
        is_featured: form.is_featured,
        is_active: form.is_active,
      };

      if (editingId) {
        await apiRequest(`/api/admin/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated successfully');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New product added to store!');
      }
      setModalOpen(false);
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/admin/products/${deleteTarget.id}`, { method: 'DELETE' });
      showToast(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-950">Products ({products.length})</h2>
          <p className="text-xs text-zinc-500">Tap + / − to adjust stock, toggle visibility, or edit details</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 bg-[#0E0E11] hover:bg-zinc-800 text-[#E5C67B] font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm shadow cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Product
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-3 sm:p-4 flex flex-col sm:flex-row gap-2.5 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shoe name or SKU..."
            className="w-full border border-zinc-300 rounded-xl pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="border border-zinc-300 rounded-xl px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-zinc-200">
          <PageLoader label="Loading Products..." />
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-10 text-center text-sm text-zinc-500">
          No products found.
        </div>
      ) : (
        <>
          {/* Mobile Product Cards (< md) */}
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-xs space-y-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-xl bg-[#F3F2EE] p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-extrabold text-sm text-zinc-950 truncate">{p.name}</p>
                      <span className="font-extrabold text-sm text-[#C81E24] shrink-0">
                        {formatPKR(p.price)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">
                      {p.category_name} • <span className="font-mono">{p.sku}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          quickUpdateProduct(
                            p,
                            { is_active: !p.is_active },
                            p.is_active ? `"${p.name}" hidden from store` : `"${p.name}" is now visible`
                          )
                        }
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                          p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-600'
                        }`}
                      >
                        {p.is_active ? 'Active ✓' : 'Hidden'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          quickUpdateProduct(
                            p,
                            { is_featured: !p.is_featured },
                            p.is_featured ? 'Removed from Featured' : 'Marked as Featured'
                          )
                        }
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                          p.is_featured
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-zinc-100 text-zinc-500'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${p.is_featured ? 'fill-amber-600' : ''}`} />
                        {p.is_featured ? 'Featured' : 'Standard'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stock Stepper + Actions */}
                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center border border-zinc-300 rounded-xl bg-zinc-50">
                    <button
                      type="button"
                      aria-label={`Decrease stock for ${p.name}`}
                      onClick={() =>
                        quickUpdateProduct(p, { stock: p.stock - 1 }, `Stock updated (${Math.max(0, p.stock - 1)})`)
                      }
                      className="p-2 hover:bg-zinc-200 rounded-l-xl text-zinc-700 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className={`px-2.5 text-xs font-extrabold ${
                        p.stock <= 5 ? 'text-red-600' : 'text-zinc-900'
                      }`}
                    >
                      {p.stock} left
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase stock for ${p.name}`}
                      onClick={() =>
                        quickUpdateProduct(p, { stock: p.stock + 1 }, `Stock updated (${p.stock + 1})`)
                      }
                      className="p-2 hover:bg-zinc-200 rounded-r-xl text-zinc-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-zinc-300 text-xs font-bold hover:bg-zinc-100 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Delete ${p.name}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 text-xs">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="w-12 h-12 rounded-xl bg-[#F3F2EE] border border-black/5 object-contain mix-blend-multiply p-1 shrink-0"
                          />
                          <div>
                            <p className="font-bold text-zinc-900">{p.name}</p>
                            <p className="text-xs text-zinc-400 font-mono">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-700">{p.category_name}</td>
                      <td className="py-3 px-4 font-bold text-[#C81E24] whitespace-nowrap">
                        {formatPKR(p.price)}
                        {p.compare_at_price && p.compare_at_price > p.price && (
                          <span className="block text-[11px] font-normal text-zinc-400 line-through">
                            {formatPKR(p.compare_at_price)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-zinc-50">
                          <button
                            type="button"
                            onClick={() =>
                              quickUpdateProduct(p, { stock: p.stock - 1 }, `Stock updated (${Math.max(0, p.stock - 1)})`)
                            }
                            className="p-1.5 hover:bg-zinc-200 rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className={`px-2.5 text-xs font-extrabold ${
                              p.stock <= 5 ? 'text-red-600' : 'text-emerald-800'
                            }`}
                          >
                            {p.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              quickUpdateProduct(p, { stock: p.stock + 1 }, `Stock updated (${p.stock + 1})`)
                            }
                            className="p-1.5 hover:bg-zinc-200 rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              quickUpdateProduct(
                                p,
                                { is_active: !p.is_active },
                                p.is_active ? 'Product hidden' : 'Product active'
                              )
                            }
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                              p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-600'
                            }`}
                          >
                            {p.is_active ? 'Active' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              quickUpdateProduct(
                                p,
                                { is_featured: !p.is_featured },
                                p.is_featured ? 'Removed from Featured' : 'Marked Featured'
                              )
                            }
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                              p.is_featured ? 'bg-amber-100 text-amber-900' : 'bg-zinc-100 text-zinc-500'
                            }`}
                          >
                            {p.is_featured ? 'Featured' : 'Standard'}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-300 text-xs font-bold hover:bg-zinc-100 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Add / Edit Modal */}
      <dialog
        ref={modalRef}
        onClose={() => setModalOpen(false)}
        className="m-auto w-[96vw] max-w-2xl rounded-2xl p-0 bg-white shadow-2xl border border-zinc-200 overflow-hidden"
      >
        <div className="bg-[#0A0A0C] text-white px-5 py-4 flex items-center justify-between">
          <h3 className="font-extrabold">{editingId ? 'Edit Product' : 'Add New Product'}</h3>
          <button type="button" onClick={() => setModalOpen(false)} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Urdu Name (Optional)</label>
              <input
                type="text"
                value={form.urdu_name}
                onChange={(e) => setForm({ ...form, urdu_name: e.target.value })}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 font-urdu"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Price (PKR) *</label>
              <input
                type="number"
                required
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Compare-At PKR</label>
              <input
                type="number"
                min={0}
                value={form.compare_at_price}
                onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Stock *</label>
              <input
                type="number"
                required
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Category *</label>
              <select
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Image Upload & URL */}
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={form.image_url || '/images/nike-running.jpg'}
              alt="Preview"
              className="w-20 h-20 rounded-xl bg-white border border-zinc-200 object-contain p-1 shrink-0"
            />
            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 bg-zinc-950 text-amber-300 font-bold text-xs px-3 py-2 rounded-lg cursor-pointer hover:bg-zinc-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload Image File'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
                <span className="text-xs text-zinc-500">or paste URL below:</span>
              </div>
              <input
                type="text"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="/images/nike-running.jpg"
                className="w-full border border-zinc-300 rounded-lg px-3 py-1.5 text-xs bg-white"
              />
            </div>
          </div>

          {/* Sizes with 1-Tap Presets */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-zinc-700">Sizes (comma separated)</label>
              <div className="flex flex-wrap gap-1.5">
                {SIZE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setForm({ ...form, sizes: preset.value })}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={form.sizes}
                onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={form.colors}
                onChange={(e) => setForm({ ...form, colors: e.target.value })}
                placeholder="Colors: Black, White"
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="Best Seller"
                  className="w-full border border-zinc-300 rounded-xl px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="SKU"
                  className="w-full border border-zinc-300 rounded-xl px-2.5 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                className="accent-zinc-950"
              />
              Featured on Home Page
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="accent-zinc-950"
              />
              Active (Visible in Store)
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#0E0E11] text-[#E5C67B] text-xs font-bold hover:bg-zinc-800 cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </dialog>

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-extrabold text-zinc-950">Delete Product?</h3>
            <p className="text-sm text-zinc-600">
              Are you sure you want to permanently delete <strong>{deleteTarget.name}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-zinc-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
