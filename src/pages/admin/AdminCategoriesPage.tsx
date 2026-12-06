import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';
import type { Category } from '../../types';

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [urduName, setUrduName] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/mens-black-oxford.jpg');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiRequest<{ categories: Category[] }>('/api/admin/categories');
      setCategories(res.categories);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setUrduName('');
    setImageUrl('/images/mens-black-oxford.jpg');
    setDisplayOrder('0');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      setImageUrl(res.url);
      showToast('Category image uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        urdu_name: urduName,
        image_url: imageUrl,
        display_order: Number(displayOrder) || 0,
      };
      if (editingId) {
        await apiRequest(`/api/admin/categories/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Category updated');
      } else {
        await apiRequest('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Category added');
      }
      resetForm();
      void loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
      showToast(`Deleted "${cat.name}"`);
      void loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot delete category', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-zinc-950">Categories</h2>
        <p className="text-xs text-zinc-500">Manage English &amp; Urdu footwear categories</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSave} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 h-fit">
          <h3 className="font-extrabold text-zinc-950 flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-600" />
            {editingId ? 'Edit Category' : 'Add Category'}
          </h3>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">English Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Loafers & Moccasins"
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Urdu Name</label>
            <input
              type="text"
              value={urduName}
              onChange={(e) => setUrduName(e.target.value)}
              placeholder="مثلاً مردوں کے جوتے"
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm font-urdu"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Image URL or Upload</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 border border-zinc-300 rounded-xl px-3 py-2 text-xs"
              />
              <label className="inline-flex items-center gap-1 bg-zinc-950 text-amber-300 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Display Order</label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-zinc-950 text-amber-300 font-bold py-2.5 rounded-xl text-xs cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-zinc-200 p-4 flex items-center gap-4 shadow-xs"
            >
              <img
                src={cat.image_url || '/images/mens-black-oxford.jpg'}
                alt={cat.name}
                className="w-16 h-16 rounded-xl bg-zinc-50 border border-zinc-100 object-contain p-1 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-zinc-900 truncate">{cat.name}</p>
                <p className="font-urdu text-xs text-zinc-500">{cat.urdu_name}</p>
                <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                  {cat.product_count ?? 0} product(s) • Order #{cat.display_order}
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(cat.id);
                    setName(cat.name);
                    setUrduName(cat.urdu_name || '');
                    setImageUrl(cat.image_url || '');
                    setDisplayOrder(String(cat.display_order));
                  }}
                  className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-700 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
