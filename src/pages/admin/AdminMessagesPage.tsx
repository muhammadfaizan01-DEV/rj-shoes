import { useCallback, useEffect, useState } from 'react';
import { Check, Mail, MessageCircle, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { buildWhatsAppUrl, formatDateTime } from '../../lib/format';
import { useToast } from '../../contexts/ToastContext';
import type { ContactMessage } from '../../types';

export function AdminMessagesPage() {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);

  const loadMessages = useCallback(async () => {
    try {
      const res = await apiRequest<{ messages: ContactMessage[] }>('/api/admin/messages');
      setMessages(res.messages);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const markRead = async (id: number, is_read: boolean) => {
    await apiRequest(`/api/admin/messages/${id}/read`, {
      method: 'PUT',
      body: JSON.stringify({ is_read }),
    });
    void loadMessages();
  };

  const deleteMsg = async (id: number) => {
    await apiRequest(`/api/admin/messages/${id}`, { method: 'DELETE' });
    showToast('Message deleted');
    void loadMessages();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-zinc-950">Customer Messages</h2>
        <p className="text-xs text-zinc-500">Inquiries submitted via the Contact Us page</p>
      </div>

      {messages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center">
          <Mail className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
          <p className="text-sm text-zinc-500">No customer messages yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`bg-white rounded-2xl border p-5 space-y-2 ${
                m.is_read ? 'border-zinc-200' : 'border-amber-400 bg-amber-50/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-extrabold text-zinc-950">{m.name}</span>
                  {m.phone && <span className="text-xs text-zinc-500 ml-2">({m.phone})</span>}
                  {m.email && <span className="text-xs text-zinc-500 ml-2">• {m.email}</span>}
                </div>
                <span className="text-xs text-zinc-400">{formatDateTime(m.created_at)}</span>
              </div>
              <p className="text-xs font-bold text-amber-800">{m.subject}</p>
              <p className="text-sm text-zinc-700">{m.message}</p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {!m.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(m.id, true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-950 text-amber-300 text-xs font-bold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark Read
                  </button>
                )}
                {m.phone && (
                  <a
                    href={buildWhatsAppUrl(
                      m.phone.startsWith('0') ? `92${m.phone.slice(1)}` : m.phone,
                      `Assalam-o-Alaikum ${m.name}! RJ Shoes se rabta karne ka shukriya.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F6F2E] text-white text-xs font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Reply on WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => deleteMsg(m.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
