const ehtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const metaPreview = (meta) => {
  try {
    const s = JSON.stringify(meta || {});
    return s.length > 140 ? `${s.slice(0, 140)}...` : s;
  } catch {
    return '{}';
  }
};
const fmtMeta = (meta) => {
  const m = meta && typeof meta === 'object' ? meta : {};
  const label = { user: 'User', productId: 'Product', whatsapp: 'WhatsApp', city: 'City', total: 'Total', items: 'Items', qty: 'Qty', size: 'Size', source: 'Source', consultation: 'Consultation', meeting: 'Meeting' };
  const entries = Object.entries(m);
  if (!entries.length) return `<span style='color:#b8aa89'>No details</span>`;
  return entries.map(([k, v]) => `<span style='display:inline-block;margin:2px 6px 2px 0;padding:2px 8px;border:1px solid rgba(201,168,76,.28);border-radius:999px;background:rgba(201,168,76,.08)'><strong style='color:#c9a84c'>${ehtml(label[k] || k)}:</strong> ${ehtml(v)}</span>`).join('');
};

function ras() {
  const tp = S.p.length;
  const ct = new Set(S.p.flatMap((p) => (Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category]))).size;
  const fd = S.p.filter((p) => p.featured).length;
  const to = S.o.length;
  g('st').innerHTML = `<div class='acard'><p>Total Products</p><h3>${tp}</h3></div><div class='acard'><p>Total Categories</p><h3>${ct}</h3></div><div class='acard'><p>Featured Products</p><h3>${fd}</h3></div><div class='acard'><p>Total Orders</p><h3>${to}</h3></div>`;

  const ev = Array.isArray(S.e) ? S.e : [];
  const views = ev.filter((x) => x.name === 'quick_view').length;
  const starts = ev.filter((x) => x.name === 'checkout_start').length;
  const sent = ev.filter((x) => x.name === 'order_sent').length;
  const rate = starts ? Math.round((sent / starts) * 100) : 0;

  const fs = g('fstats');
  if (fs) {
    fs.innerHTML = `<div class='acard sub'><p>Quick Views</p><h3>${views}</h3></div><div class='acard sub'><p>Checkout Starts</p><h3>${starts}</h3></div><div class='acard sub'><p>Orders Sent</p><h3>${sent}</h3></div><div class='acard sub'><p>Checkout to Order</p><h3>${rate}%</h3></div>`;
  }

  const tbl = g('evt');
  if (tbl) {
    const rows = ev.slice(0, 20).map((x, i) => {
      const full = ehtml(JSON.stringify(x.meta || {}));
      return `<tr><td style='white-space:nowrap; text-align:center; vertical-align:middle; padding:10px 8px; font-weight:600; color:#c9a84c'>${i + 1}</td><td>${new Date(x.at).toLocaleString()}</td><td>${ehtml(x.name)}</td><td title='${full}'>${fmtMeta(x.meta)}</td></tr>`;
    }).join('');
    tbl.innerHTML = `<thead><tr><th style='width:7ch !important; min-width:7ch !important; max-width:7ch !important; padding:10px 8px; text-align:center; font-weight:600; color:#c9a84c'>#</th><th>Time</th><th>Event</th><th>Details</th></tr></thead><tbody>${rows || `<tr><td colspan='4'>No events yet.</td></tr>`}</tbody>`;
  }
}

function ropt() {
  const choices = CAT.filter((c) => !['All', 'New Arrivals'].includes(c[0])).map((c) => c[0]);
  g('pcat').innerHTML = choices.map((c) => `<label><input class='pcv' type='checkbox' value='${c}' style='width:auto'> ${c}</label>`).join('');
  g('sz').innerHTML = SZ.map((s) => `<label><input class='sc' type='checkbox' value='${s}' style='width:auto'> ${s}</label>`).join('');
  g('acf').innerHTML = `<option value=''>All Categories</option>${choices.map((c) => `<option>${c}</option>`).join('')}`;
}

const f2b = (f) => Promise.all([...f].map((x) => new Promise((ok, ko) => {
  const fr = new FileReader();
  fr.onload = () => ok(fr.result);
  fr.onerror = ko;
  fr.readAsDataURL(x);
})));

function lsz() {
  let t = 0;
  for (const k in localStorage) t += (localStorage.getItem(k) || '').length;
  return t;
}

async function sp(e) {
  e.preventDefault();
  const i = g('pid').value || id('p');
  const f = g('pi').files;
  const ex = S.p.find((p) => p.id === i);
  const up = f.length ? await f2b(f) : (ex?.images || [PH]);
  const zs = [...document.querySelectorAll('.sc:checked')].map((x) => x.value);
  const cats = [...document.querySelectorAll('.pcv:checked')].map((x) => x.value);
  if (!cats.length) { flash('Select at least one category.', 'err'); return; }

  const pl = {
    id: i,
    name: g('pn').value.trim(),
    category: cats[0],
    categories: cats,
    price: Number(g('pp').value),
    description: g('pd').value.trim(),
    images: up,
    sizes: zs,
    customSize: g('pcs').checked,
    badge: g('pb').value,
    rating: Number(g('pr').value || 5),
    featured: g('pfd').checked,
    active: g('pa').checked
  };

  const ix = S.p.findIndex((p) => p.id === i);
  if (ix >= 0) S.p[ix] = pl;
  else S.p.unshift(pl);

  j(K.p, S.p);
  te('admin_product_saved', { id: i, categories: cats.length, hasImages: up.length });
  ra();
  flash('Product saved.', 'ok');
  g('pf').reset();
  g('pid').value = '';
  g('pa').checked = true;
  g('sw').style.display = lsz() > 4 * 1024 * 1024 ? 'block' : 'none';
  if (g('sw').style.display === 'block') g('sw').textContent = 'Warning: Local storage is above ~4MB. Large images may fail to save on some browsers.';
}

function rpt() {
  const q = g('aps').value.trim().toLowerCase();
  const c = g('acf').value;
  const l = S.p.filter((p) => {
    const cats = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
    return (!q || p.name.toLowerCase().includes(q)) && (!c || cats.includes(c));
  });

  g('pt').innerHTML = `<thead><tr><th style='width:7ch !important; min-width:7ch !important; max-width:7ch !important; padding:10px 8px; text-align:center; font-weight:600; color:#c9a84c'>#</th><th>Thumbnail</th><th>Name</th><th>Categories</th><th>Price</th><th>Badge</th><th>Featured</th><th>Active</th><th>Actions</th></tr></thead><tbody>${l.length ? l.map((p, i) => `<tr><td style='white-space:nowrap; text-align:center; vertical-align:middle; padding:10px 8px; font-weight:600; color:#c9a84c'>${i + 1}</td><td><img src='${(p.images && p.images[0]) || PH}' style='width:52px;height:52px;object-fit:cover;border-radius:8px'></td><td>${p.name}</td><td>${(Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category]).join(', ')}</td><td>${fx(p.price)}</td><td>${p.badge || 'None'}</td><td>${p.featured ? 'Yes' : 'No'}</td><td>${p.active ? 'Yes' : 'No'}</td><td><button class='ct ol' style='padding:6px 10px' onclick="ep('${p.id}')">Edit</button> <button class='ct' style='padding:6px 10px;background:#8f2f2f;color:#fff' onclick="dp('${p.id}')">Delete</button></td></tr>`).join('') : `<tr><td colspan='9'>No products found.</td></tr>`}</tbody>`;
}

function ep(i) {
  const p = S.p.find((x) => x.id === i);
  if (!p) return;
  const cats = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
  g('pid').value = p.id;
  g('pn').value = p.name;
  g('pp').value = p.price;
  g('pd').value = p.description || '';
  g('pb').value = p.badge || 'None';
  g('pr').value = p.rating || 5;
  g('pfd').checked = !!p.featured;
  g('pa').checked = p.active !== false;
  g('pcs').checked = !!p.customSize;
  document.querySelectorAll('.pcv').forEach((x) => x.checked = cats.includes(x.value));
  document.querySelectorAll('.sc').forEach((x) => x.checked = (p.sizes || []).includes(x.value));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function dp(i) {
  S.cf = () => {
    S.p = S.p.filter((p) => p.id !== i);
    j(K.p, S.p);
    te('admin_product_deleted', { id: i });
    ra();
    flash('Product deleted.', 'ok');
  };
  sc('Delete this product permanently?');
}
window.ep = ep;
window.dp = dp;

function rot() {
  g('ot').innerHTML = `<thead><tr><th style='width:7ch !important; min-width:7ch !important; max-width:7ch !important; padding:10px 8px; text-align:center; font-weight:600; color:#c9a84c'>#</th><th>Date</th><th>Customer</th><th>Phone</th><th>City</th><th>Items</th><th>Total</th></tr></thead><tbody>${S.o.length ? S.o.map((o, i) => `<tr><td style='white-space:nowrap; text-align:center; vertical-align:middle; padding:10px 8px; font-weight:600; color:#c9a84c'>${i + 1}</td><td>${new Date(o.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td style='font-weight:600; color:#fff'>${ehtml(o.customer)}</td><td><a href='tel:${o.phone}' style='color:#c9a84c; text-decoration:none; font-weight:500;'>${ehtml(o.phone)}</a></td><td><span style='color:#c9a84c'>${ehtml(o.city)}</span></td><td>${o.items.map((i) => `${i.name} (${i.size}) x${i.qty}`).join('<br>')}</td><td style='text-align:right; font-weight:700; color:#c9a84c; font-size:15px'>${fx(o.totals.total)}</td></tr>`).join('') : `<tr><td colspan='7'>No orders logged yet.</td></tr>`}</tbody>`;
}

function rtt() {
  g('tbt').innerHTML = `<thead><tr><th style='width:7ch !important; min-width:7ch !important; max-width:7ch !important; padding:10px 8px; text-align:center; font-weight:600; color:#c9a84c'>#</th><th>Name</th><th>City</th><th>Message</th><th>Rating</th><th>Actions</th></tr></thead><tbody>${S.t.length ? S.t.map((t, i) => `<tr><td style='white-space:nowrap; text-align:center; vertical-align:middle; padding:10px 8px; font-weight:600; color:#c9a84c'>${i + 1}</td><td>${t.name}</td><td>${t.city}</td><td>${t.message}</td><td>${t.rating}</td><td><button class='ct ol' style='padding:6px 10px' onclick="et('${t.id}')">Edit</button> <button class='ct' style='padding:6px 10px;background:#8f2f2f;color:#fff' onclick="dt('${t.id}')">Delete</button></td></tr>`).join('') : `<tr><td colspan='6'>No testimonials yet.</td></tr>`}</tbody>`;
}

function et(i) {
  const t = S.t.find((x) => x.id === i);
  if (!t) return;
  g('tid').value = t.id;
  g('tnm').value = t.name;
  g('tct').value = t.city;
  g('tmg').value = t.message;
  g('trt').value = t.rating;
}

function dt(i) {
  S.cf = () => {
    S.t = S.t.filter((t) => t.id !== i);
    j(K.t, S.t);
    te('admin_testimonial_deleted', { id: i });
    ra();
    flash('Testimonial deleted.', 'ok');
  };
  sc('Delete this testimonial?');
}
window.et = et;
window.dt = dt;

function stf(e) {
  e.preventDefault();
  const i = g('tid').value || id('t');
  const p = {
    id: i,
    name: g('tnm').value.trim(),
    city: g('tct').value.trim(),
    message: g('tmg').value.trim(),
    rating: Number(g('trt').value || 5)
  };

  const x = S.t.findIndex((t) => t.id === i);
  if (x >= 0) S.t[x] = p;
  else S.t.unshift(p);

  j(K.t, S.t);
  te('admin_testimonial_saved', { id: i });
  g('tf').reset();
  g('tid').value = '';
  ra();
  flash('Testimonial saved.', 'ok');
}

function rsf() {
  g('ssn').value = S.set.storeName;
  g('swn').value = S.set.whatsappNumber;

  const l = `https://wa.me/${S.set.whatsappNumber}`;
  g('ow').href = l;
  g('wac').href = l;
  g('fit').onclick = () => window.open(l, '_blank');
  renderDeliveryFeesEditor();
  if (typeof renderCityOptions === 'function') renderCityOptions();
  ram();
}

function ssf(e) {
  e.preventDefault();
  S.set.storeName = g('ssn').value.trim() || 'Mabief Imperial Suits';
  S.set.whatsappNumber = (g('swn').value || '237675785003').replace(/\D/g, '') || '237675785003';

  document.querySelectorAll('[data-fee-city]').forEach((row) => {
    const city = decodeURIComponent(row.dataset.feeCity);
    const input = row.querySelector('input[data-fee-input]');
    if (!input) return;
    S.set.deliveryFees[city] = Math.max(0, Number(input.value || 0));
  });

  j(K.s, S.set);
  te('admin_settings_saved', { whatsapp: S.set.whatsappNumber });
  ra();
  flash('Settings saved.', 'ok');
}

function renderDeliveryFeesEditor() {
  const wrap = g('sfees');
  if (!wrap) return;
  const keys = Object.keys(S.set.deliveryFees || {});
  wrap.innerHTML = `<table class='tbl'><thead><tr><th style='width:7ch !important; min-width:7ch !important; max-width:7ch !important; padding:10px 8px; text-align:center; font-weight:600; color:#c9a84c'>#</th><th>City</th><th>Fee (XAF)</th><th>Action</th></tr></thead><tbody>${keys.map((city, i) => `<tr data-fee-city='${encodeURIComponent(city)}'><td style='white-space:nowrap; text-align:center; vertical-align:middle; padding:10px 8px; font-weight:600; color:#c9a84c'>${i + 1}</td><td style='font-weight:600; color:#c9a84c'>${city}</td><td><input data-fee-input type='number' min='0' value='${Number(S.set.deliveryFees?.[city] || 0)}'></td><td><button type='button' class='ct ol' style='padding:6px 10px' onclick="removeCityFee('${encodeURIComponent(city)}')">Remove</button></td></tr>`).join('')}</tbody></table>`;
}

function addCityFee() {
  const city = g('ncity').value.trim();
  const fee = Math.max(0, Number(g('ncityfee').value || 0));
  if (!city) { flash('Enter city name.', 'err'); return; }
  if (S.set.deliveryFees[city] !== undefined) { flash('City already exists.', 'err'); return; }
  S.set.deliveryFees[city] = fee;
  g('ncity').value = '';
  g('ncityfee').value = '';
  renderDeliveryFeesEditor();
  if (typeof renderCityOptions === 'function') renderCityOptions();
  te('admin_city_added', { city, fee });
  flash('City added.', 'ok');
}

function removeCityFee(cityEnc) {
  const city = decodeURIComponent(cityEnc);
  const keys = Object.keys(S.set.deliveryFees || {});
  if (keys.length <= 1) { flash('At least one city is required.', 'err'); return; }
  S.cf = () => {
    delete S.set.deliveryFees[city];
    te('admin_city_removed', { city });
    renderDeliveryFeesEditor();
    if (typeof renderCityOptions === 'function') renderCityOptions();
    flash('City removed.', 'ok');
  };
  sc(`Remove city "${city}" and its delivery fee?`);
}
window.removeCityFee = removeCityFee;

function ram() {
  g('adt').innerHTML = `<thead><tr><th style='width:7ch !important; min-width:7ch !important; max-width:7ch !important; padding:10px 8px; text-align:center; font-weight:600; color:#c9a84c'>#</th><th>Name</th><th>Actions</th></tr></thead><tbody>${S.set.admins.map((a, i) => `<tr><td style='white-space:nowrap; text-align:center; vertical-align:middle; padding:10px 8px; font-weight:600; color:#c9a84c'>${i + 1}</td><td>${a.name}</td><td><button class='ct' style='padding:6px 10px;background:#8f2f2f;color:#fff' onclick="da('${encodeURIComponent(a.name)}')">Remove</button></td></tr>`).join('')}</tbody>`;
}

function aa() {
  const n = g('sun').value.trim();
  const p = g('sup').value.trim();
  if (!n || !p) { flash('Enter admin name and password.', 'err'); return; }
  if (S.set.admins.some((a) => a.name.toLowerCase() === n.toLowerCase())) { flash('Admin name already exists.', 'err'); return; }

  S.set.admins.push({ name: n, passwordHash: h(p) });
  j(K.s, S.set);
  te('admin_added', { name: n });
  g('sun').value = '';
  g('sup').value = '';
  ra();
  flash('Admin added.', 'ok');
}

function da(n) {
  const dn = decodeURIComponent(n);
  if (S.set.admins.length <= 1) { flash('At least one admin is required.', 'err'); return; }

  S.cf = () => {
    S.set.admins = S.set.admins.filter((a) => a.name !== dn);
    j(K.s, S.set);
    te('admin_removed', { name: dn });
    ra();
    flash('Admin removed.', 'ok');
  };
  sc(`Remove admin "${dn}"?`);
}
window.da = da;

function rad() {
  ras();
  rpt();
  rot();
  rtt();
  rsf();
}
