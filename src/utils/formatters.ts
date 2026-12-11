/**
 * Formatting utilities tailored for Bangladesh real estate (BDT, Lakh/Crore, Asia/Dhaka, sqft/katha).
 */

export function formatBdtPrice(amount: number, listingType?: 'Sale' | 'Rent'): string {
  if (!Number.isFinite(amount) || amount < 0) return '৳ 0';
  const suffix = listingType === 'Rent' ? ' / mo' : '';

  if (amount >= 10_000_000) {
    const crore = amount / 10_000_000;
    return `৳ ${crore.toFixed(crore % 1 === 0 ? 0 : 2)} Crore${suffix}`;
  }
  if (amount >= 100_000 && listingType !== 'Rent') {
    const lakh = amount / 100_000;
    return `৳ ${lakh.toFixed(lakh % 1 === 0 ? 0 : 1)} Lakh${suffix}`;
  }
  return `৳ ${new Intl.NumberFormat('en-IN').format(Math.round(amount))}${suffix}`;
}

export function formatBdtExact(amount: number): string {
  if (!Number.isFinite(amount)) return '৳ 0';
  return `৳ ${new Intl.NumberFormat('en-IN').format(Math.round(amount))}`;
}

export function formatArea(sqft: number, unit: 'sqft' | 'katha' = 'sqft'): string {
  if (!Number.isFinite(sqft) || sqft <= 0) return '—';
  if (unit === 'katha') {
    const katha = sqft / 720;
    return `${katha.toFixed(2)} Katha`;
  }
  return `${new Intl.NumberFormat('en-US').format(Math.round(sqft))} sq ft`;
}

export function generateSlug(title: string): string {
  const cleaned = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `property-${Date.now()}`;
}

export function formatDhakaDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatBangladeshPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    return `+880 ${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  if (digits.startsWith('01') && digits.length === 11) {
    return `+880 ${digits.slice(1, 5)}-${digits.slice(5)}`;
  }
  return raw.trim();
}

export function buildWhatsAppHref(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('01') ? `88${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
