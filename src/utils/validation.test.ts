import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidBangladeshPhone,
  isValidEmail,
  isValidFirestoreId,
  sanitizeSafeUrl,
  sanitizeText,
  validateAdvertisementInput,
  validateInquiryInput,
  validateSafeUploadFile,
} from './validation';
import { formatArea, formatBdtPrice, generateSlug } from './formatters';

test('Bangladesh phone validator accepts local and +880 formats and rejects junk', () => {
  assert.equal(isValidBangladeshPhone('01711223344'), true);
  assert.equal(isValidBangladeshPhone('+880 1711-223344'), true);
  assert.equal(isValidBangladeshPhone('12345'), false);
});

test('Email validator validates standard email shapes', () => {
  assert.equal(isValidEmail('client@taqwarealtor.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);
});

test('validateInquiryInput rejects empty fields and accepts valid input', () => {
  const bad = validateInquiryInput({ name: '', phone: '123', email: 'bad', message: 'hi' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.message);

  const ok = validateInquiryInput({
    name: 'Arif Rahman',
    phone: '+880 1711-223344',
    email: 'arif@example.com',
    message: 'Would like to schedule a viewing for this Friday.',
  });
  assert.equal(ok.valid, true);
});

test('validateAdvertisementInput enforces ownership, price, and description rules', () => {
  const invalid = validateAdvertisementInput({
    submitterName: 'A',
    submitterPhone: '000',
    submitterEmail: 'x',
    ownershipInfo: '',
    title: 'Hi',
    location: '',
    priceBdt: 0,
    description: 'Too short',
    packageId: '',
  });
  assert.equal(invalid.valid, false);
  assert.equal(Object.keys(invalid.errors).length, 9);

  const valid = validateAdvertisementInput({
    submitterName: 'Kamrul Hasan',
    submitterPhone: '01819112233',
    submitterEmail: 'kamrul@example.com',
    ownershipInfo: 'Registered Owner (Deed #4821)',
    title: 'Gulshan South Avenue Residence',
    location: 'Gulshan',
    priceBdt: 48_500_000,
    description: 'Corner 3,200 sq ft luxury apartment overlooking greenery with two dedicated parking bays.',
    packageId: 'pkg-featured',
  });
  assert.equal(valid.valid, true);
});

test('BDT formatter, area converter, and slug generator work accurately', () => {
  assert.equal(formatBdtPrice(48_500_000, 'Sale'), '৳ 4.85 Crore');
  assert.equal(formatBdtPrice(180_000, 'Rent'), '৳ 1,80,000 / mo');
  assert.equal(formatArea(2880, 'katha'), '4.00 Katha');
  assert.equal(generateSlug('Luxury Apartment — Gulshan 2!'), 'luxury-apartment-gulshan-2');
});

test('sanitizeSafeUrl permits https, http, and single-slash paths while blocking dangerous schemes', () => {
  assert.equal(
    sanitizeSafeUrl('https://cdn.example.com/photo.jpg'),
    'https://cdn.example.com/photo.jpg',
  );
  assert.equal(sanitizeSafeUrl('/uploads/asset_1.png'), '/uploads/asset_1.png');
  assert.equal(sanitizeSafeUrl('./assets/hero.jpg'), './assets/hero.jpg');
  assert.equal(sanitizeSafeUrl('assets/hero.jpg'), 'assets/hero.jpg');
  assert.equal(sanitizeSafeUrl('javascript:alert(1)', '/fallback.jpg'), '/fallback.jpg');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeUrl('//evil.example.com/payload.js'), '');
  assert.equal(sanitizeSafeUrl('https://example.com/"onerror=alert(1)'), '');
});

test('sanitizeText strips control/bidi characters and clamps length', () => {
  const dirty = '  Gulshan\u0000\u202E Penthouse  ';
  assert.equal(sanitizeText(dirty, 50), 'Gulshan Penthouse');
  assert.equal(sanitizeText('abcdef', 3), 'abc');
  assert.equal(sanitizeText(null, 10), '');
});

test('isValidFirestoreId and validateSafeUploadFile enforce strict boundaries', () => {
  assert.equal(isValidFirestoreId('prop_gulshan-12'), true);
  assert.equal(isValidFirestoreId('../../etc/passwd'), false);
  assert.equal(isValidFirestoreId(''), false);

  assert.equal(
    validateSafeUploadFile({ name: 'photo.jpg', type: 'image/jpeg', size: 1024 }, 'image').valid,
    true,
  );
  assert.equal(
    validateSafeUploadFile({ name: 'xss.svg', type: 'image/svg+xml', size: 512 }, 'image').valid,
    false,
  );
  assert.equal(
    validateSafeUploadFile({ name: 'big.png', type: 'image/png', size: 7 * 1024 * 1024 }, 'image').valid,
    false,
  );
  assert.equal(
    validateSafeUploadFile({ name: 'deed.pdf', type: 'application/pdf', size: 2048 }, 'doc').valid,
    true,
  );
});
