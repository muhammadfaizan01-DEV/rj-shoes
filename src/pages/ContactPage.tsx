import React, { useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { useToast } from '../contexts/ToastContext';
import { apiRequest } from '../lib/api';
import { buildWhatsAppUrl } from '../lib/format';

export function ContactPage() {
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Order / Size Inquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      showToast('Shukriya! Your message has been sent to RJ Shoes team.');
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-extrabold text-zinc-950">Contact RJ Shoes</h1>
        <p className="text-sm text-zinc-600 mt-2">
          Need help with sizing, bulk orders, or delivery in Karachi? Message us directly or reach out on WhatsApp anytime.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-4">
          <a
            href={buildWhatsAppUrl(settings.whatsapp_intl, 'Assalam-o-Alaikum RJ Shoes! Mujhe madad chahiye.')}
            target="_blank"
            rel="noreferrer"
            className="block bg-[#0F6F2E] text-white rounded-2xl p-5 shadow-md hover:bg-[#0B5724] transition-colors"
          >
            <div className="flex items-center gap-3">
              <MessageCircle className="w-8 h-8 text-amber-300 shrink-0" />
              <div>
                <p className="text-xs text-emerald-100 font-semibold">WhatsApp Order &amp; Support</p>
                <p className="text-xl font-extrabold text-amber-300">{settings.whatsapp_number}</p>
              </div>
            </div>
          </a>

          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-zinc-900">Phone</p>
                <p className="text-zinc-600">{settings.whatsapp_number}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-zinc-900">Store Location</p>
                <p className="text-zinc-600">{settings.store_address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-zinc-900">Support Hours</p>
                <p className="text-zinc-600">24/7 WhatsApp • Store 10 AM – 11 PM</p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-6 sm:p-8 space-y-4 shadow-xs"
        >
          <h2 className="text-xl font-extrabold text-zinc-950">Send a Message</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Your Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Message *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your question or order inquiry..."
              className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 bg-zinc-950 hover:bg-zinc-800 text-amber-300 font-bold px-6 py-3 rounded-xl text-sm cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
