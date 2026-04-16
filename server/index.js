require('dotenv').config({ path: './imperial.env' });
//require('imperial.env').config();

const express = require('express');
const cors = require('cors');
const { query, pool } = require('./db');
const crypto = require('crypto');
const multer = require('multer');

const app = express();
const hasDb = !!process.env.DATABASE_URL;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
const DEFAULT_CATEGORIES = [
  { name: 'Suits', icon: 'fa-user-tie', sort: 10 },
  { name: 'Women Suits', icon: 'fa-person-dress', sort: 20 },
  { name: 'Shirts', icon: 'fa-shirt', sort: 30 },
  { name: 'Ties', icon: 'fa-ribbon', sort: 40 },
  { name: 'Shoes', icon: 'fa-shoe-prints', sort: 50 },
  { name: 'Packages', icon: 'fa-gift', sort: 60 },
  { name: 'Accessories', icon: 'fa-crown', sort: 70 }
];
const CATEGORY_BLACKLIST = [
  'blaz',
  'blaz accessories'
];
const DELIVERY_MATRIX = [
  { city: 'Douala', fee_xaf: 3000 },
  { city: 'Bafoussam', fee_xaf: 3500 },
  { city: 'Kribi', fee_xaf: 4000 },
  { city: 'Bamenda', fee_xaf: 4500 },
  { city: 'Garoua', fee_xaf: 8000 }
];
const DEFAULT_SOCIALS = [
  { platform: 'Facebook', url: 'https://facebook.com/', icon: 'fa-brands fa-facebook', sort_order: 10, active: true },
  { platform: 'Instagram', url: 'https://instagram.com/', icon: 'fa-brands fa-instagram', sort_order: 20, active: true }
];
const HERO_FEATURE_PRODUCT_NAME = 'The Specter: Executive Power';
const HERO_FEATURE_PRODUCT_ALIASES = [
  'The Specter: Executive Power Edition',
  'Harvey Specter: Sovereign Command',
  HERO_FEATURE_PRODUCT_NAME
];
const DEFAULT_PRODUCTS = [
  { name: 'Classic Wedding Suit', category: 'Suits', price: 150000, discount_percent: 0, badge: 'NEW', featured: true, active: true, sort_order: 0, description: 'Premium wedding suit tailored for formal ceremonies and timeless photos.', sizes: ['S', 'M', 'L', 'XL'], images: ['Classic Wedding Suit.jpeg'] },
  { name: HERO_FEATURE_PRODUCT_NAME, category: 'Suits', price: 165000, discount_percent: 0, badge: 'EXCLUSIVE', featured: true, active: true, hide_price: true, hide_storefront: true, sort_order: 1, description: 'Power tailored into presence. Silent authority. Unmistakable command.', sizes: ['M', 'L', 'XL'], images: ['Pcs/maniquin-harvey-specter.png'] },
  { name: 'Midnight Sovereign Tuxedo', category: 'Suits', price: 165000, discount_percent: 0, badge: 'LIMITED', featured: true, active: true, sort_order: 2, description: 'A commanding black tuxedo cut for evening dominance and ceremonial precision.', sizes: ['S', 'M', 'L', 'XL'], images: ['midnight-sovereign-tuxedo.jpeg'] },
  { name: 'Royal Black Tuxedo', category: 'Suits', price: 165000, discount_percent: 0, badge: 'LIMITED', featured: true, active: true, sort_order: 3, description: 'Refined black tuxedo with sharp shoulder structure for elite evening style.', sizes: ['S', 'M', 'L', 'XL'], images: ['Tuxedo.jpeg'] },
  { name: 'Women Signature Suit', category: 'Women Suits', price: 45000, badge: 'NEW', featured: true, active: true, sort_order: 3, description: 'Elegant women suit cut with premium structure for executive and event looks.', sizes: ['S', 'M', 'L', 'XL'], images: ['Women Suit.png'] },
  { name: 'Empress Signature Women Suit', category: 'Women Suits', price: 45000, badge: 'NEW', featured: true, active: true, sort_order: 4, description: 'Tailored women suit with sharp structure and luxury finish for executive elegance.', sizes: ['S', 'M', 'L', 'XL'], images: ['Pcs/empress-signature-women-suit.jpg'] },
  { name: 'Mark James Leather Shoe', category: 'Shoes', price: 55000, badge: 'BESTSELLER', featured: true, active: true, sort_order: 5, description: 'Luxury leather shoe designed for comfort, polish, and long event wear.', sizes: ['40', '41', '42', '43', '44'], images: ['Mark James Shoe.jpg'] },
  { name: 'Cameroon Classic Brogues', category: 'Shoes', price: 55000, badge: 'BESTSELLER', featured: false, active: true, sort_order: 6, description: 'Italian leather brogues engineered for timeless elegance.', sizes: ['40', '41', '42', '43', '44'], images: ['Pcs/cameroon-classic-brogues.jpg'] },
  { name: 'White Imperial Shirt', category: 'Shirts', price: 20000, badge: 'NEW', featured: false, active: true, sort_order: 7, description: 'Clean white formal shirt crafted to pair seamlessly with suits and ties.', sizes: ['S', 'M', 'L', 'XL'], images: ['White Shirts.jpeg'] },
  { name: 'Ivory Regent Shirt', category: 'Shirts', price: 15000, badge: 'NEW', featured: false, active: true, sort_order: 8, description: 'Breathable premium cotton shirt with imperial cuff detail.', sizes: ['S', 'M', 'L', 'XL'], images: ['Pcs/ivory-regent-shirt.jpg'] },
  { name: 'Gift Shirt Collection', category: 'Shirts', price: 15000, badge: 'LIMITED', featured: false, active: true, sort_order: 9, description: 'Gift-ready shirt collection curated for birthdays, weddings, and corporate surprises.', sizes: ['S', 'M', 'L', 'XL'], images: ['Gift shirts.jpeg'] },
  { name: 'Heritage Silk Tie', category: 'Ties', price: 4000, badge: 'NEW', featured: false, active: true, sort_order: 10, description: 'Smooth silk tie with a rich finish for premium formal styling.', sizes: [], images: ['Tie.jpeg'] },
  { name: 'Royal Silk Tie - Obsidian', category: 'Ties', price: 15000, badge: 'LIMITED', featured: true, active: true, sort_order: 11, description: 'Pure silk tie with signature gold threading.', sizes: [], images: ['Pcs/royal-silk-tie-obsidian.jpg'] },
  { name: 'Classic Cufflinks', category: 'Accessories', price: 9000, badge: 'NEW', featured: false, active: true, sort_order: 12, description: 'Classic polished cufflinks that complete formal shirts with class.', sizes: [], images: ['Cufflinks.jpeg'] },
  { name: 'Imperial Crest Cufflinks', category: 'Accessories', price: 9000, badge: 'NEW', featured: true, active: true, sort_order: 13, description: 'Gold-toned engraved cufflinks inspired by regal insignia.', sizes: [], images: ['Pcs/imperial-crest-cufflinks.jpg'] },
  { name: 'Executive Classic Belt', category: 'Accessories', price: 65000, badge: 'None', featured: false, active: true, sort_order: 14, description: 'Structured leather belt for polished office and event combinations.', sizes: ['S', 'M', 'L', 'XL'], images: ['Belt.jpg'] },
  { name: 'Executive Leather Belt', category: 'Accessories', price: 22000, badge: 'None', featured: false, active: true, sort_order: 15, description: 'Premium leather belt with brushed brass buckle.', sizes: ['S', 'M', 'L', 'XL'], images: ['Pcs/executive-leather-belt.jpg'] },
  { name: 'Shirt Tie and Cufflinks Set', category: 'Packages', price: 25000, badge: 'NEW', featured: true, active: true, sort_order: 16, description: 'Gift package with shirt, tie, and cufflinks for quick premium styling.', sizes: ['S', 'M', 'L', 'XL'], images: ['Shirt, tie and Cufflinks.jpeg'] },
  { name: 'SILVER PACKAGE', category: 'Packages', price: 65000, badge: 'NEW', featured: false, active: true, sort_order: 17, description: 'Premium Shirt\nElegant Tie\nClassic Cufflinks\nSimple. Clean. Timeless.', sizes: [], images: ['Pcs/silver-package.jpg'] },
  { name: 'Full Suit Package', category: 'Packages', price: 100000, badge: 'BESTSELLER', featured: true, active: true, sort_order: 18, description: 'Complete suit package prepared for weddings, corporate events, and gifting.', sizes: ['S', 'M', 'L', 'XL'], images: ['Full Suit package.jpeg'] },
  { name: 'GOLD PACKAGE', category: 'Packages', price: 180000, badge: 'BESTSELLER', featured: true, active: true, sort_order: 19, description: 'Complete Suit (Jacket & Trousers)\nConfidence in every stitch.', sizes: ['S', 'M', 'L', 'XL'], images: ['Pcs/gold-package.jpg'] },
  { name: 'DIAMOND PACKAGE', category: 'Packages', price: 245000, badge: 'LIMITED', featured: true, active: true, sort_order: 20, description: 'Premium Shirt\nStylish Tie\nComplete Suit\nElegant Cufflinks\nMatching Belt\nBonus Accessories\nThe ultimate gift for him.', sizes: ['S', 'M', 'L', 'XL'], images: ['Pcs/diamond-package.jpg'] },
  { name: 'Complete Suit Set', category: 'Suits', price: 11000, badge: 'None', featured: false, active: true, sort_order: 21, description: 'Well-balanced full suit set ideal for daily corporate and formal use.', sizes: ['S', 'M', 'L', 'XL'], images: ['Complete Suit.jpeg'] }
];
const PRODUCT_SORT_PRIORITIES = {
  [HERO_FEATURE_PRODUCT_NAME]: 210,
  'Midnight Sovereign Tuxedo': 206,
  'Royal Black Tuxedo': 205,
  'Classic Wedding Suit': 200,
  'Full Suit Package': 195,
  'Shirt Tie and Cufflinks Set': 190,
  'Women Signature Suit': 185,
  'Empress Signature Women Suit': 180,
  'Mark James Leather Shoe': 175,
  'Cameroon Classic Brogues': 170,
  'White Imperial Shirt': 165,
  'Ivory Regent Shirt': 160,
  'Gift Shirt Collection': 155,
  'Royal Silk Tie - Obsidian': 150,
  'Heritage Silk Tie': 145,
  'Imperial Crest Cufflinks': 140,
  'Classic Cufflinks': 135,
  'Executive Classic Belt': 130,
  'Complete Suit Set': 125,
  'Executive Leather Belt': 40,
  'SILVER PACKAGE': 30,
  'GOLD PACKAGE': 20,
  'DIAMOND PACKAGE': 10
};
const preferredSortOrder = (name, fallback) => {
  const key = String(name || '').trim();
  if (Object.prototype.hasOwnProperty.call(PRODUCT_SORT_PRIORITIES, key)) return PRODUCT_SORT_PRIORITIES[key];
  const n = Number(fallback);
  return Number.isInteger(n) ? n : 1;
};
const isValidHttpUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
const normalizeIconClass = (value) => {
  const raw = String(value || '').trim().replace(/[^a-z0-9\-\s]/gi, '');
  if (!raw) return 'fa-brands fa-linkedin';
  if (raw.includes('fa-brands') || raw.includes('fa-solid') || raw.includes('fa-regular')) return raw;
  if (raw.startsWith('fa-')) return `fa-brands ${raw}`;
  return 'fa-brands fa-linkedin';
};
const normalizeStoreLocationsPayload = (rows) => {
  if (!Array.isArray(rows)) return [];
  return rows.map((loc, i) => {
    const store_name = String(loc?.store_name || '').trim();
    const address = String(loc?.address || '').trim();
    const lat = String(loc?.lat || '').trim();
    const lng = String(loc?.lng || '').trim();
    if (!store_name || !address || !lat || !lng) return null;
    return {
      id: String(loc?.id || `loc_${Date.now()}_${i}`),
      store_name,
      address,
      lat,
      lng,
      directions_url: String(loc?.directions_url || '').trim(),
      active: loc?.active !== false,
      sort_order: Number.isFinite(Number(loc?.sort_order)) ? Number(loc.sort_order) : ((i + 1) * 10)
    };
  }).filter(Boolean);
};

const allowed = (origin) => {
  if (!origin || origin === 'null') return true;
  const envOrigin = process.env.FRONTEND_ORIGIN || process.env.CORS_ORIGIN || '';
  if (!envOrigin) {
    try {
      const u = new URL(origin);
      if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    } catch {}
    return true; // dev: allow if not configured
  }
  if (envOrigin && origin === envOrigin) return true;
  try {
    const u = new URL(origin);
    if (u.hostname.endsWith('.netlify.app')) return true;
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
  } catch {}
  return false;
};

app.use(cors({ origin: (origin, cb) => allowed(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS')), credentials: true }));
app.use(express.json({ limit: '50mb' }));

async function dbProbe(timeoutMs = 2500) {
  if (!hasDb) return { ok: false, reason: 'no_db' };
  try {
    await Promise.race([
      query('SELECT 1'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs))
    ]);
    return { ok: true, reason: 'ok' };
  } catch (e) {
    return { ok: false, reason: e?.message === 'timeout' ? 'timeout' : 'db_error' };
  }
}

app.get('/api/health', async (req, res) => {
  const probe = await dbProbe();
  if (!probe.ok) {
    res.status(503).json({ status: 'degraded', db: 'down', error: probe.reason });
    return;
  }
  res.json({ status: 'ok', db: 'ok' });
});

async function ensure() {
  if (!hasDb) return;
  await query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      description TEXT,
      badge TEXT,
      featured BOOLEAN DEFAULT false,
      active BOOLEAN DEFAULT true,
      discount_percent INTEGER DEFAULT 0,
      sale_end_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      category TEXT,
      images_json TEXT,
      categories_json TEXT,
      sizes_json TEXT
    )
  `);
  await query(`ALTER TABLE products ALTER COLUMN created_at TYPE TIMESTAMPTZ`);
  await query(`ALTER TABLE products ALTER COLUMN sale_end_at TYPE TIMESTAMPTZ`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS badge TEXT`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent INTEGER DEFAULT 0`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS sale_end_at TIMESTAMPTZ`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW()`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS sale_start_at TEXT`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS category TEXT`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS images_json TEXT`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS categories_json TEXT`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS sizes_json TEXT`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS images_thumb_json TEXT`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS sort_order INTEGER`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_out BOOLEAN DEFAULT false`);
    await query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'products'
            AND column_name = 'sold_out'
            AND data_type <> 'boolean'
        ) THEN
          ALTER TABLE products
            ALTER COLUMN sold_out TYPE BOOLEAN
            USING (CASE WHEN sold_out::text IN ('1', 't', 'true', 'yes') THEN true ELSE false END);
        END IF;
      END $$;
    `);
  await query(`
    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      icon TEXT NOT NULL DEFAULT 'fa-tag',
      sort_order INTEGER NOT NULL DEFAULT 100,
      active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await query(`ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT 'fa-tag'`);
  await query(`ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 100`);
  await query(`ALTER TABLE categories ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true`);
  for (const c of DEFAULT_CATEGORIES) {
    await query(
      `INSERT INTO categories(name, icon, sort_order, active)
       VALUES ($1, $2, $3, true)
       ON CONFLICT (name) DO UPDATE SET icon = EXCLUDED.icon`,
      [c.name, c.icon, c.sort]
    );
  }

  await query(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY,
      store_name TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      store_locations JSONB NOT NULL DEFAULT '[]'::jsonb
    )
  `);
  await query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS store_locations JSONB NOT NULL DEFAULT '[]'::jsonb`);
  await query(`
    INSERT INTO settings(id, store_name, whatsapp_number)
    VALUES (1, 'Mabief Imperial Suits', '237675785003')
    ON CONFLICT (id) DO NOTHING
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS delivery_fees (
      id SERIAL PRIMARY KEY,
      city TEXT NOT NULL UNIQUE,
      fee_xaf INTEGER NOT NULL DEFAULT 0
    )
  `);
  for (const feeRow of DELIVERY_MATRIX) {
    await query(
      'INSERT INTO delivery_fees(city, fee_xaf) VALUES ($1,$2) ON CONFLICT (city) DO UPDATE SET fee_xaf=EXCLUDED.fee_xaf',
      [feeRow.city, Number(feeRow.fee_xaf || 0)]
    );
  }
  await query(`
    CREATE TABLE IF NOT EXISTS socials (
      id SERIAL PRIMARY KEY,
      platform TEXT NOT NULL,
      url TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'fa-brands fa-linkedin',
      sort_order INTEGER NOT NULL DEFAULT 100,
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await query(`ALTER TABLE socials ADD COLUMN IF NOT EXISTS platform TEXT`);
  await query(`ALTER TABLE socials ADD COLUMN IF NOT EXISTS url TEXT`);
  await query(`ALTER TABLE socials ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT 'fa-brands fa-linkedin'`);
  await query(`ALTER TABLE socials ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 100`);
  await query(`ALTER TABLE socials ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true`);
  await query(`ALTER TABLE socials ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()`);
  for (const s of DEFAULT_SOCIALS) {
    await query(
      `INSERT INTO socials(platform, url, icon, sort_order, active)
       SELECT $1, $2, $3, $4, $5
       WHERE NOT EXISTS (SELECT 1 FROM socials WHERE LOWER(platform) = LOWER($1))`,
      [s.platform, s.url, s.icon, Number(s.sort_order || 100), s.active !== false]
    );
  }

  await query(`
    CREATE TABLE IF NOT EXISTS testimonials (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      message TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      sort_order INTEGER NOT NULL DEFAULT 100,
      active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await query(`ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 100`);

  await query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      date TIMESTAMP NOT NULL DEFAULT NOW(),
      customer TEXT NOT NULL,
      phone TEXT NOT NULL,
      city TEXT NOT NULL,
      method TEXT NOT NULL,
      address TEXT,
      notes TEXT,
      subtotal INTEGER NOT NULL DEFAULT 0,
      delivery_fee INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0
    )
  `);
  await query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      size TEXT,
      qty INTEGER NOT NULL DEFAULT 1,
      price INTEGER NOT NULL DEFAULT 0,
      original_price INTEGER NOT NULL DEFAULT 0,
      discount_percent INTEGER NOT NULL DEFAULT 0
    )
  `);
  await query(`ALTER TABLE order_items ADD COLUMN IF NOT EXISTS original_price INTEGER NOT NULL DEFAULT 0`);
  await query(`ALTER TABLE order_items ADD COLUMN IF NOT EXISTS discount_percent INTEGER NOT NULL DEFAULT 0`);

  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS hide_price BOOLEAN DEFAULT false`);
  await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS hide_storefront BOOLEAN DEFAULT false`);

  // Canonical hero product migration.
  const heroName = HERO_FEATURE_PRODUCT_NAME;
  const aliasRows = await query(
    `SELECT id, name FROM products WHERE LOWER(name) = ANY($1::text[]) ORDER BY id ASC`,
    [HERO_FEATURE_PRODUCT_ALIASES.map((name) => String(name).toLowerCase())]
  );

  const heroData = [
    heroName,
    165000,
    'Power tailored into presence. Silent authority. Unmistakable command.',
    0,
    null,
    'EXCLUSIVE',
    true,
    true,
    true,
    true,
    JSON.stringify(['Pcs/maniquin-harvey-specter.png']),
    JSON.stringify(['Pcs/maniquin-harvey-specter.png']),
    JSON.stringify(['Suits']),
    JSON.stringify(['M', 'L', 'XL']),
    210,
    'Suits'
  ];

  if (aliasRows.rows.length) {
    const canonical = aliasRows.rows[0];
    await query(`
      UPDATE products 
      SET name=$2, price=$3, description=$4, discount_percent=$5, sale_end_at=$6, badge=$7, featured=$8, active=$9, hide_price=$10, hide_storefront=$11, images_json=$12, images_thumb_json=$13, categories_json=$14, sizes_json=$15, sort_order=$16, category=$17, sale_start_at=CURRENT_TIMESTAMP
      WHERE id=$1
    `, [canonical.id, ...heroData]);
    if (aliasRows.rows.length > 1) {
      const duplicateIds = aliasRows.rows.slice(1).map((row) => Number(row.id)).filter(Number.isFinite);
      if (duplicateIds.length) {
        await query('DELETE FROM products WHERE id = ANY($1::int[])', [duplicateIds]);
      }
    }
  } else {
    await query(`
      INSERT INTO products(name, price, description, discount_percent, sale_end_at, badge, featured, active, hide_price, hide_storefront, images_json, images_thumb_json, categories_json, sizes_json, sort_order, category)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    `, heroData);
  }

  const midnightName = 'Midnight Sovereign Tuxedo';
  const midnightData = [
    165000,
    'A commanding black tuxedo cut for evening dominance and ceremonial precision.',
    0,
    null,
    'LIMITED',
    true,
    true,
    false,
    false,
    JSON.stringify(['midnight-sovereign-tuxedo.jpeg']),
    JSON.stringify(['midnight-sovereign-tuxedo.jpeg']),
    JSON.stringify(['Suits']),
    JSON.stringify(['S', 'M', 'L', 'XL']),
    206,
    'Suits'
  ];
  const existingMidnight = await query('SELECT id FROM products WHERE LOWER(name)=LOWER($1) ORDER BY id ASC', [midnightName]);
  if (existingMidnight.rows.length) {
    await query(`
      UPDATE products
      SET price=$2, description=$3, discount_percent=$4, sale_end_at=$5, badge=$6, featured=$7, active=$8, hide_price=$9, hide_storefront=$10, images_json=$11, images_thumb_json=$12, categories_json=$13, sizes_json=$14, sort_order=$15, category=$16, sale_start_at=CURRENT_TIMESTAMP
      WHERE id=$1
    `, [existingMidnight.rows[0].id, ...midnightData]);
  }

  for (const p of DEFAULT_PRODUCTS) {
    const key = String(p.name || '').trim().toLowerCase();
    if (!key) continue;
    const normalizedSort = preferredSortOrder(p.name, p.sort_order);
    const existing = await query('SELECT id FROM products WHERE LOWER(name)=LOWER($1) ORDER BY id ASC', [p.name]);
    if (existing.rows.length) continue;
    await query(
      'INSERT INTO products(name, price, description, badge, featured, active, category, images_json, images_thumb_json, categories_json, sizes_json, sort_order, hide_price, hide_storefront, discount_percent, sale_end_at, sale_start_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)',
      [
        p.name,
        Number(p.price || 0),
        p.description || null,
        p.badge || 'None',
        !!p.featured,
        p.active !== false,
        p.category || null,
        JSON.stringify(Array.isArray(p.images) ? p.images : []),
        JSON.stringify(Array.isArray(p.images) ? p.images : []),
        JSON.stringify([p.category || 'Accessories']),
        JSON.stringify(Array.isArray(p.sizes) ? p.sizes : []),
        normalizedSort,
        !!p.hidePrice,
        !!p.hideStorefront,
        Number(p.discount_percent || 0),
        p.sale_end_at || null,
        p.sale_end_at ? new Date().toISOString() : null
      ]
    );
  }
}

async function nextTopSortOrder() {
  const r = await query('SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM products');
  const n = Number(r.rows[0]?.max_sort || 0) + 1;
  return Number.isInteger(n) && n > 0 ? n : 1;
}

async function shiftSortOrdersForInsert(targetSort, excludeId = null) {
  const cleanSort = Number.isInteger(Number(targetSort)) && Number(targetSort) > 0 ? Number(targetSort) : 1;
  if (excludeId === null || typeof excludeId === 'undefined') {
    await query('UPDATE products SET sort_order = COALESCE(sort_order,0) + 1 WHERE COALESCE(sort_order,0) >= $1', [cleanSort]);
    return;
  }
  await query('UPDATE products SET sort_order = COALESCE(sort_order,0) + 1 WHERE COALESCE(sort_order,0) >= $1 AND id <> $2', [cleanSort, Number(excludeId)]);
}

app.get('/api/products', async (req, res) => {
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const catPlaceholders = CATEGORY_BLACKLIST.map((_, i) => `$${i + 1}`).join(',');
    const whereClauses = [];
    if (catPlaceholders) {
      whereClauses.push(`COALESCE(LOWER(category),'') NOT IN (${catPlaceholders})`);
      whereClauses.push(`NOT EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(COALESCE(categories_json,'[]')::jsonb) AS c(val)
        WHERE LOWER(c.val) IN (${catPlaceholders})
      )`);
    }
    const whereClause = whereClauses.length ? `WHERE ${whereClauses.join('\n        AND ')}` : '';
    const sql = `SELECT id, name, price, description, badge, featured, active, created_at, category, images_json, images_thumb_json, categories_json, sizes_json, sort_order, hide_price, hide_storefront, sold_out, discount_percent, sale_end_at, sale_start_at
      FROM products
      ${whereClause}
      ORDER BY sort_order DESC NULLS LAST, created_at DESC`;
    const params = CATEGORY_BLACKLIST.length ? CATEGORY_BLACKLIST : [];
    const r = await query(sql, params);
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const includeInactive = String(req.query.include_inactive || '').toLowerCase();
    const withInactive = includeInactive === '1' || includeInactive === 'true' || includeInactive === 'yes';
    const r = await query(
      withInactive
        ? 'SELECT id, name, icon, sort_order, active, created_at FROM categories ORDER BY sort_order ASC, name ASC'
        : 'SELECT id, name, icon, sort_order, active, created_at FROM categories WHERE active = true ORDER BY sort_order ASC, name ASC'
    );
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.post('/api/categories', async (req, res) => {
  const { name, icon, sort_order, active } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) { res.status(400).json({ error: 'invalid_payload' }); return; }
  const cleanIcon = typeof icon === 'string' && icon.trim() ? icon.trim() : 'fa-tag';
  const cleanSort = Number.isFinite(Number(sort_order)) ? Number(sort_order) : 100;
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const exists = await query('SELECT id FROM categories WHERE LOWER(name) = LOWER($1)', [cleanName]);
    if (exists.rows.length) { res.status(409).json({ error: 'category_exists' }); return; }
    const r = await query(
      'INSERT INTO categories(name, icon, sort_order, active) VALUES ($1,$2,$3,$4) RETURNING id, name, icon, sort_order, active, created_at',
      [cleanName, cleanIcon, cleanSort, active === false ? false : true]
    );
    broadcast('categories_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.put('/api/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, icon, sort_order, active } = req.body || {};
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) { res.status(400).json({ error: 'invalid_payload' }); return; }
  const cleanIcon = typeof icon === 'string' && icon.trim() ? icon.trim() : 'fa-tag';
  const cleanSort = Number.isFinite(Number(sort_order)) ? Number(sort_order) : 100;
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const exists = await query('SELECT id FROM categories WHERE LOWER(name) = LOWER($1) AND id <> $2', [cleanName, id]);
    if (exists.rows.length) { res.status(409).json({ error: 'category_exists' }); return; }
    const r = await query(
      'UPDATE categories SET name=$1, icon=$2, sort_order=$3, active=$4 WHERE id=$5 RETURNING id, name, icon, sort_order, active, created_at',
      [cleanName, cleanIcon, cleanSort, active === false ? false : true, id]
    );
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    broadcast('categories_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.delete('/api/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const target = await query('SELECT id, name FROM categories WHERE id=$1', [id]);
    if (!target.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    const catName = target.rows[0].name;
    const inUse = await query(
      `SELECT COUNT(*)::int AS count
       FROM products
       WHERE category = $1
          OR EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(COALESCE(categories_json, '[]')::jsonb) AS c(val)
            WHERE c.val = $1
          )`,
      [catName]
    );
    if (Number(inUse.rows[0]?.count || 0) > 0) {
      res.status(409).json({ error: 'category_in_use', count: Number(inUse.rows[0].count || 0) });
      return;
    }
    await query('DELETE FROM categories WHERE id=$1', [id]);
    broadcast('categories_updated', {});
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.post('/api/products', async (req, res) => {
  const { name, price, description, badge, featured, active, category, images, imagesThumb, categories, sizes, sort_order, hide_price, hide_storefront, sold_out, discount_percent, sale_end_at } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanPrice = Number(price);
  if (!cleanName || !Number.isFinite(cleanPrice)) {
    res.status(400).json({ error: 'invalid_payload' });
    return;
  }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const sortOrder = Number.isInteger(Number(sort_order)) && Number(sort_order) > 0 ? Number(sort_order) : await nextTopSortOrder();
    await shiftSortOrdersForInsert(sortOrder);
    const cleanCategories = Array.isArray(categories) && categories.length ? categories.map((x) => String(x || '').trim()).filter(Boolean) : [String(category || 'Accessories')];
    const cleanSizes = Array.isArray(sizes) ? sizes.map((x) => String(x || '').trim()).filter(Boolean) : [];
    const r = await query(
      'INSERT INTO products(name, price, description, badge, featured, active, category, images_json, images_thumb_json, categories_json, sizes_json, sort_order, hide_price, hide_storefront, sold_out, discount_percent, sale_end_at, sale_start_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id, name, price, description, badge, featured, active, created_at, category, images_json, images_thumb_json, categories_json, sizes_json, sort_order, hide_price, hide_storefront, sold_out, discount_percent, sale_end_at, sale_start_at',
      [cleanName, cleanPrice, description ?? null, badge ?? null, !!featured, active === false ? false : true, category || cleanCategories[0] || null, JSON.stringify(Array.isArray(images) ? images : []), JSON.stringify(Array.isArray(imagesThumb) ? imagesThumb : []), JSON.stringify(cleanCategories), JSON.stringify(cleanSizes), sortOrder, !!hide_price, !!hide_storefront, !!sold_out, Math.max(0, Math.min(95, Math.round(Number(discount_percent || 0)))), sale_end_at || null, sale_end_at ? new Date().toISOString() : null]
    );
    broadcast('products_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.put('/api/products/reorder', async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : null;
  if (!items || !items.length) { res.status(400).json({ error: 'invalid_payload' }); return; }
  const updates = [];
  for (const item of items) {
    const id = Number(item?.id);
    const sort = Number(item?.sort_order);
    if (!Number.isInteger(id) || !Number.isInteger(sort) || sort < 0) {
      res.status(400).json({ error: 'invalid_payload' });
      return;
    }
    updates.push({ id, sort });
  }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const row of updates) {
        await client.query('UPDATE products SET sort_order=$1 WHERE id=$2', [row.sort, row.id]);
      }
      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }
    broadcast('products_updated', {});
    res.json({ success: true, updated: updates.length });
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query('SELECT id, name, price, description, badge, featured, active, created_at, category, images_json, images_thumb_json, categories_json, sizes_json, sort_order, hide_price, hide_storefront, sold_out, discount_percent, sale_end_at, sale_start_at FROM products WHERE id=$1', [id]);
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, price, description, badge, featured, active, category, images, imagesThumb, categories, sizes, sort_order, hide_price, hide_storefront, sold_out, discount_percent, sale_end_at, sale_start_at } = req.body || {};
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanPrice = Number(price);
  if (!cleanName || !Number.isFinite(cleanPrice)) { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const sets = [
      { k: 'name', v: cleanName },
      { k: 'price', v: cleanPrice },
      { k: 'description', v: description ?? null },
      { k: 'badge', v: badge ?? null },
      { k: 'featured', v: !!featured },
      { k: 'active', v: active === false ? false : true },
      { k: 'category', v: category || null },
      { k: 'hide_price', v: !!hide_price },
      { k: 'hide_storefront', v: !!hide_storefront },
      { k: 'sold_out', v: !!sold_out },
      { k: 'discount_percent', v: Math.max(0, Math.min(95, Math.round(Number(discount_percent || 0)))) },
      { k: 'sale_end_at', v: sale_end_at || null }
    ];
    if (Number.isInteger(Number(sort_order))) sets.push({ k: 'sort_order', v: Number(sort_order) });
    const sortIncoming = Number.isInteger(Number(sort_order)) && Number(sort_order) > 0 ? Number(sort_order) : null;
    if (sortIncoming !== null) {
      await shiftSortOrdersForInsert(sortIncoming, id);
      const idx = sets.findIndex((s) => s.k === 'sort_order');
      if (idx >= 0) sets[idx].v = sortIncoming;
      else sets.push({ k: 'sort_order', v: sortIncoming });
    }
    if (Array.isArray(images)) sets.push({ k: 'images_json', v: JSON.stringify(images) });
    if (Array.isArray(imagesThumb)) sets.push({ k: 'images_thumb_json', v: JSON.stringify(imagesThumb) });
    if (Array.isArray(categories)) sets.push({ k: 'categories_json', v: JSON.stringify(categories.map((x) => String(x || '').trim()).filter(Boolean)) });
    if (Array.isArray(sizes)) sets.push({ k: 'sizes_json', v: JSON.stringify(sizes.map((x) => String(x || '').trim()).filter(Boolean)) });
    if (sale_end_at) {
      if (sale_start_at) {
        sets.push({ k: 'sale_start_at', v: sale_start_at });
      } else {
        // Only set start_at if we're turning ON a sale, leaving it as-is if it's already active
        // But since we don't fetch the old row here trivially, we'll let the user explicitly send one.
      }
    } else {
      sets.push({ k: 'sale_start_at', v: null }); // Clear start date if no sale
    }
    
    const cols = sets.map((s, i) => `${s.k}=$${i + 1}`).join(', ');
    const params = sets.map((s) => s.v);
    params.push(id);
    const sql = `UPDATE products SET ${cols} WHERE id=$${params.length} RETURNING id, name, price, description, badge, featured, active, created_at, category, images_json, images_thumb_json, categories_json, sizes_json, sort_order, hide_price, hide_storefront, sold_out, discount_percent, sale_end_at, sale_start_at`;
    const r = await query(sql, params);
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    broadcast('products_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query('DELETE FROM products WHERE id=$1 RETURNING id', [id]);
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    broadcast('products_updated', {});
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.get('/api/settings', async (req, res) => {
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query(`SELECT store_name, whatsapp_number, COALESCE(store_locations, '[]'::jsonb) AS store_locations FROM settings WHERE id=1`);
    const data = r.rows[0] || { store_name: 'Mabief Imperial Suits', whatsapp_number: '237675785003', store_locations: '[]' };
    // Ensure store_locations is parsed if it's a string
    if (typeof data.store_locations === 'string') {
      try {
        data.store_locations = JSON.parse(data.store_locations);
      } catch {
        data.store_locations = [];
      }
    }
    res.json(data);
  } catch (e) {
    console.error('settings_fetch_error', e);
    res.status(500).json({ error: 'db_error' });
  }
});

app.put('/api/settings', async (req, res) => {
  const { store_name, whatsapp_number, store_locations } = req.body || {};
  if (typeof store_name !== 'string' || typeof whatsapp_number !== 'string') { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const normalizedLocations = normalizeStoreLocationsPayload(store_locations || []);
    const r = await query(
      `UPDATE settings
       SET store_name=$1, whatsapp_number=$2, store_locations=$3::jsonb
       WHERE id=1
       RETURNING store_name, whatsapp_number, COALESCE(store_locations, '[]'::jsonb) AS store_locations`,
      [store_name, whatsapp_number, JSON.stringify(normalizedLocations)]
    );
    const data = r.rows[0] || {};
    if (typeof data.store_locations === 'string') {
      try {
        data.store_locations = JSON.parse(data.store_locations);
      } catch {
        data.store_locations = [];
      }
    }
    broadcast('settings_updated', {});
    res.json(data);
  } catch (e) {
    console.error('settings_update_error', e);
    res.status(500).json({ error: 'db_error' });
  }
});

app.get('/api/fees', async (req, res) => {
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query('SELECT city, fee_xaf FROM delivery_fees ORDER BY city ASC');
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.put('/api/fees', async (req, res) => {
  const { fees } = req.body || {};
  if (!Array.isArray(fees)) { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    for (const f of fees) {
      if (!f || typeof f.city !== 'string') continue;
      const v = Number(f.fee_xaf || 0);
      await query('INSERT INTO delivery_fees(city, fee_xaf) VALUES ($1,$2) ON CONFLICT (city) DO UPDATE SET fee_xaf=EXCLUDED.fee_xaf', [f.city, v]);
    }
    broadcast('fees_updated', {});
    const r = await query('SELECT city, fee_xaf FROM delivery_fees ORDER BY city ASC');
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.get('/api/socials', async (req, res) => {
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const includeInactive = String(req.query.include_inactive || '').toLowerCase();
    const withInactive = includeInactive === '1' || includeInactive === 'true' || includeInactive === 'yes';
    const r = await query(
      withInactive
        ? 'SELECT id, platform, url, icon, sort_order, active, created_at FROM socials ORDER BY sort_order ASC, platform ASC'
        : 'SELECT id, platform, url, icon, sort_order, active, created_at FROM socials WHERE active = true ORDER BY sort_order ASC, platform ASC'
    );
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.post('/api/socials', async (req, res) => {
  const { platform, url, icon, sort_order, active } = req.body || {};
  const cleanPlatform = typeof platform === 'string' ? platform.trim() : '';
  const cleanUrl = typeof url === 'string' ? url.trim() : '';
  const cleanIcon = normalizeIconClass(icon);
  const cleanSort = Number.isFinite(Number(sort_order)) ? Number(sort_order) : 100;
  if (!cleanPlatform || !isValidHttpUrl(cleanUrl)) { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query(
      'INSERT INTO socials(platform, url, icon, sort_order, active) VALUES ($1,$2,$3,$4,$5) RETURNING id, platform, url, icon, sort_order, active, created_at',
      [cleanPlatform, cleanUrl, cleanIcon, cleanSort, active === false ? false : true]
    );
    broadcast('socials_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.put('/api/socials/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { platform, url, icon, sort_order, active } = req.body || {};
  const cleanPlatform = typeof platform === 'string' ? platform.trim() : '';
  const cleanUrl = typeof url === 'string' ? url.trim() : '';
  const cleanIcon = normalizeIconClass(icon);
  const cleanSort = Number.isFinite(Number(sort_order)) ? Number(sort_order) : 100;
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  if (!cleanPlatform || !isValidHttpUrl(cleanUrl)) { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query(
      'UPDATE socials SET platform=$1, url=$2, icon=$3, sort_order=$4, active=$5 WHERE id=$6 RETURNING id, platform, url, icon, sort_order, active, created_at',
      [cleanPlatform, cleanUrl, cleanIcon, cleanSort, active === false ? false : true, id]
    );
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    broadcast('socials_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.delete('/api/socials/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query('DELETE FROM socials WHERE id=$1 RETURNING id', [id]);
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    broadcast('socials_updated', {});
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.get('/api/testimonials', async (req, res) => {
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const includeInactive = String(req.query.include_inactive || '') === '1';
    const r = await query(
      includeInactive
        ? 'SELECT id, name, city, message, rating, sort_order, active, created_at FROM testimonials ORDER BY sort_order ASC, created_at DESC'
        : 'SELECT id, name, city, message, rating, sort_order, active, created_at FROM testimonials WHERE active = true ORDER BY sort_order ASC, created_at DESC'
    );
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.post('/api/testimonials', async (req, res) => {
  const { name, city, message, rating, sort_order } = req.body || {};
  if (typeof name !== 'string' || typeof city !== 'string' || typeof message !== 'string') { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const cleanSort = Number.isFinite(Number(sort_order)) ? Number(sort_order) : 100;
    const r = await query('INSERT INTO testimonials(name, city, message, rating, sort_order) VALUES ($1,$2,$3,$4,$5) RETURNING id, name, city, message, rating, sort_order, active, created_at', [name, city, message, Number(rating || 5), cleanSort]);
    broadcast('testimonials_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.put('/api/testimonials/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, city, message, rating, active, sort_order } = req.body || {};
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  if (typeof name !== 'string' || typeof city !== 'string' || typeof message !== 'string') { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const cleanSort = Number.isFinite(Number(sort_order)) ? Number(sort_order) : 100;
    const r = await query('UPDATE testimonials SET name=$1, city=$2, message=$3, rating=$4, active=$5, sort_order=$6 WHERE id=$7 RETURNING id, name, city, message, rating, sort_order, active, created_at', [name, city, message, Number(rating || 5), active === false ? false : true, cleanSort, id]);
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    broadcast('testimonials_updated', {});
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.delete('/api/testimonials/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { res.status(404).json({ error: 'not_found' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query('UPDATE testimonials SET active=false WHERE id=$1 RETURNING id', [id]);
    if (!r.rows.length) { res.status(404).json({ error: 'not_found' }); return; }
    broadcast('testimonials_updated', {});
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query('SELECT id, date, customer, phone, city, method, address, notes, subtotal, delivery_fee, total FROM orders ORDER BY date DESC');
    const orders = r.rows;
    for (const o of orders) {
      const items = await query('SELECT name, size, qty, price, original_price, discount_percent FROM order_items WHERE order_id=$1 ORDER BY id ASC', [o.id]);
      o.items = items.rows;
    }
    res.json(orders);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

app.post('/api/orders', async (req, res) => {
  const { customer, phone, city, method, address, notes, items, subtotal, delivery_fee, total } = req.body || {};
  if (typeof customer !== 'string' || typeof phone !== 'string' || typeof city !== 'string' || typeof method !== 'string' || !Array.isArray(items)) { res.status(400).json({ error: 'invalid_payload' }); return; }
  try {
    if (!hasDb) { res.status(503).json({ error: 'no_db' }); return; }
    const r = await query('INSERT INTO orders(customer, phone, city, method, address, notes, subtotal, delivery_fee, total) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, date, customer, phone, city, method, address, notes, subtotal, delivery_fee, total', [customer, phone, city, method, address || null, notes || null, Number(subtotal || 0), Number(delivery_fee || 0), Number(total || 0)]);
    const o = r.rows[0];
    for (const it of items) {
      await query(
        'INSERT INTO order_items(order_id, name, size, qty, price, original_price, discount_percent) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [o.id, String(it.name || ''), String(it.size || ''), Number(it.qty || 1), Number(it.price || 0), Number(it.original_price || it.price || 0), Math.max(0, Math.min(95, Math.round(Number(it.discount_percent || 0))))]
      );
    }
    broadcast('orders_updated', {});
    res.json(o);
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});

let clients = [];
function broadcast(type, payload) {
  const data = JSON.stringify(payload || {});
  clients.forEach((res) => {
    try {
      res.write(`event: ${type}\n`);
      res.write(`data: ${data}\n\n`);
    } catch {}
  });
}

app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(':\n\n');
  const t = setInterval(() => { try { res.write(':\n\n'); } catch {} }, 30000);
  clients.push(res);
  req.on('close', () => {
    clearInterval(t);
    clients = clients.filter((x) => x !== res);
  });
});

app.post('/api/upload', upload.array('files'), async (req, res) => {
  try {
    const files = req.files;
    if (!files || !files.length) { res.status(400).json({ error: 'no_files' }); return; }
    const cloud = process.env.CLOUDINARY_CLOUD_NAME;
    const key = process.env.CLOUDINARY_API_KEY;
    const secret = process.env.CLOUDINARY_API_SECRET;
    const preset = process.env.CLOUDINARY_UPLOAD_PRESET;
    if (!cloud || (!preset && (!key || !secret))) {
      res.status(400).json({ error: 'cloudinary_not_configured', urls: [], thumbs: [] });
      return;
    }
    const outUrls = [];
    const outThumbs = [];
    for (const file of files) {
      const url = `https://api.cloudinary.com/v1_1/${cloud}/image/upload`;
      const fd = new FormData();
      fd.append('file', new Blob([file.buffer], { type: file.mimetype }), file.originalname);
      fd.append('folder', 'mabief');
      fd.append('eager', 'c_limit,w_300');
      if (preset) {
        fd.append('upload_preset', preset);
      } else {
        const ts = Math.floor(Date.now() / 1000);
        const sigBase = `timestamp=${ts}${secret}`;
        const sig = crypto.createHash('sha1').update(sigBase).digest('hex');
        fd.append('timestamp', String(ts));
        fd.append('api_key', key);
        fd.append('signature', sig);
      }
      const r = await fetch(url, { method: 'POST', body: fd });
      const j = await r.json();
      if (j.secure_url) {
        outUrls.push(j.secure_url);
        const eagerUrl = Array.isArray(j.eager) && j.eager[0]?.secure_url ? j.eager[0].secure_url : j.secure_url;
        outThumbs.push(eagerUrl);
      }
    }
    res.json({ urls: outUrls, thumbs: outThumbs });
  } catch (e) {
    res.status(500).json({ error: 'upload_error' });
  }
});

const port = process.env.PORT || 3000;
if (!process.env.DATABASE_URL) console.warn('DATABASE_URL is not set');
if (!process.env.SESSION_SECRET) console.warn('SESSION_SECRET is not set');

ensure()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server listening on ${port}`);
    });
  })
  .catch((e) => {
    console.error('Startup failed', e);
    process.exit(1);
  });
