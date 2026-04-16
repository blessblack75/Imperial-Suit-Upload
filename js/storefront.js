const activeProducts = () => S.p.filter((p) => p.active !== false);
const inWish = (id) => S.w.includes(id);
const inCart = (id) => S.c.some((x) => x.productId === id);

function filteredProducts() {
  const q = g('ps').value.trim().toLowerCase();
  return activeProducts().filter((p) => {
    const categories = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
    const categoryOk = S.cat === 'All' || (S.cat === 'New Arrivals' ? p.badge === 'NEW' : categories.includes(S.cat));
    const queryOk = !q || p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q);
    return categoryOk && queryOk;
  });
}

function renderCategories() {
  const items = activeProducts();
  const b = g('cats');
  b.innerHTML = CAT.map((c) => {
    const count = c[0] === 'All'
      ? items.length
      : c[0] === 'New Arrivals'
        ? items.filter((p) => p.badge === 'NEW').length
        : items.filter((p) => ((Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category]).includes(c[0]))).length;
    return `<button class='cp ${S.cat === c[0] ? 'on' : ''}' data-c='${c[0]}'><i class='fa-solid ${c[1]}'></i> ${c[0]} <small>${count}</small></button>`;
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

  pg.innerHTML = products.map((p, i) => `
    <article class='card' style='transition-delay:${i * 40}ms'>
      <div class='im'>
        ${p.badge && p.badge !== 'None' ? `<span class='rb'>${p.badge}</span>` : ''}
        <button class='wh ${inWish(p.id) ? 'on' : ''}' data-w='${p.id}'><i class='fa-${inWish(p.id) ? 'solid' : 'regular'} fa-heart'></i></button>
        <img src='${(p.images && p.images[0]) || PH}' alt='${p.name}' loading='lazy' decoding='async'>
        <div class='ov'><button class='ct ol' data-q='${p.id}'>QUICK VIEW</button></div>
      </div>
      <div class='bd'>
        <p class='cl'>${(Array.isArray(p.categories) && p.categories[0]) || p.category}</p>
        <h3>${p.name}</h3>
        <p class='pr'>${fx(p.price)}</p>
        ${st(p.rating)}
        <button class='ct ${inCart(p.id) ? 'rm' : 'gold'} mag' data-a='${p.id}'>${inCart(p.id) ? 'REMOVE FROM CART' : 'ADD TO CART'}</button>
      </div>
    </article>
  `).join('');

  setTimeout(() => document.querySelectorAll('.card').forEach((c) => c.classList.add('show')), 100);
  pg.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => oq(b.dataset.q));
  pg.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => tw(b.dataset.w));
  pg.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => tc(b.dataset.a));
}

function renderFeatured() {
  const f = activeProducts().filter((p) => p.featured).slice(0, 3);
  const x = g('fg');
  if (!f.length) {
    x.innerHTML = `<div class='et' style='grid-column:1/-1'>No featured products yet. Mark products as featured from admin dashboard.</div>`;
    return;
  }
  const L = f[0];
  const R = f.slice(1);
  x.innerHTML = `<article style='position:relative;border:1px solid rgba(201,168,76,.4);border-radius:14px;overflow:hidden;min-height:240px;background:#121212'><img src='${(L.images && L.images[0]) || PH}' alt='${L.name}' loading='lazy' decoding='async' style='width:100%;height:100%;object-fit:cover;opacity:.85'><div style='position:absolute;inset:0;padding:16px;display:flex;align-items:end;background:linear-gradient(180deg,transparent,rgba(0,0,0,.8))'><div><h3>${L.name}</h3><p class='pr'>${fx(L.price)}</p></div></div></article><div style='display:grid;gap:14px'>${R.map((p) => `<article style='position:relative;border:1px solid rgba(201,168,76,.4);border-radius:14px;overflow:hidden;min-height:240px;background:#121212'><img src='${(p.images && p.images[0]) || PH}' alt='${p.name}' loading='lazy' decoding='async' style='width:100%;height:100%;object-fit:cover;opacity:.85'><div style='position:absolute;inset:0;padding:16px;display:flex;align-items:end;background:linear-gradient(180deg,transparent,rgba(0,0,0,.8))'><div><h3>${p.name}</h3><p class='pr'>${fx(p.price)}</p></div></div></article>`).join('')}</div>`;
}

function renderTestimonials() {
  const x = g('tt');
  if (!S.t.length) {
    x.innerHTML = `<div class='et'><h3>No testimonials yet</h3><p style='color:#b8aa89'>Add social proof from admin dashboard.</p></div>`;
    return;
  }
  x.innerHTML = S.t.map((t) => `<div style='min-width:100%;background:linear-gradient(180deg,#131313,#0c0c0c);border:1px solid rgba(201,168,76,.25);border-radius:14px;padding:22px;text-align:center'><p><i class='fa-solid fa-quote-left' style='color:var(--g)'></i></p><p style='line-height:1.8'>${t.message}</p>${st(t.rating)}<p style='color:var(--g)'>${t.name} Â· ${t.city}</p></div>`).join('');
  updateTestimonialsSlide();
}

function updateTestimonialsSlide() {
  const n = S.t.length || 1;
  if (S.ti >= n) S.ti = 0;
  g('tt').style.transform = `translateX(-${S.ti * 100}%)`;
}

function selectedMethod() {
  return (g('odm')?.value || 'delivery').toLowerCase();
}

function deliveryFeeFor(city, method) {
  if ((method || '').toLowerCase() === 'collect') return 0;
  return Number(S.set.deliveryFees?.[city] ?? S.set.deliveryFees?.Other ?? 0);
}

function totals(opts = {}) {
  const subtotal = S.c.reduce((z, i) => z + i.price * i.qty, 0);
  const method = opts.method || selectedMethod();
  const city = opts.city || (g('ocy')?.value || 'YaoundÃ©');
  const delivery = deliveryFeeFor(city, method);
  return { subtotal, delivery, total: subtotal + delivery };
}

function renderCart() {
  const x = g('ci');
  if (!S.c.length) {
    x.innerHTML = `<div class='et'><h3>Cart is Empty</h3><p style='color:#b8aa89'>Your tailored selections will appear here.</p></div>`;
  } else {
    x.innerHTML = S.c.map((i) => `<article class='it'><img src='${i.image || PH}' alt='${i.name}' loading='lazy' decoding='async'><div><strong>${i.name}</strong><p style='margin:3px 0;color:#b8aa89;font-size:.84rem'>Size: ${i.size || 'N/A'}</p><p style='margin:3px 0;color:var(--g)'>${fx(i.price)}</p><button class='i' onclick="aq('${i.key}',-1)">-</button> <span>${i.qty}</span> <button class='i' onclick="aq('${i.key}',1)">+</button> <button class='ct ol' style='padding:6px 10px' onclick="rci('${i.key}')">Remove</button></div></article>`).join('');
  }

  const t = totals({ method: 'collect', city: 'YaoundÃ©' });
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
    x.innerHTML = items.map((p) => `<article class='it'><img src='${(p.images && p.images[0]) || PH}' alt='${p.name}' loading='lazy' decoding='async'><div><strong>${p.name}</strong><p style='color:var(--g)'>${fx(p.price)}</p><button class='ct gold' style='padding:7px 10px' onclick="ac('${p.id}',1,'Standard')">Move to Cart</button> <button class='ct ol' style='padding:7px 10px' onclick="rw('${p.id}')">Remove</button></div></article>`).join('');
  }
  g('wc').textContent = S.w.length;
  j(K.w, S.w);
}

function setWishlist(i, on) {
  const x = S.w.indexOf(i);
  if (on && x < 0) S.w.push(i);
  if (!on && x >= 0) S.w.splice(x, 1);
  te('wishlist_toggle', { productId: i, on: !!on });
  renderWishlist();
  renderProducts();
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
    renderProducts();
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
  else S.c.push({ key: k, productId: i, name: p.name, price: Number(p.price), qty: q, size: s, image: (p.images && p.images[0]) || PH });
  te('cart_add', { productId: i, qty: q, size: s });

  renderCart();
  renderProducts();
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
  const p = S.p.find((x) => x.id === i);
  if (!p) return;
  te('quick_view', { productId: i });
  S.qp = p; S.qq = 1; S.qi = 0;
  g('qt').textContent = p.name;
  g('qn').textContent = p.name;
  g('qcg').textContent = (Array.isArray(p.categories) && p.categories.join(', ')) || p.category;
  g('qp').textContent = fx(p.price);
  g('qd').textContent = p.description || '';
  g('qd').style.whiteSpace = 'pre-line';
  g('qs').innerHTML = st(p.rating);
  g('qq').textContent = '1';
  g('qcs').value = '';

  const sb = g('sb');
  sb.innerHTML = '';
  if (p.sizes && p.sizes.length) sb.innerHTML = `<label>Size</label><div style='display:flex;gap:8px;flex-wrap:wrap'>${p.sizes.map((s, n) => `<label><input type='radio' name='qsz' value='${s}' ${n === 0 ? 'checked' : ''} style='width:auto'> ${s}</label>`).join('')}</div>`;

  const ims = (p.images && p.images.length) ? p.images : [PH];
  const car = g('qcar');
  car.innerHTML = ims.map((s, n) => `<img src='${s}' alt='${p.name} image ${n + 1}' decoding='async' class='${n === 0 ? 'on' : ''}'>`).join('');
  if (ims.length > 1) {
    car.innerHTML += `<button class='cb pv'><i class='fa-solid fa-chevron-left'></i></button><button class='cb nx'><i class='fa-solid fa-chevron-right'></i></button>`;
    car.querySelector('.pv').onclick = () => si(-1);
    car.querySelector('.nx').onclick = () => si(1);
  }

  updateQuickActions();
  lv();
  g('qm').classList.add('s');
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
  const m = `Hello Mabief Imperial Suits,%0A${encodeURIComponent(pe)} Interested in: ${encodeURIComponent(S.qp.name)}%0A${encodeURIComponent(EM.size)} Size: ${encodeURIComponent(sq())}%0A${encodeURIComponent(EM.qty)} Quantity: ${S.qq}`;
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
  const li = S.c.map((i) => `<li>${i.name} | ${i.size} | Qty ${i.qty} | ${fx(i.price * i.qty)}</li>`).join('');
  g('orv').innerHTML = `<p style='color:#b8aa89;margin:0 0 8px'>Method: <strong style='color:var(--c)'>${method === 'collect' ? 'Collect at Shop' : 'Delivery'}</strong></p><ul>${li}</ul><div style='display:flex;justify-content:space-between'><span>Subtotal</span><strong>${fx(t.subtotal)}</strong></div><div style='display:flex;justify-content:space-between'><span>Delivery</span><strong>${t.delivery ? fx(t.delivery) : 'FREE'}</strong></div><div style='display:flex;justify-content:space-between'><span>Total</span><strong>${fx(t.total)}</strong></div>`;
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
  return `${EM.star} NEW ORDER â€” MABIEF IMPERIAL SUITS ${EM.star}\n\n${EM.person} Customer: ${n}\n${EM.phone} Phone: ${p}\n${EM.package} Fulfillment: ${method === 'collect' ? 'Collect at Shop' : 'Delivery'}\n${EM.location} Location: ${c} â€” ${a}\n\n${EM.bag} ORDER DETAILS:\n${li}\n\n${EM.money} Subtotal: ${fx(t.subtotal)}\n${EM.truck} Delivery: ${t.delivery ? fx(t.delivery) : 'FREE'}\n${EM.gem} TOTAL: ${fx(t.total)}\n\n${EM.note} Special Notes: ${no}\n\nOrder placed via Mabief Imperial Suits website.`;
}

function cwa() {
  const m = bwm();
  const o = {
    id: id('ord'),
    date: new Date().toISOString(),
    customer: g('onm').value.trim(),
    phone: g('oph').value.trim(),
    city: g('ocy').value,
    address: g('oad').value.trim(),
    notes: g('ont').value.trim() || 'None',
    items: S.c.map((i) => ({ ...i })),
    totals: totals({ method: selectedMethod(), city: g('ocy').value })
  };
  S.o.unshift(o);
  j(K.o, S.o);
  te('order_sent', { city: o.city, total: o.totals.total, items: o.items.length });
  saveLastPrintableOrder(o);
  window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(m)}`, '_blank');
  S.c = [];
  renderCart();
  g('osu').style.display = 'block';
  rot();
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
        <p class="ft">Mabief Imperial Suits Â· Yaounde, Cameroon Â· WhatsApp ${esc(waPretty)}</p>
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

