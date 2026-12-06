export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function buildWhatsAppUrl(phoneIntl: string, message: string): string {
  const cleanPhone = (phoneIntl || '923222178251').replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function formatDateTime(value: string): string {
  if (!value) return '';
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calcDiscountPercent(price: number, compareAt: number | null): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function getColorHex(colorName: string): string {
  const c = colorName.toLowerCase();
  if (c.includes('neon') || c.includes('lime')) return '#84CC16';
  if (c.includes('blue') || c.includes('royal') || c.includes('navy')) return '#1D4ED8';
  if (c.includes('red') || c.includes('crimson')) return '#DC2626';
  if (c.includes('pink') || c.includes('blush')) return '#F472B6';
  if (c.includes('tan') || c.includes('cognac') || c.includes('brown')) return '#9A5B25';
  if (c.includes('white')) return '#F8FAFC';
  if (c.includes('cream') || c.includes('beige') || c.includes('nude')) return '#E7D4C0';
  if (c.includes('charcoal') || c.includes('grey') || c.includes('gray')) return '#4B5563';
  if (c.includes('green') || c.includes('emerald')) return '#15803D';
  return '#111115';
}
