# 07 — Admin Panel Deep Dive

## Accessing the Admin Panel

Navigate to `/#admin` or `/#login` in the browser.

- If a valid admin session exists in localStorage → panel opens immediately
- If no session → login modal appears
- If session is older than 2 hours → auto-lock triggers (session expires)

---

## Login Modal (`#alog`)

**Credentials verified against:**
1. Hardcoded super-admin: `handler75` / `BlackImp75` (SHA256-hashed)
2. Any entry in `S.set.admins[]` array (stored in Supabase `settings` row)

**Login flow:**
1. User enters username + password
2. `h(password)` computes SHA256 hash (CryptoJS or custom fallback)
3. Hash compared against stored hashes
4. On success: `localStorage.setItem('mabief_admin_session', '1')` + login timestamp saved
5. `S.p` is re-fetched with `includeHidden=true` (hidden products become visible in admin)
6. 2-hour session countdown starts via `scheduleSessionAutoLock()`
7. Storefront hides (`#store` → `display:none`), admin panel shows (`#admin` → visible)

**On failure:** Red error text "Incorrect name or password." — no lockout, unlimited retries.

---

## Admin Panel Layout

```
#admin
  button#amt              → hamburger menu toggle (mobile)
  #abo                    → overlay backdrop behind sidebar (mobile)
  .as#ashell              → flex container: sidebar + main
    aside.side            → sidebar navigation
    .amain-wrap           → scrollable main content
      #ad1                → Dashboard
      #ad2                → Products
      #ad6                → Categories
      #ad3                → Orders
      #ad4                → Testimonials
      #ad5                → Settings
```

Sidebar links switch the active panel by showing/hiding the `#ad*` divs.

---

## Dashboard (`#ad1`)

Rendered by `ras()` function in `admin.js`.

### Summary Cards (`#st`)
Four stat cards:
- **Total Products** — `S.p.length`
- **Total Categories** — managed categories count
- **Featured Products** — products where `featured === true`
- **Total Orders** — `S.o.length`

### Funnel Stats (`#fstats`)
Calculated from the events log (`S.e`):
- **Quick Views** — count of `quick_view` events
- **Checkout Starts** — count of `checkout_start` events
- **Orders Sent** — count of `order_sent` events
- **Checkout to Order** — conversion rate: `(orders_sent / checkout_starts) × 100%`

### Recent Events Table (`#evt`)
Shows the last 20 events from `S.e`, each row with:
- Row index
- Date & time (locale-formatted)
- Event name (gold for orders, red for errors, grey for others)
- Meta details (productId, qty, size, city, total, etc.)

Events are stored newest-first; max 400 events kept.

---

## Products Panel (`#ad2`)

### Product Table
Rendered by `rp()` in `admin.js`. Columns:
- Drag handle (☰) + sort order number
- Image thumbnail (40×40px)
- Product name + category badges
- Price + discount info + sale countdown timer
- Status tags: Active/Hidden, Featured, Sold Out, Hide Price
- Actions: Edit / Delete buttons

**Sort mode:**
- Double-click or double-tap a row to enter drag sort mode
- A floating "Done Sorting" bar appears at the bottom
- Drag rows to reorder; clicking "Done" saves new sort_order values to Supabase
- "Save Changes" button appears in header when sort/flags have unsaved changes

### Product Form (Add/Edit)

**Fields:**
| Field | Notes |
|-------|-------|
| Product Name | Required text |
| Categories | Multi-select checkboxes from `S.cats` |
| Price (XAF) | Required integer |
| Discount % | 0–95 range |
| Sale Ends | datetime-local picker; if set, countdown timer appears on storefront |
| Sort Order | Auto-calculated if blank; entering a value shifts other products |
| Star Rating | 1–5 |
| Badge | NEW / BESTSELLER / LIMITED / None |
| Images | File upload → POST /api/upload (Cloudinary) → URLs stored in `images_json` |
| Description | Textarea |
| Sizes | XS, S, M, L, XL, XXL, XXXL checkboxes |
| Custom Size | Checkbox — enables custom measurement input in Quick View |
| Featured | Checkbox — appears in Signature Collection section |
| Sold Out | Checkbox — disables Add to Cart, shows "SOLD OUT" badge |
| Active/Visible | Checkbox — hides product from storefront if unchecked |
| Hide Price | Checkbox — shows "Contact us" instead of price |
| Hide from Storefront | Checkbox — hides from customer view but admin can still see it |

**Submit flow:**
1. If images: `POST /api/upload` → returns Cloudinary URLs + thumbnail URLs
2. `buildProductPayload()` assembles the product object
3. `createProductApi()` or `updateProductApi()` sends to Supabase
4. If Sort Order specified: existing products shift up to make room (sort_order re-assigned)
5. Product table re-renders

**Quick-edit flags** — inline tag buttons in the table let admin toggle without opening the full form:
- Active/Hidden
- Featured
- Sold Out
- Hide Price
- Hide from Storefront
- Badge (NEW / BESTSELLER / LIMITED / None)

---

## Categories Panel (`#ad6`)

### Categories Table (`#catTbl`)
Columns:
- Drag handle + sort order
- Icon (Font Awesome rendered)
- Category Name
- Active/Hidden status toggle
- Edit / Delete buttons

**Icon picker:** Clicking the icon button opens a grid of 10 Font Awesome icons:
`fa-tag, fa-crown, fa-gift, fa-shirt, fa-user-tie, fa-shoe-prints, fa-ribbon, fa-gem, fa-bag-shopping, fa-star`

### Category Form
Fields: Name (required), Icon (required, Font Awesome class), Sort Order.

Delete is blocked (returns 409) if any product uses that category.

---

## Orders Panel (`#ad3`)

Shows all orders from `S.o` in a table:
- Order ID, date, customer name, phone
- City, fulfillment method (Delivery / Collect)
- Subtotal / Delivery fee / Total (formatted XAF)
- Expandable row showing order line items (product name, size, qty, price)

Orders are read-only in the admin panel — no edit or delete. New orders arrive here after customer completes WhatsApp checkout flow.

---

## Testimonials Panel (`#ad4`)

### Testimonials Table
Columns:
- Drag handle + sort order
- Customer name + city
- Rating (stars)
- Message (truncated)
- Active/Hidden toggle
- Edit / Delete buttons

Drag-and-drop reordering works the same as products (double-click to enter sort mode).

### Testimonial Form
Fields:
- Name (required)
- City (required)
- Message (required)
- Rating: 1–5 star slider
- Active checkbox

---

## Settings Panel (`#ad5`)

The Settings panel has several sub-sections:

### Store Information
- Store name
- WhatsApp number (used for all WhatsApp redirect links)

### Delivery Fees
A table of city → fee (XAF) pairs. Admin can add, edit, or remove cities.

Default cities: Douala (3,000), Bafoussam (3,500), Kribi (4,000), Bamenda (4,500), Garoua (8,000).

### Store Locations
A form to add store locations:
- Location name
- Address
- Latitude + Longitude (manual entry or via map picker)

**Map Picker Modal (`#mapPickerModal`):**
- Leaflet.js map appears
- Click anywhere on the map to drop a pin
- Lat/Lng fields auto-fill with clicked coordinates
- Uses OpenStreetMap tile layer

Each location renders as a Leaflet map in the storefront's Store Locator section.

### Social Media Links
Managed in the Socials sub-section:
- Platform name (e.g. "Instagram")
- URL
- Icon class (Font Awesome — picked from icon picker showing 7 brand icons)
- Active/Hidden toggle

Drag reorder works the same as products and categories.

### Admin User Management
Admins are stored in `S.set.admins[]` — a JSON array inside the Supabase `settings` row.

Fields for adding an admin:
- Username
- Password (entered in plaintext → SHA256-hashed before storing)

The super-admin (`handler75`) cannot be deleted — it's hardcoded in `core.js`.

---

## Drag-and-Drop Sort System

Used across Products, Categories, Testimonials, and Social Links.

**Library:** SortableJS (loaded from CDN).

**Behavior:**
- Default state: sorting is DISABLED (`sortable.option('disabled', true)`)
- **Desktop:** double-click a row to enter sort mode
- **Mobile:** double-tap a row to enter sort mode
- When sort mode is active: drag handles (☰) appear, a floating "Done Sorting" bar slides up from the bottom of the screen
- Clicking "Done Sorting" saves the new order to Supabase via batch API calls
- A "Save Changes" button appears in the table header whenever there are unsaved draft changes (sort order, active/hidden, featured, etc.)

**The "dirty state" system:**
- On first load, a baseline snapshot is taken (`productOrderBaseline`, `categoryOrderBaseline`, etc.)
- Every inline toggle or drag reorder checks if current state differs from baseline
- If dirty: "Save Changes" button shows
- On save: baseline resets

---

## Emergency Mode

If Supabase is unreachable, the app switches to `dataMode = 'local'`.

Admin panel shows a red banner:
> "Emergency Mode: Database unavailable. Data is currently saved to LocalStorage only."

All reads/writes go to localStorage in this mode. Data entered in emergency mode is only in the browser and will be lost if localStorage is cleared.

---

## Admin Data Flow

```
Admin action (e.g. toggle Featured)
  ↓
Update S.p array in memory
  ↓
syncProductDraftDirtyState() — compares vs baseline
  ↓
"Save Changes" button appears
  ↓
Admin clicks "Save Changes"
  ↓
showLoader() — shows loading overlay
  ↓
For each changed product: updateProductApi(id, payload) → Supabase PATCH
  ↓
ra() — re-fetches all data from Supabase
  ↓
rp() — re-renders products table
  ↓
rs() — re-renders storefront
  ↓
hideLoader() + flash toast ("Saved.")
```
