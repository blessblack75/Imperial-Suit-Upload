const activeProducts = () => S.p.filter((p) => p.active !== false);
const inWish = (id) => S.w.includes(id);
const inCart = (id) => S.c.some((x) => x.productId === id);
let featuredRotationTimer = null;
let featuredState = null;
let featuredLastRotateAt = 0;
const FEATURED_INTERVAL_MS = 10000;
const FEATURED_FADE_MS = 3000;
const FEATURED_HERO_IMAGE = 'maniquin-harvey-specter.png';
let saleCountdownTimer = null;

function isHeroFeatureProduct(product) {
  const name = String(product?.name || '').trim().toLowerCase();
  const primaryImage = String((product?.images && product.images[0]) || '').trim().toLowerCase();
  return name === String(HERO_FEATURE_PRODUCT_NAME || '').toLowerCase() || primaryImage.includes(FEATURED_HERO_IMAGE);
}

function featuredDisplayTitle(product) {
  return isHeroFeatureProduct(product) ? HERO_FEATURE_PRODUCT_NAME : (product?.name || 'Featured Product');
}

function discountBadgeMarkup(product) {
  const pricing = productPricing(product);
  if (pricing.discountPercent <= 0) return '';
  if (pricing.expired) return '';
  const alertClass = pricing.countdown?.redAlert ? ' red-alert' : '';
  return `<span class='disc-tag${alertClass}'>-${pricing.discountPercent}%</span>`;
}

function saleTimerText(product) {
  const pricing = productPricing(product);
  if (pricing.expired) return 'Expired';
  if (!pricing.timerActive || !pricing.countdown) return '';
  const { days, hours, minutes, seconds } = pricing.countdown;
  const dd = String(days).padStart(2, '0');
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${dd}:${hh}:${mm}:${ss}`;
}

function saleTimerMarkup(product) {
  const pricing = productPricing(product);
  const text = saleTimerText(product);
  if (!pricing.saleEndsAt || !text) return '';
  
  const alertClass = pricing.countdown?.redAlert ? ' red-alert' : '';
  const expiredClass = pricing.expired ? ' expired' : '';
  return `<div class='urgency-timer${alertClass}${expiredClass}' data-sale-ends='${pricing.saleEndsAt}' data-start-at='${product.sale_start_at || product.saleStartAt || product.created_at || ""}'>${text}</div>`;
}

function priceMarkup(product, compact = false) {
  const pricing = productPricing(product);
  
  // 0. SOLD OUT - Replace price with Real Price (no strike-through) and label
  if (pricing.isSoldOut) {
    return `<div class='price-stack${compact ? ' price-stack-compact' : ''}'><p class='pr pr-gold'>${fx(pricing.originalPrice)}</p><span class='sold-out-text'>SOLD OUT</span></div>`;
  }

  // 1. Items with NO discount at all (never set)
  if (pricing.discountPercent <= 0) {
    // Just use 'pr' (gold, bold) without 'pr-old' (strikethrough)
    return `<div class='price-stack${compact ? ' price-stack-compact' : ''}'><p class='pr pr-gold'>${fx(pricing.originalPrice)}</p></div>`;
  }
  
  // 2. Items with EXPIRED discount
  if (pricing.expired) {
    // White color, but no strikethrough (pr-white overrides gold)
    return `<div class='price-stack${compact ? ' price-stack-compact' : ''} expired'><p class='pr pr-white'>${fx(pricing.originalPrice)}</p></div>`;
  }
  
  // 3. Items with ACTIVE discount
  return `<div class='price-stack${compact ? ' price-stack-compact' : ''}'><p class='pr pr-old'>${fx(pricing.originalPrice)}</p><p class='pr pr-new'>${fx(pricing.finalPrice)}</p></div>`;
}

function featuredHeroTitleMarkup(title) {
  const [lead, ...rest] = String(title || HERO_FEATURE_PRODUCT_NAME).split(':');
  const tail = rest.join(':').trim().replace(/\s+/g, '&nbsp;');
  return `<h3 data-feature-name><span>${lead.trim()}${tail ? ':' : ''}</span>${tail ? `<span>${tail}</span>` : ''}</h3>`;
}

function filteredProducts() {
  const q = g('ps').value.trim().toLowerCase();
  return activeProducts().filter((p) => {
    if (p.hideStorefront) return false;
    const categories = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
    const categoryOk = S.cat === 'All' || (S.cat === 'New Arrivals' ? p.badge === 'NEW' : categories.includes(S.cat));
    const queryOk = !q || p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q);
    return categoryOk && queryOk;
  }).sort((a, b) => Number(b.sortOrder ?? -999999) - Number(a.sortOrder ?? -999999) || String(a.name || '').localeCompare(String(b.name || '')));
}

function renderCategories() {
  const items = activeProducts().filter((p) => !p.hideStorefront);
  const b = g('cats');
  const cats = storefrontCategories();
  if (!cats.some((c) => c.name === S.cat)) S.cat = 'All';
  b.innerHTML = cats.map((c) => {
    const count = c.name === 'All'
      ? items.length
      : c.name === 'New Arrivals'
        ? items.filter((p) => p.badge === 'NEW').length
        : items.filter((p) => ((Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category]).includes(c.name))).length;
    return `<button class='cp ${S.cat === c.name ? 'on' : ''}' data-c='${c.name}'><i class='fa-solid ${c.icon || 'fa-tag'}'></i> ${c.name} <small>${count}</small></button>`;
  }).join('');

  b.querySelectorAll('.cp').forEach((x) => {
    x.onclick = () => {
      S.cat = x.dataset.c;
      rs();
    };
  });
}

function renderProducts() {
  const products = filteredProducts();
  const pg = g('pg');
  if (!products.length) {
    pg.innerHTML = `<div class='et' style='grid-column:1/-1'><h3>No Products Found</h3><p style='color:#b8aa89'>Refine your search or category to discover imperial pieces.</p></div>`;
    return;
  }

  pg.innerHTML = products.map((p, i) => {
    const pricing = productPricing(p);
    const isSoldOut = !!pricing.isSoldOut;
    const btnText = isSoldOut ? 'SOLD OUT' : (inCart(p.id) ? 'REMOVE FROM CART' : 'ADD TO CART');
    const btnClass = isSoldOut ? 'disabled' : (inCart(p.id) ? 'rm' : 'gold');

    return `
    <article class='card ${isSoldOut ? 'is-sold-out' : ''}' style='transition-delay:${i * 40}ms'>
      <div class='im'>
        ${p.badge && p.badge !== 'None' ? `<span class='rb'>${p.badge}</span>` : ''}
        ${discountBadgeMarkup(p)}
        ${saleTimerMarkup(p)}
        <button class='wh ${inWish(p.id) ? 'on' : ''}' data-w='${p.id}'><i class='fa-${inWish(p.id) ? 'solid' : 'regular'} fa-heart'></i></button>
        <img src='${(p.thumbs && p.thumbs[0]) || (p.images && p.images[0]) || PH}' alt='${p.name}' loading='lazy' decoding='async'>
        <div class='ov'>
          ${isSoldOut ? `<div class='sold-out-overlay'>SOLD OUT</div>` : `<button class='ct ol' type='button' data-qv='${String(p.id).replace(/'/g, '&#39;')}'>QUICK VIEW</button>`}
        </div>
      </div>
      <div class='bd'>
        <p class='cl'>${(Array.isArray(p.categories) && p.categories[0]) || p.category}</p>
        <h3>${p.name}</h3>
        ${priceMarkup(p)}
        ${st(p.rating)}
        <button class='ct ${btnClass} mag' data-a='${p.id}' ${isSoldOut ? 'disabled' : ''}>${btnText}</button>
      </div>
    </article>
  `}).join('');

  requestAnimationFrame(() => {
    pg.querySelectorAll('.card').forEach((c) => c.classList.add('show'));
  });
    pg.querySelectorAll('[data-w]').forEach((b) => {
      b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        tw(b.dataset.w);
      };
    });
    pg.querySelectorAll('[data-a]').forEach((b) => {
      b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        tc(b.dataset.a);
      };
    });
  pg.querySelectorAll('[data-qv]').forEach((b) => {
    b.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      oq(b.dataset.qv);
    };
  });
}

function clearFeaturedRotation() {
  if (featuredRotationTimer) {
    clearInterval(featuredRotationTimer);
    featuredRotationTimer = null;
  }
  featuredState = null;
}

function popMenuIcon(id) {
  const el = g(id);
  if (!el) return;
  el.classList.remove('pop');
  requestAnimationFrame(() => el.classList.add('pop'));
  setTimeout(() => el.classList.remove('pop'), 420);
}

function pickFeaturedPair(pool, avoid = []) {
  const rows = [...pool];
  const avoidSet = new Set((avoid || []).map((x) => String(x)));
  const available = rows.filter((p) => !avoidSet.has(String(p.id)));
  const source = available.length >= 2 ? available : rows;
  const picks = [];
  while (source.length && picks.length < 2) {
    const idx = Math.floor(Math.random() * source.length);
    picks.push(source.splice(idx, 1)[0]);
  }
  if (picks.length < 2 && pool.length) {
    const backup = pool.find((p) => !picks.some((x) => String(x.id) === String(p.id)));
    if (backup) picks.push(backup);
  }
  return picks.slice(0, 2);
}

function featuredCardTemplate(product, slot, large = false) {
  const img = (product?.images && product.images[0]) || PH;
  const title = featuredDisplayTitle(product);
  const pricing = productPricing(product);
  const isHero = isHeroFeatureProduct(product);
  const hidePrice = product?.hidePrice || false;
  const heroKicker = isHero ? `<p class='feat-hero-kicker'>Signature Feature</p>` : '';
  const heroLine = isHero ? `<p class='feat-hero-line'>Power tailored into presence.</p>` : '';
  const titleMarkup = isHero ? featuredHeroTitleMarkup(title) : `<h3 data-feature-name>${title}</h3>`;
  
  return `<article class='feat-card ${large ? 'feat-lg' : ''} ${isHero ? 'feat-hero' : ''}' data-feature-slot='${slot}'>
    <div class='feat-media'>
      <img class='feat-img feat-img-a is-visible' src='${img}' alt='${title}' loading='lazy' decoding='async'>
      <img class='feat-img feat-img-b' src='${img}' alt='${title}' loading='lazy' decoding='async'>
    </div>
    <div class='feat-overlay'>
      <div class='feat-copy'>
        ${heroKicker}
        ${titleMarkup}
        ${heroLine}
        ${hidePrice ? '' : `<div data-feature-price>${priceMarkup(product, true)}</div>`}
        ${saleTimerMarkup(product, true)}
      </div>
    </div>
  </article>`;
}

function updateFeaturedSlot(slotIndex, product) {
  const host = g('fg');
  if (!host || !product) return;
  const card = host.querySelector(`[data-feature-slot="${slotIndex}"]`);
  if (!card) return;
  const current = card.querySelector('.feat-img.is-visible');
  const a = card.querySelector('.feat-img-a');
  const b = card.querySelector('.feat-img-b');
  const next = current === a ? b : a;
  const src = (product.images && product.images[0]) || PH;
  next.src = src;
  next.alt = product.name;
  next.classList.add('is-visible');
  if (current) current.classList.remove('is-visible');
  const nm = card.querySelector('[data-feature-name]');
  const pr = card.querySelector('[data-feature-price]');
  if (nm) nm.textContent = product.name;
  if (pr) pr.innerHTML = priceMarkup(product, true);
}

function rotateFeatured(force = false) {
  if (!featuredState || !featuredState.pool.length) return;
  const now = Date.now();
  if (!force && now - featuredLastRotateAt < FEATURED_INTERVAL_MS - 600) return;
  if (now - featuredLastRotateAt < FEATURED_FADE_MS) return;
  const currentIds = [featuredState.slots[1]?.id, featuredState.slots[2]?.id].filter(Boolean);
  const pair = pickFeaturedPair(featuredState.pool, currentIds);
  const nextA = pair[0] || featuredState.slots[1];
  const nextB = pair[1] || featuredState.slots[2] || nextA;
  if (!nextA || !nextB) return;
  updateFeaturedSlot(1, nextA);
  updateFeaturedSlot(2, nextB);
  featuredState.slots[1] = nextA;
  featuredState.slots[2] = nextB;
  featuredLastRotateAt = now;
}

function renderFeatured() {
  const x = g('fg');
  if (!x) return;
  clearFeaturedRotation();

  const ordered = typeof sortProductsByOrder === 'function'
    ? sortProductsByOrder(activeProducts())
    : [...activeProducts()].sort((a, b) => Number(b.sortOrder ?? -999999) - Number(a.sortOrder ?? -999999) || String(a.name || '').localeCompare(String(b.name || '')));
  const topNine = ordered.slice(0, 9);
  if (!topNine.length) {
    x.innerHTML = `<div class='et' style='grid-column:1/-1'>No products available yet.</div>`;
    return;
  }

  const pinned = topNine.find((p) => isHeroFeatureProduct(p))
    || activeProducts().find((p) => isHeroFeatureProduct(p))
    || activeProducts().find((p) => String(p.name || '').toLowerCase().includes('tuxedo'))
    || topNine[0];
  const rotatingPool = topNine.filter((p) => String(p.id) !== String(pinned.id));
  if (!pinned) return;
  const pair = pickFeaturedPair(rotatingPool);
  const slotA = pair[0] || pinned;
  const slotB = pair[1] || pair[0] || pinned;
  x.innerHTML = `${featuredCardTemplate(pinned, 0, true)}<div class='feat-side'>${featuredCardTemplate(slotA, 1)}${featuredCardTemplate(slotB, 2)}</div>`;
  featuredState = { slots: [pinned, slotA, slotB], pool: rotatingPool };
  featuredLastRotateAt = Date.now();
  x.onpointerenter = () => rotateFeatured(true);
  x.ontouchstart = () => rotateFeatured(true);

  if (rotatingPool.length > 1) {
    featuredRotationTimer = setInterval(() => {
      if (document.hidden) return;
      rotateFeatured(false);
    }, FEATURED_INTERVAL_MS);
  }
}

function renderTestimonials() {
  const x = g('tt');
  const live = (Array.isArray(S.t) ? S.t : []).filter((t) => t && t.active !== false);
  if (!live.length) {
    x.innerHTML = `<div class='et'><h3>No testimonials yet</h3><p style='color:#b8aa89'>Add social proof from admin dashboard.</p></div>`;
    return;
  }
  x.innerHTML = live.map((t) => `<div style='min-width:100%;background:linear-gradient(180deg,#131313,#0c0c0c);border:1px solid rgba(201,168,76,.25);border-radius:14px;padding:22px;text-align:center'><p><i class='fa-solid fa-quote-left' style='color:var(--g)'></i></p><p style='line-height:1.8'>${t.message}</p>${st(t.rating)}<p style='color:var(--g)'>${t.name} · ${t.city}</p></div>`).join('');
  updateTestimonialsSlide();
}

function renderSocialLinks() {
  const host = g('footerSocialLinks');
  if (!host) return;
  const socials = (Array.isArray(S.set?.socials) ? S.set.socials : [])
    .filter((s) => s && s.active !== false && s.platform && s.url)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.platform).localeCompare(String(b.platform)));
  if (!socials.length) {
    host.innerHTML = '';
    return;
  }
  host.innerHTML = socials.map((s) => {
    const safeUrl = String(s.url || '').trim();
    const icon = String(s.icon || 'fa-brands fa-linkedin').trim();
    const cls = icon.includes('fa-') ? icon : `fa-brands ${icon}`;
    const label = String(s.platform || 'Social');
    return `<a href='${safeUrl}' target='_blank' rel='noopener noreferrer' aria-label='${label}' title='${label}'><i class='${cls}'></i></a>`;
  }).join(' ');
}

function renderStoreLocationMap() {
  const slot = g('locSlot');
  if (!slot) return;

  try {
    const registry = window.__storeLeafletMaps;
    if (registry && typeof registry === 'object') {
      Object.values(registry).forEach((map) => {
        try { map?.remove?.(); } catch { /* no-op */ }
      });
      window.__storeLeafletMaps = {};
    }
  } catch { /* no-op */ }

  const rows = (Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : [])
    .filter((loc) => loc && loc.active !== false && loc.lat && loc.lng)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.store_name || '').localeCompare(String(b.store_name || '')));
  if (!rows.length) {
    const existing = g('locStores');
    if (existing) existing.remove();
    return;
  }
  slot.innerHTML = '';
  const sec = document.createElement('section');
  sec.id = 'locStores';
  sec.className = 'rv loc-map-wrap';
  const tt = document.createElement('div');
  tt.className = 'tt';
  tt.innerHTML = '<h2>Our Locations</h2><p style="color:#b8aa89">Visit us in person or open directions instantly.</p>';
  
  const grid = document.createElement('div');
  grid.className = 'loc-cards';
  grid.id = 'locCardsGrid';
  
  const cardMap = {}; // Map to store cards by index for filtering
  
  rows.forEach((loc, idx) => {
    const dir = String(loc.directions_url || '').trim() || `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`;
    const card = document.createElement('article');
    card.className = 'loc-card';
    card.dataset.index = idx;
    card.dataset.name = String(loc.store_name || '').toLowerCase();
    card.dataset.address = String(loc.address || '').toLowerCase();
    
    const head = document.createElement('div');
    head.className = 'loc-card-head';
    const title = document.createElement('h3');
    title.textContent = String(loc.store_name || 'Store');
    const dirLink = document.createElement('a');
    dirLink.href = dir;
    dirLink.target = '_blank';
    dirLink.rel = 'noopener noreferrer';
    dirLink.textContent = 'Get Directions';
    head.append(title, dirLink);
    const addr = document.createElement('a');
    addr.className = 'loc-card-address';
    addr.href = dir;
    addr.target = '_blank';
    addr.rel = 'noopener noreferrer';
    addr.textContent = `${String(loc.address || '').trim()}`;
    
    const mapWrap = document.createElement('div');
    mapWrap.className = 'loc-map-frame-wrap';
    const mapId = `store-map-${idx}`;
    const mapDiv = document.createElement('div');
    mapDiv.id = mapId;
    mapDiv.className = 'loc-map-frame store-leaflet-map';
    mapDiv.style.height = '400px';
    mapDiv.style.width = '100%';

    mapWrap.append(mapDiv);
    card.append(head, addr, mapWrap);
    grid.appendChild(card);
    cardMap[idx] = card;

    // Initialize map in next tick
    setTimeout(() => {
      if (typeof L === 'undefined' || !L?.map) return;
      const lat = parseFloat(loc.lat);
      const lng = parseFloat(loc.lng);
      const mapEl = document.getElementById(mapId);
      if (!mapEl) return;

      try {
        if (!window.__storeLeafletMaps || typeof window.__storeLeafletMaps !== 'object') window.__storeLeafletMaps = {};
        const existingMap = window.__storeLeafletMaps[mapId];
        if (existingMap && typeof existingMap.remove === 'function') {
          try { existingMap.remove(); } catch { /* no-op */ }
          delete window.__storeLeafletMaps[mapId];
        }
      } catch { /* no-op */ }

      try {
        if (mapEl._leaflet_id) {
          try { delete mapEl._leaflet_id; } catch { mapEl._leaflet_id = null; }
        }
      } catch { /* no-op */ }
      
      const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      });
      const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri'
      });

      const map = L.map(mapId, {
        center: [lat, lng],
        zoom: 15,
        layers: [streetLayer],
        scrollWheelZoom: false
      });

      try {
        if (!window.__storeLeafletMaps || typeof window.__storeLeafletMaps !== 'object') window.__storeLeafletMaps = {};
        window.__storeLeafletMaps[mapId] = map;
      } catch { /* no-op */ }

      const layerControl = L.control.layers({ "Streets": streetLayer, "Satellite": satLayer }, null, { position: 'bottomleft', collapsed: true }).addTo(map);
      setTimeout(() => layerControl?.collapse?.(), 0);
      L.marker([lat, lng]).addTo(map).bindPopup(`<b>${loc.store_name}</b><br>${loc.address}`);
    }, 0);
  });
  
  sec.append(tt, grid);
  slot.appendChild(sec);
}

function syncCartDiscounts() {
  let changed = false;
  S.c.forEach((item) => {
    const product = S.p.find((p) => String(p.id) === String(item.productId));
    if (!product) return;
    const pricing = productPricing(product);
    if (Number(item.price) !== Number(pricing.finalPrice) || Number(item.originalPrice || item.price) !== Number(pricing.originalPrice) || Number(item.discountPercent || 0) !== Number(pricing.discountPercent)) {
      item.price = pricing.finalPrice;
      item.originalPrice = pricing.originalPrice;
      item.discountPercent = pricing.hasDiscount ? pricing.discountPercent : 0;
      changed = true;
    }
  });
  if (changed) j(K.c, S.c);
}

function updateSaleCountdowns() {
  const nodes = [...document.querySelectorAll('[data-sale-ends]')];
  if (!nodes.length) {
    if (saleCountdownTimer) {
      clearInterval(saleCountdownTimer);
      saleCountdownTimer = null;
    }
    return;
  }
  let anyExpired = false;
  nodes.forEach((node) => {
    const saleEnds = node.getAttribute('data-sale-ends');
    const startAt = node.getAttribute('data-start-at') || node.getAttribute('data-created-at');
    const countdown = saleCountdownParts(saleEnds, startAt);
    
    // Parent card/container for badge access
    const container = node.closest('.card') || node.closest('.im-overlay');
    const badge = container ? container.querySelector('.disc-tag') : null;

    if (!countdown || !countdown.active) {
      if (!node.classList.contains('expired')) {
        const pct = badge
          ? badge.textContent.replace('-', '').replace('Expired ', '').trim()
          : '';
        node.textContent = pct ? `Expired ${pct}` : 'Expired';
        node.classList.add('expired');
        node.classList.remove('red-alert');
        if (badge) {
          badge.classList.add('hide');
          badge.classList.remove('red-alert');
        }
        anyExpired = true;
      }
      return;
    }
    
    const dd = String(countdown.days).padStart(2, '0');
    const hh = String(countdown.hours).padStart(2, '0');
    const mm = String(countdown.minutes).padStart(2, '0');
    const ss = String(countdown.seconds).padStart(2, '0');
    const text = `${dd}:${hh}:${mm}:${ss}`;
    
    if (node.textContent !== text) {
      node.textContent = text;
    }
    node.classList.remove('expired');
    if (badge) badge.classList.remove('hide');
    
    // 20% Red Alert Logic
    if (countdown.redAlert) {
      node.classList.add('red-alert');
      if (badge) badge.classList.add('red-alert');
    } else {
      node.classList.remove('red-alert');
      if (badge) badge.classList.remove('red-alert');
    }
  });
  
  if (anyExpired) {
    syncCartDiscounts();
    rs(); // Re-render to update badges and prices (this will hide the timer entirely)
  }
}

function ensureSaleCountdownTimer() {
  const hasNodes = !!document.querySelector('[data-sale-ends]');
  if (!hasNodes) {
    if (saleCountdownTimer) {
      clearInterval(saleCountdownTimer);
      saleCountdownTimer = null;
    }
    return;
  }

  updateSaleCountdowns();

  if (saleCountdownTimer) {
    clearInterval(saleCountdownTimer);
    saleCountdownTimer = null;
  }

  saleCountdownTimer = setInterval(() => {
    if (document.hidden) return;
    updateSaleCountdowns();
  }, 1000);
}

function updateTestimonialsSlide() {
  const n = ((Array.isArray(S.t) ? S.t : []).filter((t) => t && t.active !== false).length) || 1;
  if (S.ti >= n) S.ti = 0;
  g('tt').style.transform = `translateX(-${S.ti * 100}%)`;
}

function selectedMethod() {
  return (g('odm')?.value || 'delivery').toLowerCase();
}

function deliveryFeeFor(city, method) {
  if ((method || '').toLowerCase() === 'collect') return 0;
  return Number(S.set.deliveryFees?.[city] ?? 0);
}

function totals(opts = {}) {
  const subtotal = S.c.reduce((z, i) => z + i.price * i.qty, 0);
  const method = opts.method || selectedMethod();
  const city = opts.city || (g('ocy')?.value || 'Douala');
  const delivery = deliveryFeeFor(city, method);
  return { subtotal, delivery, total: subtotal + delivery };
}

function renderCart() {
  syncCartDiscounts();
  const x = g('ci');
  if (!S.c.length) {
    x.innerHTML = `<div class='et'><h3>Cart is Empty</h3><p style='color:#b8aa89'>Your tailored selections will appear here.</p></div>`;
  } else {
    x.innerHTML = S.c.map((i) => `<article class='it'><img src='${i.image || PH}' alt='${i.name}' loading='lazy' decoding='async'><div><strong>${i.name}</strong><p style='margin:3px 0;color:#b8aa89;font-size:.84rem'>Size: ${i.size || 'N/A'}</p>${i.discountPercent ? `<p style='margin:3px 0;color:#8f8778;text-decoration:line-through'>${fx(i.originalPrice)}</p><p style='margin:3px 0;color:var(--g)'>${fx(i.price)}</p>` : `<p style='margin:3px 0;color:var(--g)'>${fx(i.price)}</p>`}<button class='i' onclick="aq('${i.key}',-1)">-</button> <span>${i.qty}</span> <button class='i' onclick="aq('${i.key}',1)">+</button> <button class='ct ol' style='padding:6px 10px' onclick="rci('${i.key}')">Remove</button></div></article>`).join('');
  }

  const t = totals({ method: 'collect', city: 'Douala' });
  g('cs').textContent = fx(t.subtotal);
  g('cd').textContent = 'Calculated at checkout';
  g('ct').textContent = fx(t.subtotal);
  g('cc').textContent = S.c.reduce((z, i) => z + i.qty, 0);
  showCartNotice('');
  j(K.c, S.c);
}

function renderWishlist() {
  const x = g('wi');
  const items = S.w.map((i) => S.p.find((p) => p.id === i)).filter(Boolean);
  if (!items.length) {
    x.innerHTML = `<div class='et'><h3>Wishlist is Empty</h3><p style='color:#b8aa89'>Save products to revisit your favorites.</p></div>`;
  } else {
    x.innerHTML = items.map((p) => `<article class='it'><img src='${(p.images && p.images[0]) || PH}' alt='${p.name}' loading='lazy' decoding='async'><div><strong>${p.name}</strong>${priceMarkup(p, true)}<button class='ct gold' style='padding:7px 10px' onclick="ac('${p.id}',1,'Standard')">Move to Cart</button> <button class='ct ol' style='padding:7px 10px' onclick="rw('${p.id}')">Remove</button></div></article>`).join('');
  }
  g('wc').textContent = S.w.length;
  j(K.w, S.w);
}

function setWishlist(i, on) {
  const x = S.w.indexOf(i);
  if (on && x < 0) S.w.push(i);
  if (!on && x >= 0) S.w.splice(x, 1);
  te('wishlist_toggle', { productId: i, on: !!on });
  popMenuIcon('wb');
  renderWishlist();
  updateProductCardUI(i);
  if (S.qp && S.qp.id === i) updateQuickActions();
}
function aw(i) { setWishlist(i, true); }
function rw(i) { setWishlist(i, false); }
function tw(i) { setWishlist(i, S.w.indexOf(i) < 0); }

function rc(i) {
  const before = S.c.length;
  S.c = S.c.filter((x) => x.productId !== i);
  if (S.c.length !== before) {
    te('cart_remove', { productId: i });
    renderCart();
    updateProductCardUI(i);
    popMenuIcon('cb');
    g('cb').classList.add('shake');
    setTimeout(() => g('cb').classList.remove('shake'), 420);
  }
  if (S.qp && S.qp.id === i) updateQuickActions();
}

function tc(i) {
  if (inCart(i)) rc(i);
  else ac(i, 1, 'Standard');
}

function ac(i, q = 1, s = 'Standard') {
  const p = S.p.find((x) => x.id === i);
  if (!p) return;
  const k = `${i}_${s}`;
  const e = S.c.find((x) => x.key === k);
  if (e) e.qty += q;
  else {
    const pricing = productPricing(p);
    S.c.push({ key: k, productId: i, name: p.name, price: pricing.finalPrice, originalPrice: pricing.originalPrice, discountPercent: pricing.discountPercent, qty: q, size: s, image: (p.images && p.images[0]) || PH });
  }
  te('cart_add', { productId: i, qty: q, size: s });

  renderCart();
  updateProductCardUI(i);
  popMenuIcon('cb');
  if (S.qp && S.qp.id === i) updateQuickActions();
  g('cb').classList.add('shake');
  setTimeout(() => g('cb').classList.remove('shake'), 420);
  tone();
}

function aq(k, d) {
  const i = S.c.find((x) => x.key === k);
  if (!i) return;
  i.qty += d;
  if (i.qty <= 0) S.c = S.c.filter((x) => x.key !== k);
  renderCart();
}

function rci(k) {
  S.c = S.c.filter((x) => x.key !== k);
  renderCart();
}

function td(i, o) { g(i).classList.toggle('o', !!o); }
window.td = td; window.aq = aq; window.rci = rci; window.ac = ac; window.tw = tw; window.aw = aw; window.rw = rw; window.tc = tc; window.rc = rc;

function oq(i) {
  try {
    const p = S.p.find((x) => String(x.id) === String(i));
    if (!p) {
      console.error('Product not found for Quick View ID:', i);
      return;
    }
    te('quick_view', { productId: i });
    S.qp = p; S.qq = 1; S.qi = 0;
    g('qt').textContent = p.name;
    g('qn').textContent = p.name;
    g('qcg').textContent = (Array.isArray(p.categories) && p.categories.join(', ')) || p.category;
    const pricing = productPricing(p);
    // Quick View price display
     if (pricing.discountPercent <= 0) {
        // 1. No discount: Gold, no strike-through
        g('qp').innerHTML = `<span class="pr-gold" style="font-weight:900;font-size:1.45rem">${fx(pricing.originalPrice)}</span>`;
      } else if (pricing.expired) {
        // 2. Expired: White, no strike-through
        g('qp').innerHTML = `<span class="pr-white" style="font-weight:900;font-size:1.45rem">${fx(pricing.originalPrice)}</span>`;
      } else {
        // 3. Active: Old (Gold with strike) + New (Gold)
        g('qp').innerHTML = `<span class="qm-old">${fx(pricing.originalPrice)}</span><span class="qm-new">${fx(pricing.finalPrice)}</span>`;
      }
     
     if (p.hidePrice) g('qp').innerHTML = '';
    g('qd').textContent = p.description || '';
    g('qd').style.whiteSpace = 'pre-line';
    g('qs').innerHTML = st(p.rating);
    const priceWrap = g('qp') && g('qp').parentElement;
    if (priceWrap) {
      priceWrap.style.display = p.hidePrice ? 'none' : 'flex';
      priceWrap.style.alignItems = 'center';
      priceWrap.style.gap = '10px';
    }
    g('qq').textContent = '1';
    g('qcs').value = '';

    const sb = g('sb');
    sb.innerHTML = '';
    if (p.sizes && p.sizes.length) sb.innerHTML = `<label>Size</label><div style='display:flex;gap:8px;flex-wrap:wrap'>${p.sizes.map((s, n) => `<label><input type='radio' name='qsz' value='${s}' ${n === 0 ? 'checked' : ''} style='width:auto'> ${s}</label>`).join('')}</div>`;

    const ims = (p.images && p.images.length) ? p.images : [PH];
    const car = g('qcar');
    const overlay = `<div class="im-overlay" style="position:absolute;inset:0;pointer-events:none;z-index:5">${discountBadgeMarkup(p)}${saleTimerMarkup(p)}</div>`;
    car.style.position = 'relative';
    car.innerHTML = overlay + ims.map((s, n) => `<img src='${s}' alt='${p.name} image ${n + 1}' loading='${n === 0 ? 'eager' : 'lazy'}' fetchpriority='${n === 0 ? 'high' : 'low'}' decoding='async' class='${n === 0 ? 'on' : ''}'>`).join('');
    if (ims.length > 1) {
      car.innerHTML += `<button class='cb pv'><i class='fa-solid fa-chevron-left'></i></button><button class='cb nx'><i class='fa-solid fa-chevron-right'></i></button>`;
      car.querySelector('.pv').onclick = () => si(-1);
      car.querySelector('.nx').onclick = () => si(1);
    }

    updateQuickActions();
    lv();
    g('qm').classList.add('s');
  } catch (err) {
    console.error('Quick View Error:', err);
  }
}

  function updateProductCardUI(id) {
    try {
      const wishBtn = document.querySelector(`.wh[data-w="${CSS.escape(String(id))}"]`);
      if (wishBtn) {
        const on = inWish(id);
        wishBtn.classList.toggle('on', on);
        const icon = wishBtn.querySelector('i');
        if (icon) icon.className = `fa-${on ? 'solid' : 'regular'} fa-heart`;
      }
      const cartBtn = document.querySelector(`.ct[data-a="${CSS.escape(String(id))}"]`);
      if (cartBtn) {
        const on = inCart(id);
        cartBtn.textContent = on ? 'REMOVE FROM CART' : 'ADD TO CART';
        cartBtn.classList.toggle('rm', on);
        cartBtn.classList.toggle('gold', !on);
      }
    } catch {}
  }

function si(d) {
  const a = [...document.querySelectorAll('#qcar img')];
  if (!a.length) return;
  S.qi = (S.qi + d + a.length) % a.length;
  a.forEach((m, i) => m.classList.toggle('on', i === S.qi));
}

const sq = () => {
  const c = document.querySelector('input[name="qsz"]:checked');
  const u = g('qcs').value.trim();
  return u || (c ? c.value : 'Standard');
};

function updateQuickActions() {
  if (!S.qp) return;
  const wishOn = inWish(S.qp.id);
  const cartOn = inCart(S.qp.id);

  const qsw = g('qsw');
  if (qsw) {
    qsw.textContent = wishOn ? 'REMOVE FROM WISHLIST' : 'SAVE TO WISHLIST';
    qsw.classList.toggle('rm', wishOn);
    qsw.classList.toggle('ol', !wishOn);
  }

  const qac = g('qac');
  if (qac) {
    qac.textContent = cartOn ? 'REMOVE FROM CART' : 'ADD TO CART';
    qac.classList.toggle('rm', cartOn);
    qac.classList.toggle('gold', !cartOn);
  }
}

  function tqw() {
    if (!S.qp) return;
    tw(S.qp.id);
    updateQuickActions();
  }

  function tqc() {
    if (!S.qp) return;
    if (inCart(S.qp.id)) rc(S.qp.id);
    else ac(S.qp.id, S.qq, sq());
    updateQuickActions();
  }

window.tqw = tqw;
window.tqc = tqc;

function lv() { g('lv').textContent = `${2 + Math.floor(Math.random() * 6)} people viewing this item`; }

function qwa() {
  if (!S.qp) return;
  te('quick_whatsapp', { productId: S.qp.id, size: sq(), qty: S.qq });
  const pe = productEmoji(S.qp.name, S.qp.categories || [S.qp.category]);
  const pricing = productPricing(S.qp);
  const priceLine = pricing.hasDiscount ? `%0A${encodeURIComponent(EM.card)} Price: ${encodeURIComponent(fx(pricing.finalPrice))} (${encodeURIComponent(fx(pricing.originalPrice))} less ${pricing.discountPercent}% off)` : '';
  const m = `Hello Mabief Imperial Suits,%0A${encodeURIComponent(pe)} Interested in: ${encodeURIComponent(S.qp.name)}%0A${encodeURIComponent(EM.size)} Size: ${encodeURIComponent(sq())}%0A${encodeURIComponent(EM.qty)} Quantity: ${S.qq}${priceLine}`;
  window.open(`https://wa.me/${S.set.whatsappNumber}?text=${m}`, '_blank');
}

function oo() {
  if (!S.c.length) {
    showCartNotice('Your cart is empty. Add an item to continue.');
    td('cart', true);
    return;
  }
  te('checkout_start', { items: S.c.length });
  showCartNotice('');
  gos(1);
  g('order').classList.add('s');
}

function co() { g('order').classList.remove('s'); }
window.co = co;
window.oq = oq;

function gos(n) {
  const method = selectedMethod();
  const addressRequired = method === 'delivery';
  if (n === 2 && (!g('onm').value.trim() || !g('oph').value.trim() || (addressRequired && !g('oad').value.trim()))) {
    flash('Please complete required fields.', 'err');
    return;
  }
  if (n > 1) ror();
  document.querySelectorAll('.os').forEach((s, i) => { s.style.display = i === n - 1 ? 'block' : 'none'; });
  document.querySelectorAll('.od').forEach((d, i) => { d.style.background = i <= n - 1 ? 'var(--g)' : 'transparent'; });
}
window.gos = gos;

function ror() {
  const method = selectedMethod();
  const city = g('ocy').value;
  const t = totals({ method, city });
  const itemsHtml = S.c.map((i) => {
    const pObj = S.p.find((p) => p.id === i.productId);
    const img = (pObj?.thumbs && pObj.thumbs[0]) || (pObj?.images && pObj.images[0]) || i.image || PH;
    return `<article class="it" style="display:grid;grid-template-columns:86px 1fr auto;align-items:center;gap:12px"><img src="${img}" alt="${i.name}" style="width:86px;height:106px;object-fit:cover;border-radius:8px;border:1px solid rgba(201,168,76,.35)"><div><strong>${i.name}</strong><p style="margin:3px 0;color:#b8aa89;font-size:.84rem">Size: ${i.size || 'N/A'}</p><p style="margin:3px 0;color:var(--g)">${fx(i.price)} Ã— ${i.qty}</p></div><div style="text-align:right"><p>Amount</p><strong>${fx(i.price * i.qty)}</strong></div></article>`;
  }).join('');
  const note = (g('ont').value.trim() || 'None');
  g('orv').innerHTML = `<div style="border:1px solid rgba(201,168,76,.35);border-radius:12px;padding:12px;background:linear-gradient(180deg,#131313,#0c0c0c)"><p style='color:#b8aa89;margin:0 0 8px'>Method: <strong style='color:var(--c)'>${method === 'collect' ? 'Collect at Shop' : 'Delivery'}</strong></p><div style="display:grid;gap:8px">${itemsHtml}</div><div style="margin-top:10px;border:1px solid rgba(201,168,76,.35);border-radius:10px;padding:10px;background:rgba(201,168,76,.06)"><div style='display:flex;justify-content:space-between'><span>Subtotal</span><strong>${fx(t.subtotal)}</strong></div><div style='display:flex;justify-content:space-between'><span>Delivery</span><strong>${t.delivery ? fx(t.delivery) : 'FREE'}</strong></div><div style='display:flex;justify-content:space-between;color:var(--g)'><span>Total</span><strong>${fx(t.total)}</strong></div></div><div style="margin-top:10px;border:1px dashed rgba(201,168,76,.45);padding:10px;border-radius:10px"><strong style="color:var(--g)">Special Notes</strong><br>${note}</div><p style="color:#b8aa89;margin-top:8px">Please click "View Receipt" to preview and save your summary before continuing.</p></div>`;
}

function bwm() {
  const n = g('onm').value.trim();
  const p = g('oph').value.trim();
  const c = g('ocy').value;
  const method = selectedMethod();
  const a = method === 'collect' ? 'Shop Pickup' : g('oad').value.trim();
  const no = g('ont').value.trim() || 'None';
  const t = totals({ method, city: c });
  const li = S.c.map((i) => {
    const pObj = S.p.find((p) => p.id === i.productId);
    const pe = productEmoji(i.name, pObj?.categories || [pObj?.category]);
    return `${pe} ${i.name} | ${EM.size} ${i.size} | ${EM.qty} Qty ${i.qty} | ${EM.card} ${fx(i.price * i.qty)}`;
  }).join('\n');
  return `${EM.star} NEW ORDER Ã¢â‚¬â€ MABIEF IMPERIAL SUITS ${EM.star}\n\n${EM.person} Customer: ${n}\n${EM.phone} Phone: ${p}\n${EM.package} Fulfillment: ${method === 'collect' ? 'Collect at Shop' : 'Delivery'}\n${EM.location} Location: ${c} Ã¢â‚¬â€ ${a}\n\n${EM.bag} ORDER DETAILS:\n${li}\n\n${EM.money} Subtotal: ${fx(t.subtotal)}\n${EM.truck} Delivery: ${t.delivery ? fx(t.delivery) : 'FREE'}\n${EM.gem} TOTAL: ${fx(t.total)}\n\n${EM.note} Special Notes: ${no}\n\nOrder placed via Mabief Imperial Suits website.`;
}

function cwa() {
  const m = bwm();
  const o = {
    customer: g('onm').value.trim(),
    phone: g('oph').value.trim(),
    city: g('ocy').value,
    method: selectedMethod(),
    address: g('oad').value.trim(),
    notes: g('ont').value.trim() || 'None',
    items: S.c.map((i) => ({ productId: i.productId, name: i.name, size: i.size, qty: Number(i.qty || 1), price: Number(i.price || 0) })),
    subtotal: totals({ method: selectedMethod(), city: g('ocy').value }).subtotal,
    delivery_fee: totals({ method: selectedMethod(), city: g('ocy').value }).delivery,
    total: totals({ method: selectedMethod(), city: g('ocy').value }).total
  };
  const orderPromise = (async () => {
    try {
      const r = await createOrderApi(o);
      if (r && r.local && typeof flash === 'function') {
        flash('Order saved locally (cloud sync failed).', 'err');
      }
      te('order_sent', { city: o.city, total: o.total, items: o.items.length });
      saveLastPrintableOrder({
        ...o,
        date: new Date().toISOString(),
        totals: { subtotal: o.subtotal, delivery: o.delivery_fee, total: o.total }
      });
    } catch (err) {
      console.error('order_send_error', err);
      if (typeof flash === 'function') flash('Order could not be saved. Please try again.', 'err');
    }
  })();
  (async () => {
    try {
      const shared = await tryShareReceiptImage(o, m);
      if (!shared) {
        window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(m)}`, '_blank');
      }
    } catch {
      window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(m)}`, '_blank');
    } finally {
      try { await orderPromise; } catch { /* no-op */ }
      S.c = [];
      renderCart();
      const su = g('osu');
      if (su) {
        su.style.display = 'block';
        const itemsHtml = o.items.map((i) => {
          const pObj = S.p.find((p) => p.name === i.name);
          const img = (pObj?.thumbs && pObj.thumbs[0]) || (pObj?.images && pObj.images[0]) || PH;
          return `<article class="it"><img src="${img}" alt="${i.name}"><div><strong>${i.name}</strong><p style="margin:3px 0;color:#b8aa89;font-size:.84rem">Size: ${i.size || 'N/A'}</p><p style="margin:3px 0;color:var(--g)">${fx(i.price)} Ã— ${i.qty}</p></div></article>`;
        }).join('');
         su.innerHTML = `<div class="et"><h3>Order Sent Successfully</h3><p style="color:#b8aa89">We will follow up on WhatsApp shortly.</p><div style="display:grid;gap:6px;margin-top:8px">${itemsHtml || ''}</div><div style="margin-top:10px;border:1px dashed rgba(201,168,76,.45);padding:10px;border-radius:10px"><strong style="color:var(--g)">Special Notes</strong><br>${o.notes}</div><div style="margin-top:10px"><button class="ct ol" onclick="previewLastOrderSummary()">View Receipt</button></div></div>`;
      }
      fetchOrdersFromApi().then(() => { if (typeof rot === 'function') rot(); });
    }
  })();
}

function ror() {
  const method = selectedMethod();
  const city = g('ocy').value;
  const t = totals({ method, city });
  const itemsHtml = S.c.map((i) => {
    const pObj = S.p.find((p) => p.id === i.productId);
    const img = (pObj?.thumbs && pObj.thumbs[0]) || (pObj?.images && pObj.images[0]) || i.image || PH;
    const pricingLine = i.discountPercent
      ? `<p style="margin:3px 0;color:#8f8778;font-size:.78rem;text-decoration:line-through">${fx(i.originalPrice || i.price)}</p><p style="margin:3px 0;color:var(--g)">${fx(i.price)} x ${i.qty}</p>`
      : `<p style="margin:3px 0;color:var(--g)">${fx(i.price)} x ${i.qty}</p>`;
    return `<article class="it" style="display:grid;grid-template-columns:86px 1fr auto;align-items:center;gap:12px"><img src="${img}" alt="${i.name}" style="width:86px;height:106px;object-fit:cover;border-radius:8px;border:1px solid rgba(201,168,76,.35)"><div><strong>${i.name}</strong><p style="margin:3px 0;color:#b8aa89;font-size:.84rem">Size: ${i.size || 'N/A'}</p>${pricingLine}</div><div style="text-align:right"><p>Amount</p><strong>${fx(i.price * i.qty)}</strong></div></article>`;
  }).join('');
  const note = (g('ont').value.trim() || 'None');
  g('orv').innerHTML = `<div style="border:1px solid rgba(201,168,76,.35);border-radius:12px;padding:12px;background:linear-gradient(180deg,#131313,#0c0c0c)"><p style='color:#b8aa89;margin:0 0 8px'>Method: <strong style='color:var(--c)'>${method === 'collect' ? 'Collect at Shop' : 'Delivery'}</strong></p><div style="display:grid;gap:8px">${itemsHtml}</div><div style="margin-top:10px;border:1px solid rgba(201,168,76,.35);border-radius:10px;padding:10px;background:rgba(201,168,76,.06)"><div style='display:flex;justify-content:space-between'><span>Subtotal</span><strong>${fx(t.subtotal)}</strong></div><div style='display:flex;justify-content:space-between'><span>Delivery</span><strong>${t.delivery ? fx(t.delivery) : 'FREE'}</strong></div><div style='display:flex;justify-content:space-between;color:var(--g)'><span>Total</span><strong>${fx(t.total)}</strong></div></div><div style="margin-top:10px;border:1px dashed rgba(201,168,76,.45);padding:10px;border-radius:10px"><strong style="color:var(--g)">Special Notes</strong><br>${note}</div><p style="color:#b8aa89;margin-top:8px">Please click "View Receipt" to preview and save your summary before continuing.</p></div>`;
}

function bwm() {
  const n = g('onm').value.trim();
  const p = g('oph').value.trim();
  const c = g('ocy').value;
  const method = selectedMethod();
  const a = method === 'collect' ? 'Shop Pickup' : g('oad').value.trim();
  const no = g('ont').value.trim() || 'None';
  const t = totals({ method, city: c });
  const li = S.c.map((i) => {
    const pObj = S.p.find((p) => p.id === i.productId);
    const pe = productEmoji(i.name, pObj?.categories || [pObj?.category]);
    return `${pe} ${i.name} | ${EM.size} ${i.size} | ${EM.qty} Qty ${i.qty} | ${EM.card} ${fx(i.price * i.qty)}${i.discountPercent ? ` | Discount ${i.discountPercent}% | Original ${fx(i.originalPrice || i.price)}` : ''}`;
  }).join('\n');
  return `${EM.star} NEW ORDER - MABIEF IMPERIAL SUITS ${EM.star}\n\n${EM.person} Customer: ${n}\n${EM.phone} Phone: ${p}\n${EM.package} Fulfillment: ${method === 'collect' ? 'Collect at Shop' : 'Delivery'}\n${EM.location} Location: ${c} - ${a}\n\n${EM.bag} ORDER DETAILS:\n${li}\n\n${EM.money} Subtotal: ${fx(t.subtotal)}\n${EM.truck} Delivery: ${t.delivery ? fx(t.delivery) : 'FREE'}\n${EM.gem} TOTAL: ${fx(t.total)}\n\n${EM.note} Special Notes: ${no}\n\nOrder placed via Mabief Imperial Suits website.`;
}

function cwa() {
  const m = bwm();
  const o = {
    customer: g('onm').value.trim(),
    phone: g('oph').value.trim(),
    city: g('ocy').value,
    method: selectedMethod(),
    address: g('oad').value.trim(),
    notes: g('ont').value.trim() || 'None',
    items: S.c.map((i) => ({ productId: i.productId, name: i.name, size: i.size, qty: Number(i.qty || 1), price: Number(i.price || 0), original_price: Number(i.originalPrice || i.price || 0), discount_percent: Number(i.discountPercent || 0), image: i.image || PH })),
    subtotal: totals({ method: selectedMethod(), city: g('ocy').value }).subtotal,
    delivery_fee: totals({ method: selectedMethod(), city: g('ocy').value }).delivery,
    total: totals({ method: selectedMethod(), city: g('ocy').value }).total
  };
  const orderPromise = (async () => {
    try {
      const r = await createOrderApi(o);
      if (r && r.local && typeof flash === 'function') {
        flash('Order saved locally (cloud sync failed).', 'err');
      }
      te('order_sent', { city: o.city, total: o.total, items: o.items.length });
      saveLastPrintableOrder({
        ...o,
        date: new Date().toISOString(),
        totals: { subtotal: o.subtotal, delivery: o.delivery_fee, total: o.total }
      });
    } catch (err) {
      console.error('order_send_error', err);
      if (typeof flash === 'function') flash('Order could not be saved. Please try again.', 'err');
    }
  })();
  (async () => {
    try {
      const shared = await tryShareReceiptImage(o, m);
      if (!shared) window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(m)}`, '_blank');
    } catch {
      window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(m)}`, '_blank');
    } finally {
      try { await orderPromise; } catch { /* no-op */ }
      S.c = [];
      renderCart();
      const su = g('osu');
      if (su) {
        su.style.display = 'block';
        const itemsHtml = o.items.map((i) => {
          const pObj = S.p.find((p) => p.name === i.name);
          const img = (pObj?.thumbs && pObj.thumbs[0]) || (pObj?.images && pObj.images[0]) || PH;
          return `<article class="it"><img src="${img}" alt="${i.name}"><div><strong>${i.name}</strong><p style="margin:3px 0;color:#b8aa89;font-size:.84rem">Size: ${i.size || 'N/A'}</p>${i.discount_percent ? `<p style="margin:3px 0;color:#8f8778;font-size:.78rem;text-decoration:line-through">${fx(i.original_price || i.price)}</p>` : ''}<p style="margin:3px 0;color:var(--g)">${fx(i.price)} x ${i.qty}</p></div></article>`;
        }).join('');
         su.innerHTML = `<div class="et"><h3>Order Sent Successfully</h3><p style="color:#b8aa89">We will follow up on WhatsApp shortly.</p><div style="display:grid;gap:6px;margin-top:8px">${itemsHtml || ''}</div><div style="margin-top:10px;border:1px dashed rgba(201,168,76,.45);padding:10px;border-radius:10px"><strong style="color:var(--g)">Special Notes</strong><br>${o.notes}</div><div style="margin-top:10px"><button class="ct ol" onclick="previewLastOrderSummary()">View Receipt</button></div></div>`;
      }
      fetchOrdersFromApi().then(() => { if (typeof rot === 'function') rot(); });
    }
  })();
}

async function tryShareReceiptImage(o, text) {
  await ensureHtml2Canvas();
  const node = buildReceiptShareNode(o);
  document.body.appendChild(node);
  const canvas = await window.html2canvas(node, { backgroundColor: '#0a0a0a', scale: 2, useCORS: true });
  node.remove();
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) return false;
  const file = new File([blob], 'Mabief-Order-Receipt.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Mabief Order', text });
    return true;
  }
  return false;
}

function buildReceiptShareNode(o) {
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = '980px';
  host.style.padding = '28px 18px';
  host.style.background = '#0a0a0a';
  host.style.color = '#f5f0e8';
  host.style.fontFamily = "Georgia,'Times New Roman',serif";
  const waRaw = String(S.set?.whatsappNumber || '237675785003').replace(/\D/g, '');
  const waPretty = waRaw.length >= 12 ? `+${waRaw.slice(0,3)} ${waRaw.slice(3,6)} ${waRaw.slice(6,9)} ${waRaw.slice(9,12)}` : `+${waRaw}`;
  const absSrc = (src) => {
    const s = String(src || '').trim();
    if (!s) return PH;
    if (/^(data:|blob:|https?:|file:)/i.test(s)) return s;
    try { return new URL(s, window.location.href).href; } catch { return s; }
  };
  const logoNode = document.querySelector('.logo img');
  const logoFallback = absSrc('Pcs/White Logo.jpeg');
  const logoSrc = absSrc(logoNode?.src || logoNode?.getAttribute('src') || logoFallback || PH);
  const cards = (o.items || []).map((i) => {
    const pObj = S.p.find((p) => p.name === i.name);
    const img = absSrc((pObj?.thumbs && pObj.thumbs[0]) || (pObj?.images && pObj.images[0]) || i.image || PH);
    const amt = fx((Number(i.price) || 0) * (Number(i.qty) || 0));
    return `<article style="display:grid;grid-template-columns:86px 1fr auto;gap:12px;align-items:center;background:rgba(255,255,255,.02);border:1px solid rgba(201,168,76,.2);border-radius:12px;padding:10px"><img src="${img}" alt="${i.name}" style="width:86px;height:86px;object-fit:cover;border-radius:10px;border:1px solid rgba(201,168,76,.35)"><div><h4 style="margin:0;color:#f5f0e8">${i.name}</h4><p style="margin:3px 0 0;color:#d9c796">Size: <strong>${i.size || 'Standard'}</strong> &nbsp; Qty: <strong>${i.qty}</strong></p>${i.discount_percent ? `<p style="margin:4px 0 0;color:#8f8778;font-size:.82rem;text-decoration:line-through">${fx(i.original_price || i.price)}</p>` : ''}<p style="margin:4px 0 0;color:#c9a84c">${fx(i.price)}</p></div><div style="text-align:right"><p style="margin:0;color:#b8aa89">Amount</p><strong>${amt}</strong></div></article>`;
  }).join('');
  host.innerHTML = `<section style="background:linear-gradient(180deg,#151515,#0d0d0d);border:1px solid rgba(201,168,76,.42);border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.45)"><header style="display:flex;gap:14px;align-items:center;padding:18px;border-bottom:1px solid rgba(201,168,76,.35);background:linear-gradient(120deg,rgba(201,168,76,.18),transparent 48%)"><img src="${logoSrc}" alt="Mabief Logo" style="width:74px;height:74px;object-fit:cover;border-radius:50%;border:1px solid rgba(201,168,76,.6)"><div><h1 style="margin:0;color:#c9a84c;font-size:1.4rem;letter-spacing:.06em">MABIEF IMPERIAL SUITS</h1><p style="margin:4px 0 0;color:#d9c796;font-size:.9rem">Imperial Order Summary</p></div></header><div style="padding:18px"><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:14px"><div style="background:rgba(255,255,255,.03);border:1px solid rgba(201,168,76,.2);border-radius:10px;padding:10px"><b style="color:#c9a84c">Customer</b><br>${o.customer}</div><div style="background:rgba(255,255,255,.03);border:1px solid rgba(201,168,76,.2);border-radius:10px;padding:10px"><b style="color:#c9a84c">Phone</b><br>${o.phone}</div><div style="background:rgba(255,255,255,.03);border:1px solid rgba(201,168,76,.2);border-radius:10px;padding:10px"><b style="color:#c9a84c">City</b><br>${o.city}</div><div style="background:rgba(255,255,255,.03);border:1px solid rgba(201,168,76,.2);border-radius:10px;padding:10px"><b style="color:#c9a84c">Fulfillment</b><br>${(o.method || 'delivery') === 'collect' ? 'Collect at Shop' : 'Delivery'}</div><div style="grid-column:1/-1;background:rgba(255,255,255,.03);border:1px solid rgba(201,168,76,.2);border-radius:10px;padding:10px"><b style="color:#c9a84c">Address</b><br>${o.address || 'Shop Pickup'}</div></div><div style="display:grid;gap:10px">${cards}</div><div style="margin-top:10px;border:1px solid rgba(201,168,76,.35);border-radius:10px;padding:10px;background:rgba(201,168,76,.06)"><div style="display:flex;justify-content:space-between"><span>Subtotal</span><strong>${fx(o.subtotal)}</strong></div><div style="display:flex;justify-content:space-between"><span>Delivery</span><strong>${o.delivery_fee ? fx(o.delivery_fee) : 'FREE'}</strong></div><div style="display:flex;justify-content:space-between;color:#c9a84c"><span>Total</span><strong>${fx(o.total)}</strong></div></div><div style="margin-top:10px;border:1px dashed rgba(201,168,76,.45);padding:10px;border-radius:10px"><strong style="color:#c9a84c">Special Notes</strong><br>${o.notes || 'None'}</div><p style="margin-top:12px;color:#b8aa89">WhatsApp ${waPretty}</p></div></section>`;
  return host;
}

function ensureHtml2Canvas() {
  return new Promise((resolve) => {
    if (window.html2canvas) return resolve();
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    s.onload = () => resolve();
    document.head.appendChild(s);
  });
}
function showCartNotice(msg) {
  const n = g('cartNotice');
  if (!n) return;
  if (!msg) {
    n.style.display = 'none';
    n.textContent = '';
    return;
  }
  n.textContent = msg;
  n.style.display = 'block';
}

function saveLastPrintableOrder(order) {
  const printable = {
    ...order,
    fulfillment: selectedMethod(),
    subtotal: order.totals.subtotal,
    delivery: order.totals.delivery,
    total: order.totals.total
  };
  j('mabief_last_printable_order', printable);
}

function previewOrderReceipt() {
  const o = {
    customer: g('onm').value.trim(),
    phone: g('oph').value.trim(),
    city: g('ocy').value,
    method: selectedMethod(),
    address: g('oad').value.trim(),
    notes: g('ont').value.trim() || 'None',
    items: S.c.map((i) => ({ name: i.name, size: i.size, qty: Number(i.qty || 1), price: Number(i.price || 0), original_price: Number(i.originalPrice || i.price || 0), discount_percent: Number(i.discountPercent || 0), image: i.image || PH })),
    subtotal: totals({ method: selectedMethod(), city: g('ocy').value }).subtotal,
    delivery_fee: totals({ method: selectedMethod(), city: g('ocy').value }).delivery,
    total: totals({ method: selectedMethod(), city: g('ocy').value }).total
  };
  saveLastPrintableOrder({
    ...o,
    date: new Date().toISOString(),
    totals: { subtotal: o.subtotal, delivery: o.delivery_fee, total: o.total }
  });
  window._receiptViewedStep2 = true;
  previewLastOrderSummary();
}

function buildOrderReceiptHtml(order, withActions = false) {
  const o = order;
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const waRaw = String(S.set?.whatsappNumber || '237675785003').replace(/\D/g, '');
  const waPretty = waRaw.length >= 12 ? `+${waRaw.slice(0, 3)} ${waRaw.slice(3, 6)} ${waRaw.slice(6, 9)} ${waRaw.slice(9, 12)}` : `+${waRaw}`;
  const absSrc = (src) => {
    const s = String(src || '').trim();
    if (!s) return PH;
    if (/^(data:|blob:|https?:|file:)/i.test(s)) return s;
    try { return new URL(s, window.location.href).href; } catch { return s; }
  };
  const logoNode = document.querySelector('.logo img');
  const logoFallback = absSrc('Pcs/White Logo.jpeg');
  const logoSrc = absSrc(logoNode?.src || logoNode?.getAttribute('src') || logoFallback || PH);
  const items = (o.items || []).map((i) => ({
    name: i.name || '',
    size: i.size || 'Standard',
    qty: Number(i.qty || 0),
    original_price: Number(i.original_price || i.price || 0),
    discount_percent: Number(i.discount_percent || 0),
    price: Number(i.price || 0),
    amount: fx((Number(i.price) || 0) * (Number(i.qty) || 0)),
    image: absSrc(i.image || PH)
  }));
  const cards = items.map((i) => `
    <article class="it">
      <img src="${esc(i.image)}" alt="${esc(i.name)}">
      <div>
        <h4>${esc(i.name)}</h4>
        <p>Size: <strong>${esc(i.size)}</strong></p>
        <p>Qty: <strong>${i.qty}</strong></p>
        ${i.discount_percent ? `<p style="text-decoration:line-through;color:#8f8778">${fx(i.original_price)}</p>` : ''}
        <p style="color:#c9a84c">${fx(i.price)}</p>
      </div>
      <div style="text-align:right"><p>Amount</p><strong>${i.amount}</strong></div>
    </article>
  `).join('');
  const downloadBtn = withActions ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button id="dlp" class="btn">Download PDF</button><button id="dli" class="btn sec">Download Image</button><button id="dlh" class="btn sec">Download HTML</button></div>` : '';
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Mabief Order Receipt</title>
  <style>
    :root{--bg:#0a0a0a;--ink:#f5f0e8;--gold:#c9a84c;--deep:#121212}
    *{box-sizing:border-box}
    body{margin:0;background:radial-gradient(circle at top right,rgba(201,168,76,.2),transparent 35%),var(--bg);color:var(--ink);font-family:Georgia,'Times New Roman',serif}
    .w{max-width:980px;margin:0 auto;padding:28px 18px 42px}
    .actions{position:sticky;top:8px;display:flex;justify-content:flex-end;z-index:2}
    .btn{background:linear-gradient(90deg,#b9902f,#e9cd7f,#b9902f);border:none;color:#111;padding:10px 16px;border-radius:999px;font-weight:700;cursor:pointer}
    .btn.sec{background:transparent;border:1px solid rgba(201,168,76,.55);color:#f2e4c0}
    .doc{background:linear-gradient(180deg,#151515,#0d0d0d);border:1px solid rgba(201,168,76,.42);border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.45)}
    .hd{display:flex;gap:14px;align-items:center;padding:18px;border-bottom:1px solid rgba(201,168,76,.35);background:linear-gradient(120deg,rgba(201,168,76,.18),transparent 48%)}
    .hd img{width:74px;height:74px;object-fit:cover;border-radius:50%;border:1px solid rgba(201,168,76,.6)}
    .hd h1{margin:0;color:var(--gold);font-size:1.55rem;letter-spacing:.06em}
    .hd p{margin:4px 0 0;color:#d9c796;font-size:.9rem}
    .bd{padding:18px}
    .meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:14px}
    .meta div{background:rgba(255,255,255,.03);border:1px solid rgba(201,168,76,.2);border-radius:10px;padding:10px}
    .meta b{color:var(--gold)}
    .list{display:grid;gap:10px}
    .it{display:grid;grid-template-columns:86px 1fr auto;gap:12px;align-items:center;background:rgba(255,255,255,.02);border:1px solid rgba(201,168,76,.2);border-radius:12px;padding:10px}
    .it img{width:86px;height:106px;object-fit:cover;border-radius:8px;border:1px solid rgba(201,168,76,.35)}
    .it h4{margin:0 0 4px;font-size:1.04rem}
    .it p{margin:2px 0;color:#d4c8ad}
    .tot{margin-top:14px;margin-left:auto;max-width:320px;border:1px solid rgba(201,168,76,.35);border-radius:12px;padding:10px;background:rgba(201,168,76,.07)}
    .tot div{display:flex;justify-content:space-between;padding:5px 0}
    .tot .g{color:var(--gold);font-size:1.05rem}
    .note{margin-top:14px;border:1px dashed rgba(201,168,76,.45);border-radius:10px;padding:10px;background:rgba(201,168,76,.06)}
    .note b{color:var(--gold)}
    .ft{margin-top:12px;color:#b7aa8e;font-size:.88rem}
    @media (max-width:640px){.meta{grid-template-columns:1fr}.it{grid-template-columns:72px 1fr}.it img{width:72px;height:92px}}
  </style>
</head>
<body>
  <div class="w">
    <div class="actions">${downloadBtn}</div>
    <section class="doc" id="receipt">
      <header class="hd">
        <img src="${esc(logoSrc)}" alt="Mabief Logo" onerror="this.onerror=null;this.src='${esc(logoFallback || PH)}'">
        <div><h1>MABIEF IMPERIAL SUITS</h1><p>Imperial Order Summary</p></div>
      </header>
      <div class="bd">
        <div class="meta">
          <div><b>Customer</b><br>${esc(o.customer)}</div>
          <div><b>Phone</b><br>${esc(o.phone)}</div>
          <div><b>City</b><br>${esc(o.city)}</div>
          <div><b>Fulfillment</b><br>${(o.fulfillment || 'delivery') === 'collect' ? 'Collect at Shop' : 'Delivery'}</div>
          <div><b>Address</b><br>${esc(o.address || 'Shop Pickup')}</div>
          <div><b>Date</b><br>${esc(new Date(o.date).toLocaleString())}</div>
        </div>
        <div class="list">${cards}</div>
        <div class="tot">
          <div><span>Subtotal</span><strong>${fx(o.subtotal)}</strong></div>
          <div><span>Delivery</span><strong>${o.delivery ? fx(o.delivery) : 'FREE'}</strong></div>
          <div class="g"><span>Total</span><strong>${fx(o.total)}</strong></div>
        </div>
        <div class="note"><b>Special Notes</b><br>${esc(o.notes || 'None')}</div>
        <p class="ft">Mabief Imperial Suits Ã‚Â· Yaounde, Cameroon Ã‚Â· WhatsApp ${esc(waPretty)}</p>
      </div>
    </section>
  </div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
  <script>
    (function(){
      var btnHtml = document.getElementById('dlh');
      var btnPdf = document.getElementById('dlp');
      var btnImg = document.getElementById('dli');
      if (!btnHtml && !btnPdf && !btnImg) return;
      var baseName = 'Mabief_Order_${esc((o.id || Date.now()).toString().replace(/[^a-z0-9_-]/gi, ''))}';
      var target = document.getElementById('receipt');
      function cleanName(ext){ return baseName + ext; }
      function downloadHtml(){
        var blob = new Blob([document.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
        var u = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = u;
        a.download = cleanName('.html');
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function(){ URL.revokeObjectURL(u); }, 1200);
      }
      async function captureCanvas(){
        return await html2canvas(target, { scale: 2, useCORS: true, backgroundColor: '#0a0a0a' });
      }
      async function downloadImage(){
        try{
          var canvas = await captureCanvas();
          canvas.toBlob(function(blob){
            if (!blob) return;
            var u = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = u;
            a.download = cleanName('.png');
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function(){ URL.revokeObjectURL(u); }, 1200);
          }, 'image/png');
        } catch(e){ if (typeof flash === 'function') flash('Image export failed. Try HTML download.', 'err'); }
      }
      async function downloadPdf(){
        try{
          var canvas = await captureCanvas();
          var img = canvas.toDataURL('image/png');
          var jsPDF = window.jspdf.jsPDF;
          var pdf = new jsPDF('p', 'pt', 'a4');
          var pw = pdf.internal.pageSize.getWidth();
          var ph = pdf.internal.pageSize.getHeight();
          var ratio = Math.min((pw - 36) / canvas.width, (ph - 36) / canvas.height);
          var w = canvas.width * ratio;
          var h = canvas.height * ratio;
          pdf.addImage(img, 'PNG', (pw - w) / 2, 18, w, h);
          pdf.save(cleanName('.pdf'));
        } catch(e){ if (typeof flash === 'function') flash('PDF export failed. Try HTML download.', 'err'); }
      }
      if (btnHtml) btnHtml.addEventListener('click', downloadHtml);
      if (btnImg) btnImg.addEventListener('click', downloadImage);
      if (btnPdf) btnPdf.addEventListener('click', downloadPdf);
    })();
  </script>
</body>
</html>`;
}

function previewLastOrderSummary() {
  const o = r('mabief_last_printable_order', null);
  if (!o) {
    if (typeof sc === 'function') sc('No recent order found to preview.');
    return;
  }
  const w = window.open('', '_blank', 'width=1120,height=820');
  if (!w) {
    if (typeof sc === 'function') sc('Please allow pop-ups to preview order summary.');
    return;
  }
  w.document.open();
  w.document.write(buildOrderReceiptHtml(o, true));
  w.document.close();
}

window.previewLastOrderSummary = previewLastOrderSummary;
window.downloadLastOrderSummary = previewLastOrderSummary;
