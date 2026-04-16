const K = {
  p: 'mabief_products',
  c: 'mabief_cart',
  w: 'mabief_wishlist',
  o: 'mabief_orders',
  t: 'mabief_testimonials',
  s: 'mabief_settings',
  a: 'mabief_admin_session',
  e: 'mabief_events'
};

const CATEGORY_BLACKLIST = new Set(['blaz', 'blaz accessories']);
const LS_FALLBACK_KEYS = [K.p, K.c, K.w, K.o, K.t, K.s, K.e, K.a];
let dataMode = 'db';
let dataModeReason = '';
let localFallbackSeeded = false;
const emitDataMode = (mode, reason = '') => {
  if (typeof window === 'object' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('db_mode_changed', { detail: { mode, reason } }));
    } catch (err) {
      console.warn('emitDataMode_error', err);
    }
  }
};
const clearLocalFallbackStore = () => {
  LS_FALLBACK_KEYS.forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      console.warn('clearLocalFallbackStore_error', err);
    }
  });
};
const setDataMode = (mode = 'db', reason = '') => {
  const normalized = mode === 'local' ? 'local' : 'db';
  if (dataMode === normalized && dataModeReason === reason) return;
  dataMode = normalized;
  dataModeReason = reason;
  emitDataMode(dataMode, reason);
};
window.getDataMode = () => dataMode;
window.isLocalFailoverMode = () => dataMode === 'local';
function ensureLocalFallbackSeeded() {
  if (localFallbackSeeded) return;
  seed();
  localFallbackSeeded = true;
}
function activateLocalFallback(reason = 'local_fallback') {
  ensureLocalFallbackSeeded();
  read();
  setDataMode('local', reason);
}

const SYSTEM_CAT = [
  { name: 'All', icon: 'fa-border-all', system: true, sort: -1000 },
  { name: 'New Arrivals', icon: 'fa-sparkles', system: true, sort: -900 }
];
const DEFAULT_CATEGORY_META = [
  { id: 'cat_suits', name: 'Suits', icon: 'fa-user-tie', sort_order: 10, active: true },
  { id: 'cat_women_suits', name: 'Women Suits', icon: 'fa-person-dress', sort_order: 20, active: true },
  { id: 'cat_shirts', name: 'Shirts', icon: 'fa-shirt', sort_order: 30, active: true },
  { id: 'cat_ties', name: 'Ties', icon: 'fa-ribbon', sort_order: 40, active: true },
  { id: 'cat_shoes', name: 'Shoes', icon: 'fa-shoe-prints', sort_order: 50, active: true },
  { id: 'cat_packages', name: 'Packages', icon: 'fa-gift', sort_order: 60, active: true },
  { id: 'cat_accessories', name: 'Accessories', icon: 'fa-crown', sort_order: 70, active: true }
];

const SZ = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const DELIVERY_MATRIX = Object.freeze([
  { city: 'Douala', fee: 3000 },
  { city: 'Bafoussam', fee: 3500 },
  { city: 'Kribi', fee: 4000 },
  { city: 'Bamenda', fee: 4500 },
  { city: 'Garoua', fee: 8000 }
]);
const DELIVERY_FEE_DEFAULTS = DELIVERY_MATRIX.reduce((acc, row) => {
  acc[row.city] = Number(row.fee || 0);
  return acc;
}, {});
const DEFAULT_SOCIALS = [
  { id: 'soc_facebook', platform: 'Facebook', url: 'https://facebook.com/', icon: 'fa-brands fa-facebook', sort_order: 10, active: true },
  { id: 'soc_instagram', platform: 'Instagram', url: 'https://instagram.com/', icon: 'fa-brands fa-instagram', sort_order: 20, active: true }
];

const PH = `data:image/svg+xml;utf8,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 620'><rect fill='#0a0a0a' width='500' height='620'/><path d='M130 560h240L332 220l43-92-36-36-42 35h-94l-42-35-36 36 43 92z' fill='none' stroke='#c9a84c' stroke-width='6'/><path d='M250 129v428' stroke='#c9a84c' stroke-width='4'/><text x='50%' y='90%' fill='#f5f0e8' text-anchor='middle' font-family='serif' font-size='28'>MABIEF IMPERIAL</text></svg>")}`;
const IMG = {
  logos: {
    white: 'Pcs/White Logo.jpeg',
    black: 'Pcs/Black Logo.jpeg',
    flyer: 'Pcs/Flyer.jpeg'
  },
  products: {
    'The Specter: Executive Power Edition': 'Pcs/maniquin-harvey-specter.png',
    'The Specter: Executive Power': 'Pcs/maniquin-harvey-specter.png',
    'Harvey Specter: Sovereign Command': 'Pcs/maniquin-harvey-specter.png',
    'Midnight Sovereign Tuxedo': 'midnight-sovereign-tuxedo.jpeg',
    'Empress Signature Women Suit': 'Pcs/empress-signature-women-suit.jpg',
    'Ivory Regent Shirt': 'Pcs/ivory-regent-shirt.jpg',
    'Royal Silk Tie - Obsidian': 'Pcs/royal-silk-tie-obsidian.jpg',
    'Cameroon Classic Brogues': 'Pcs/cameroon-classic-brogues.jpg',
    'Imperial Crest Cufflinks': 'Pcs/imperial-crest-cufflinks.jpg',
    'Executive Leather Belt': 'Pcs/executive-leather-belt.jpg',
    'SILVER PACKAGE': 'Pcs/silver-package.jpg',
    'GOLD PACKAGE': 'Pcs/gold-package.jpg',
    'DIAMOND PACKAGE': 'Pcs/diamond-package.jpg',
    'Classic Wedding Suit': 'Classic Wedding Suit.jpeg',
    'Royal Black Tuxedo': 'Tuxedo.jpeg',
    'Complete Suit Set': 'Complete Suit.jpeg',
    'Women Signature Suit': 'Women Suit.png',
    'White Imperial Shirt': 'White Shirts.jpeg',
    'Gift Shirt Collection': 'Gift shirts.jpeg',
    'Heritage Silk Tie': 'Tie.jpeg',
    'Mark James Leather Shoe': 'Mark James Shoe.jpg',
    'Shirt Tie and Cufflinks Set': 'Shirt, tie and Cufflinks.jpeg',
    'Full Suit Package': 'Full Suit package.jpeg',
    'Classic Cufflinks': 'Cufflinks.jpeg',
    'Executive Classic Belt': 'Belt.jpg'
  }
};

const HERO_FEATURE_PRODUCT_NAME = 'The Specter: Executive Power';
const HERO_FEATURE_PRODUCT_ALIASES = new Set([
  'the specter: executive power edition',
  'harvey specter: sovereign command',
  HERO_FEATURE_PRODUCT_NAME.toLowerCase()
]);

/* Global Scroll Behavior for Auto-hiding Scrollbars */
let globalScrollTimer;
document.addEventListener('scroll', (e) => {
  const target = (e.target === document) ? document.body : e.target;
  if (!target || !target.classList) return;
  
  target.classList.add('is-scrolling');
  clearTimeout(target._scrollTimeout);
  
  target._scrollTimeout = setTimeout(() => {
    target.classList.remove('is-scrolling');
  }, 1000);
}, true);


function normalizeHeroProduct(row) {
  if (!row || typeof row !== 'object') return row;
  const out = { ...row };
  const n = String(out.name || '').trim().toLowerCase();
  const firstImage = String((out.images && out.images[0]) || '').trim().toLowerCase();
  const isHero = HERO_FEATURE_PRODUCT_ALIASES.has(n) || (n.includes('the specter') && n !== 'midnight sovereign tuxedo') || firstImage.includes('maniquin-harvey-specter.png');
  if (!isHero) return out;
  
  // Apply defaults only if they are missing
  out.name = HERO_FEATURE_PRODUCT_NAME;
  if (out.hidePrice === undefined) out.hidePrice = true;
  if (out.hideStorefront === undefined) out.hideStorefront = true;
  if (!out.images || !out.images.length) out.images = ['Pcs/maniquin-harvey-specter.png'];
  if (out.discountPercent === undefined) out.discountPercent = 0;
  return out;
}

const PRODUCT_CATALOG = [
  { name: 'Classic Wedding Suit', category: 'Suits', price: 150000, discountPercent: 0, saleEndsAt: '', badge: 'NEW', rating: 5, featured: true, active: true, sortOrder: 0, description: 'Premium wedding suit tailored for formal ceremonies and timeless photos.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: HERO_FEATURE_PRODUCT_NAME, category: 'Suits', price: 165000, discountPercent: 0, saleEndsAt: '', badge: 'EXCLUSIVE', rating: 5, featured: true, active: true, hidePrice: true, hideStorefront: true, sortOrder: 1, description: 'Power tailored into presence. Silent authority. Unmistakable command.', sizes: ['M', 'L', 'XL'], customSize: true },
  { name: 'Midnight Sovereign Tuxedo', category: 'Suits', price: 165000, discountPercent: 0, saleEndsAt: '', badge: 'LIMITED', rating: 5, featured: true, active: true, sortOrder: 2, description: 'A commanding black tuxedo cut for evening dominance and ceremonial precision.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'Royal Black Tuxedo', category: 'Suits', price: 165000, discountPercent: 0, saleEndsAt: '', badge: 'LIMITED', rating: 5, featured: true, active: true, sortOrder: 3, description: 'Refined black tuxedo with sharp shoulder structure for elite evening style.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'Women Signature Suit', category: 'Women Suits', price: 45000, badge: 'NEW', rating: 5, featured: true, active: true, sortOrder: 3, description: 'Elegant women suit cut with premium structure for executive and event looks.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'Empress Signature Women Suit', category: 'Women Suits', price: 45000, badge: 'NEW', rating: 5, featured: true, active: true, sortOrder: 4, description: 'Tailored women suit with sharp structure and luxury finish for executive elegance.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'Mark James Leather Shoe', category: 'Shoes', price: 55000, badge: 'BESTSELLER', rating: 5, featured: true, active: true, sortOrder: 5, description: 'Luxury leather shoe designed for comfort, polish, and long event wear.', sizes: ['40', '41', '42', '43', '44'], customSize: false },
  { name: 'Cameroon Classic Brogues', category: 'Shoes', price: 55000, badge: 'BESTSELLER', rating: 5, featured: false, active: true, sortOrder: 6, description: 'Italian leather brogues engineered for timeless elegance.', sizes: ['40', '41', '42', '43', '44'], customSize: false },
  { name: 'White Imperial Shirt', category: 'Shirts', price: 20000, badge: 'NEW', rating: 4, featured: false, active: true, sortOrder: 7, description: 'Clean white formal shirt crafted to pair seamlessly with suits and ties.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'Ivory Regent Shirt', category: 'Shirts', price: 15000, badge: 'NEW', rating: 4, featured: false, active: true, sortOrder: 8, description: 'Breathable premium cotton shirt with imperial cuff detail.', sizes: SZ.slice(1, 6), customSize: true },
  { name: 'Gift Shirt Collection', category: 'Shirts', price: 15000, badge: 'LIMITED', rating: 4, featured: false, active: true, sortOrder: 9, description: 'Gift-ready shirt collection curated for birthdays, weddings, and corporate surprises.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'Heritage Silk Tie', category: 'Ties', price: 4000, badge: 'NEW', rating: 5, featured: false, active: true, sortOrder: 10, description: 'Smooth silk tie with a rich finish for premium formal styling.', sizes: [], customSize: false },
  { name: 'Royal Silk Tie - Obsidian', category: 'Ties', price: 15000, badge: 'LIMITED', rating: 5, featured: true, active: true, sortOrder: 11, description: 'Pure silk tie with signature gold threading.', sizes: [], customSize: false },
  { name: 'Classic Cufflinks', category: 'Accessories', price: 9000, badge: 'NEW', rating: 4, featured: false, active: true, sortOrder: 12, description: 'Classic polished cufflinks that complete formal shirts with class.', sizes: [], customSize: false },
  { name: 'Imperial Crest Cufflinks', category: 'Accessories', price: 9000, badge: 'NEW', rating: 4, featured: true, active: true, sortOrder: 13, description: 'Gold-toned engraved cufflinks inspired by regal insignia.', sizes: [], customSize: false },
  { name: 'Executive Classic Belt', category: 'Accessories', price: 65000, badge: 'None', rating: 4, featured: false, active: true, sortOrder: 14, description: 'Structured leather belt for polished office and event combinations.', sizes: ['S', 'M', 'L', 'XL'], customSize: false },
  { name: 'Executive Leather Belt', category: 'Accessories', price: 22000, badge: 'None', rating: 4, featured: false, active: true, sortOrder: 15, description: 'Premium leather belt with brushed brass buckle.', sizes: ['S', 'M', 'L', 'XL'], customSize: false },
  { name: 'Shirt Tie and Cufflinks Set', category: 'Packages', price: 25000, badge: 'NEW', rating: 5, featured: true, active: true, sortOrder: 16, description: 'Gift package with shirt, tie, and cufflinks for quick premium styling.', sizes: ['S', 'M', 'L', 'XL'], customSize: false },
  { name: 'SILVER PACKAGE', category: 'Packages', price: 65000, badge: 'NEW', rating: 5, featured: false, active: true, sortOrder: 17, description: 'Premium Shirt\nElegant Tie\nClassic Cufflinks\nSimple. Clean. Timeless.', sizes: [], customSize: false },
  { name: 'Full Suit Package', category: 'Packages', price: 100000, badge: 'BESTSELLER', rating: 5, featured: true, active: true, sortOrder: 18, description: 'Complete suit package prepared for weddings, corporate events, and gifting.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'GOLD PACKAGE', category: 'Packages', price: 180000, badge: 'BESTSELLER', rating: 5, featured: true, active: true, sortOrder: 19, description: 'Complete Suit (Jacket & Trousers)\nConfidence in every stitch.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'DIAMOND PACKAGE', category: 'Packages', price: 245000, badge: 'LIMITED', rating: 5, featured: true, active: true, sortOrder: 20, description: 'Premium Shirt\nStylish Tie\nComplete Suit\nElegant Cufflinks\nMatching Belt\nBonus Accessories\nThe ultimate gift for him.', sizes: ['S', 'M', 'L', 'XL'], customSize: true },
  { name: 'Complete Suit Set', category: 'Suits', price: 11000, badge: 'None', rating: 4, featured: false, active: true, sortOrder: 21, description: 'Well-balanced full suit set ideal for daily corporate and formal use.', sizes: ['S', 'M', 'L', 'XL'], customSize: true }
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

function buildCatalogProductsForLocal() {
  return PRODUCT_CATALOG.map((p) => ({
    ...p,
    sortOrder: preferredSortOrder(p.name, p.sortOrder),
    id: id('p'),
    images: [IMG.products[p.name] || PH],
    discountPercent: normalizeDiscountPercent(p.discountPercent),
    saleEndsAt: normalizeSaleEndsAt(p.saleEndsAt)
  }));
}

let S = {
  p: [],
  c: [],
  w: [],
  o: [],
  t: [],
  cats: [],
  e: [],
  set: {},
  cat: 'All',
  qp: null,
  qq: 1,
  qi: 0,
  ti: 0,
  cf: null
};

const g = (i) => document.getElementById(i);
const j = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const r = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null') ?? f;
  } catch {
    return f;
  }
};

function sha256HexFallback(ascii) {
  function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate += 1) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i += 1) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;
  for (let j = 0; j < words.length;) {
    const w = words.slice(j, j += 16);
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i += 1) {
      const i2 = i + j;
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0], e = hash[4];
      const temp1 = hash[7]
        + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
        + ((e & hash[5]) ^ (~e & hash[6]))
        + k[i]
        + (w[i] = (i < 16) ? w[i] : (
          w[i - 16]
          + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
          + w[i - 7]
          + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
        ) | 0);
      const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
        + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i += 1) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    for (let j = 3; j + 1; j -= 1) {
      const b = (hash[i] >> (j * 8)) & 255;
      out += ((b < 16) ? 0 : '') + b.toString(16);
    }
  }
  return out;
}

const h = (s) => {
  const raw = typeof CryptoJS !== 'undefined' && CryptoJS.SHA256
    ? CryptoJS.SHA256(String(s)).toString()
    : sha256HexFallback(String(s));
  return String(raw).toLowerCase().slice(0, 64).padStart(64, '0');
};

const ep = (s) => {
  if (typeof CryptoJS !== 'undefined' && CryptoJS.AES) {
    return CryptoJS.AES.encrypt(s, ENCRYPT_KEY).toString();
  }
  return s;
};

const dp = (s) => {
  if (typeof CryptoJS !== 'undefined' && CryptoJS.AES) {
    try {
      return CryptoJS.AES.decrypt(s, ENCRYPT_KEY).toString(CryptoJS.enc.Utf8);
    } catch (e) {
      return s;
    }
  }
  return s;
};

const id = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`;
const fx = (v) => `XAF ${Number(v || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
const normalizeDiscountPercent = (value) => {
  const n = Math.round(Number(value || 0));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(95, n));
};
const normalizeSaleEndsAt = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';

  const clean = raw.replace(' ', 'T');
  const hasExplicitTimezone = /(?:Z|[+-]\d{2}:\d{2}|[+-]\d{4})$/i.test(clean);
  if (hasExplicitTimezone) {
    const t = Date.parse(clean);
    return Number.isFinite(t) ? new Date(t).toISOString() : '';
  }

  const dateTimeMatch = clean.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/
  );
  if (!dateTimeMatch) return '';

  const [, year, month, day, hour = '00', minute = '00', second = '00', milli = '0'] = dateTimeMatch;
  const local = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
    Number(String(milli).padEnd(3, '0').slice(0, 3))
  );
  const t = local.getTime();
  return Number.isFinite(t) ? new Date(t).toISOString() : '';
};

const saleCountdownParts = (saleEndsAt, startAt = null, now = Date.now()) => {
  const end = Date.parse(String(saleEndsAt || ''));
  if (!Number.isFinite(end)) return null;
  
  // Use normalizeSaleEndsAt for ISO strings, or direct number parsing for timestamps
  let start = null;
  if (startAt) {
    const rawStr = String(startAt).trim();
    // Check if it's a numeric timestamp
    if (/^\d{10,13}$/.test(rawStr)) {
      start = Number(rawStr);
    } else {
      const startIso = normalizeSaleEndsAt(rawStr);
      if (startIso) start = Date.parse(startIso);
    }
  }
  
  // If we couldn't parse start, or it's invalid, default to 24h before end
  if (!Number.isFinite(start)) start = end - 86400000;
  
  // REBUILT 20% RULE: 
  // Red Alert triggers strictly based on the 20% ratio of the total sale duration.
  // This ensures it works accurately for any time scale (days, hours, or minutes).
  const actualDurationMs = Math.max(1, end - start);
  
  // PATCH: Remove cap, use true duration for 20% rule
  // If actual duration is less than 1 minute, set minimum to 1 minute to avoid instant red alert
  const minDurationMs = 60000; // 1 minute
  const totalDurationMs = Math.max(actualDurationMs, minDurationMs);
  
  const remainingMs = Math.max(0, end - now);
  
  const totalSeconds = Math.floor(remainingMs / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const seconds = totalSeconds % 60;
  
  // Check if remaining ratio is 20% or less (true duration)
  const isRedAlert = !!(saleEndsAt && remainingMs > 0 && (remainingMs / totalDurationMs <= 0.2));
  
  return { 
    end, 
    remainingMs, 
    totalSeconds, 
    totalMinutes, 
    days, 
    hours, 
    minutes, 
    seconds, 
    active: remainingMs > 0,
    redAlert: isRedAlert
  };
};

const discountedPrice = (price, discountPercent = 0) => {
  const base = Math.max(0, Number(price || 0));
  const pct = normalizeDiscountPercent(discountPercent);
  if (!pct) return base;
  return Math.max(0, Math.round(base * (1 - (pct / 100))));
};

const productPricing = (product = {}, forceAdminMode = false) => {
  const isAdmin = forceAdminMode === true
    || (typeof window !== 'undefined'
      && window?.location?.hash
      && String(window.location.hash).toLowerCase().includes('admin'));

  const originalPrice = Math.max(0, Number(product?.price || 0));
  const isSoldOut = product?.sold_out === true || product?.soldOut === true || String(product?.sold_out) === '1' || String(product?.sold_out) === 'true';
  const discountPercent = normalizeDiscountPercent(product?.discountPercent ?? product?.discount_percent ?? 0);
  const hidePrice = !!product?.hidePrice;

  if (discountPercent <= 0) {
    return {
      originalPrice,
      discountPercent: 0,
      finalPrice: originalPrice,
      hasDiscount: false,
      saleEndsAt: null,
      timerActive: false,
      expired: false,
      countdown: null,
      isSoldOut
    };
  }

  const saleEndsAt = normalizeSaleEndsAt(product?.saleEndsAt || product?.sale_end_at || product?.sale_ends_at || '');
  const startAt = product?.saleStartAt || product?.sale_start_at || product?.createdAt || product?.created_at || null;

  const permanentDiscount = !saleEndsAt;
  const countdown = saleEndsAt ? saleCountdownParts(saleEndsAt, startAt) : null;
  const timerActive = !!(saleEndsAt && countdown);
  const expired = isAdmin ? false : !!(saleEndsAt && countdown && !countdown.active);

  // Permanent discount: if discountPercent > 0 but saleEndsAt is missing/empty, keep it active (never expires).
  // Admin mode: always show the discount (skip expiry checks).
  // Sold out: do not disable discount display.
  const hasDiscount = discountPercent > 0 && (isAdmin || permanentDiscount || !expired);

  const finalPrice = (!isAdmin && hidePrice)
    ? originalPrice
    : (hasDiscount ? discountedPrice(originalPrice, discountPercent) : originalPrice);

  return { originalPrice, discountPercent, finalPrice, hasDiscount, saleEndsAt, timerActive, expired, countdown, isSoldOut };
};
const st = (rating) => {
  const rValue = Math.max(1, Math.min(5, Number(rating || 1)));
  return '<div class="st">' + Array.from({ length: 5 }, (_, i) => `<i class="fa-${i < rValue ? 'solid' : 'regular'} fa-star"></i>`).join('') + '</div>';
};
const sortProductsByOrder = (list = []) => [...list].sort(
  (a, b) => Number(b.sortOrder ?? -999999) - Number(a.sortOrder ?? -999999) || String(a.name || '').localeCompare(String(b.name || ''))
);
const isBlacklistedCategoryName = (name = '') => CATEGORY_BLACKLIST.has(String(name || '').trim().toLowerCase());
const filterBlacklistedProducts = (list = []) => (Array.isArray(list) ? list : []).filter((p) => {
  const primary = String(p?.category || '').trim();
  const many = Array.isArray(p?.categories) ? p.categories : [];
  if (isBlacklistedCategoryName(primary)) return false;
  if (many.some((c) => isBlacklistedCategoryName(c))) return false;
  return true;
});
const parseJsonArraySafe = (value, fallback = []) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
};
const isValidSocialUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
const normalizeSocialIcon = (value) => {
  const raw = String(value || '').trim().replace(/[^a-z0-9\-\s]/gi, '');
  if (!raw) return 'fa-brands fa-linkedin';
  if (raw.includes('fa-brands') || raw.includes('fa-solid') || raw.includes('fa-regular')) return raw;
  if (raw.startsWith('fa-')) return `fa-brands ${raw}`;
  return 'fa-brands fa-linkedin';
};
const normalizeSocialEntries = (list = []) => {
  const rows = Array.isArray(list) ? list : [];
  const out = rows.map((s, i) => {
    const platform = String(s?.platform || s?.name || '').trim();
    const url = String(s?.url || '').trim();
    if (!platform || !isValidSocialUrl(url)) return null;
    return {
      id: String(s?.id || id('soc')),
      platform,
      url,
      icon: normalizeSocialIcon(s?.icon),
      sort_order: Number.isFinite(Number(s?.sort_order)) ? Number(s.sort_order) : (i + 1) * 10,
      active: s?.active !== false
    };
  }).filter(Boolean);
  return out.sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.platform).localeCompare(String(b.platform)));
};
const normalizeStoreLocations = (list = []) => {
  const rows = Array.isArray(list) ? list : [];
  const out = rows.map((loc, i) => {
    const store_name = String(loc?.store_name || loc?.name || '').trim();
    const address = String(loc?.address || '').trim();
    const lat = String(loc?.lat || '').trim();
    const lng = String(loc?.lng || '').trim();
    const directions_url = String(loc?.directions_url || '').trim();
    if (!store_name || !address || !lat || !lng) return null;
    return {
      id: String(loc?.id || id('loc')),
      store_name,
      address,
      lat,
      lng,
      directions_url,
      sort_order: Number.isFinite(Number(loc?.sort_order)) ? Number(loc.sort_order) : (i + 1) * 10,
      active: loc?.active !== false
    };
  }).filter(Boolean);
  return out.sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.store_name || '').localeCompare(String(b.store_name || '')));
};
const managedCategories = () => (Array.isArray(S.cats) ? S.cats : [])
  .filter((c) => c && c.active !== false && c.name && !isBlacklistedCategoryName(c.name))
  .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name).localeCompare(String(b.name)));
const storefrontCategories = () => [
  ...SYSTEM_CAT,
  ...managedCategories().map((c) => ({ name: c.name, icon: c.icon || 'fa-tag', system: false, id: c.id }))
];

function productEmoji(name = '', categories = []) {
  const n = (name || '').toLowerCase();
  const cats = Array.isArray(categories) ? categories.map((c) => (c || '').toLowerCase()) : [];
  if (cats.includes('suits') || cats.includes('women suits') || cats.includes('packages') || n.includes('suit') || n.includes('tuxedo') || n.includes('package')) return em('%F0%9F%A4%B5');
  if (cats.includes('shirts') || n.includes('shirt')) return em('%F0%9F%91%94');
  if (cats.includes('ties') || n.includes('tie')) return em('%F0%9F%91%94');
  if (cats.includes('shoes') || n.includes('shoe') || n.includes('brogue')) return em('%F0%9F%91%9E');
  if (cats.includes('accessories') || n.includes('cufflink') || n.includes('belt') || n.includes('pocket square')) return em('%F0%9F%92%BC');
  return em('%F0%9F%9B%8D');
}

const SUPER_ADMIN_USER = 'handler75';
const SUPER_ADMIN_PASS_HASH = h('BlackImp75');
const PROFILE_KEY = 'mabief_profile';
const SESSION_TIMEOUT = 2 * 60 * 60 * 1000;
const ENCRYPT_KEY = 'mabief_imperial_suits_2026';

const em = (utf8Hex) => decodeURIComponent(utf8Hex);
const EM = {
  star: em('%F0%9F%8C%9F'),
  person: em('%F0%9F%91%A4'),
  phone: em('%F0%9F%93%9E'),
  location: em('%F0%9F%93%8D'),
  calendar: em('%F0%9F%93%85'),
  clock: em('%E2%8F%B0'),
  handshake: em('%F0%9F%A4%9D'),
  target: em('%F0%9F%8E%AF'),
  alert: em('%F0%9F%9A%A8'),
  money: em('%F0%9F%92%B0'),
  chat: em('%F0%9F%92%AC'),
  ruler: em('%F0%9F%93%8F'),
  note: em('%F0%9F%93%9D'),
  bag: em('%F0%9F%9B%8D'),
  truck: em('%F0%9F%9A%9A'),
  gem: em('%F0%9F%92%8E'),
  package: em('%F0%9F%93%A6'),
  qty: em('%F0%9F%94%A2'),
  size: em('%F0%9F%93%8F'),
  card: em('%F0%9F%92%B3')
};

function dset() {
  return {
    storeName: 'Mabief Imperial Suits',
    whatsappNumber: '237675785003',
    storeLocations: [],
    deliveryFees: { ...DELIVERY_FEE_DEFAULTS },
    socials: [...DEFAULT_SOCIALS],
    admins: [{ name: 'Mabief', passwordHash: h('MabiefAdmin2025') }],
    categoryMeta: [...DEFAULT_CATEGORY_META]
  };
}

function seed() {
  if (!localStorage.getItem(K.s)) j(K.s, dset());
  if (!localStorage.getItem(K.p)) j(K.p, buildCatalogProductsForLocal());
  if (!localStorage.getItem(K.t)) {
    j(K.t, [
      { id: id('t'), name: 'Jean M.', city: 'Yaoundé', message: 'The fit was flawless. Mabief delivered true luxury.', rating: 5 },
      { id: id('t'), name: 'Roland E.', city: 'Douala', message: 'My wedding suit was remarkable. Excellent craftsmanship.', rating: 5 },
      { id: id('t'), name: 'Brice A.', city: 'Bafoussam', message: 'Responsive service and elegant accessories.', rating: 4 }
    ]);
  }
  if (!localStorage.getItem(K.c)) j(K.c, []);
  if (!localStorage.getItem(K.w)) j(K.w, []);
  if (!localStorage.getItem(K.o)) j(K.o, []);
  if (!localStorage.getItem(K.e)) j(K.e, []);
  if (!localStorage.getItem(K.a)) localStorage.setItem(K.a, '0');
}

function read() {
  S.p = r(K.p, []);
  S.c = r(K.c, []);
  S.w = r(K.w, []);
  S.o = r(K.o, []);
  S.t = r(K.t, []);
  S.e = r(K.e, []);
  S.set = { ...dset(), ...r(K.s, {}) };
  S.cats = Array.isArray(S.set.categoryMeta) && S.set.categoryMeta.length
    ? S.set.categoryMeta
    : [...DEFAULT_CATEGORY_META];

  if (!Array.isArray(S.set.admins) || !S.set.admins.length) {
    const oldPasswordHash = S.set.adminPasswordHash || h('MabiefAdmin2025');
    S.set.admins = [{ name: 'Mabief', passwordHash: oldPasswordHash }];
  }

  if (!S.set.whatsappNumber || String(S.set.whatsappNumber).replace(/\D/g, '') === '237673181126') {
    S.set.whatsappNumber = '237675785003';
  }
  S.set.storeLocations = normalizeStoreLocations(S.set.storeLocations);
  if (!S.set.storeLocations.length && S.set.showMap === true && String(S.set.mapEmbedUrl || '').trim()) {
    S.set.storeLocations = normalizeStoreLocations([{
      id: 'loc_legacy',
      store_name: 'Main Store',
      address: String(S.set.mapAddressLabel || 'Yaounde, Cameroon').trim() || 'Yaounde, Cameroon',
      map_embed_url: String(S.set.mapEmbedUrl || '').trim(),
      directions_url: '',
      active: true,
      sort_order: 10
    }]);
  }

  const normalizeDeliveryFees = (input) => DELIVERY_MATRIX.reduce((acc, row) => {
    const v = input && typeof input === 'object' ? Number(input[row.city]) : NaN;
    acc[row.city] = Number.isFinite(v) ? v : Number(row.fee || 0);
    return acc;
  }, {});
  S.set.deliveryFees = normalizeDeliveryFees(S.set.deliveryFees);
  S.set.socials = normalizeSocialEntries(Array.isArray(S.set.socials) ? S.set.socials : DEFAULT_SOCIALS);

  S.p = S.p.map((p) => {
    const out = { ...p };
    if (['Cufflinks', 'Pocket Squares', 'Belts'].includes(p.category)) {
      out.category = 'Accessories';
    }
    if (['Women Suit', 'Women suit', 'Women suits', 'Ladies Suits', 'Ladies Suit'].includes(p.category)) {
      out.category = 'Women Suits';
    }
    if (!Array.isArray(out.categories) || !out.categories.length) {
      out.categories = [out.category || 'Accessories'];
    }
    out.categories = [...new Set(out.categories.map((c) => (['Cufflinks', 'Pocket Squares', 'Belts'].includes(c) ? 'Accessories' : c)))];
    out.category = out.categories[0];
    out.discountPercent = normalizeDiscountPercent(out.discountPercent ?? out.discount_percent);
    out.saleEndsAt = normalizeSaleEndsAt(out.saleEndsAt ?? out.sale_end_at ?? out.sale_ends_at);
    return out;
  });

  let migrated = false;
  S.p.forEach((p) => {
    const n = String(p.name || '').toLowerCase();
    if (HERO_FEATURE_PRODUCT_ALIASES.has(n) || (n.includes('the specter') && n !== 'midnight sovereign tuxedo')) {
      p.name = HERO_FEATURE_PRODUCT_NAME;
      p.images = ['Pcs/maniquin-harvey-specter.png'];
      p.hidePrice = true;
      p.hideStorefront = true;
      migrated = true;
    }
  });
  if (migrated) save();

  const allowedCats = new Set(managedCategories().map((c) => c.name));
  S.p = S.p.map((p) => {
    const out = { ...p };
    const raw = Array.isArray(out.categories) && out.categories.length ? out.categories : [out.category || 'Accessories'];
    out.categories = [...new Set(raw.filter((c) => allowedCats.has(c)))];
    if (!out.categories.length) out.categories = ['Accessories'];
    out.category = out.categories[0];
    return out;
  });

  S.p = S.p.map((p, i) => ({
    ...p,
    sortOrder: Number.isInteger(Number(p.sortOrder)) ? Number(p.sortOrder) : (i + 1)
  }));
  S.p = sortProductsByOrder(filterBlacklistedProducts(S.p));

  S.p = S.p.map((p) => {
    const first = String((p.images && p.images[0]) || '');
    const local = IMG.products[p.name];
    if (local && (!first || first.startsWith('data:image/svg+xml') || first.includes('source.unsplash.com') || first.includes('loremflickr.com') || first === '../Flyer.jpeg')) {
      return { ...p, images: [local], discountPercent: normalizeDiscountPercent(p.discountPercent), saleEndsAt: normalizeSaleEndsAt(p.saleEndsAt) };
    }
    return { ...p, discountPercent: normalizeDiscountPercent(p.discountPercent), saleEndsAt: normalizeSaleEndsAt(p.saleEndsAt) };
  });
  S.p = filterBlacklistedProducts(S.p);
  S.set.categoryMeta = S.cats;
}

const toBool = (v, def = false) => {
  if (v === null || v === undefined) return def;
  return v === true || v === 1 || String(v).toLowerCase() === 'true' || String(v) === '1';
};
try { globalThis.toBool = toBool; } catch { /* no-op */ }
try { window.toBool = toBool; } catch { /* no-op */ }

async function syncProductsFromApi(opts = {}) {
  const includeHidden = opts && typeof opts === 'object' ? opts.includeHidden === true : false;
  try {
    let query = supabase
      .from('products')
      .select('id, name, price, description, badge, featured, active, category, images_json, images_thumb_json, categories_json, sizes_json, sort_order, hide_price, hide_storefront, discount_percent, sold_out, sale_end_at, sale_start_at, created_at')
      .order('sort_order', { ascending: true });
    if (!includeHidden) query = query.eq('hide_storefront', false);
    const { data, error } = await query;
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    console.log(`Loaded ${rows.length} products from Supabase`);
    if (!rows.length) {
      S.p = [];
      save();
      setDataMode('db', 'products_fetch_success');
      return;
    }
    S.p = sortProductsByOrder(filterBlacklistedProducts(rows.map((p) => normalizeHeroProduct({
      id: String(p.id),
      name: p.name,
      price: Number(p.price || 0),
      description: p.description || '',
      badge: p.badge || 'None',
      featured: toBool(p.featured, false),
      active: toBool(p.active, true),
      discountPercent: normalizeDiscountPercent(p.discount_percent),
      category: p.category || (parseJsonArraySafe(p.categories_json, [])[0]) || 'Accessories',
      categories: parseJsonArraySafe(p.categories_json, [p.category || 'Accessories']),
      rating: 5,
      images: parseJsonArraySafe(p.images_json, [PH]),
      thumbs: parseJsonArraySafe(p.images_thumb_json, []),
      sizes: parseJsonArraySafe(p.sizes_json, []),
      sortOrder: Number.isInteger(Number(p.sort_order)) ? Number(p.sort_order) : 1,
      hidePrice: toBool(p.hide_price, undefined),
      hideStorefront: toBool(p.hide_storefront, undefined),
      sold_out: toBool(p.sold_out, false),
      saleEndsAt: normalizeSaleEndsAt(p.sale_end_at),
      saleStartAt: normalizeSaleEndsAt(p.sale_start_at),
      sale_end_at: normalizeSaleEndsAt(p.sale_end_at),
      sale_start_at: normalizeSaleEndsAt(p.sale_start_at),
      createdAt: p.created_at ? normalizeSaleEndsAt(p.created_at) : '',
      created_at: p.created_at ? normalizeSaleEndsAt(p.created_at) : ''
    }))));
    save();
    setDataMode('db', 'products_fetch_success');
  } catch (e) {
    console.error('products_supabase_error', e);
    activateLocalFallback('products_fetch_failed');
  }
}

async function fetchCategoriesFromApi() {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, icon, sort_order, active')
      .eq('active', true)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    console.log(`Loaded ${rows.length} categories from Supabase`);
    if (rows.length) {
      S.cats = rows.map((c) => ({
        id: String(c.id),
        name: c.name,
        icon: c.icon || 'fa-tag',
        sort_order: Number(c.sort_order || 100),
        active: c.active !== false
      }));
      S.set.categoryMeta = S.cats;
    }
    save();
    setDataMode('db', 'categories_fetch_success');
  } catch (e) {
    console.error('categories_supabase_error', e);
    activateLocalFallback('categories_fetch_failed');
  }
}

function localCategoryId() {
  return `cat_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36)}`;
}

function localCategoryById(id) {
  return (Array.isArray(S.cats) ? S.cats : []).find((c) => String(c.id) === String(id));
}

function localCategoryExistsByName(name, excludeId = null) {
  const key = String(name || '').trim().toLowerCase();
  return (Array.isArray(S.cats) ? S.cats : []).some((c) => String(c.name || '').trim().toLowerCase() === key && String(c.id) !== String(excludeId || ''));
}

function localPersistCategories() {
  S.set.categoryMeta = Array.isArray(S.cats) ? S.cats : [];
  if (dataMode === 'local') save();
}

function nextLocalProductSortOrder() {
  const maxSort = Math.max(0, ...(Array.isArray(S.p) ? S.p : []).map((p) => Number(p.sortOrder)).filter((v) => Number.isInteger(v) && v > 0));
  return maxSort + 1;
}

function localShiftSortOrders(targetSort, excludeId = null) {
  const n = Number.isInteger(Number(targetSort)) && Number(targetSort) > 0 ? Number(targetSort) : 1;
  (Array.isArray(S.p) ? S.p : []).forEach((p) => {
    if (excludeId !== null && String(p.id) === String(excludeId)) return;
    const current = Number(p.sortOrder);
    if (Number.isInteger(current) && current >= n) p.sortOrder = current + 1;
  });
}

function localCreateProduct(payload = {}) {
  const name = String(payload.name || '').trim();
  const price = Number(payload.price);
  if (!name || !Number.isFinite(price)) return { error: 'invalid_payload' };
  const categories = Array.isArray(payload.categories) && payload.categories.length
    ? payload.categories.map((x) => String(x || '').trim()).filter(Boolean)
    : [String(payload.category || 'Accessories')];
  const sortOrder = Number.isInteger(Number(payload.sort_order)) && Number(payload.sort_order) > 0
    ? Number(payload.sort_order)
    : nextLocalProductSortOrder();
  localShiftSortOrders(sortOrder);
  const row = {
    id: id('p'),
    name,
    price,
    description: String(payload.description || ''),
    badge: String(payload.badge || 'None'),
    featured: !!payload.featured,
    active: payload.active !== false,
    category: categories[0] || 'Accessories',
    categories,
    rating: Number(payload.rating || 5),
    images: Array.isArray(payload.images) && payload.images.length ? payload.images : [PH],
    thumbs: Array.isArray(payload.imagesThumb) ? payload.imagesThumb : [],
    sizes: Array.isArray(payload.sizes) ? payload.sizes : [],
    hidePrice: !!payload.hide_price,
    hideStorefront: !!payload.hide_storefront,
    sold_out: !!payload.sold_out,
    discountPercent: normalizeDiscountPercent(payload.discount_percent),
    saleEndsAt: normalizeSaleEndsAt(payload.sale_end_at),
    sortOrder
  };
  S.p.push(row);
  S.p = sortProductsByOrder(filterBlacklistedProducts(S.p));
  save();
  return row;
}

function localUpdateProduct(idValue, payload = {}) {
  const row = (Array.isArray(S.p) ? S.p : []).find((p) => String(p.id) === String(idValue));
  if (!row) return { error: 'not_found' };
  const name = String(payload.name || '').trim();
  const price = Number(payload.price);
  if (!name || !Number.isFinite(price)) return { error: 'invalid_payload' };
  row.name = name;
  row.price = price;
  row.description = String(payload.description || '');
  row.badge = String(payload.badge || 'None');
  row.featured = !!payload.featured;
  row.active = payload.active !== false;
  if (Array.isArray(payload.categories) && payload.categories.length) {
    row.categories = payload.categories.map((x) => String(x || '').trim()).filter(Boolean);
    row.category = row.categories[0] || row.category || 'Accessories';
  } else {
    row.category = String(payload.category || row.category || 'Accessories');
    row.categories = [row.category];
  }
  if (Array.isArray(payload.images)) row.images = payload.images;
  if (Array.isArray(payload.imagesThumb)) row.thumbs = payload.imagesThumb;
  if (Array.isArray(payload.sizes)) row.sizes = payload.sizes;
  row.hidePrice = !!payload.hide_price;
  row.hideStorefront = !!payload.hide_storefront;
  row.sold_out = !!payload.sold_out;
  row.discountPercent = normalizeDiscountPercent(payload.discount_percent);
  row.saleEndsAt = normalizeSaleEndsAt(payload.sale_end_at);
  if (Number.isInteger(Number(payload.sort_order)) && Number(payload.sort_order) > 0) {
    const targetSort = Number(payload.sort_order);
    localShiftSortOrders(targetSort, row.id);
    row.sortOrder = targetSort;
  }
  S.p = sortProductsByOrder(filterBlacklistedProducts(S.p));
  save();
  return row;
}

function localDeleteProduct(idValue) {
  const before = Array.isArray(S.p) ? S.p.length : 0;
  S.p = (Array.isArray(S.p) ? S.p : []).filter((p) => String(p.id) !== String(idValue));
  if (S.p.length === before) return { error: 'not_found' };
  S.p = filterBlacklistedProducts(S.p);
  save();
  return { success: true };
}

function localCreateCategory(payload = {}) {
  const name = String(payload.name || '').trim();
  if (!name) return { error: 'invalid_payload' };
  if (localCategoryExistsByName(name)) return { error: 'category_exists' };
  const row = {
    id: localCategoryId(),
    name,
    icon: String(payload.icon || 'fa-tag').trim() || 'fa-tag',
    sort_order: Number(payload.sort_order || 100),
    active: payload.active !== false
  };
  S.cats = [...(Array.isArray(S.cats) ? S.cats : []), row];
  localPersistCategories();
  return row;
}

function localUpdateCategory(id, payload = {}) {
  const row = localCategoryById(id);
  if (!row) return { error: 'not_found' };
  const name = String(payload.name || '').trim();
  if (!name) return { error: 'invalid_payload' };
  if (localCategoryExistsByName(name, id)) return { error: 'category_exists' };
  row.name = name;
  row.icon = String(payload.icon || 'fa-tag').trim() || 'fa-tag';
  row.sort_order = Number(payload.sort_order || 100);
  row.active = payload.active !== false;
  localPersistCategories();
  return row;
}

function localDeleteCategory(id) {
  const row = localCategoryById(id);
  if (!row) return { error: 'not_found' };
  const inUse = S.p.filter((p) => {
    const cats = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
    return cats.includes(row.name);
  }).length;
  if (inUse > 0) return { error: 'category_in_use', count: inUse };
  S.cats = (Array.isArray(S.cats) ? S.cats : []).filter((c) => String(c.id) !== String(id));
  localPersistCategories();
  return { success: true };
}

function localSocialById(id) {
  return (Array.isArray(S.set.socials) ? S.set.socials : []).find((s) => String(s.id) === String(id));
}

function localCreateSocial(payload = {}) {
  const platform = String(payload.platform || '').trim();
  const url = String(payload.url || '').trim();
  if (!platform || !isValidSocialUrl(url)) return { error: 'invalid_payload' };
  const row = {
    id: id('soc'),
    platform,
    url,
    icon: normalizeSocialIcon(payload.icon),
    sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : 100,
    active: payload.active !== false
  };
  S.set.socials = normalizeSocialEntries([...(Array.isArray(S.set.socials) ? S.set.socials : []), row]);
  save();
  return row;
}

function localUpdateSocial(idValue, payload = {}) {
  const row = localSocialById(idValue);
  if (!row) return { error: 'not_found' };
  const platform = String(payload.platform || '').trim();
  const url = String(payload.url || '').trim();
  if (!platform || !isValidSocialUrl(url)) return { error: 'invalid_payload' };
  row.platform = platform;
  row.url = url;
  row.icon = normalizeSocialIcon(payload.icon);
  row.sort_order = Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : Number(row.sort_order || 100);
  row.active = payload.active !== false;
  S.set.socials = normalizeSocialEntries(S.set.socials);
  save();
  return row;
}

function localDeleteSocial(idValue) {
  const before = Array.isArray(S.set.socials) ? S.set.socials.length : 0;
  S.set.socials = (Array.isArray(S.set.socials) ? S.set.socials : []).filter((s) => String(s.id) !== String(idValue));
  if (S.set.socials.length === before) return { error: 'not_found' };
  save();
  return { success: true };
}

function localTestimonialById(idValue) {
  return (Array.isArray(S.t) ? S.t : []).find((t) => String(t.id) === String(idValue));
}

function localCreateTestimonial(payload = {}) {
  const name = String(payload.name || '').trim();
  const city = String(payload.city || '').trim();
  const message = String(payload.message || '').trim();
  if (!name || !city || !message) return { error: 'invalid_payload' };
  const row = {
    id: id('t'),
    name,
    city,
    message,
    rating: Number(payload.rating || 5),
    sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : (Math.max(100, ...(Array.isArray(S.t) ? S.t : []).map((t) => Number(t.sort_order || 100))) + 10),
    active: payload.active !== false
  };
  S.t = [...(Array.isArray(S.t) ? S.t : []), row]
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name || '').localeCompare(String(b.name || '')));
  save();
  return row;
}

function localUpdateTestimonial(idValue, payload = {}) {
  const row = localTestimonialById(idValue);
  if (!row) return { error: 'not_found' };
  const name = String(payload.name || '').trim();
  const city = String(payload.city || '').trim();
  const message = String(payload.message || '').trim();
  if (!name || !city || !message) return { error: 'invalid_payload' };
  row.name = name;
  row.city = city;
  row.message = message;
  row.rating = Number(payload.rating || 5);
  row.active = payload.active !== false;
  row.sort_order = Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : Number(row.sort_order || 100);
  S.t = (Array.isArray(S.t) ? S.t : [])
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name || '').localeCompare(String(b.name || '')));
  save();
  return row;
}

function localDeleteTestimonial(idValue) {
  const before = Array.isArray(S.t) ? S.t.length : 0;
  S.t = (Array.isArray(S.t) ? S.t : []).filter((t) => String(t.id) !== String(idValue));
  if (S.t.length === before) return { error: 'not_found' };
  save();
  return { success: true };
}

async function parseApiJsonSafe(res) {
  try { return await res.json(); } catch { return null; }
}

async function fetchSettingsFromApi() {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('store_name, whatsapp_number, store_locations')
      .eq('id', 1)
      .single();
    if (error) throw error;
    if (data) {
      S.set.storeName = data.store_name || S.set.storeName;
      S.set.whatsappNumber = data.whatsapp_number || S.set.whatsappNumber;
      S.set.storeLocations = normalizeStoreLocations(data.store_locations || S.set.storeLocations);
      console.log('Loaded settings from Supabase');
    }
    save();
    setDataMode('db', 'settings_fetch_success');
  } catch (e) {
    console.error('settings_supabase_error', e);
    activateLocalFallback('settings_fetch_failed');
  }
}

async function fetchFeesFromApi() {
  try {
    const { data, error } = await supabase
      .from('delivery_fees')
      .select('city, fee_xaf');
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    if (rows.length) {
      console.log(`Loaded ${rows.length} delivery fees from Supabase`);
      const incoming = rows.reduce((acc, f) => {
        if (!f || typeof f.city !== 'string') return acc;
        acc[f.city] = Number(f.fee_xaf || 0);
        return acc;
      }, {});
      S.set.deliveryFees = DELIVERY_MATRIX.reduce((acc, row) => {
        const v = Number(incoming[row.city]);
        acc[row.city] = Number.isFinite(v) ? v : Number(row.fee || 0);
        return acc;
      }, {});
    } else {
      S.set.deliveryFees = { ...DELIVERY_FEE_DEFAULTS };
    }
    save();
    setDataMode('db', 'fees_fetch_success');
  } catch (e) {
    console.error('fees_supabase_error', e);
    activateLocalFallback('fees_fetch_failed');
  }
}

async function fetchSocialsFromApi() {
  try {
    const { data, error } = await supabase
      .from('socials')
      .select('id, platform, url, icon, sort_order, active')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    console.log(`Loaded ${rows.length} socials from Supabase`);
    if (rows.length) {
      S.set.socials = normalizeSocialEntries(rows.map((s) => ({
        id: String(s.id),
        platform: s.platform,
        url: s.url,
        icon: s.icon,
        sort_order: Number(s.sort_order || 100),
        active: s.active !== false
      })));
    }
    save();
    setDataMode('db', 'socials_fetch_success');
  } catch (e) {
    console.error('socials_supabase_error', e);
    activateLocalFallback('socials_fetch_failed');
  }
}

async function updateSettingsApi(payload) {
  try {
    const { data, error } = await supabase
      .from('settings')
      .upsert({ id: 1, ...payload }, { onConflict: 'id' })
      .select('store_name, whatsapp_number, store_locations')
      .single();
    if (error) throw error;
    return data;
  } catch (e) {
    console.error('settings_update_error', e);
    return null;
  }
}

async function updateFeesApi(fees) {
  try {
    const updates = Object.keys(fees || {}).map((city) => ({
      city,
      fee_xaf: Number(fees[city] || 0)
    }));
    if (updates.length) {
      const { error } = await supabase.from('delivery_fees').upsert(updates, { onConflict: 'city' });
      if (error) throw error;
    }
    return { success: true };
  } catch (e) {
    console.error('fees_update_error', e);
    return null;
  }
}

async function createSocialApi(payload) {
  try {
    const record = {
      platform: String(payload.platform || '').trim(),
      url: String(payload.url || '').trim(),
      icon: normalizeSocialIcon(payload.icon),
      sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : 100,
      active: payload.active !== false
    };
    const { data, error } = await supabase
      .from('socials')
      .insert([record])
      .select('id, platform, url, icon, sort_order, active')
      .single();
    if (error) throw error;
    return data;
  } catch (e) {
    console.error('social_create_error', e);
    setDataMode('local', 'socials_create_failed');
    return localCreateSocial(payload);
  }
}

async function updateSocialApi(idValue, payload) {
  const id = Number(idValue);
  if (!Number.isFinite(id)) return localUpdateSocial(idValue, payload);
  try {
    const update = {
      platform: String(payload.platform || payload.name || '').trim(),
      url: String(payload.url || '').trim(),
      icon: normalizeSocialIcon(payload.icon),
      sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : Number(payload.sortOrder || 100),
      active: payload.active !== false
    };
    const { data, error } = await supabase
      .from('socials')
      .update(update)
      .eq('id', id)
      .select('id, platform, url, icon, sort_order, active')
      .single();
    if (error) throw error;
    return data;
  } catch (e) {
    console.error('social_update_error', e);
    setDataMode('local', 'socials_update_failed');
    return localUpdateSocial(idValue, payload);
  }
}

async function deleteSocialApi(idValue) {
  const id = Number(idValue);
  if (!Number.isFinite(id)) return localDeleteSocial(idValue);
  try {
    const { error } = await supabase.from('socials').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  } catch (e) {
    console.error('social_delete_error', e);
    setDataMode('local', 'socials_delete_failed');
    return localDeleteSocial(idValue);
  }
}

async function fetchTestimonialsFromApi() {
  try {
    const { data, error } = await supabase
      .from('testimonials')
      .select('id, name, city, message, rating, active')
      .eq('active', true)
      .order('id', { ascending: true });
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    console.log(`Loaded ${rows.length} testimonials from Supabase`);
    if (!rows.length) {
      S.t = [];
    } else {
      S.t = rows
        .map((t, i) => ({
          id: String(t.id),
          name: t.name,
          city: t.city,
          message: t.message,
          rating: Number(t.rating || 5),
          active: t.active !== false,
          sort_order: Number.isFinite(Number(t.sort_order)) ? Number(t.sort_order) : (i + 1) * 10
        }))
        .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name || '').localeCompare(String(b.name || '')));
    }
    save();
    setDataMode('db', 'testimonials_fetch_success');
  } catch (e) {
    console.error('testimonials_supabase_error', e);
    activateLocalFallback('testimonials_fetch_failed');
  }
}

async function createTestimonialApi(payload) {
  try {
    const record = {
      name: String(payload.name || '').trim(),
      city: String(payload.city || '').trim(),
      message: String(payload.message || '').trim(),
      rating: Number(payload.rating || 5),
      sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : 100,
      active: payload.active !== false
    };
    const { data, error } = await supabase
      .from('testimonials')
      .insert([record])
      .select('id, name, city, message, rating, active, sort_order')
      .single();
    if (error) throw error;
    return data;
  } catch (e) {
    console.error('testimonial_create_error', e);
    setDataMode('local', 'testimonial_create_failed');
    return localCreateTestimonial(payload);
  }
}

async function updateTestimonialApi(id, payload) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return localUpdateTestimonial(id, payload);
  try {
    const update = {
      name: String(payload.name || '').trim(),
      city: String(payload.city || '').trim(),
      message: String(payload.message || '').trim(),
      rating: Number(payload.rating || 5),
      sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : Number(payload.sortOrder || 100),
      active: payload.active !== false
    };
    const { data, error } = await supabase
      .from('testimonials')
      .update(update)
      .eq('id', numericId)
      .select('id, name, city, message, rating, active, sort_order')
      .single();
    if (error) throw error;
    return data;
  } catch (e) {
    console.error('testimonial_update_error', e);
    setDataMode('local', 'testimonial_update_failed');
    return localUpdateTestimonial(id, payload);
  }
}

async function deleteTestimonialApi(id) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return localDeleteTestimonial(id);
  try {
    const { error } = await supabase.from('testimonials').delete().eq('id', numericId);
    if (error) throw error;
    return { success: true };
  } catch (e) {
    console.error('testimonial_delete_error', e);
    setDataMode('local', 'testimonial_delete_failed');
    return localDeleteTestimonial(id);
  }
}

async function fetchOrdersFromApi() {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('id', { ascending: false });
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    console.log(`Loaded ${rows.length} orders from Supabase`);
    if (rows.length) {
      S.o = rows.map((o) => ({
        id: String(o.id),
        date: o.date || o.created_at || null,
        customer: o.customer,
        phone: o.phone,
        city: o.city,
        order_items: Array.isArray(o.order_items) ? o.order_items : [],
        items: (o.order_items || []).map((i) => ({
          name: i.name,
          size: i.size,
          qty: Number(i.qty || 1),
          price: Number(i.price || 0),
          discount_percent: Number(i.discount_percent || 0)
        })),
        subtotal: Number(o.subtotal || 0),
        delivery_fee: Number(o.delivery_fee || 0),
        total: Number(o.total || 0),
        totals: { total: Number(o.total || 0) }
      }));
    }
    save();
    setDataMode('db', 'orders_fetch_success');
  } catch (e) {
    console.error('orders_supabase_error', e);
    activateLocalFallback('orders_fetch_failed');
  }
}

function localCreateOrder(order, reason = 'order_create_failed') {
  ensureLocalFallbackSeeded();
  if (!Array.isArray(S.o)) S.o = r(K.o, []);
  setDataMode('local', reason);
  const now = new Date().toISOString();
  const items = (Array.isArray(order?.items) ? order.items : []).map((item) => ({
    name: String(item?.name || '').trim(),
    size: String(item?.size || '').trim(),
    qty: Math.max(1, Number(item?.qty || 1))
  })).filter((item) => item.name);
  const entry = {
    id: id('o'),
    date: order?.date || now,
    customer: String(order?.customer || '').trim(),
    phone: String(order?.phone || '').trim(),
    city: String(order?.city || '').trim(),
    method: order?.method === 'collect' ? 'collect' : 'delivery',
    address: String(order?.address || '').trim() || null,
    notes: String(order?.notes || '').trim() || null,
    items,
    subtotal: Number(order?.subtotal || 0),
    delivery_fee: Number(order?.delivery_fee || 0),
    totals: { total: Number(order?.total ?? order?.totals?.total ?? 0) }
  };
  S.o.unshift(entry);
  if (S.o.length > 1000) S.o = S.o.slice(0, 1000);
  save();
  return entry;
}
window.localCreateOrder = localCreateOrder;

async function placeOrder(order) {
  try {
    const nowIso = new Date().toISOString();
    const customer = String(order?.customerName || order?.customer || '').trim();
    const phone = String(order?.phone || '').trim();
    const city = String(order?.city || '').trim();
    const method = order?.method === 'collect' ? 'collect' : 'delivery';
    const subtotal = Math.round(Number(order?.subtotal || 0));
    const delivery_fee = Math.round(Number(order?.delivery_fee || 0));
    const total = Math.round(Number(order?.total || 0));

    const { data: inserted, error: orderError } = await supabase
      .from('orders')
      .insert({ customer, phone, city, method, subtotal, delivery_fee, total })
      .select('id')
      .single();
    if (orderError) throw orderError;
    const orderId = inserted?.id;

    const rawItems = Array.isArray(order?.items) ? order.items : [];
    const baseItemRows = rawItems.map((item) => ({
      order_id: orderId,
      name: String(item?.name || '').trim(),
      qty: Math.max(1, Math.round(Number(item?.qty || 1))),
      price: Math.round(Number(item?.price || 0)),
      discount_percent: Math.max(0, Math.round(Number(item?.discount_percent ?? item?.discountPercent ?? 0)))
    })).filter((row) => row.name);

    const itemRowsWithOptionalSize = rawItems.map((item) => ({
      order_id: orderId,
      name: String(item?.name || '').trim(),
      size: String(item?.size || '').trim() || null,
      qty: Math.max(1, Math.round(Number(item?.qty || 1))),
      price: Math.round(Number(item?.price || 0)),
      discount_percent: Math.max(0, Math.round(Number(item?.discount_percent ?? item?.discountPercent ?? 0)))
    })).filter((row) => row.name);

    if (orderId && baseItemRows.length) {
      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemRowsWithOptionalSize);
      if (itemsError) {
        const { error: retryError } = await supabase.from('order_items').insert(baseItemRows);
        if (retryError) throw retryError;
      }
    }

    const normalizedItems = rawItems.map((item) => ({
      name: String(item?.name || '').trim(),
      size: String(item?.size || '').trim(),
      qty: Math.max(1, Math.round(Number(item?.qty || 1))),
      price: Math.round(Number(item?.price || 0)),
      discount_percent: Math.max(0, Math.round(Number(item?.discount_percent ?? item?.discountPercent ?? 0)))
    })).filter((item) => item.name);

    const saved = {
      id: String(orderId ?? ''),
      date: order?.date || nowIso,
      customer,
      phone,
      city,
      method,
      items: normalizedItems,
      order_items: normalizedItems,
      subtotal,
      delivery_fee,
      total,
      totals: { total }
    };

    if (!Array.isArray(S.o)) S.o = [];
    S.o.unshift(saved);
    if (S.o.length > 1000) S.o = S.o.slice(0, 1000);
    save();

    console.log('Order Saved:', inserted);
    return saved;
  } catch (err) {
    console.error('placeOrder_error', err);
    const local = localCreateOrder(order, 'order_create_failed');
    console.log('Order Saved:', local);
    return local;
  }
}
window.placeOrder = placeOrder;

async function createOrderApi(order) {
  return placeOrder(order);
}

function buildProductPayload(body = {}) {
  const categories = Array.isArray(body.categories) && body.categories.length
    ? body.categories.map((x) => String(x || '').trim()).filter(Boolean)
    : [String(body.category || 'Accessories')];
  const sizes = Array.isArray(body.sizes) ? body.sizes.map((x) => String(x || '').trim()).filter(Boolean) : [];
  const images = Array.isArray(body.images) ? body.images : [];
  const thumbs = Array.isArray(body.imagesThumb) ? body.imagesThumb : [];
  return {
    name: String(body.name || '').trim(),
    price: Number(body.price || 0),
    description: body.description || null,
    badge: body.badge || null,
    featured: body.featured === true,
    active: body.active !== false,
    discount_percent: Math.max(0, Math.min(95, Number(body.discount_percent || 0))),
    category: body.category || categories[0] || 'Accessories',
    categories_json: JSON.stringify(categories),
    sizes_json: JSON.stringify(sizes),
    images_json: JSON.stringify(images),
    images_thumb_json: JSON.stringify(thumbs),
    sort_order: Number.isInteger(Number(body.sort_order)) ? Number(body.sort_order) : Number(body.sortOrder || 0),
    hide_price: body.hide_price === true,
    hide_storefront: body.hide_storefront === true,
    sold_out: !!body.sold_out,
    sale_end_at: body.sale_end_at || null,
    sale_start_at: body.sale_start_at || null,
    created_at: body.created_at || new Date().toISOString()
  };
}

async function createProductApi(body) {
  try {
    const payload = buildProductPayload(body);
    const { data, error } = await supabase
      .from('products')
      .insert([payload])
      .select('*')
      .single();
    if (error) throw error;
    return data;
  } catch (e) {
    console.error('product_create_error', e);
    setDataMode('local', 'products_create_failed');
    return localCreateProduct(body);
  }
}

async function updateProductApi(id, body) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return localUpdateProduct(id, body);
  try {
    const payload = buildProductPayload(body);
    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', numericId)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  } catch (e) {
    console.error('product_update_error', e);
    setDataMode('local', 'products_update_failed');
    return localUpdateProduct(id, body);
  }
}

async function reorderProductsApi(items = []) {
  const rawItems = (Array.isArray(items) ? items : [])
    .map((x) => ({ id: x?.id, sort_order: Number(x?.sort_order) }))
    .filter((x) => (typeof x.id !== 'undefined' && x.id !== null) && Number.isInteger(x.sort_order) && x.sort_order >= 0);
  if (!rawItems.length) return { error: 'invalid_payload' };
  const applyLocal = (rows) => {
    const map = new Map(rows.map((x) => [String(x.id), x.sort_order]));
    (Array.isArray(S.p) ? S.p : []).forEach((p) => {
      const next = map.get(String(p.id));
      if (Number.isInteger(next)) p.sortOrder = next;
    });
    S.p = sortProductsByOrder(filterBlacklistedProducts(S.p));
    save();
  };
  const remoteItems = rawItems
    .filter((x) => /^\d+$/.test(String(x.id)))
    .map((x) => ({ id: Number(x.id), sort_order: x.sort_order }));
  const localItems = rawItems.filter((x) => !/^\d+$/.test(String(x.id)));
  if (localItems.length) applyLocal(localItems);
  if (!remoteItems.length) return { success: true, updated: rawItems.length };
  try {
    await Promise.all(remoteItems.map((item) => (
      supabase.from('products').update({ sort_order: item.sort_order }).eq('id', item.id)
    )));
    applyLocal(remoteItems);
    return { success: true, updated: rawItems.length };
  } catch (e) {
    console.error('product_reorder_error', e);
    setDataMode('local', 'products_reorder_failed');
    applyLocal(rawItems);
    return { success: true, updated: rawItems.length };
  }
}

async function deleteProductApi(id) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return localDeleteProduct(id);
  try {
    const { error } = await supabase.from('products').delete().eq('id', numericId);
    if (error) throw error;
    return { success: true };
  } catch (e) {
    console.error('product_delete_error', e);
    setDataMode('local', 'products_delete_failed');
    return localDeleteProduct(id);
  }
}

async function createCategoryApi(payload) {
  try {
    const record = {
      name: String(payload.name || '').trim(),
      icon: String(payload.icon || 'fa-tag').trim() || 'fa-tag',
      sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : 100,
      active: payload.active !== false
    };
    const { data, error } = await supabase
      .from('categories')
      .insert([record])
      .select('id, name, icon, sort_order, active')
      .single();
    if (error) {
      if (error.code === '23505') return { error: 'category_exists' };
      throw error;
    }
    return data;
  } catch (e) {
    console.error('category_create_error', e);
    setDataMode('local', 'categories_create_failed');
    return localCreateCategory(payload);
  }
}

async function updateCategoryApi(id, payload) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return localUpdateCategory(id, payload);
  try {
    const record = {
      name: String(payload.name || '').trim(),
      icon: String(payload.icon || 'fa-tag').trim() || 'fa-tag',
      sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : 100,
      active: payload.active !== false
    };
    const { data, error } = await supabase
      .from('categories')
      .update(record)
      .eq('id', numericId)
      .select('id, name, icon, sort_order, active')
      .single();
    if (error) {
      if (error.code === '23505') return { error: 'category_exists' };
      throw error;
    }
    return data;
  } catch (e) {
    console.error('category_update_error', e);
    setDataMode('local', 'categories_update_failed');
    return localUpdateCategory(id, payload);
  }
}

async function deleteCategoryApi(id) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return localDeleteCategory(id);
  try {
    const { error } = await supabase.from('categories').delete().eq('id', numericId);
    if (error) throw error;
    return { success: true };
  } catch (e) {
    console.error('category_delete_error', e);
    return { error: 'db_delete_failed' };
  }
}

async function uploadImagesApi() {
  console.warn('uploadImagesApi is not supported in the Supabase-only client. Use direct Cloudinary or Supabase Storage uploads.');
  return null;
}

function te(name, meta = {}) {
  const evt = {
    id: id('ev'),
    name,
    at: new Date().toISOString(),
    meta
  };
  S.e.unshift(evt);
  if (S.e.length > 400) S.e = S.e.slice(0, 400);
  return evt;
}
window.te = te;

function save() {
  S.set.categoryMeta = S.cats;
  j(K.p, S.p);
  j(K.c, S.c);
  j(K.w, S.w);
  j(K.o, S.o);
  j(K.t, S.t);
  j(K.e, S.e);
  j(K.s, S.set);
}
