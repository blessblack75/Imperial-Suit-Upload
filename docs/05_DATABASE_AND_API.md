# 05 — Database and API

## Supabase (Primary Database)

The app uses **Supabase** — a hosted PostgreSQL service with a JavaScript SDK.

### Connection
- URL: `https://qlrqhkmwduidqomkmswi.supabase.co`
- The anon key is embedded in `index.html` (this is normal for Supabase — row-level security controls access)

### Tables

#### `products`
```
id              SERIAL PRIMARY KEY
name            TEXT NOT NULL
price           INTEGER NOT NULL           (in XAF)
description     TEXT
badge           TEXT                       (NEW / BESTSELLER / LIMITED / None)
featured        BOOLEAN DEFAULT false
active          BOOLEAN DEFAULT true
discount_percent INTEGER DEFAULT 0        (0-95%)
sale_end_at     TIMESTAMPTZ               (null = no timer / permanent discount)
sale_start_at   TEXT                      (for the 20% red alert calculation)
created_at      TIMESTAMPTZ DEFAULT NOW()
category        TEXT                      (primary category)
images_json     TEXT                      (JSON array of image URLs)
images_thumb_json TEXT                   (JSON array of thumbnail URLs)
categories_json TEXT                      (JSON array of category names)
sizes_json      TEXT                      (JSON array of size strings)
sort_order      INTEGER                   (display order, higher = first)
hide_price      BOOLEAN DEFAULT false      (hides price on storefront)
hide_storefront BOOLEAN DEFAULT false      (hides from storefront, visible only in admin)
sold_out        BOOLEAN DEFAULT false
```

Notes:
- `images_json` / `categories_json` / `sizes_json` are stored as JSON strings (text), not native JSON columns
- The special hero product "The Specter: Executive Power" always has `hide_price=true` and `hide_storefront=true`

#### `categories`
```
id          SERIAL PRIMARY KEY
name        TEXT NOT NULL UNIQUE
icon        TEXT NOT NULL DEFAULT 'fa-tag'   (Font Awesome class)
sort_order  INTEGER NOT NULL DEFAULT 100
active      BOOLEAN DEFAULT true
created_at  TIMESTAMP DEFAULT NOW()
```

#### `testimonials`
```
id          SERIAL PRIMARY KEY
name        TEXT NOT NULL
city        TEXT NOT NULL
message     TEXT NOT NULL
rating      INTEGER NOT NULL DEFAULT 5
sort_order  INTEGER NOT NULL DEFAULT 100
active      BOOLEAN DEFAULT true
created_at  TIMESTAMP DEFAULT NOW()
```

#### `orders`
```
id          SERIAL PRIMARY KEY
date        TIMESTAMP DEFAULT NOW()
customer    TEXT NOT NULL
phone       TEXT NOT NULL
city        TEXT NOT NULL
method      TEXT NOT NULL                    ('delivery' or 'collect')
address     TEXT
notes       TEXT
subtotal    INTEGER NOT NULL DEFAULT 0
delivery_fee INTEGER NOT NULL DEFAULT 0
total       INTEGER NOT NULL DEFAULT 0
```

#### `order_items`
```
id              SERIAL PRIMARY KEY
order_id        INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE
name            TEXT NOT NULL
size            TEXT
qty             INTEGER NOT NULL DEFAULT 1
price           INTEGER NOT NULL DEFAULT 0
original_price  INTEGER NOT NULL DEFAULT 0
discount_percent INTEGER NOT NULL DEFAULT 0
```

#### `settings`
```
id                  INTEGER PRIMARY KEY     (always = 1, single row)
store_name          TEXT NOT NULL
whatsapp_number     TEXT NOT NULL
store_locations     JSONB DEFAULT '[]'
```

#### `delivery_fees`
```
id      SERIAL PRIMARY KEY
city    TEXT NOT NULL UNIQUE
fee_xaf INTEGER NOT NULL DEFAULT 0
```

Default fees:
- Douala: 3,000 XAF
- Bafoussam: 3,500 XAF
- Kribi: 4,000 XAF
- Bamenda: 4,500 XAF
- Garoua: 8,000 XAF

Yaounde is not in the list (the business is based there — local pickup or free delivery assumed).

#### `socials`
```
id          SERIAL PRIMARY KEY
platform    TEXT NOT NULL
url         TEXT NOT NULL
icon        TEXT NOT NULL DEFAULT 'fa-brands fa-linkedin'
sort_order  INTEGER NOT NULL DEFAULT 100
active      BOOLEAN NOT NULL DEFAULT true
created_at  TIMESTAMP DEFAULT NOW()
```

---

## SQLite Schema (`server/schema.sql`)

This is a parallel schema for SQLite (used for local development/testing with the Node.js server).

Differences from Supabase PostgreSQL:
- Uses `AUTOINCREMENT` instead of `SERIAL`
- Has a `product_images` table (separate from products — normalized)
- Has a `product_sizes` table (normalized)
- Has a `product_categories` junction table
- Has an `admins` table (for server-side auth — not used in Supabase setup)
- Has an `events` table (for server-side event tracking)
- Has `status` column in orders (`'new'` default)
- Has triggers for `updated_at` timestamps

---

## Server REST API (`server/index.js`)

This Express server is an **alternative backend** — the frontend does not currently call it.
It would be used if you replaced Supabase with a self-hosted PostgreSQL server.

### Base URL
`http://localhost:3000` (default) — set by `PORT` env var

### Endpoints

#### Health
`GET /api/health`
Returns `{ status: 'ok', db: 'ok' }` or `503` if database is down.

#### Products
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/products` | All active products (excludes blacklisted categories), sorted by `sort_order DESC` |
| GET | `/api/products/:id` | Single product by ID |
| POST | `/api/products` | Create product |
| PUT | `/api/products/:id` | Update product |
| PUT | `/api/products/reorder` | Batch sort order update (uses DB transaction) |
| DELETE | `/api/products/:id` | Hard delete product |

#### Categories
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/categories` | All categories (active only by default; pass `?include_inactive=1` for all) |
| POST | `/api/categories` | Create category (409 if name exists) |
| PUT | `/api/categories/:id` | Update category |
| DELETE | `/api/categories/:id` | Delete category (409 if products use it) |

#### Settings
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/settings` | Store settings (single row) |
| PUT | `/api/settings` | Update store name, WhatsApp, store locations |

#### Delivery Fees
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/fees` | All delivery fees |
| PUT | `/api/fees` | Upsert fees (body: `{ fees: [{ city, fee_xaf }] }`) |

#### Socials
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/socials` | Active social links |
| POST | `/api/socials` | Create social |
| PUT | `/api/socials/:id` | Update social |
| DELETE | `/api/socials/:id` | Delete social |

#### Testimonials
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/testimonials` | Active testimonials |
| POST | `/api/testimonials` | Create testimonial |
| PUT | `/api/testimonials/:id` | Update testimonial |
| DELETE | `/api/testimonials/:id` | **Soft delete** (sets `active=false`, does NOT remove from DB) |

#### Orders
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/orders` | All orders + their items |
| POST | `/api/orders` | Create order + insert all order_items |

#### Upload
`POST /api/upload`
- Accepts `multipart/form-data` with files
- Uploads to Cloudinary
- Returns `{ urls: [...], thumbs: [...] }`
- Requires env vars: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or `CLOUDINARY_UPLOAD_PRESET`)

#### SSE Stream
`GET /api/stream`
- Server-Sent Events for real-time admin updates
- Events: `products_updated`, `categories_updated`, `orders_updated`, `testimonials_updated`, `fees_updated`, `settings_updated`, `socials_updated`
- Heartbeat every 30 seconds

---

## Auto-Migration on Startup

When the server starts, `ensure()` runs and:
1. Creates all tables with `CREATE TABLE IF NOT EXISTS`
2. Runs `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` for all columns (safe to run multiple times)
3. Seeds default categories, settings, delivery fees, socials
4. Migrates the hero product to its canonical name/settings
5. Seeds all 23 default products if they don't exist yet

This means you can point the server at a fresh database and it will initialize itself completely.

---

## CORS Configuration

The server uses a custom CORS handler that allows:
- Requests from the configured `FRONTEND_ORIGIN` env var
- Requests from any `*.netlify.app` subdomain
- Requests from localhost / 127.0.0.1
- Requests with no origin (direct API access, curl, etc.)

---

## Supabase vs Server — Data Model Differences

| Aspect | Supabase | Server/SQLite |
|--------|----------|---------------|
| Product images | JSON string in `images_json` | Separate `product_images` table |
| Product sizes | JSON string in `sizes_json` | Separate `product_sizes` table |
| Product categories | JSON string in `categories_json` | Junction table `product_categories` |
| Admin auth | Stored in `settings.admins` (JSON in localStorage) | `admins` table with bcrypt hashes |
| Sessions | localStorage timestamp | `admin_sessions` table |
| Events | localStorage `mabief_events` | `events` table |

The Supabase approach is simpler but denormalized. The server approach is more relational.
