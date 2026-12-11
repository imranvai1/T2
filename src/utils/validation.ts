export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BD_PHONE_REGEX = /^(\+?88)?01[3-9]\d{8}$/;
const FIRESTORE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
// eslint-disable-next-line no-control-regex
const UNSAFE_CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;

export const MAX_UPLOAD_SIZE_BYTES = 6 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
export const ALLOWED_DOC_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(UNSAFE_CONTROL_CHARS_REGEX, '')
    .trim()
    .slice(0, Math.max(0, maxLen));
}

export function sanitizeSafeUrl(rawUrl: unknown, fallback = ''): string {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.replace(UNSAFE_CONTROL_CHARS_REGEX, '').trim();
  if (!trimmed || trimmed.length > 500) return fallback;
  if (/[\s<>"'\\]/.test(trimmed)) return fallback;

  // Allow safe root-relative or relative paths like /uploads/photo.jpg, ./assets/..., assets/..., or src/... (never //evil.com)
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('src/') ||
    trimmed.startsWith('assets/')
  ) {
    if (trimmed.startsWith('//')) return fallback;

    // In a browser running on GitHub Pages (e.g. imranvai1.github.io/T2/), prefix the repo base (e.g. /T2/)
    // so images resolve under the repo path instead of the root domain
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
      const match = window.location.pathname.match(/^(\/[^/]+)/);
      if (match) {
        const repoBase = match[1];
        if (trimmed.startsWith(`${repoBase}/`)) {
          return trimmed;
        }
        const cleanPath = trimmed.replace(/^\.?\/+/, '');
        return `${repoBase}/${cleanPath}`;
      }
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function isValidFirestoreId(id: unknown): boolean {
  return typeof id === 'string' && FIRESTORE_ID_REGEX.test(id);
}

export function validateSafeUploadFile(
  file: { name: string; type: string; size: number },
  kind: 'image' | 'doc',
): { valid: boolean; error?: string } {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return { valid: false, error: 'File must be 6 MB or smaller.' };
  }
  const mime = (file.type || '').toLowerCase().trim();
  const allowedSet = kind === 'image' ? ALLOWED_IMAGE_MIME_TYPES : ALLOWED_DOC_MIME_TYPES;
  if (!allowedSet.has(mime)) {
    return {
      valid: false,
      error:
        kind === 'image'
          ? 'Only JPG, PNG, and WebP images are permitted.'
          : 'Only PDF, JPG, PNG, and WebP files are permitted.',
    };
  }
  return { valid: true };
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidBangladeshPhone(phone: string): boolean {
  const stripped = phone.replace(/[\s\-()]/g, '');
  return BD_PHONE_REGEX.test(stripped) || /^\+\d{8,15}$/.test(stripped);
}

export function validateInquiryInput(input: {
  name: string;
  phone: string;
  email: string;
  message: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const cleanName = sanitizeText(input.name, 120);
  const cleanMsg = sanitizeText(input.message, 2000);
  if (!cleanName || cleanName.length < 2) {
    errors.name = 'Please enter your full name.';
  }
  if (!isValidBangladeshPhone(input.phone)) {
    errors.phone = 'Enter a valid Bangladesh phone number (e.g. +880 1711-000000).';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!cleanMsg || cleanMsg.length < 5) {
    errors.message = 'Please provide a brief inquiry message (at least 5 characters).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateAdvertisementInput(input: {
  submitterName: string;
  submitterPhone: string;
  submitterEmail: string;
  ownershipInfo: string;
  title: string;
  location: string;
  priceBdt: number;
  description: string;
  packageId: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (sanitizeText(input.submitterName, 120).length < 2) {
    errors.submitterName = 'Submitter full name is required.';
  }
  if (!isValidBangladeshPhone(input.submitterPhone)) {
    errors.submitterPhone = 'Valid phone number is required.';
  }
  if (!isValidEmail(input.submitterEmail)) {
    errors.submitterEmail = 'Valid email address is required.';
  }
  if (sanitizeText(input.ownershipInfo, 300).length < 3) {
    errors.ownershipInfo = 'Specify ownership or authorization status.';
  }
  if (sanitizeText(input.title, 180).length < 4) {
    errors.title = 'Property title must be at least 4 characters.';
  }
  if (!sanitizeText(input.location, 80)) {
    errors.location = 'Select a Dhaka location.';
  }
  if (!Number.isFinite(input.priceBdt) || input.priceBdt <= 0) {
    errors.priceBdt = 'Enter a valid price in BDT.';
  }
  if (sanitizeText(input.description, 5000).length < 15) {
    errors.description = 'Provide a detailed property description (min 15 characters).';
  }
  if (!sanitizeText(input.packageId, 80)) {
    errors.packageId = 'Select an advertising package.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
