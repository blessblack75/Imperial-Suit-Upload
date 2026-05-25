# 03 — File Structure (Every File Explained)

This lists every file in the repository and what it does.

---

## Root-level files

### `index.html`
The **entire application** lives in this single HTML file. It is 210 lines of highly dense HTML.

Sections inside it:
- `<head>`: SEO meta tags (Open Graph, Twitter Card, Schema.org JSON-LD), Google Fonts, Leaflet.js CSS/JS, Anime.js, CryptoJS, Supabase SDK, Sortable.js
- `#loader`: Intro animation splash screen (shows "MABIEF / IMPERIAL SUITS")
- `#store`: The customer-facing storefront (nav, hero, products, featured, about, testimonials, WhatsApp CTA, FAQ, footer, store map)
- `#admin`: The full admin panel (sidebar + 6 panels: Dashboard, Products, Categories, Orders, Testimonials, Settings)
- Multiple modals: Quick View (`#qm`), Order capture (`#order`), Fitting booking (`#fitm`), Admin login (`#alog`), Confirm dialog (`#cf`), Map picker (`#mapPickerModal`)
- Cart drawer (`#cart`), Wishlist drawer (`#wish`)
- Toast notifications (`#toast`)
- Script tags loading all JS modules from `assets/js/`

### `main.css`
Duplicate of `assets/css/main.css`. Should not be used — `assets/css/main.css` is the canonical version loaded by `index.html`.

### `app.js`, `admin.js`, `core.js`, `app-init.js`, `storefront.js`
Duplicates of the corresponding files in `assets/js/`. These are **stale copies** — the canonical versions are in `assets/js/`. `index.html` loads from `assets/js/`.

### `robots.txt`
Allows all robots to crawl all pages. Points to the sitemap.
```
User-agent: *
Allow: /
Sitemap: https://mabief-imperial-suit.netlify.app/sitemap.xml
```

### `sitemap.xml`
XML sitemap for search engines. Contains the main URL of the site.

### `.gitignore`
Ignores: `node_modules/`, `.vscode/`, `.env`, `*.log`

---

## `assets/css/`

### `assets/css/main.css`
The **only stylesheet** for the entire application (~1500+ lines of CSS).

Key sections:
- CSS variables (gold, cream, black color scheme)
- Reset and base styles
- Navigation bar styles (`.nav`, `.navr`)
- Hero section with animated particles (`.hero`, `.particles`)
- Marquee banner (`.mar`)
- Product grid (`.g`, `.card`) — responsive, 2-4 columns
- Category filter buttons (`.cats`, `.cp`)
- Featured product grid (`.feat-card`, `.feat-lg`, `.feat-hero`)
- Cart and wishlist drawers (`.dr`)
- Modals (`.modal`, `.mc`)
- Admin panel layout (`.side`, `.amain-wrap`, `.ap`)
- Admin tables (`.tbl`)
- Toast notifications (`.ts`)
- Sale countdown timer styles (`.urgency-timer`, `.red-alert`)
- Price display styles (`.pr-old`, `.pr-new`, `.pr-gold`, `.sold-out-text`)
- Store locator map (`.loc-card`, `.loc-map-frame`)
- Responsive breakpoints (mobile-first)

---

## `assets/js/`

### `assets/js/supabaseClient.js` (29 lines)
A tiny IIFE (Immediately Invoked Function Expression) that:
1. Waits up to 5 seconds for the Supabase SDK to load (using `requestAnimationFrame`)
2. Reads `window.SUPABASE_URL` and `window.SUPABASE_ANON_KEY` (set inline in `index.html`)
3. Calls `supabase.createClient(url, key)` and assigns the result to `window.supabase`
4. Logs "SUPABASE CONNECTED" on success

The Supabase credentials are:
- URL: `https://qlrqhkmwduidqomkmswi.supabase.co`
- Anon key: `eyJhbGci...` (JWT, exposed publicly in the HTML — this is by design for Supabase's row-level security model)

---

### `assets/js/core.js` (~1735 lines)
The **data layer** — the most important file in the project.

Key responsibilities:

**1. Constants and Configuration**
- `K` — localStorage key names for each data type
- `CATEGORY_BLACKLIST` — categories to exclude (`blaz`, `blaz accessories`)
- `SYSTEM_CAT` — virtual categories: "All" and "New Arrivals"
- `DEFAULT_CATEGORY_META` — 7 default categories with Font Awesome icons
- `SZ` — standard size array: `['XS','S','M','L','XL','XXL','XXXL']`
- `DELIVERY_MATRIX` — 5 cities with XAF delivery fees
- `DEFAULT_SOCIALS` — Facebook and Instagram defaults
- `PH` — SVG placeholder image (inline data URI of a suit silhouette)
- `IMG` — maps each product name to its local image file path
- `PRODUCT_CATALOG` — the full default product list (23 products) with prices, badges, sizes, descriptions
- `PRODUCT_SORT_PRIORITIES` — hardcoded display order for all products
- `HERO_FEATURE_PRODUCT_NAME` — `'The Specter: Executive Power'` — pinned as the featured hero product

**2. Authentication Constants**
- `SUPER_ADMIN_USER = 'handler75'`
- `SUPER_ADMIN_PASS_HASH = h('BlackImp75')` — SHA256 of the super admin password
- `ENCRYPT_KEY = 'mabief_imperial_suits_2026'` — AES encryption key
- `SESSION_TIMEOUT = 2 * 60 * 60 * 1000` — 2-hour session

**3. The Global State Object `S`**
All application data lives here (products, cart, wishlist, orders, testimonials, settings, categories).

**4. Utility Functions**
- `g(id)` — shorthand for `document.getElementById(id)`
- `j(key, val)` — shorthand for `localStorage.setItem(key, JSON.stringify(val))`
- `r(key, fallback)` — shorthand for `JSON.parse(localStorage.getItem(key))`
- `id(prefix)` — generates a unique ID string
- `fx(amount)` — formats a number as `XAF 1,000,000`
- `h(str)` — hashes a string with SHA256 (uses CryptoJS or the custom fallback)
- `ep(str)` / `dp(str)` — AES encrypt / decrypt
- `st(rating)` — returns star rating HTML (1-5 stars)
- `normalizeDiscountPercent(val)` — clamps discount to 0-95%
- `normalizeSaleEndsAt(val)` — normalizes any date string to ISO format
- `saleCountdownParts(saleEndsAt, startAt)` — computes days/hours/minutes/seconds remaining; triggers `redAlert` when ≤20% time left
- `discountedPrice(price, pct)` — computes final price after discount
- `productPricing(product)` — returns a full pricing object: originalPrice, finalPrice, hasDiscount, expired, countdown, isSoldOut
- `sortProductsByOrder(list)` — sorts by `sortOrder` descending
- `filterBlacklistedProducts(list)` — removes products in blacklisted categories
- `normalizeHeroProduct(row)` — ensures the hero product always has correct name and flags

**5. localStorage Functions**
- `seed()` — populates localStorage with default data if keys don't exist yet
- `read()` — reads all keys from localStorage into `S`, applies normalization
- `save()` — writes all of `S` back to localStorage

**6. Supabase API Functions**
Every data type has fetch, create, update, delete functions that call Supabase:
- `syncProductsFromApi()` — fetches all products
- `fetchCategoriesFromApi()` — fetches categories
- `fetchSettingsFromApi()` — fetches store settings
- `fetchFeesFromApi()` — fetches delivery fees
- `fetchSocialsFromApi()` — fetches social media links
- `fetchTestimonialsFromApi()` — fetches testimonials
- `fetchOrdersFromApi()` — fetches orders (admin only)
- `createProductApi()`, `updateProductApi()`, `deleteProductApi()`, `reorderProductsApi()`
- `createCategoryApi()`, `updateCategoryApi()`, `deleteCategoryApi()`
- `createTestimonialApi()`, `updateTestimonialApi()`, `deleteTestimonialApi()`
- `createSocialApi()`, `updateSocialApi()`, `deleteSocialApi()`
- `updateSettingsApi()`, `updateFeesApi()`
- `placeOrder(order)` — creates an order in Supabase (with fallback to localStorage)

**7. Local CRUD Functions**
Each data type also has local versions (prefixed with `local`) for when the DB is offline:
- `localCreateProduct()`, `localUpdateProduct()`, `localDeleteProduct()`
- `localCreateCategory()`, `localUpdateCategory()`, `localDeleteCategory()`
- `localCreateTestimonial()`, etc.

**8. Events Tracking**
- `te(name, meta)` — tracks an event (e.g. "cart_add", "admin_login_success", "quick_view")
- Events are stored in `S.e` (max 400 entries) and visible in the admin dashboard

---

### `assets/js/storefront.js` (~1326 lines)
The **customer-facing UI layer**.

Key functions:

**Product Rendering**
- `filteredProducts()` — filters products by active status, category, search query, `hideStorefront` flag
- `renderCategories()` — builds the category filter buttons with product counts
- `renderProducts()` — builds the product grid as `<article class="card">` elements with badges, discount tags, countdown timers, wishlist button, quick-view button
- `renderFeatured()` — builds the "Signature Collection" 2-column featured grid; always pins the hero product (The Specter) in the large slot; auto-rotates secondary slots every 10 seconds

**Pricing Display**
- `priceMarkup(product)` — generates the price HTML based on state:
  - No discount: gold price
  - Active discount: strikethrough original + gold new price
  - Expired discount: white price (no strikethrough)
  - Sold out: gold price + "SOLD OUT" label
- `discountBadgeMarkup(product)` — shows `-X%` badge; turns red when in red-alert phase
- `saleTimerMarkup(product)` — shows `DD:HH:MM:SS` countdown timer

**Sale Countdown System**
- `updateSaleCountdowns()` — updates all timer elements live; triggers re-render when any timer expires
- `ensureSaleCountdownTimer()` — starts/stops the 1-second interval timer

**Cart**
- `ac(id, qty, size)` — add to cart
- `rc(id)` — remove from cart (all qty)
- `tc(id)` — toggle cart (add if not in cart, remove if in cart)
- `aq(key, delta)` — adjust quantity (+1 or -1)
- `rci(key)` — remove specific cart item
- `renderCart()` — renders cart drawer contents + totals
- `syncCartDiscounts()` — refreshes prices in cart when sale timers expire

**Wishlist**
- `tw(id)` / `aw(id)` / `rw(id)` — toggle/add/remove wishlist
- `renderWishlist()` — renders wishlist drawer

**Quick View Modal**
- `oq(id)` — opens the quick view modal for a product: loads images, sizes, price, description, star rating

**Order Flow**
- `oo()` — starts the 3-step order flow
- `gos(n)` — navigate to order step 1, 2, or 3
- `ror()` — renders the order review (step 2) with item thumbnails and totals
- `bwm()` — builds the WhatsApp message string (emoji-formatted order summary)
- `cwa()` — confirms order on WhatsApp: saves order to Supabase, opens WhatsApp, clears cart
- `tryShareReceiptImage(order, text)` — uses Web Share API to share a receipt PNG; falls back to WhatsApp URL

**Receipt Generation**
- `buildReceiptShareNode(order)` — builds an off-screen HTML node for html2canvas
- `buildOrderReceiptHtml(order)` — generates a full standalone HTML page for the order receipt with download buttons (PDF, PNG, HTML)
- `previewLastOrderSummary()` — opens the receipt in a new browser tab

**Other Storefront Features**
- `renderTestimonials()` — builds testimonial slider cards
- `renderSocialLinks()` — builds footer social links from `S.set.socials`
- `renderStoreLocationMap()` — creates Leaflet.js maps for each store location
- `deliveryFeeFor(city, method)` — returns delivery fee; 0 for "collect at shop"
- `totals(opts)` — computes subtotal, delivery, total

---

### `assets/js/admin.js` (~1700+ lines)
The **admin panel UI layer**.

Drag-and-drop support using SortableJS:
- Products, Categories, Testimonials, Social links — all support drag reordering
- A "sort mode" bar appears at the top when sorting is active (mobile-friendly)

Key admin panels:

**Dashboard (ad1)**
- `rot()` — renders recent events table, order stats, financial totals

**Products (ad2)**
- `sp(e)` — save product form (create or update) — handles image uploads to Cloudinary via server, or direct URLs
- `rpt()` — render products table with filter/search
- `ep(id)` — edit product (loads into form)
- `dp(id)` — delete product (with confirmation)
- `saveProductOrder()` — saves drag-reordered product sort order

**Categories (ad6)**
- `saveCategory(e)` — create/update category
- `loadCategoryForEdit(id)` — populates form for editing
- `deleteCategory(id)` — deletes category (blocked if products use it)
- `openCategoryIconPicker()` / `closeCategoryIconPicker()` — Font Awesome icon picker UI

**Orders (ad3)**
- `rot()` — renders orders table (same function as dashboard)

**Testimonials (ad4)**
- `stf(e)` — save testimonial form
- `edt(id)` — edit testimonial
- `dlt(id)` — delete testimonial

**Settings (ad5)**
- `ssf(e)` — save settings (store name, WhatsApp number)
- `addCityFee()` — adds a new city + fee
- `saveStoreLocationFromForm()` — saves a store location
- Store location form includes a map picker (click to set lat/lng)
- Social media manager (add/edit/delete social links)
- Admin user management — add new admins with password (hashed before saving)

**Admin users**
- `aa()` — add admin: hashes the new admin's password with SHA256, stores in `S.set.admins`

---

### `assets/js/app-init.js` (~1010 lines)
The **application bootstrap** — glues everything together.

Key functions:

**`init()`** — the main entry point called on page load:
1. Reads local data
2. Renders city options
3. Calls `ra()` (remote async — fetches all data from Supabase)
4. Runs all UI initializations: `title()`, `parts()`, `obs()`, `ui()`, `bindCriticalControls()`, `mag()`, `route()`
5. Has a comprehensive error catch block that still renders the UI from localStorage if Supabase fails

**`ra()`** — remote async data fetch:
- Waits for Supabase connection
- Fires 7 parallel `Promise.allSettled()` fetches
- Re-renders the full UI after all settle

**`rs()`** — re-render storefront:
- Calls `renderCategories()`, `renderProducts()`, `renderFeatured()`, `renderTestimonials()`, `renderCart()`, `renderWishlist()`, `renderSocialLinks()`, `renderStoreLocationMap()`

**`route()`** — hash-based routing:
- Shows `#store` or `#admin` based on `location.hash` and session state

**`ui()`** — binds all UI event listeners (buttons, inputs, scroll, keyboard)

**`bindCriticalControls()`** — a safety net that re-binds critical buttons (cart, wishlist, login) in case they lost their handlers

**`loadA()`** — handles the intro splash animation (shows once, then hides)

**`title()`** — splits the hero headline into individual `<span>` characters for the character-by-character Anime.js animation

**`parts()`** — generates 20 floating particle `<span>` elements in the hero section

**`obs()`** — IntersectionObserver that adds `in` class to sections as they scroll into view (triggers CSS reveal animations)

**`mag()`** — magnetic button effect: buttons with class `.mag` slightly follow the mouse cursor

**`tone()`** — plays a subtle sine wave "add to cart" sound (disabled by default, toggle with `M` key)

**`checkSessionTimeout()`** / **`scheduleSessionAutoLock()`** — enforces the 2-hour admin session expiry

---

## `Pcs/` folder

Product and logo images used by the storefront.

| File | Purpose |
|------|---------|
| `Black Logo.jpeg` | Brand logo (black version) |
| `White Logo.jpeg` | Brand logo (white version, used in nav) |
| `Black_Logo-removebg-preview.png` | Logo with transparent background |
| `Flyer.jpeg` | Promotional flyer (used in OG meta image) |
| `Copilot_.png`, `Copilot_20260225_025111.png` | AI-generated images |
| `maniquin-harvey-specter.png` | The hero product image ("The Specter" suit on mannequin) |
| `empress-signature-women-suit.jpg` | Women's suit product |
| `ivory-regent-shirt.jpg` | Shirt product |
| `royal-silk-tie-obsidian.jpg` | Tie product |
| `cameroon-classic-brogues.jpg` | Shoes product |
| `imperial-crest-cufflinks.jpg` | Cufflinks product |
| `executive-leather-belt.jpg` | Belt product |
| `midnight-sovereign-tuxedo.jpg` | Tuxedo product |
| `silver-package.jpg` | Silver package |
| `gold-package.jpg` | Gold package |
| `diamond-package.jpg` | Diamond package |

---

## Root-level product images

These are the original product photos used by product name:

| File | Product |
|------|---------|
| `Belt.jpg` | Executive Classic Belt |
| `Classic Wedding Suit.jpeg` | Classic Wedding Suit |
| `Complete Suit.jpeg` | Complete Suit Set |
| `Cufflinks.jpeg` | Classic Cufflinks |
| `Full Suit package.jpeg` | Full Suit Package |
| `Gift shirts.jpeg` | Gift Shirt Collection |
| `Mark James Shoe.jpg` | Mark James Leather Shoe |
| `Shirt, tie and Cufflinks.jpeg` | Shirt Tie and Cufflinks Set |
| `Tie.jpeg` | Heritage Silk Tie |
| `Tuxedo.jpeg` | Royal Black Tuxedo |
| `White Shirts.jpeg` | White Imperial Shirt |
| `Women Suit.png` | Women Signature Suit |
| `midnight-sovereign-tuxedo.jpeg` | Midnight Sovereign Tuxedo |
| `cufflinks.jpg` | (duplicate) |
| `executive-leather-belt.jpg` | (duplicate) |
| `X.jpg`, `XX.jpg`, `XXX.jpg`, etc. | Unnamed/numbered product photos |
| `Flyer.jpeg` | Promotional flyer |
| `Maniquin Harvey Specter.png` | Harvey Specter mannequin (space version) |
| `Copilot_*.png` | AI-generated brand images |

---

## `server/` folder

### `server/index.js` (~1067 lines)
The full **Node.js + Express REST API**.

Sets up all these endpoints:
- `GET /api/health` — DB connectivity check
- `GET /api/products` — list all products (excludes blacklisted categories)
- `GET /api/products/:id` — single product
- `POST /api/products` — create product
- `PUT /api/products/:id` — update product
- `PUT /api/products/reorder` — batch update sort orders (in a transaction)
- `DELETE /api/products/:id` — delete product
- `GET /api/categories` — list categories
- `POST /api/categories` — create category
- `PUT /api/categories/:id` — update category
- `DELETE /api/categories/:id` — delete category (blocked if products use it)
- `GET /api/settings` — store settings
- `PUT /api/settings` — update settings
- `GET /api/fees` — delivery fees
- `PUT /api/fees` — update delivery fees
- `GET /api/socials` — social links
- `POST /api/socials` — add social
- `PUT /api/socials/:id` — update social
- `DELETE /api/socials/:id` — delete social
- `GET /api/testimonials` — list testimonials
- `POST /api/testimonials` — create testimonial
- `PUT /api/testimonials/:id` — update testimonial
- `DELETE /api/testimonials/:id` — soft-delete testimonial (sets `active=false`)
- `GET /api/orders` — list all orders (with items)
- `POST /api/orders` — create order + items
- `GET /api/stream` — SSE endpoint for real-time updates (broadcasts events to all connected admins)
- `POST /api/upload` — upload images to Cloudinary

Also has an `ensure()` function that auto-creates all PostgreSQL tables on startup (using `IF NOT EXISTS` + `ALTER TABLE ADD COLUMN IF NOT EXISTS` — idempotent migrations).

### `server/db.js` (14 lines)
Minimal PostgreSQL connection pool using `pg` library. Reads `DATABASE_URL` from environment. Disables SSL for localhost.

### `server/package.json`
Server dependencies:
- `express` 4.x — web framework
- `pg` 8.x — PostgreSQL client
- `bcrypt` 5.x — password hashing (added but not yet used in code)
- `cors` 2.x — cross-origin headers
- `multer` 2.x — file upload middleware
- `dotenv` 17.x — environment variable loading

Entry: `node index.js`

### `server/schema.sql`
A **SQLite schema** (using `PRAGMA foreign_keys=ON`). This is a separate schema for a SQLite-based version of the backend (likely used for local testing). Contains the same tables but uses SQLite syntax. Has triggers for `updated_at` timestamps.

### `server/fix-db.txt`
A debugging script (renamed to .txt to prevent accidental execution). It deactivates product ID 1 in the database and verifies the change.

### `server/test.js.txt`
Another renamed script for testing.

### `server/testt.js`
A minor test script (similar purpose to fix-db.txt).

### `server/test.db`
A SQLite database file (binary). Used for local testing with the SQLite schema.

### `server/seed_testimonials.sql`
Inserts 5 sample testimonials into PostgreSQL:
- Chief Tembi Nkongho (Yaoundé)
- Mrs. Amina Ousmane (Douala)
- Barr. David Ayuketang (Bafoussam)
- Stella Mbanda (Limbe)
- Engr. Cyprien Tchakep (Garoua)

### `server/seed_store_locations.sql`
Seeds store location data.

### `server/populate_store_locations.sql`
Populates the store_locations table (used with the server API).

---

## Markdown documentation files (root)

These were written by an AI assistant analyzing the codebase:

| File | Content |
|------|---------|
| `DOCUMENTATION_INDEX.md` | Navigation guide to all the docs |
| `ANALYSIS_SUMMARY.md` | Security vulnerability assessment |
| `QUICK_START_ACTION_GUIDE.md` | 30-min action guide for developers |
| `STATUS_REPORT_AND_IMPLEMENTATION_PLAN.md` | Full implementation roadmap |
| `SECURITY_IMPLEMENTATION_GUIDE.md` | Step-by-step security hardening code |
| `SECURITY_ANALYSIS_AND_RECOMMENDATIONS.md` | Detailed security findings |
| `SECURITY_UPDATE_Feb2026.md` | Security update notes |
| `ENCRYPTION_UPDATE_Feb28.md` | Encryption implementation notes |
| `VERIFY_SECURITY_HASHING.md` | How to verify hashing is working |
| `DATABASE_MIGRATION.sql` | PostgreSQL migration script |
| `DEPLOYMENT_CHECKLIST.md` | Production deployment checklist |
| `MOBILE_RESPONSIVE_REFACTOR_SUMMARY.md` | Mobile UI improvements |
| `SEO_OPTIMIZATION_GUIDE.md` | SEO improvements guide |
| `STORE_LOCATOR_GUIDE.md` | Store locator feature guide |
| `CLIENT_ACQUISITION_STRATEGY.md` | Business/marketing strategy |
| `ROWS_VS_COLUMNS_GUIDE.md` | Database design notes |

---

## SQL files (root)

### `DATABASE_MIGRATION.sql`
PostgreSQL migration that adds:
- `admin_password_hash`, `session_timeout_minutes`, `updated_at` columns to `settings`
- Indexes for performance
- `audit_logs` table (optional)
- `admin_sessions` table (optional)

### `supabase_testimonial_seed.sql`
Seeds testimonials directly into Supabase's `testimonials` table.
