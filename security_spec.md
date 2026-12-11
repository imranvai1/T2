# Taqwa Realtor Ltd. — Security Specification

## 1. Data Invariants
1. **Strict RBAC**: Only verified Super Admin (`imransft.ml@gmail.com` with `email_verified == true` or trusted `/staff/{uid}` document with `role == 'Super Admin'` and `active == true`) can create/modify `/staff` roles or view `/auditLogs`.
2. **Moderation Isolation**: External advertisement submissions in `/advertisements/{adId}` MUST be created with `status == 'Pending'` and `submitterUid == request.auth.uid`, never auto-published into `/properties`.
3. **Public Listing Visibility**: Unauthenticated users and customers can only read `/properties` documents whose `status` is `'Available'`, `'Sold'`, or `'Rented'`. Draft, Rejected, Archived, or Pending Approval listings are restricted to Staff or the listing owner.
4. **PII Isolation**: `/users/{userId}` (containing `email`, `phone`, `wishlist`) is readable and writable only by the owner (`request.auth.uid == userId`) or Admin/Property Manager. `/inquiries/{inquiryId}` is readable only by the submitter (if signed in), assigned Agent, Property Manager, or Super Admin.
5. **Immutable Audit Trail**: `/auditLogs/{logId}` supports `create` by verified staff (`actorUid == request.auth.uid`) and `read` by Super Admin, with `update` and `delete` unconditionally denied.
6. **Temporal & ID Integrity**: Document path variables are validated with `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, `<= 128` chars), and every string and array field enforces explicit `.size()` boundaries.
7. **Safe URL & Payload Constraints**: Media/link URLs across `/users`, `/properties`, `/advertisements`, and `/notifications` enforce `isSafeUrl()` (`https://`, `http://`, or root-relative `/...`), blocking script/data URI injection. Inquiry creation forbids client-supplied `assignedAgentUid`/`internalNotes`, and advertisement submissions/edits forbid client-forged `Paid` status or moderator fields.
8. **Transport, CORS & Upload Hardening**: `/api/*` enforces strict allowlist CORS (`Vary: Origin`) and rejects unauthorized cross-origin mutations, `POST /api/upload` checks verified Firebase ID tokens plus binary magic bytes for JPG/PNG/WebP/PDF/GLB, and `/uploads` serves assets under `default-src 'none'; sandbox` with `nosniff`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Role Escalation on Registration**: User creates `/users/attacker` with `role: "Super Admin"`.
2. **Role Mutation on Profile Update**: Signed-in Customer updates `/users/{uid}` trying to change `role` from `"Customer"` to `"Super Admin"`.
3. **Shadow Field Injection on Advertisement**: User creates `/advertisements/ad1` including extra ghost field `isVerified: true` or `autoPublish: true`.
4. **Auto-Approved Advertisement Bypass**: User creates `/advertisements/ad2` with `status: "Approved"` instead of `"Pending"`.
5. **Identity Spoofing on Advertisement**: User A creates `/advertisements/ad3` with `submitterUid: "userB"`.
6. **Email Spoofing Without Verification**: Request has `request.auth.token.email == "imransft.ml@gmail.com"` with `email_verified == false`.
7. **PII Scraping on Users Collection**: Signed-in User A calls `get` or `list` on `/users/userB`.
8. **Blanket List Scraping on Inquiries**: Unauthenticated or ordinary Customer calls `list` on `/inquiries` without `submitterUid == request.auth.uid`.
9. **Unauthorized Property Publish**: Customer attempts to `create` a document in `/properties/fake1`.
10. **Audit Log Tampering**: Staff or Admin attempts to `update` or `delete` a document in `/auditLogs/{logId}`.
11. **Resource Poisoning via Oversized ID or String**: User sends a 2,000-char string in `title` or an invalid document ID `../../etc`.
12. **Terminal State Bypass on Advertisement**: User attempts to update an already `"Approved"` or `"Rejected"` advertisement to `"Pending"`.
13. **Payment/Moderation Spoofing & URI Injection**: Submitter creates or edits `/advertisements/{id}` with `paymentStatus: "Paid"`, `adminNotes`, or `images: ["javascript:alert(1)"]`.
14. **Inquiry Assignment Injection**: Public inquiry submission includes `assignedAgentUid` or `internalNotes`.
