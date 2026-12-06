import React, { useEffect, useState } from 'react';
import { Lock, Save } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSettings } from '../../contexts/SettingsContext';
import { useToast } from '../../contexts/ToastContext';

export function AdminSettingsPage() {
  const { settings, refreshSettings } = useSettings();
  const { showToast } = useToast();

  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshSettings();
      showToast('Store settings saved!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      showToast('Admin password updated!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password update failed', 'error');
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-zinc-950">Store Settings &amp; Security</h2>
        <p className="text-xs text-zinc-500">Update WhatsApp number, delivery charges, banners, and admin password</p>
      </div>

      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
        <h3 className="font-extrabold text-zinc-950">Storefront &amp; Delivery Configuration</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">WhatsApp Display Number</label>
            <input
              type="text"
              value={form.whatsapp_number || ''}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">WhatsApp International (92...)</label>
            <input
              type="text"
              value={form.whatsapp_intl || ''}
              onChange={(e) => setForm({ ...form, whatsapp_intl: e.target.value })}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Karachi Delivery Fee (PKR)</label>
            <input
              type="number"
              value={form.delivery_fee_karachi || '200'}
              onChange={(e) => setForm({ ...form, delivery_fee_karachi: e.target.value })}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Nationwide Delivery Fee (PKR)</label>
            <input
              type="number"
              value={form.delivery_fee_nationwide || '300'}
              onChange={(e) => setForm({ ...form, delivery_fee_nationwide: e.target.value })}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Free Delivery Threshold (PKR)</label>
            <input
              type="number"
              value={form.free_delivery_threshold || '5000'}
              onChange={(e) => setForm({ ...form, free_delivery_threshold: e.target.value })}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Hero Tagline</label>
            <input
              type="text"
              value={form.tagline || ''}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-zinc-700 mb-1">Top Announcement Bar Text</label>
          <input
            type="text"
            value={form.announcement_text || ''}
            onChange={(e) => setForm({ ...form, announcement_text: e.target.value })}
            className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-zinc-700 mb-1">Store Address</label>
          <input
            type="text"
            value={form.store_address || ''}
            onChange={(e) => setForm({ ...form, store_address: e.target.value })}
            className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-zinc-950 text-amber-300 font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
        <h3 className="font-extrabold text-zinc-950 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600" /> Change Admin Password
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">New Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={changingPw}
          className="bg-[#C81E24] hover:bg-[#A5161B] text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
        >
          {changingPw ? 'Updating...' : 'Update Admin Password'}
        </button>
      </form>
    </div>
  );
}
