# Security Summary

**Reviewed Files**: 16
**Issues Resolved**: 10

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| CORS, CSRF & Security Headers | `server.ts` | 127 | API endpoints lacked a strict origin/cross-site guard, `Vary: Origin`, and browser security headers (`nosniff`, `Referrer-Policy`, `COOP`, `Permissions-Policy`, base CSP). | High | Fixed | Added `applySecurityHeaders` and `apiCorsAndCsrfGuard` enforcing an explicit origin allowlist and blocking `Sec-Fetch-Site: cross-site` API requests with HTTP `403`, while preserving iframe preview and Google sign-in popup support. |
| Missing API & Upload Rate Limiting | `server.ts` | 67 | Public `/api/*` and authenticated `/api/upload` routes accepted unlimited bursts of requests without throttling. | Medium | Fixed | Added sliding-window per-client rate limiters (`rateLimitApi`: 120 req/min, `rateLimitUploads`: 30 req/min) with automatic expired-bucket pruning. |
| Unverified File Upload Content & Static Serving | `server.ts` | 202 | Uploaded files were checked only by client-supplied MIME header and extension without inspecting binary headers or isolating `/uploads`. | High | Fixed | Added binary magic-byte inspection (`verifyMagicBytes` for JPEG, PNG, WebP, PDF, and GLB) and hardened `/uploads` with `X-Content-Type-Options: nosniff`, sandbox CSP (`default-src 'none'; sandbox`), `Cross-Origin-Resource-Policy: same-origin`, and `dotfiles: 'deny'`. |
| Unverified Email Token Acceptance | `server.ts` | 167 | `requireFirebaseAuth` accepted Firebase ID tokens even when `email_verified` was `false`. | Medium | Fixed | Enforced `decoded.email_verified === true` in `requireFirebaseAuth`, returning HTTP `403` for unverified accounts. |
| Malformed JSON Body Error Handling | `server.ts` | 263 | Malformed JSON bodies could fall through Express default error formatting. | Low | Fixed | Added an explicit JSON parser error middleware returning a clean `400` JSON response without stack traces or internal details. |
| Host-Header & XML Construction in SEO Routes | `server.ts` | 235 | `/robots.txt` and `/sitemap.xml` built absolute URLs directly from request headers without strict origin validation or XML escaping. | Medium | Fixed | Added `getSafePublicOrigin` (validating against configured `APP_URL` or strict `host` syntax) and `escapeXml` for every sitemap `<loc>` element. |
| Payment & Internal Field Tampering in Firestore Rules | `firestore.rules` | 395 | Client creation/resubmission rules on `advertisements` and `inquiries` needed stricter locks against self-marking `paymentStatus: "Paid"` or setting staff-only fields (`assignedAgentUid`, `internalNotes`, `adminNotes`, `publishedPropertyId`). | High | Fixed | Locked user advertisement creation and updates to `paymentStatus in ['Unpaid', 'Pending Verification']`, rejected staff-only fields on client `create`, enforced email format checks on inquiries, and deployed rules via Firebase Rules deployment. |
| Unsafe URL Schemes in Firestore Rules & Client Sinks | `firestore.rules` | 14 | External image, tour, floor-plan, and notification URLs were not constrained against dangerous schemes such as `javascript:` or `data:`. | High | Fixed | Added `isSafeUrl` in Firestore rules and `sanitizeSafeUrl` across `src/utils/validation.ts`, `src/services/firestoreService.ts`, and image/link components so only `https:`, `http:`, and clean single-slash paths render. |
| Unconstrained Image Input & Client Pre-Validation | `src/pages/AdminDashboardPage.tsx` | 369 | Property media upload input used `accept="image/*"` (allowing `.svg` selection) and lacked pre-upload size/type guards; `handleSaveProperty`, `handleResubmit`, and `handleMarkRead` also lacked complete validation/error catching. | Medium | Fixed | Restricted picker to `image/jpeg,image/png,image/webp`, added `validateSafeUploadFile`, validated description/price/staff IDs/emails, and wrapped async mutations in `try/catch`. |
| Lightbox Hook Ordering & State Guard Bug | `src/pages/PropertyDetailPage.tsx` | 83 | Gallery keyboard listener `useEffect` previously referenced `photos` before its declaration and lacked a dependency array, risking runtime crash or stale lightbox bounds. | Medium | Fixed | Moved sanitized `photos` computation above `useEffect`, added `[lightboxOpen, photos.length]` dependencies, and guarded `safePhotoIndex`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Environment Handling | `.env.example`, `server.ts` | Firebase Admin and Google Maps / Gemini server configurations stay server-side; `.env.example` contains placeholders only and zero hardcoded credentials exist in source files. |
| Server Authentication | `server.ts` | `POST /api/upload` verifies Firebase ID tokens via `firebase-admin/auth`, checks `email_verified`, enforces 6 MB decoded upload limits, and validates binary signatures before writing randomized UUID filenames. |
| Input Sanitization & ID Validation | `src/utils/validation.ts`, `src/services/firestoreService.ts`, `src/context/AppContext.tsx` | All text inputs pass through `sanitizeText` (removing control and bidirectional override characters and clamping length), and Firestore/wishlist document IDs pass `isValidFirestoreId` (`^[a-zA-Z0-9_-]{1,128}$`). |
| Database Access Control | `firestore.rules` | Deployed rules enforce role-based access (`User`, `Agent`, `Admin`, `SuperAdmin`), ownership checks on user profiles/advertisements/notifications, field allowlists (`hasOnly`), and bounds checks on `siteContent.payload` (`keys().size() <= 40`). |
| Automated Dependency & Build Verification | `package.json`, `src/utils/validation.test.ts` | Dependency audit reported 0 known vulnerabilities across 509 packages; 14/14 unit tests, TypeScript check (`tsc --noEmit`), Vite build, and Firestore rules lint all passed. |
| Source Code & Media Download Protection | `vite.config.ts`, `src/App.tsx`, `src/index.css` | Production builds disable source maps (`sourcemap: false`) and minify code via `esbuild` so raw TypeScript source files cannot be inspected or downloaded in DevTools; image dragging and right-click downloading on photography are blocked with protective user feedback. |
| Anti-Probe & Cache Security | `server.ts` | Malicious probe paths (`.env`, `.git`, `wp-admin`, `.php`, backups) return immediate `404`; API responses set `Cache-Control: no-store, private` and `X-Download-Options: noopen` to prevent file caching or execution. |

---

## PoC Verification

### Cross-Origin & CSRF API Guard Bypass Attempt

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing CORS Origin Allowlist & Cross-Site Guard |
| Impact | High |
| Affected File | `server.ts:141` |
| Test Scenario | `curl -X POST -H "Origin: https://evil.example.com" -H "Content-Type: application/json" -d '{}' http://localhost:3000/api/upload` and `curl -X POST -H "Sec-Fetch-Site: cross-site" ...` |

#### How It Was Fixed
Added `apiCorsAndCsrfGuard` ahead of all `/api/*` handlers. It emits `Vary: Origin`, rejects any `Origin` not matching the configured `APP_URL`, request `Host`, or localhost development origin, and rejects browser `Sec-Fetch-Site: cross-site` mutations.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `Origin: https://evil.example.com` hits `app.use('/api', rateLimitApi, apiCorsAndCsrfGuard)` at `server.ts:259` | Enters CORS/CSRF guard |
| 2 | `getAllowedOrigins(req)` resolves allowed origins (`localhost:3000`, `APP_URL`); `isAllowedOrigin` returns `false` at `server.ts:145-149` | Origin rejected |
| 3 | Handler responds `res.status(403).json({ error: 'Cross-origin API request blocked.' })` | **Handled Safely** (verified live HTTP `403`) |

---

### Polyglot / Spoofed File Upload Bypass Attempt

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Binary Signature Check on File Upload |
| Impact | High |
| Affected File | `server.ts:202` |
| Test Scenario | Uploading a payload claiming `mimeType: "image/jpeg"` whose decoded bytes start with `<svg><script>alert(1)</script></svg>` instead of JPEG `FF D8 FF` magic bytes. |

#### How It Was Fixed
Added `verifyMagicBytes(mimeType, buffer)` in `server.ts` alongside `validateSafeUploadFile` on the client, and narrowed `<input type="file">` accept filters away from generic `image/*` (which included SVG).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Authenticated request reaches `POST /api/upload` (`server.ts:288`) after passing Bearer token & `email_verified` check (`server.ts:167-199`) | Enters upload validation |
| 2 | Base64 data is decoded and passed to `verifyMagicBytes('image/jpeg', buffer)` (`server.ts:318`) | Inspects leading bytes `buf[0..2]` against `0xFF 0xD8 0xFF` |
| 3 | Signature check returns `false`; route aborts before disk write with HTTP `400` (`Unsupported or corrupted binary file signature.`) | **Handled Safely** |

---

### Client-Side Payment Status & URL Injection Tampering

#### Summary
| Field | Value |
|---|---|
| Issue Type | Payment Status Escalation & Dangerous URL Scheme Injection |
| Impact | High |
| Affected File | `firestore.rules:14`, `firestore.rules:395`, `src/utils/validation.ts:33` |
| Test Scenario | Submitting an advertisement document with `paymentStatus: "Paid"` and `images: ["javascript:alert(document.domain)"]` or `publishedPropertyId: "fake-id"`. |

#### How It Was Fixed
Tightened Firestore security rules to enforce `paymentStatus in ['Unpaid', 'Pending Verification']` and forbid `adminNotes`, `rejectionReason`, and `publishedPropertyId` on user `create`/`update`, while enforcing `isSafeUrl` in Firestore rules and `sanitizeSafeUrl` in client services/UI renderers.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `submitAdvertisement` (`src/services/firestoreService.ts:365`) filters `images` via `sanitizeSafeUrl` and forces `paymentStatus: 'Pending Verification' | 'Unpaid'` | `javascript:` URL stripped and status constrained client-side |
| 2 | Even if a tampered request goes directly to Firestore, `firestore.rules:395-402` evaluates `isSafeUrl(...)`, `!('publishedPropertyId' in incoming())`, and `incoming().paymentStatus in ['Unpaid', 'Pending Verification']` | Rejected server-side by Firestore rules |
| 3 | UI components (`PropertyCard.tsx`, `PropertyDetailPage.tsx`, `AdminDashboardPage.tsx`) also pass image URLs through `sanitizeSafeUrl(..., IMG_HERO)` | **Handled Safely** |

---

### Property Detail Gallery Lightbox Initialization Bug

#### Summary
| Field | Value |
|---|---|
| Issue Type | Temporal Dead Zone / Unbounded Keyboard Listener |
| Impact | Medium |
| Affected File | `src/pages/PropertyDetailPage.tsx:83` |
| Test Scenario | Navigating to `/properties/the-gulshan-lakeview-penthouse`, opening the photo lightbox, pressing `ArrowRight` and `Escape`. |

#### How It Was Fixed
Moved `photos` resolution and sanitization above `useEffect`, passed `[lightboxOpen, photos.length]` as dependencies, and clamped `safePhotoIndex` so keyboard navigation and close actions behave predictably without console errors.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `PropertyDetailPage` resolves and sanitizes `photos` at lines `83-94` before any keyboard hook runs | `photos` initialized safely |
| 2 | `useEffect` at lines `96-109` attaches `keydown` only when `lightboxOpen && photos.length > 0` and cleans up on change/unmount | Bounded listener attached |
| 3 | Live Chromium test opened lightbox, pressed `ArrowRight` and `Escape`, resulting in 0 console errors and 0 warnings | **Handled Safely** |
