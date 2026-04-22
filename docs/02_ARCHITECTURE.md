# 02 — Architecture

## Big Picture

```
Browser
  |
  |── index.html ─────────────── Single HTML file
  |      |                       (contains both storefront + admin panel)
  |      |── assets/css/main.css
  |      |── assets/js/supabaseClient.js  (connect to Supabase)
  |      |── assets/js/core.js            (data layer)
  |      |── assets/js/storefront.js      (customer UI)
  |      |── assets/js/admin.js           (admin UI)
  |      |── assets/js/app-init.js        (boot, routing, events)
  |
  |── Supabase (cloud PostgreSQL)  ──── Primary database
  |      |── products
  |      |── categories
  |      |── testimonials
  |      |── orders + order_items
  |      |── settings
  |      |── delivery_fees
  |      |── socials
  |
  |── localStorage (browser)  ─────── Fallback when Supabase is down
  |      |── mabief_products
  |      |── mabief_cart
  |      |── mabief_wishlist
  |      |── mabief_orders
  |      |── mabief_testimonials
  |      |── mabief_settings
  |      |── mabief_events
  |      |── mabief_admin_session
  |
  |── server/ (optional Node.js backend)
         |── Express REST API  ──── Alternative to Supabase (PostgreSQL)
         |── Cloudinary upload endpoint
         |── SSE (Server-Sent Events) for real-time updates
```

---

## Data Flow

### On Page Load

1. `supabaseClient.js` waits for the Supabase SDK to load, then creates `window.supabase`
2. `app-init.js` calls `init()`:
   - Reads data from `localStorage` first (fast, instant render)
   - Then fires 7 parallel API calls to Supabase: categories, products, settings, fees, socials, testimonials, orders
   - When all return (or fail), re-renders the UI
3. If any Supabase call fails → **activates local fallback mode** (data stays in localStorage only)

### Dual-Mode System

The app has two data modes controlled by a global variable `dataMode`:

- **`'db'` mode**: All reads/writes go to Supabase (normal operation)
- **`'local'` mode**: All reads/writes use localStorage (emergency fallback)

The admin panel shows a red banner when in local mode: *"Emergency Mode: Database unavailable. Data is currently saved to LocalStorage only."*

---

## Routing

The app uses **URL hash-based routing** (no server-side routing):

| URL hash | What shows |
|----------|-----------|
| `#customer` (default) | Storefront |
| `#admin` | Admin panel (if logged in) or login modal |
| `#login` | Shows login modal |

The `route()` function in `app-init.js` reads `location.hash` and shows/hides the `#store` or `#admin` div accordingly.

---

## Authentication

Authentication is **client-side only** (a known security vulnerability):

1. Admin enters username + password in the login modal
2. Password is SHA256-hashed using `CryptoJS.SHA256()` (or the custom `sha256HexFallback()` if CryptoJS isn't loaded)
3. Hash is compared against stored hashes in `S.set.admins[]` array
4. There is also a hardcoded super-admin: `handler75` / `BlackImp75`
5. On success: `localStorage.setItem('mabief_admin_session', '1')` + timestamps the login time
6. Session expires after 2 hours (`SESSION_TIMEOUT = 2 * 60 * 60 * 1000`)

**Important**: There is NO server-side session validation. Any API endpoint (Supabase) can be hit directly without authentication.

---

## State Management

All application state lives in the global object `S` (defined in `core.js`):

```javascript
S = {
  p: [],      // products array
  c: [],      // cart items array
  w: [],      // wishlist (array of product IDs)
  o: [],      // orders array
  t: [],      // testimonials array
  cats: [],   // categories array
  e: [],      // events log array
  set: {},    // settings object
  cat: 'All', // current active category filter
  qp: null,   // currently open quick-view product
  qq: 1,      // quick-view quantity
  qi: 0,      // quick-view image index
  ti: 0,      // current testimonial slide index
  cf: null    // confirmation dialog callback
}
```

Every render function reads from `S` and every action updates `S` then calls `save()` to persist to localStorage.

---

## The Server Folder (Optional)

The `server/` folder contains a standalone Node.js + Express REST API.
This was the **original backend** before the app switched to using Supabase directly from the frontend.

It connects to PostgreSQL (via `DATABASE_URL` env var) and exposes the same endpoints that Supabase now handles natively.

Currently the frontend JavaScript (`core.js`) does NOT use the server API — it calls Supabase directly. The server is available as an alternative deployment if needed.

The server also handles:
- Cloudinary image uploads (POST `/api/upload`)
- Server-Sent Events for real-time updates (GET `/api/stream`)

---

## CSS Architecture

There is one main CSS file: `assets/css/main.css` (large, ~34k tokens).
It uses **CSS custom properties** (variables):

```css
:root {
  --g: #c9a84c;   /* gold — primary brand color */
  --c: #f5f0e8;   /* cream — main text color */
  --b: #0a0a0a;   /* near-black — background */
}
```

The design is a dark luxury theme (black background, gold accents).

---

## Image Strategy

Images are stored in multiple places:
1. **Root folder** (root-level .jpg/.jpeg/.png) — original product photos
2. **`Pcs/` folder** — renamed/processed product images used by the code
3. **Cloudinary** — uploaded images for new products added via admin panel

The `IMG` object in `core.js` maps product names to their local image paths.
If a product has no image (or uses a bad placeholder), a fallback SVG is used (`PH` variable — a man-in-suit silhouette drawing).
