# 09 — Deployment Guide

## Option A: Static-Only (Supabase backend, no server)

This is the current production setup. The frontend talks directly to Supabase.

### Requirements
- A Supabase project (already configured at `qlrqhkmwduidqomkmswi.supabase.co`)
- A static file host (Netlify, GitHub Pages, Vercel, etc.)

### Running Locally (Simplest)

Open `index.html` directly in a browser or use a local server:

```bash
# Option 1: Python (any machine with Python)
python -m http.server 8080
# then open http://localhost:8080

# Option 2: Node.js live-server
npx live-server
# auto-opens in browser with hot reload

# Option 3: VS Code Live Server extension
# Right-click index.html → "Open with Live Server"
```

No build step required — the app is vanilla HTML/CSS/JS.

### Deploying to Netlify

1. Push the repository to GitHub (or drag-and-drop the folder to Netlify)
2. Netlify auto-detects: no build command, publish directory = root (`.`)
3. Site deploys instantly

**Netlify config (`netlify.toml` — optional):**
```toml
[build]
  publish = "."

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

**Environment variables on Netlify:** None required — Supabase credentials are embedded in `index.html`.

---

## Option B: With Node.js Server (Self-Hosted Backend)

Use this if you want to replace Supabase with your own PostgreSQL database, or if you want server-side image upload handling.

### Requirements
- Node.js 18 or higher
- PostgreSQL database
- (Optional) Cloudinary account for image uploads

### Setup

```bash
# 1. Navigate to server directory
cd server

# 2. Install dependencies
npm install

# 3. Create environment file
cp .env.example .env    # (or create manually)
```

**`server/.env` contents:**
```
DATABASE_URL=postgresql://username:password@host:5432/imperial_db
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
PORT=3000
FRONTEND_ORIGIN=http://localhost:8080
```

```bash
# 4. Start the server
node index.js

# Server output:
# Server running on port 3000
# Database connected
# Auto-migration complete (tables created/verified)
# Default data seeded
```

### Auto-Migration

On first run, `ensure()` automatically:
1. Creates all tables (`CREATE TABLE IF NOT EXISTS`)
2. Adds missing columns (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`)
3. Seeds default categories (Suits, Agbadas, Shoes, etc.)
4. Seeds default settings (store name, WhatsApp number)
5. Seeds default delivery fees (Douala, Bafoussam, Kribi, Bamenda, Garoua)
6. Seeds all 23 default products if the table is empty
7. Migrates the hero product to its canonical settings

**Safe to run multiple times** — all operations are idempotent.

### Connecting the Frontend to the Server

Currently the frontend (`core.js`) is hardcoded to use Supabase directly. To switch to the Node.js server:
- Update the API function calls in `core.js` to point to `http://localhost:3000` (or your production server URL)
- This requires modifying `syncProductsFromApi()`, `placeOrder()`, etc. to call the REST endpoints instead of Supabase SDK methods

### SQLite for Local Testing

A SQLite schema is available at `server/schema.sql` and a test database at `server/test.db`. This is for local development only — the production server uses PostgreSQL via `DATABASE_URL`.

---

## Production Deployment (Node.js Server)

### Platform: Render.com (Recommended)

1. Create a new **Web Service** on Render
2. Connect your GitHub repository
3. Set:
   - **Root directory:** `server`
   - **Build command:** `npm install`
   - **Start command:** `node index.js`
4. Add environment variables in Render dashboard
5. Enable **Force HTTPS** in project settings
6. Create a **PostgreSQL** database on Render and connect via `DATABASE_URL`

### Platform: Railway / Fly.io / VPS

Same environment variables apply. The server listens on `process.env.PORT` (defaults to 3000).

### PM2 (for VPS)

```bash
npm install -g pm2

# Start
pm2 start index.js --name imperial-suits

# Auto-restart on reboot
pm2 startup
pm2 save

# View logs
pm2 logs imperial-suits

# Monitor
pm2 monit
```

---

## Environment Variable Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes (server mode) | PostgreSQL connection string |
| `PORT` | No | Server port (default: 3000) |
| `FRONTEND_ORIGIN` | No | Allowed CORS origin |
| `CLOUDINARY_CLOUD_NAME` | Yes (uploads) | Cloudinary account name |
| `CLOUDINARY_API_KEY` | Yes (signed uploads) | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes (signed uploads) | Cloudinary API secret |
| `CLOUDINARY_UPLOAD_PRESET` | Alt to key/secret | Cloudinary unsigned preset name |

---

## Cloudinary Image Uploads

Admin-uploaded product images go through `POST /api/upload` on the Node.js server.

The server supports two Cloudinary auth modes:
1. **Signed uploads** — requires `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET`
2. **Preset uploads** — requires only `CLOUDINARY_UPLOAD_PRESET` (simpler, less control)

After upload, Cloudinary returns:
- `secure_url` — full-size image URL
- Thumbnail URL — generated by appending transformation params to the URL

Both URLs are stored in the product's `images_json` and `images_thumb_json` fields.

---

## CORS Configuration

The server allows requests from:
- Any `*.netlify.app` subdomain (hard-coded)
- `localhost` and `127.0.0.1` (any port)
- The value of `process.env.FRONTEND_ORIGIN`
- Requests with no `Origin` header (direct API access, curl)

---

## Database Backup

```bash
# Backup Supabase (via Supabase dashboard)
# Settings → Database → Backups → Download

# Backup PostgreSQL (self-hosted)
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql
gzip backup_*.sql

# Restore
gunzip backup_20260422.sql.gz
psql $DATABASE_URL < backup_20260422.sql
```

---

## Checklist: Going Live

- [ ] Change super-admin password from default `BlackImp75`
- [ ] Update `SUPABASE_URL` and `SUPABASE_ANON_KEY` if using a different Supabase project
- [ ] Update WhatsApp number in Settings panel
- [ ] Add real store locations with correct lat/lng coordinates
- [ ] Upload real product images (replacing placeholder images)
- [ ] Configure Cloudinary for admin image uploads
- [ ] Enable HTTPS (Netlify / Render do this automatically)
- [ ] Test full order flow end-to-end (including WhatsApp redirect)
- [ ] Test admin login, product CRUD, settings save
- [ ] Verify store shows correct currency (XAF), delivery fees, cities
- [ ] Remove or disable any test products / testimonials
- [ ] Confirm Supabase Row Level Security is configured (see doc 08)

---

## File Serving

Static files are served directly — no server needed for the frontend. The files served are:
```
index.html           → main app
assets/css/main.css  → all styles
assets/js/*.js       → JavaScript modules
Pcs/*.jpg            → product images
robots.txt           → SEO crawler config
sitemap.xml          → SEO sitemap
```

The `server/` folder is backend-only and is not served to browsers.
