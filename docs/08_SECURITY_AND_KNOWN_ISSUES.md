# 08 — Security and Known Issues

## Overview

The codebase has a thorough self-analysis documented in `SECURITY_ANALYSIS_AND_RECOMMENDATIONS.md` and `ANALYSIS_SUMMARY.md`. This doc summarizes all known vulnerabilities, their severity, and what (if anything) has been mitigated.

---

## Critical Issues

### 1. Client-Side Admin Authentication

**Severity:** CRITICAL
**Location:** `assets/js/app-init.js`, `assets/js/core.js`

The entire authentication system runs in the browser. The login check is:
```javascript
// Pseudocode of what happens
const inputHash = SHA256(enteredPassword);
const match = (inputHash === SUPER_ADMIN_PASS_HASH) || admins.some(a => a.hash === inputHash);
if (match) localStorage.setItem('mabief_admin_session', '1');
```

**Problems:**
- Anyone who opens browser DevTools can set `localStorage.setItem('mabief_admin_session', '1')` and bypass login entirely
- The password hash comparison happens in JavaScript that is fully visible to anyone who views source
- There is no server-side session validation — the backend (Supabase) does not know who is logged in

**Impact:** Full admin panel access bypass possible without knowing the password.

---

### 2. Hardcoded Super-Admin Credentials in Source Code

**Severity:** CRITICAL
**Location:** `assets/js/core.js` lines ~35–40

```javascript
const SUPER_ADMIN_USER = 'handler75';
const SUPER_ADMIN_PASS_HASH = h('BlackImp75');
```

The super-admin username and password are visible in the public JavaScript file. Anyone who reads the source code knows the default credentials.

**Impact:** If the super-admin password has never been changed, it is publicly known.

---

### 3. Supabase Anon Key Exposed in Frontend

**Severity:** MEDIUM (by Supabase design)
**Location:** `index.html` (inline script block)

```javascript
window.SUPABASE_URL = 'https://qlrqhkmwduidqomkmswi.supabase.co';
window.SUPABASE_ANON_KEY = 'eyJhbGc...'; // full JWT visible in source
```

This is normal and expected for Supabase — the anon key is designed to be public. Access is controlled by Supabase Row Level Security (RLS) policies.

**However:** The repo's own analysis (`ANALYSIS_SUMMARY.md`) notes that RLS may not be fully configured, meaning the anon key could allow direct reads and writes to all tables from outside the app.

**Impact:** Anyone with the anon key can call Supabase's REST API directly to create, update, or delete products, orders, testimonials, categories, and settings.

---

### 4. No Server-Side Protection on Supabase Endpoints

**Severity:** HIGH
**Location:** Supabase dashboard (not in source code)

Since all writes go directly from the browser to Supabase using the anon key, and there is no server-side middleware validating the request, any user can:
- Delete all products
- Wipe all orders
- Change store settings
- Insert fake testimonials
- Modify prices

This can only be fixed by enabling and properly configuring Supabase Row Level Security (RLS).

---

### 5. SHA256 Used for Password Hashing (Not bcrypt)

**Severity:** HIGH
**Location:** `assets/js/core.js` (`h()` function), `assets/js/app-init.js`

SHA256 is a fast hashing algorithm designed for data integrity, not password storage. It can be brute-forced orders of magnitude faster than bcrypt or Argon2.

The `SECURITY_ANALYSIS_AND_RECOMMENDATIONS.md` doc incorrectly calls this "SHA-1" — it is actually SHA256 (via CryptoJS) with a custom pure-JS SHA256 fallback. Either way, neither is appropriate for password storage.

**Impact:** If the `admins[]` array is ever extracted from Supabase, admin passwords can be cracked rapidly.

---

### 6. No Rate Limiting

**Severity:** MEDIUM
**Location:** Login modal (client-side only)

There is no limit on how many times someone can attempt to log in. An automated script can try millions of passwords per second since there is no server to enforce throttling.

---

### 7. No CSRF Protection

**Severity:** MEDIUM
**Location:** All admin form submissions

State-changing operations (product delete, settings save, etc.) have no anti-CSRF tokens. A malicious page visited by a logged-in admin could trigger these actions.

---

### 8. Missing HTTP Security Headers

**Severity:** MEDIUM
**Location:** Node.js server (`server/index.js`)

The Express server does not use `helmet` — meaning it does not set:
- `Content-Security-Policy`
- `X-Frame-Options` (clickjacking protection)
- `X-Content-Type-Options` (MIME sniffing)
- `Strict-Transport-Security` (HTTPS enforcement)

---

### 9. File Upload — No MIME Type Validation

**Severity:** LOW
**Location:** `server/index.js` — `POST /api/upload`

The upload endpoint accepts any file up to 50MB. It checks nothing about the file content — only the Cloudinary upload itself would reject non-image files.

---

### 10. No Audit Logging

**Severity:** LOW
**Impact:** No record of who deleted what or when. If products or orders disappear, there is no log trail.

---

## What Is Mitigated / Safe

| Item | Status |
|------|--------|
| SQL Injection (server) | Safe — parameterized queries used throughout |
| Sensitive data in git | Safe — `.env` is in `.gitignore` |
| Sensitive data in logs | Safe — no passwords or tokens logged |
| WhatsApp order data | Safe — orders contain no payment card info |
| Customer data stored | Minimal — only name, phone, address, city per order |
| XSS in admin tables | Safe — `ehtml()` function escapes all rendered data |
| Supabase anon key scope | Normal Supabase pattern; risk level depends on RLS config |

---

## Recommended Fixes (Priority Order)

### Immediate (Before Production)

1. **Enable Supabase RLS** on all tables
   - Allow anonymous reads on `products`, `categories`, `testimonials`, `delivery_fees`, `settings`, `socials`
   - Require service-role key for all writes (move writes to a backend proxy)

2. **Change the super-admin password**
   - Default password `BlackImp75` is in public source code
   - Must be changed before the site goes live

3. **Move admin auth to server-side**
   - Implement a `POST /api/login` endpoint that issues a signed JWT or httpOnly session cookie
   - Admin panel should validate token server-side on every sensitive request

### Short-Term (Week 1)

4. **Add bcrypt** for admin password hashing (replace SHA256)
5. **Add rate limiting** on login endpoint (`express-rate-limit`)
6. **Install `helmet`** in Express server (5 minutes, high impact)
7. **Add HTTPS enforcement** in production environment

### Medium-Term

8. **Input validation/sanitization** via `express-validator`
9. **CSRF tokens** on admin POST/PUT/DELETE endpoints
10. **File upload MIME type filtering** in multer config
11. **Audit log table** for admin actions

---

## Security Architecture Summary

```
Current state:
  Browser JS ──SHA256──→ localStorage   (auth bypass trivial)
  Browser JS ──anonKey──→ Supabase      (no write protection)

Recommended state:
  Browser ──password──→ POST /api/login  (server validates)
  Server  ──JWT──→ Browser (httpOnly cookie)
  Admin actions ──JWT──→ Server ──serviceKey──→ Supabase
```

---

## Environment Variables Required

The Node.js server reads these from `server/.env` (never committed to git):

```
DATABASE_URL=postgresql://...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLOUDINARY_UPLOAD_PRESET=...     # (alternative to API key/secret)
PORT=3000
FRONTEND_ORIGIN=https://your-site.netlify.app
```

For Supabase-only deployments (no server), no `.env` is needed — credentials are embedded in `index.html` (Supabase anon key pattern).
