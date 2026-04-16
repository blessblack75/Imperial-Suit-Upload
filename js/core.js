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

const CAT = [
  ['All', 'fa-border-all'],
  ['New Arrivals', 'fa-sparkles'],
  ['Suits', 'fa-user-tie'],
  ['Women Suits', 'fa-person-dress'],
  ['Shirts', 'fa-shirt'],
  ['Ties', 'fa-ribbon'],
  ['Shoes', 'fa-shoe-prints'],
  ['Packages', 'fa-gift'],
  ['Accessories', 'fa-crown']
];

const SZ = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const DEFAULT_CITIES = ['Yaoundé', 'Douala', 'Bafoussam', 'Bamenda', 'Garoua', 'Maroua', 'Ngaoundéré', 'Bertoua', 'Ebolowa', 'Limbe', 'Kribi', 'Other'];

const PH = `data:image/svg+xml;utf8,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 620'><rect fill='#0a0a0a' width='500' height='620'/><path d='M130 560h240L332 220l43-92-36-36-42 35h-94l-42-35-36 36 43 92z' fill='none' stroke='#c9a84c' stroke-width='6'/><path d='M250 129v428' stroke='#c9a84c' stroke-width='4'/><text x='50%' y='90%' fill='#f5f0e8' text-anchor='middle' font-family='serif' font-size='28'>MABIEF IMPERIAL</text></svg>")}`;
const IMG = {
  logos: {
    white: 'Pcs/White Logo.jpeg',
    black: 'Pcs/Black Logo.jpeg',
    flyer: 'Pcs/Flyer.jpeg'
  },
  products: {
    'The Specter: Executive Power Edition': 'Pcs/maniquin-harvey-specter.png',
    'Empress Signature Women Suit': 'Pcs/empress-signature-women-suit.jpg',
    'Ivory Regent Shirt': 'Pcs/ivory-regent-shirt.jpg',
    'Royal Silk Tie - Obsidian': 'Pcs/royal-silk-tie-obsidian.jpg',
    'Cameroon Classic Brogues': 'Pcs/cameroon-classic-brogues.jpg',
    'Imperial Crest Cufflinks': 'Pcs/imperial-crest-cufflinks.jpg',
    'Executive Leather Belt': 'Pcs/executive-leather-belt.jpg',
    'SILVER PACKAGE': 'Pcs/silver-package.jpg',
    'GOLD PACKAGE': 'Pcs/gold-package.jpg',
    'DIAMOND PACKAGE': 'Pcs/diamond-package.jpg'
  }
};

let S = {
  p: [],
  c: [],
  w: [],
  o: [],
  t: [],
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

const h = (s) => {
  if (typeof CryptoJS !== 'undefined' && CryptoJS.SHA256) {
    return CryptoJS.SHA256(s).toString();
  }
  let x = 5381;
  for (let i = 0; i < s.length; i++) x = ((x << 5) + x) + s.charCodeAt(i);
  return (x >>> 0).toString(16);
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
const st = (rating) => {
  const rValue = Math.max(1, Math.min(5, Number(rating || 1)));
  return '<div class="st">' + Array.from({ length: 5 }, (_, i) => `<i class="fa-${i < rValue ? 'solid' : 'regular'} fa-star"></i>`).join('') + '</div>';
};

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
  const fees = {};
  DEFAULT_CITIES.forEach((c) => { fees[c] = 2000; });
  fees.Yaoundé = 1500;
  fees.Douala = 2000;
  fees.Other = 3000;
  return {
    storeName: 'Mabief Imperial Suits',
    whatsappNumber: '237675785003',
    deliveryFees: fees,
    admins: [{ name: 'Mabief', passwordHash: h('MabiefAdmin2025') }]
  };
}

function seed() {
  if (!localStorage.getItem(K.s)) j(K.s, dset());

  if (!localStorage.getItem(K.p)) {
    j(K.p, [
      { id: id('p'), name: 'The Specter: Executive Power Edition', category: 'Suits', price: 165000, badge: 'EXCLUSIVE', rating: 5, featured: true, active: true, hidePrice: true, hideStorefront: true, description: 'The ultimate power suit for the modern executive. Sharp, commanding, and peerless.', sizes: ['M', 'L', 'XL'], customSize: true, images: [IMG.products['The Specter: Executive Power Edition']] },
      { id: id('p'), name: 'Empress Signature Women Suit', category: 'Women Suits', price: 185000, badge: 'NEW', rating: 5, featured: true, active: true, description: 'Tailored women suit with sharp structure and luxury finish for executive elegance.', sizes: ['S', 'M', 'L', 'XL'], customSize: true, images: [IMG.products['Empress Signature Women Suit']] },
      { id: id('p'), name: 'Ivory Regent Shirt', category: 'Shirts', price: 28000, badge: 'NEW', rating: 4, featured: false, active: true, description: 'Breathable premium cotton shirt with imperial cuff detail.', sizes: SZ.slice(1, 6), customSize: true, images: [IMG.products['Ivory Regent Shirt']] },
      { id: id('p'), name: 'Royal Silk Tie - Obsidian', category: 'Ties', price: 18000, badge: 'LIMITED', rating: 5, featured: true, active: true, description: 'Pure silk tie with signature gold threading.', sizes: [], customSize: false, images: [IMG.products['Royal Silk Tie - Obsidian']] },
      { id: id('p'), name: 'Cameroon Classic Brogues', category: 'Shoes', price: 72000, badge: 'BESTSELLER', rating: 5, featured: false, active: true, description: 'Italian leather brogues engineered for timeless elegance.', sizes: ['40', '41', '42', '43', '44'], customSize: false, images: [IMG.products['Cameroon Classic Brogues']] },
      { id: id('p'), name: 'Imperial Crest Cufflinks', category: 'Accessories', price: 25000, badge: 'NEW', rating: 4, featured: true, active: true, description: 'Gold-toned engraved cufflinks inspired by regal insignia.', sizes: [], customSize: false, images: [IMG.products['Imperial Crest Cufflinks']] },
      { id: id('p'), name: 'Executive Leather Belt', category: 'Accessories', price: 22000, badge: 'None', rating: 4, featured: false, active: true, description: 'Premium leather belt with brushed brass buckle.', sizes: ['S', 'M', 'L', 'XL'], customSize: false, images: [IMG.products['Executive Leather Belt']] },
      { id: id('p'), name: 'SILVER PACKAGE', category: 'Packages', price: 65000, badge: 'NEW', rating: 5, featured: false, active: true, description: 'Premium Shirt\nElegant Tie\nClassic Cufflinks\nSimple. Clean. Timeless.', sizes: [], customSize: false, images: [IMG.products['SILVER PACKAGE']] },
      { id: id('p'), name: 'GOLD PACKAGE', category: 'Packages', price: 180000, badge: 'BESTSELLER', rating: 5, featured: true, active: true, description: 'Complete Suit (Jacket & Trousers)\nConfidence in every stitch.', sizes: ['S', 'M', 'L', 'XL'], customSize: true, images: [IMG.products['GOLD PACKAGE']] },
      { id: id('p'), name: 'DIAMOND PACKAGE', category: 'Packages', price: 245000, badge: 'LIMITED', rating: 5, featured: true, active: true, description: 'Premium Shirt\nStylish Tie\nComplete Suit\nElegant Cufflinks\nMatching Belt\nBonus Accessories\nThe ultimate gift for him.', sizes: ['S', 'M', 'L', 'XL'], customSize: true, images: [IMG.products['DIAMOND PACKAGE']] }
    ]);
  }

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

  if (!Array.isArray(S.set.admins) || !S.set.admins.length) {
    const old = S.set.adminPasswordHash || h('MabiefAdmin2025');
    S.set.admins = [{ name: 'Mabief', passwordHash: old }];
  }

  // Migrate legacy default WhatsApp number to the new customer number.
  if (!S.set.whatsappNumber || String(S.set.whatsappNumber).replace(/\D/g, '') === '237673181126') {
    S.set.whatsappNumber = '237675785003';
  }

  if (!S.set.deliveryFees || typeof S.set.deliveryFees !== 'object') {
    const legacy = Number(S.set.deliveryFee || 2000);
    const map = {};
    DEFAULT_CITIES.forEach((c) => { map[c] = legacy; });
    S.set.deliveryFees = map;
  } else {
    DEFAULT_CITIES.forEach((c) => {
      if (typeof S.set.deliveryFees[c] === 'undefined') S.set.deliveryFees[c] = 0;
      S.set.deliveryFees[c] = Number(S.set.deliveryFees[c] || 0);
    });
  }

  // Category migration from old structure to the simplified storefront taxonomy.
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
    out.categories = [...new Set(out.categories.map((c) => c === 'Cufflinks' || c === 'Pocket Squares' || c === 'Belts' ? 'Accessories' : c))];
    out.category = out.categories[0];
    return out;
  });

  // Rename "Midnight Sovereign Tuxedo" or old Specter names to the official one
  let migrated = false;
  S.p.forEach((p) => {
    const n = String(p.name || '').toLowerCase();
    if (n === 'midnight sovereign tuxedo' || (n.includes('the specter') && n !== 'the specter: executive power edition')) {
      p.name = 'The Specter: Executive Power Edition';
      migrated = true;
    }
  });
  if (migrated) save();

  const mustHave = [
    { name: 'The Specter: Executive Power Edition', category: 'Suits', price: 165000, badge: 'EXCLUSIVE', rating: 5, featured: true, active: true, hidePrice: true, hideStorefront: true, description: 'The ultimate power suit for the modern executive. Sharp, commanding, and peerless.', sizes: ['M', 'L', 'XL'], customSize: true, images: [IMG.products['The Specter: Executive Power Edition']] },
    { name: 'Empress Signature Women Suit', category: 'Women Suits', price: 185000, badge: 'NEW', rating: 5, featured: true, active: true, description: 'Tailored women suit with sharp structure and luxury finish for executive elegance.', sizes: ['S', 'M', 'L', 'XL'], customSize: true, images: [IMG.products['Empress Signature Women Suit']] },
    { name: 'SILVER PACKAGE', category: 'Packages', price: 65000, badge: 'NEW', rating: 5, featured: false, active: true, description: 'Premium Shirt\nElegant Tie\nClassic Cufflinks\nSimple. Clean. Timeless.', sizes: [], customSize: false, images: [IMG.products['SILVER PACKAGE']] },
    { name: 'GOLD PACKAGE', category: 'Packages', price: 180000, badge: 'BESTSELLER', rating: 5, featured: true, active: true, description: 'Complete Suit (Jacket & Trousers)\nConfidence in every stitch.', sizes: ['S', 'M', 'L', 'XL'], customSize: true, images: [IMG.products['GOLD PACKAGE']] },
    { name: 'DIAMOND PACKAGE', category: 'Packages', price: 245000, badge: 'LIMITED', rating: 5, featured: true, active: true, description: 'Premium Shirt\nStylish Tie\nComplete Suit\nElegant Cufflinks\nMatching Belt\nBonus Accessories\nThe ultimate gift for him.', sizes: ['S', 'M', 'L', 'XL'], customSize: true, images: [IMG.products['DIAMOND PACKAGE']] }
  ];

  mustHave.forEach((item) => {
    const existing = S.p.find((p) => p.name.toLowerCase() === item.name.toLowerCase());
    if (!existing) {
      S.p.push({ id: id('p'), ...item });
    } else {
      // Update properties if they exist in mustHave
      existing.price = item.price || existing.price;
      existing.badge = item.badge || existing.badge;
      existing.featured = item.featured;
      existing.active = item.active;
      existing.description = item.description || existing.description;
      existing.hidePrice = !!item.hidePrice;
      existing.hideStorefront = !!item.hideStorefront;
      existing.images = item.images || existing.images;
    }
  });

  // Keep product image paths local to the project Pcs directory.
  S.p = S.p.map((p) => {
    const first = String((p.images && p.images[0]) || '');
    const local = IMG.products[p.name];
    if (local && (!first || first.startsWith('data:image/svg+xml') || first.includes('source.unsplash.com') || first.includes('loremflickr.com') || first === '../Flyer.jpeg')) {
      return { ...p, images: [local] };
    }
    return p;
  });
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
  j(K.e, S.e);
  return evt;
}
window.te = te;

function save() {
  j(K.p, S.p);
  j(K.c, S.c);
  j(K.w, S.w);
  j(K.o, S.o);
  j(K.t, S.t);
  j(K.e, S.e);
  j(K.s, S.set);
}
