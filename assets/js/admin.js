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
const adminSaleDateTimeValue = (value) => {
  const iso = normalizeSaleEndsAt(value);
  if (!iso) return '';
  const dt = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}:${pad(dt.getUTCMinutes())}`;
};
const adminSaleCountdownText = (product) => {
  const pricing = productPricing(product);
  if (pricing.expired) return '<span style="color:#ff3333;font-size:0.8em;display:block;font-weight:700">EXPIRED</span>';
  if (!pricing.timerActive || !pricing.countdown) return '';
  const { days, hours, minutes, seconds, redAlert } = pricing.countdown;
  const alertStyle = redAlert ? 'color:#ff3333;font-weight:700;animation:soft-blink 1.2s infinite' : '';
  return `<span style="${alertStyle}">${String(days).padStart(2,'0')}:${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}</span>`;
};

let socialOrderDirty = false;
let socialOrderBaseline = null;
let socialSortable = null;
let categoryOrderDirty = false;
let categoryOrderBaseline = null;
let categorySortable = null;
let productOrderDirty = false;
let productOrderBaseline = null;
let productSortable = null;
let testimonialOrderDirty = false;
let testimonialOrderBaseline = null;
let testimonialSortable = null;

const sortHandleHtml = `<span class='drag-handle' title='Drag to reorder' aria-hidden='true' style='cursor:grab; color:var(--g); font-size:1.1rem; padding-right:0; user-select:none; vertical-align:middle; display:inline-block; line-height:1;'>⁝⁝</span>`;

/* ── Image Lightbox for Admin ─────────────────────────────────── */
function openImageLightbox(src) {
  let lb = g('adminLightbox');
  if (!lb) {
    lb = document.createElement('div');
    lb.id = 'adminLightbox';
    lb.className = 'modal';
    lb.innerHTML = `
      <div class="mc" style="width:min(900px,95vw); padding:10px; background:rgba(10,10,10,0.95); border:1px solid rgba(201,168,76,0.25); border-radius:12px; position:relative; overflow:hidden">
        <button class="ct ol" style="position:absolute; top:15px; right:15px; z-index:100; border-radius:50%; width:36px; height:36px; display:grid; place-items:center; background:rgba(0,0,0,0.6);" onclick="g('adminLightbox').classList.remove('s')">
          <i class="fa-solid fa-xmark"></i>
        </button>
        <img id="lbImg" src="" style="width:100%; height:auto; display:block; border-radius:6px;">
      </div>
    `;
    document.body.appendChild(lb);
    lb.onclick = (e) => { if (e.target === lb) lb.classList.remove('s'); };
  }
  const img = lb.querySelector('#lbImg');
  if (img) img.src = src;
  lb.classList.add('s');
}
window.openImageLightbox = openImageLightbox;

function orderedIdsFromTable(tableId) {
  const table = g(tableId);
  if (!table) return [];
  return [...table.querySelectorAll('tbody tr[data-id]')].map((row) => String(row.dataset.id || '').trim()).filter(Boolean);
}

const IS_TOUCH_DEVICE = (() => {
  try {
    if (typeof navigator !== 'undefined' && Number(navigator.maxTouchPoints || 0) > 0) return true;
    if (typeof window !== 'undefined' && 'ontouchstart' in window) return true;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return !!window.matchMedia('(pointer: coarse)').matches;
    }
  } catch {
    // no-op
  }
  return false;
})();

let activeSortMode = null;
function ensureSortModeBar() {
  const existing = document.getElementById('sortModeBar');
  if (existing) return existing;
  const bar = document.createElement('div');
  bar.id = 'sortModeBar';
  bar.style.display = 'none';
  bar.innerHTML = `
    <div class="sort-mode-inner">
      <div>
        <strong id="sortModeTitle">Sorting</strong>
        <div id="sortModeHint" style="color:#b8aa89;font-size:.85rem;margin-top:2px">Drag rows to reorder. Tap Done to exit.</div>
      </div>
      <button type="button" class="ct gold" id="sortModeDone" style="padding:10px 14px">Done</button>
    </div>
  `;
  document.body.appendChild(bar);
  const btn = bar.querySelector('#sortModeDone');
  if (btn) btn.onclick = () => disableSortMode();
  return bar;
}

function enableSortMode(sortableInstance, title = 'Sorting') {
  if (!sortableInstance) return;
  if (activeSortMode?.sortable && activeSortMode.sortable !== sortableInstance) {
    try { activeSortMode.sortable.option('disabled', true); } catch { /* no-op */ }
    try { activeSortMode.sortable.option('handle', '.drag-handle'); } catch { /* no-op */ }
  }
  const bar = ensureSortModeBar();
  const titleEl = bar.querySelector('#sortModeTitle');
  if (titleEl) titleEl.textContent = title;
  bar.style.display = 'block';
  document.getElementById('admin')?.classList?.add('sort-mode-on');
  try { sortableInstance.option('disabled', false); } catch { /* no-op */ }
  try { sortableInstance.option('handle', null); } catch { /* no-op */ }
  activeSortMode = { sortable: sortableInstance, title };
}

function disableSortMode() {
  if (activeSortMode?.sortable) {
    try { activeSortMode.sortable.option('handle', '.drag-handle'); } catch { /* no-op */ }
    try { activeSortMode.sortable.option('disabled', true); } catch { /* no-op */ }
  }
  activeSortMode = null;
  document.getElementById('admin')?.classList?.remove('sort-mode-on');
  const bar = document.getElementById('sortModeBar');
  if (bar) bar.style.display = 'none';
}

function sortMoveAllowed(evt) {
  const activeEl = activeSortMode?.sortable?.el;
  if (!activeEl) return false;
  if (!document.getElementById('admin')?.classList?.contains('sort-mode-on')) return false;
  return evt?.from === activeEl || evt?.to === activeEl;
}

function bindDoubleTapSortMode(tbody, sortableInstance, title) {
  if (!tbody || !sortableInstance) return;
  if (tbody.dataset.doubleTapSortBound === '1') return;
  tbody.dataset.doubleTapSortBound = '1';

  try { sortableInstance.option('handle', '.drag-handle'); } catch { /* no-op */ }

  let lastTapAt = 0;
  let lastRowId = '';
  const isInteractive = (target) => !!(target && typeof target.closest === 'function'
    && target.closest('button,a,input,textarea,select,label,.ct,.ol,.rm,[contenteditable=\"true\"]'));
  const resolveRow = (target) => (target && typeof target.closest === 'function' ? target.closest('tr[data-id]') : null);
  const toggle = () => {
    if (activeSortMode?.sortable === sortableInstance) disableSortMode();
    else enableSortMode(sortableInstance, title);
  };

  tbody.addEventListener('pointerup', (e) => {
    if (!e.isPrimary) return;
    if (e.pointerType !== 'touch') return;
    const target = e.target;
    if (!target || isInteractive(target)) return;
    const row = resolveRow(target);
    if (!row) return;

    const now = Date.now();
    const idValue = String(row.dataset.id || '');
    const isDoubleTap = (now - lastTapAt) < 320 && idValue && idValue === lastRowId;
    lastTapAt = now;
    lastRowId = idValue;
    if (isDoubleTap) toggle();
  }, { passive: true });

  tbody.addEventListener('dblclick', (e) => {
    const target = e.target;
    if (!target || isInteractive(target)) return;
    const row = resolveRow(target);
    if (!row) return;
    e.preventDefault();
    toggle();
  });
}

function sortableOpts(onDone) {
  const pressHoldDelayMs = 0;
  return {
    animation: 170,
    delay: pressHoldDelayMs,
    delayOnTouchOnly: false,
    touchStartThreshold: 6,
    disabled: false,
    handle: '.drag-handle',
    draggable: 'tr[data-id]',
    ghostClass: 'drag-ghost',
    chosenClass: 'drag-chosen',
    dragClass: 'drag-active',
    filter: 'button,a,input,textarea,select,label,.ct,.ol,.rm,[contenteditable=\"true\"]',
    preventOnFilter: false,
    onMove: (evt) => sortMoveAllowed(evt),
    onEnd: () => { if (typeof onDone === 'function') onDone(); }
  };
}

function captureSocialOrderBaseline() {
  const list = (Array.isArray(S.set?.socials) ? S.set.socials : [])
    .filter((s) => s && s.platform && s.url)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.platform).localeCompare(String(b.platform)));
  socialOrderBaseline = new Map(list.map((s) => [String(s.id), { sort: Number(s.sort_order || 100), active: s.active !== false }]));
}

function productDraftSnapshot(p) {
  return {
    sort: Number(p?.sortOrder || 0),
    featured: !!p?.featured,
    active: p?.active !== false,
    hidePrice: !!p?.hidePrice,
    hideStorefront: !!p?.hideStorefront,
    sold_out: !!p?.sold_out,
    badge: String(p?.badge || 'None')
  };
}

function captureProductOrderBaseline() {
  const list = (Array.isArray(S.p) ? S.p : [])
    .slice()
    .sort((a, b) => Number(b.sortOrder ?? -999999) - Number(a.sortOrder ?? -999999) || String(a.name || '').localeCompare(String(b.name || '')));
  productOrderBaseline = new Map(list.map((p) => [String(p.id), productDraftSnapshot(p)]));
}

function syncProductDraftDirtyState() {
  if (!productOrderBaseline) {
    captureProductOrderBaseline();
  }
  const list = Array.isArray(S.p) ? S.p : [];
  const dirty = list.some((p) => {
    const base = productOrderBaseline?.get(String(p.id));
    const now = productDraftSnapshot(p);
    if (!base) return true;
    return base.sort !== now.sort
      || base.featured !== now.featured
      || base.active !== now.active
      || base.hidePrice !== now.hidePrice
      || base.hideStorefront !== now.hideStorefront
      || base.sold_out !== now.sold_out
      || base.badge !== now.badge;
  });
  productOrderDirty = dirty;
  const btn = g('prodSaveOrderBtn');
  if (btn) btn.style.display = dirty ? 'inline-block' : 'none';
}

function productSortSlots() {
  const slots = Array.from(productOrderBaseline?.values?.() || [])
    .map((entry) => Number(entry?.sort))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => b - a);
  if (slots.length === (Array.isArray(S.p) ? S.p.length : 0)) return slots;
  const count = Array.isArray(S.p) ? S.p.length : 0;
  return Array.from({ length: count }, (_, idx) => (count - idx) * 10);
}

function syncSocialDraftDirtyState() {
  if (!socialOrderBaseline) captureSocialOrderBaseline();
  const list = (Array.isArray(S.set?.socials) ? S.set.socials : []).filter((s) => s && s.platform && s.url);
  const dirty = list.some((s) => {
    const base = socialOrderBaseline?.get(String(s.id));
    if (!base) return true;
    return Number(base.sort) !== Number(s.sort_order || 100) || Boolean(base.active) !== (s.active !== false);
  });
  setSocialOrderDirtyState(dirty);
}

function socialSortSlots() {
  const list = Array.from(socialOrderBaseline?.values?.() || [])
    .map((entry) => Number(entry?.sort))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  const count = (Array.isArray(S.set?.socials) ? S.set.socials : []).filter((s) => s && s.platform && s.url).length;
  if (list.length === count) return list;
  return Array.from({ length: count }, (_, idx) => (idx + 1) * 10);
}

function categoryDraftSnapshot(c) {
  return {
    sort: Number(c?.sort_order || 100),
    active: c?.active !== false
  };
}

function captureCategoryOrderBaseline() {
  const list = (Array.isArray(S.cats) ? S.cats : [])
    .filter((c) => c && c.name)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name).localeCompare(String(b.name)));
  categoryOrderBaseline = new Map(list.map((c) => [String(c.id), categoryDraftSnapshot(c)]));
}

function syncCategoryDraftDirtyState() {
  if (!categoryOrderBaseline) captureCategoryOrderBaseline();
  const list = (Array.isArray(S.cats) ? S.cats : []).filter((c) => c && c.name);
  const dirty = list.some((c) => {
    const base = categoryOrderBaseline?.get(String(c.id));
    const now = categoryDraftSnapshot(c);
    if (!base) return true;
    return base.sort !== now.sort || base.active !== now.active;
  });
  categoryOrderDirty = dirty;
  const btn = g('catSaveOrderBtn');
  if (btn) btn.style.display = dirty ? 'inline-block' : 'none';
}

function categorySortSlots() {
  const list = Array.from(categoryOrderBaseline?.values?.() || [])
    .map((entry) => Number(entry?.sort))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  const count = (Array.isArray(S.cats) ? S.cats : []).filter((c) => c && c.name).length;
  if (list.length === count) return list;
  return Array.from({ length: count }, (_, idx) => (idx + 1) * 10);
}

function testimonialSortSlots() {
  const list = Array.from(testimonialOrderBaseline?.values?.() || [])
    .map((entry) => Number(entry?.sort))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => b - a);
  const count = Array.isArray(S.t) ? S.t.length : 0;
  if (list.length === count) return list;
  return Array.from({ length: count }, (_, idx) => (count - idx) * 10);
}

function syncTestimonialDraftDirtyState() {
  if (!testimonialOrderBaseline) {
    const list = (Array.isArray(S.t) ? S.t : [])
      .slice()
      .sort((a, b) => Number(b.sort_order || 0) - Number(a.sort_order || 0) || String(a.name || '').localeCompare(String(b.name || '')));
    testimonialOrderBaseline = new Map(list.map((t) => [String(t.id), { sort: Number(t.sort_order || 0), active: t.active !== false }]));
  }
  const list = Array.isArray(S.t) ? S.t : [];
  const dirty = list.some((t) => {
    const prev = testimonialOrderBaseline?.get(String(t.id));
    if (!prev) return true;
    return Number(prev.sort) !== Number(t.sort_order || 0) || Boolean(prev.active) !== (t.active !== false);
  });
  testimonialOrderDirty = dirty;
  const btn = g('testSaveOrderBtn');
  if (btn) btn.style.display = dirty ? 'inline-block' : 'none';
}

function setSocialOrderDirtyState(on) {
  socialOrderDirty = !!on;
  const btn = g('socSaveOrderBtn');
  if (btn) btn.style.display = socialOrderDirty ? 'inline-block' : 'none';
}

function resetSocialOrderDraft() {
  socialOrderDirty = false;
  socialOrderBaseline = null;
  setSocialOrderDirtyState(false);
}

function clearSocialEditor() {
  if (g('socId')) g('socId').value = '';
  if (g('socPlatform')) g('socPlatform').value = '';
  if (g('socUrl')) g('socUrl').value = '';
  if (g('socIcon')) g('socIcon').value = 'fa-brands fa-instagram';
  if (g('socVisible')) g('socVisible').checked = true;
}
window.clearSocialEditor = clearSocialEditor;

function validSocialUrl(value) {
  if (typeof isValidSocialUrl === 'function') return isValidSocialUrl(value);
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

const CATEGORY_ICON_LIST = [
  'fa-tag', 'fa-crown', 'fa-gift', 'fa-shirt', 'fa-user-tie', 'fa-shoe-prints', 'fa-ribbon', 'fa-gem', 'fa-bag-shopping', 'fa-star'
];
const SOCIAL_ICON_LIST = [
  'fa-brands fa-instagram', 'fa-brands fa-facebook', 'fa-brands fa-whatsapp', 'fa-brands fa-tiktok', 'fa-brands fa-linkedin', 'fa-brands fa-x-twitter', 'fa-brands fa-youtube'
];

function renderIconGrid(gridId, values, onPick) {
  const grid = g(gridId);
  if (!grid) return;
  grid.innerHTML = values.map((cls) => `<button type='button' class='ct ol cat-icon-opt' data-icon='${ehtml(cls)}' title='${ehtml(cls)}'><i class='${ehtml(cls)}'></i></button>`).join('');
  grid.querySelectorAll('[data-icon]').forEach((btn) => {
    btn.onclick = () => onPick(String(btn.dataset.icon || '').trim());
  });
}

function openCategoryIconPicker() {
  const panel = g('catIconPicker');
  if (!panel) return;
  renderIconGrid('catIconGrid', CATEGORY_ICON_LIST.map((i) => `fa-solid ${i}`), (picked) => {
    if (g('catIcon')) g('catIcon').value = picked.replace(/^fa-solid\s+/, '');
    closeCategoryIconPicker();
  });
  panel.classList.add('s');
}

function closeCategoryIconPicker() {
  const panel = g('catIconPicker');
  if (!panel) return;
  panel.classList.remove('s');
}

function openSocialIconPicker() {
  const panel = g('socIconPicker');
  if (!panel) return;
  renderIconGrid('socIconGrid', SOCIAL_ICON_LIST, (picked) => {
    if (g('socIcon')) g('socIcon').value = picked;
    closeSocialIconPicker();
  });
  panel.classList.add('s');
}

function closeSocialIconPicker() {
  const panel = g('socIconPicker');
  if (!panel) return;
  panel.classList.remove('s');
}

window.openCategoryIconPicker = openCategoryIconPicker;
window.closeCategoryIconPicker = closeCategoryIconPicker;
window.openSocialIconPicker = openSocialIconPicker;
window.closeSocialIconPicker = closeSocialIconPicker;

function ras() {
  const tp = S.p.length;
  const ct = managedCategories().length;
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
      const isOrder = x.name.includes('order');
      const isError = x.name.includes('error');
      const badgeColor = isOrder ? '#c9a84c' : (isError ? '#e95f6c' : '#8f8778');
      
      return `
        <tr>
          <td style='white-space:nowrap; text-align:center; vertical-align:middle; padding:10px 8px; font-weight:600; color:#c9a84c'>${i + 1}</td>
          <td style='color:#8f8778; font-size:12px'>${new Date(x.at).toLocaleString()}</td>
          <td>
            <span style="color:${badgeColor}; font-weight:600">
              ${ehtml(x.name)}
            </span>
          </td>
          <td title='${full}'>${fmtMeta(x.meta)}</td>
        </tr>
      `;
    }).join('');
    tbl.innerHTML = `
      <thead>
        <tr>
          <th style='min-width:8ch; padding:10px 8px; text-align:center; font-weight:600; color:#c9a84c'>#</th>
          <th style='width:180px'>Date & Time</th>
          <th style='width:160px'>Event Type</th>
          <th style='width:100px'>Details</th>
        </tr>
      </thead>
      <tbody>
        ${rows || `<tr><td colspan='4' style='text-align:center; padding:40px; color:#8f8778'>No events recorded yet.</td></tr>`}
      </tbody>
    `;
  }
}

function rsoc() {
  const tbl = g('socTbl');
  if (!tbl) return;
  const list = (Array.isArray(S.set?.socials) ? S.set.socials : [])
    .filter((s) => s && s.platform && s.url)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.platform).localeCompare(String(b.platform)));
  
  tbl.innerHTML = `
    <thead>
      <tr>
        <th style='min-width:70px'>#</th>
        <th style='min-width:220px'>Platform</th>
        <th>URL</th>
        <th style='width:140px'>Icon</th>
        <th style='min-width:12ch'>Status</th>
        <th style='width:140px; text-align:center'>Actions</th>
      </tr>
    </thead>
    <tbody>
      ${list.length ? list.map((s, i) => `
        <tr data-id='${ehtml(s.id)}'>
          <td class='soc-platform-idx' style='white-space:nowrap; vertical-align:middle'>
            <div style="display:flex; align-items:center; gap:0">
              ${sortHandleHtml}
              <span style="font-size:1.1rem; line-height:1; display:inline-block; vertical-align:middle">${i + 1}</span>
            </div>
          </td>
          <td class='soc-platform'>
            <span class='row-grip-wrap' style='white-space:nowrap; display:inline-flex; align-items:center'>
              <span style="font-weight:600; color:#c9a84c">${ehtml(s.platform)}</span>
            </span>
          </td>
          <td class='soc-url'>
            <a href='${ehtml(s.url)}' target='_blank' rel='noopener noreferrer' style="color:#8f8778; text-decoration:none">
              ${ehtml(s.url)}
            </a>
          </td>
          <td class='soc-icon'>
            <i class='${ehtml(s.icon || 'fa-brands fa-linkedin')}' style='margin-right:8px; color:#c9a84c'></i>
            <code style="font-size:11px; color:#8f8778">${ehtml(s.icon || 'fa-brands fa-linkedin')}</code>
          </td>
          <td class='soc-status'>
            <button class='tag-act tag-status ${s.active === false ? 'is-off' : 'is-on'}' 
                    onclick="toggleSocialVisibility('${s.id}')">
              ${s.active === false ? 'Hidden' : 'Visible'}
            </button>
          </td>
          <td class='soc-actions' style="text-align:center">
            <button class='tag-act tag-edit' onclick="editSocial('${s.id}')">Edit</button>
            <button class='tag-act tag-delete' onclick="deleteSocial('${s.id}')">Delete</button>
          </td>
        </tr>`).join('') : `<tr><td colspan='5' style='text-align:center; padding:40px; color:#8f8778'>No social links configured.</td></tr>`}
    </tbody>
  `;
  
  if (!socialOrderDirty || !socialOrderBaseline) captureSocialOrderBaseline();
  syncSocialDraftDirtyState();
  if (socialSortable) { socialSortable.destroy(); socialSortable = null; }
  const body = tbl.querySelector('tbody');
  if (body && window.Sortable && list.length > 1) {
    socialSortable = new window.Sortable(body, sortableOpts(() => {
      const orderedIds = orderedIdsFromTable('socTbl');
      const slots = socialSortSlots();
      const rows = Array.isArray(S.set?.socials) ? S.set.socials : [];
      orderedIds.forEach((idValue, idx) => {
        const row = rows.find((s) => String(s.id) === String(idValue));
        if (row) row.sort_order = Number(slots[idx] ?? ((idx + 1) * 10));
      });
      syncSocialDraftDirtyState();
      rsoc();
    }));
    bindDoubleTapSortMode(body, socialSortable, 'Sort Social Links');
  }
}
function editSocial(idValue) {
  const row = (Array.isArray(S.set?.socials) ? S.set.socials : []).find((s) => String(s.id) === String(idValue));
  if (!row) return;
  g('socId').value = String(row.id);
  g('socPlatform').value = row.platform || '';
  g('socUrl').value = row.url || '';
  g('socIcon').value = row.icon || 'fa-brands fa-instagram';
  if (g('socVisible')) g('socVisible').checked = row.active !== false;
}
window.editSocial = editSocial;

function socialUpdatePayload(row, overrides = {}) {
  const merged = { ...row, ...overrides };
  return {
    platform: String(merged.platform || '').trim(),
    url: String(merged.url || '').trim(),
    icon: String(merged.icon || 'fa-brands fa-linkedin').trim(),
    sort_order: Number.isFinite(Number(merged.sort_order)) ? Number(merged.sort_order) : 100,
    active: merged.active !== false
  };
}

function toggleSocialVisibility(idValue) {
  const row = (Array.isArray(S.set?.socials) ? S.set.socials : []).find((s) => String(s.id) === String(idValue));
  if (!row) return;
  row.active = row.active === false;
  syncSocialDraftDirtyState();
  rsoc();
}
window.toggleSocialVisibility = toggleSocialVisibility;

function moveSocialByDelta(idValue, delta) {
  const list = (Array.isArray(S.set?.socials) ? S.set.socials : [])
    .filter((s) => s && s.platform && s.url)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.platform).localeCompare(String(b.platform)));
  const idx = list.findIndex((s) => String(s.id) === String(idValue));
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= list.length) return;
  const a = list[idx];
  const b = list[target];
  const aSort = Number(a.sort_order || (idx + 1) * 10);
  const bSort = Number(b.sort_order || (target + 1) * 10);
  const rows = Array.isArray(S.set?.socials) ? S.set.socials : [];
  const rowA = rows.find((s) => String(s.id) === String(a.id));
  const rowB = rows.find((s) => String(s.id) === String(b.id));
  if (!rowA || !rowB) return;
  rowA.sort_order = bSort;
  rowB.sort_order = aSort;
  syncSocialDraftDirtyState();
  rsoc();
}

function moveSocialUp(idValue) { moveSocialByDelta(idValue, -1); }
function moveSocialDown(idValue) { moveSocialByDelta(idValue, 1); }
window.moveSocialUp = moveSocialUp;
window.moveSocialDown = moveSocialDown;
function setSocialSortValue(idValue, rawValue) {
  const row = (Array.isArray(S.set?.socials) ? S.set.socials : []).find((s) => String(s.id) === String(idValue));
  if (!row) return;
  const n = Number(rawValue);
  if (!Number.isFinite(n)) return;
  row.sort_order = Math.max(0, Math.round(n));
  syncSocialDraftDirtyState();
}
window.setSocialSortValue = setSocialSortValue;

function saveSocialOrder() {
  if (!socialOrderDirty) return;
  const rows = (Array.isArray(S.set?.socials) ? S.set.socials : [])
    .filter((s) => s && s.platform && s.url)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.platform).localeCompare(String(b.platform)));
  const changed = rows.filter((s) => {
    const prev = socialOrderBaseline?.get(String(s.id));
    if (!prev) return true;
    return Number(prev.sort) !== Number(s.sort_order || 100) || Boolean(prev.active) !== (s.active !== false);
  });
  if (!changed.length) {
    resetSocialOrderDraft();
    rsoc();
    return;
  }
  showLoader();
  (async () => {
    try {
      for (const row of changed) {
        const out = await updateSocialApi(row.id, socialUpdatePayload(row));
        if (!out || out.error) {
          flash('Failed to save social order.', 'err');
          return;
        }
      }
      await ra();
      rsoc();
      rs();
      resetSocialOrderDraft();
      flash('Social changes saved.', 'ok');
    } finally {
      hideLoader();
    }
  })();
}
window.saveSocialOrder = saveSocialOrder;

function deleteSocial(idValue) {
  const row = (Array.isArray(S.set?.socials) ? S.set.socials : []).find((s) => String(s.id) === String(idValue));
  if (!row) return;
  S.cf = async () => {
    showLoader();
    try {
      const out = await deleteSocialApi(idValue);
      if (!out || out.error) {
        flash('Delete failed.', 'err');
        return;
      }
      await ra();
      rsoc();
      rs();
      resetSocialOrderDraft();
      flash('Social link deleted.', 'ok');
    } finally {
      hideLoader();
    }
  };
  sc(`Delete social "${row.platform}"?`);
}
window.deleteSocial = deleteSocial;

function saveSocial(e) {
  e.preventDefault();
  const idValue = g('socId').value;
  const platform = g('socPlatform').value.trim();
  const url = g('socUrl').value.trim();
  const icon = g('socIcon').value.trim() || 'fa-brands fa-linkedin';
  const active = !!g('socVisible')?.checked;
  if (!platform || !validSocialUrl(url)) {
    flash('Enter valid platform and URL (http/https).', 'err');
    return;
  }
  const list = Array.isArray(S.set?.socials) ? S.set.socials : [];
  const nextSort = (Math.max(0, ...list.map((s) => Number(s.sort_order || 0))) + 10);
  const existingSort = Number((list.find((s) => String(s.id) === String(idValue))?.sort_order || nextSort));
  const payload = { platform, url, icon, sort_order: idValue ? existingSort : nextSort, active };
  showLoader();
  (async () => {
    try {
      const out = idValue ? await updateSocialApi(idValue, payload) : await createSocialApi(payload);
      if (!out || out.error) {
        flash('Failed to save social link.', 'err');
        return;
      }
      await ra();
      rsoc();
      rs();
      resetSocialOrderDraft();
      clearSocialEditor();
      flash('Social link saved.', 'ok');
    } finally {
      hideLoader();
    }
  })();
}

function rcat() {
  const x = g('catTbl');
  if (!x) return;
  const list = (Array.isArray(S.cats) ? S.cats : [])
    .filter((c) => c && c.name)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name).localeCompare(String(b.name)));
  if (!categoryOrderDirty || !categoryOrderBaseline) captureCategoryOrderBaseline();
  syncCategoryDraftDirtyState();
  x.innerHTML = `
    <thead>
      <tr>
        <th style='min-width:70px'>#</th>
        <th style='min-width:12ch'>Category Name</th>
        <th style='min-width:100px'>Icon Identifier</th>
        <th style='min-width:12ch'>Status</th>
        <th style='width:140px; text-align:center'>Actions</th>
      </tr>
    </thead>
    <tbody>
      ${list.length ? list.map((c, i) => `
        <tr data-id='${ehtml(c.id)}'>
          <td class='cat-name' style='white-space:nowrap; vertical-align:middle'>
            <div style="display:flex; align-items:center; gap:0">
              ${sortHandleHtml}
              <span style="font-size:1.1rem; line-height:1; display:inline-block; vertical-align:middle">${i + 1}</span>
            </div>
          </td>
          <td style='font-weight:600; color:#c9a84c; font-size:15px'>${ehtml(c.name)}</td>
          <td class='cat-icon'>
            <div style='display:inline-flex; align-items:center; border-radius:8px;'>
              <i class='fa-solid ${c.icon || 'fa-tag'}' style='margin-right:10px; color:#c9a84c; font-size:1.1rem'></i>
              <code style='color:#8f8778; font-size:12px; font-family:monospace'>${c.icon || 'fa-tag'}</code>
            </div>
          </td>
          <td class='cat-status'>
            <button class='tag-act tag-status ${c.active === false ? 'is-off' : 'is-on'}' 
                    onclick="toggleCategoryVisibility('${c.id}')">
              ${c.active === false ? 'Hidden' : 'Visible'}
            </button>
          </td>
          <td class='cat-actions' style='text-align:center'>
            <div style="display:flex; justify-content:center; gap:4px">
              <button class='tag-act tag-edit' onclick="editCategory('${c.id}')">Edit</button>
              <button class='tag-act tag-delete' onclick="deleteCategory('${c.id}')">Del</button>
            </div>
          </td>
        </tr>
      `).join('') : `<tr><td colspan='5' style='text-align:center; padding:40px; color:#8f8778'>No categories found.</td></tr>`}
    </tbody>
  `;
  if (categorySortable) { categorySortable.destroy(); categorySortable = null; }
  const body = x.querySelector('tbody');
  if (body && window.Sortable && list.length > 1) {
    categorySortable = new window.Sortable(body, sortableOpts(() => {
      const orderedIds = orderedIdsFromTable('catTbl');
      const slots = categorySortSlots();
      const rows = Array.isArray(S.cats) ? S.cats : [];
      orderedIds.forEach((idValue, idx) => {
        const row = rows.find((c) => String(c.id) === String(idValue));
        if (row) row.sort_order = Number(slots[idx] ?? ((idx + 1) * 10));
      });
      syncCategoryDraftDirtyState();
      rcat();
    }));
    bindDoubleTapSortMode(body, categorySortable, 'Sort Categories');
  }
}

function resetCategoryOrderDraft() {
  categoryOrderDirty = false;
  categoryOrderBaseline = null;
  const btn = g('catSaveOrderBtn');
  if (btn) btn.style.display = 'none';
}

function moveCategoryByDelta(idValue, delta) {
  const list = (Array.isArray(S.cats) ? S.cats : [])
    .filter((c) => c && c.name)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name).localeCompare(String(b.name)));
  const idx = list.findIndex((c) => String(c.id) === String(idValue));
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= list.length) return;
  const a = list[idx];
  const b = list[target];
  const rowA = (Array.isArray(S.cats) ? S.cats : []).find((c) => String(c.id) === String(a.id));
  const rowB = (Array.isArray(S.cats) ? S.cats : []).find((c) => String(c.id) === String(b.id));
  if (!rowA || !rowB) return;
  const sa = Number(rowA.sort_order || 100);
  const sb = Number(rowB.sort_order || 100);
  rowA.sort_order = sb;
  rowB.sort_order = sa;
  syncCategoryDraftDirtyState();
  rcat();
}

function moveCategoryUp(idValue) { moveCategoryByDelta(idValue, -1); }
function moveCategoryDown(idValue) { moveCategoryByDelta(idValue, 1); }
window.moveCategoryUp = moveCategoryUp;
window.moveCategoryDown = moveCategoryDown;
function setCategorySortValue(idValue, rawValue) {
  const row = (Array.isArray(S.cats) ? S.cats : []).find((c) => String(c.id) === String(idValue));
  if (!row) return;
  const n = Number(rawValue);
  if (!Number.isFinite(n)) return;
  row.sort_order = Math.max(0, Math.round(n));
  syncCategoryDraftDirtyState();
}
window.setCategorySortValue = setCategorySortValue;

function saveCategoryOrder() {
  if (!categoryOrderDirty) return;
  const rows = (Array.isArray(S.cats) ? S.cats : [])
    .filter((c) => c && c.name)
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.name).localeCompare(String(b.name)));
  const changed = rows.filter((c) => {
    const prev = categoryOrderBaseline?.get(String(c.id));
    const now = categoryDraftSnapshot(c);
    if (!prev) return true;
    return prev.sort !== now.sort || prev.active !== now.active;
  });
  if (!changed.length) {
    resetCategoryOrderDraft();
    rcat();
    return;
  }
  showLoader();
  (async () => {
    try {
      for (const c of changed) {
        const out = await updateCategoryApi(c.id, {
          name: c.name,
          icon: c.icon || 'fa-tag',
          sort_order: Number(c.sort_order || 100),
          active: c.active !== false
        });
        if (!out || out.error) {
          flash('Failed to save category changes.', 'err');
          return;
        }
      }
      await ra();
      ropt();
      rcat();
      rs();
      rpt();
      ras();
      resetCategoryOrderDraft();
      flash('Category changes saved.', 'ok');
    } finally {
      hideLoader();
    }
  })();
}
window.saveCategoryOrder = saveCategoryOrder;

function clearCategoryEditor() {
  if (g('catId')) g('catId').value = '';
  if (g('catName')) g('catName').value = '';
  if (g('catIcon')) g('catIcon').value = 'fa-tag';
  if (g('catSort')) g('catSort').value = '100';
  if (g('catVisible')) g('catVisible').checked = true;
}

async function saveCategory(e) {
  e.preventDefault();
  const id = g('catId').value;
  const payload = {
    name: g('catName').value.trim(),
    icon: g('catIcon').value.trim() || 'fa-tag',
    sort_order: Number(g('catSort').value || 100),
    active: !!g('catVisible')?.checked
  };
  if (!payload.name) { flash('Category name is required.', 'err'); return; }
  showLoader();
  try {
    const out = id ? await updateCategoryApi(id, payload) : await createCategoryApi(payload);
    if (!out || out.error === 'category_exists') {
      flash('Category name already exists. Use another name or edit the existing one.', 'err');
      return;
    }
    if (!out || out.error) {
      flash('Failed to save category.', 'err');
      return;
    }
    await ra();
    ropt();
    rcat();
    rs();
    rpt();
    ras();
    resetCategoryOrderDraft();
    clearCategoryEditor();
    flash('Category saved.', 'ok');
  } finally {
    hideLoader();
  }
}

function editCategory(id) {
  const cat = (Array.isArray(S.cats) ? S.cats : []).find((c) => String(c.id) === String(id));
  if (!cat) return;
  g('catId').value = cat.id;
  g('catName').value = cat.name;
  g('catIcon').value = cat.icon || 'fa-tag';
  g('catSort').value = Number(cat.sort_order || 100);
  if (g('catVisible')) g('catVisible').checked = cat.active !== false;
}

function deleteCategory(id) {
  const cat = (Array.isArray(S.cats) ? S.cats : []).find((c) => String(c.id) === String(id));
  if (!cat) return;
  if (managedCategories().length <= 1 && cat.active !== false) { flash('At least one visible category is required.', 'err'); return; }
  S.cf = async () => {
    showLoader();
    try {
      const out = await deleteCategoryApi(id);
      if (out?.error === 'category_in_use') {
        flash(`Cannot delete "${cat.name}" yet. Reassign ${out.count} product(s) first.`, 'err');
        return;
      }
      if (!out || out.error) {
        flash('Delete failed. Category was not removed from database.', 'err');
        return;
      }
      await ra();
      ropt();
      rcat();
      rs();
      rpt();
      ras();
      resetCategoryOrderDraft();
      clearCategoryEditor();
      flash('Category deleted.', 'ok');
    } finally {
      hideLoader();
    }
  };
  sc(`Delete category "${cat.name}"? This affects product assignment options.`);
}
window.editCategory = editCategory;
window.deleteCategory = deleteCategory;
window.openCategoryIconPicker = openCategoryIconPicker;
window.closeCategoryIconPicker = closeCategoryIconPicker;

function toggleCategoryVisibility(id) {
  const cat = (Array.isArray(S.cats) ? S.cats : []).find((c) => String(c.id) === String(id));
  if (!cat) return;
  if (cat.active !== false && managedCategories().length <= 1) {
    flash('At least one visible category is required.', 'err');
    return;
  }
  cat.active = cat.active === false;
  syncCategoryDraftDirtyState();
  rcat();
}
window.toggleCategoryVisibility = toggleCategoryVisibility;

const f2b = (f) => Promise.all([...f].map((x) => new Promise((ok, ko) => {
  const fr = new FileReader();
  fr.onload = () => ok(fr.result);
  fr.onerror = ko;
  fr.readAsDataURL(x);
})));

async function filesToThumbs(files) {
  const toThumb = (file) => new Promise((ok, ko) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 300;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const cx = cv.getContext('2d');
        cx.drawImage(img, 0, 0, w, h);
        ok(cv.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = ko;
      img.src = fr.result;
    };
    fr.onerror = ko;
    fr.readAsDataURL(file);
  });
  const list = [];
  for (const f of files) list.push(await toThumb(f));
  return list;
}

function lsz() {
  let t = 0;
  for (const k in localStorage) t += (localStorage.getItem(k) || '').length;
  return t;
}

function showLoader() {
  const el = g('admin-loader');
  if (!el) return;
  el.classList.remove('complete');
  el.classList.add('show');
}

function hideLoader() {
  const el = g('admin-loader');
  if (!el) return;
  el.classList.add('complete');
  setTimeout(() => {
    el.classList.remove('show');
    el.classList.remove('complete');
  }, 700);
}

function ropt() {
  const pcat = g('pcat');
  const acf = g('acf');
  const sz = g('sz');
  const cats = (typeof managedCategories === 'function' ? managedCategories() : [])
    .filter((c) => c && c.name)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));

  if (pcat) {
    pcat.innerHTML = cats.length
      ? cats.map((c) => `<label style='display:flex;gap:6px;align-items:center'><input class='pcv' type='checkbox' value='${ehtml(c.name)}' style='width:auto'> ${ehtml(c.name)}</label>`).join('')
      : `<span style='color:#b8aa89'>No categories available.</span>`;
  }

  if (acf) {
    const selected = acf.value || '';
    acf.innerHTML = `<option value=''>All Categories</option>${cats.map((c) => `<option value='${ehtml(c.name)}'>${ehtml(c.name)}</option>`).join('')}`;
    acf.value = cats.some((c) => c.name === selected) ? selected : '';
  }

  if (sz) {
    const sizeOptions = (typeof SZ !== 'undefined' && Array.isArray(SZ) && SZ.length)
      ? SZ
      : ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
    sz.innerHTML = sizeOptions.map((s) => `<label style='display:flex;gap:6px;align-items:center'><input class='sc' type='checkbox' value='${ehtml(s)}' style='width:auto'> ${ehtml(s)}</label>`).join('');
  }
}

async function sp(e) {
  e.preventDefault();
  showLoader();
  const i = g('pid').value;
  const f = g('pi').files;
  let images = undefined;
  let imagesThumb = undefined;
  try {
    if (f.length) {
      const local = await f2b(f);
      const up = await uploadImagesApi(local);
      if (up && Array.isArray(up.urls) && up.urls.length) {
        images = up.urls;
        imagesThumb = up.thumbs || [];
      } else {
        images = local;
        imagesThumb = await filesToThumbs([...f]);
      }
    }
  } catch (err) {
    console.error('image_upload_error', err);
    flash('Image conversion issue, will use local images', 'warn');
  }
  const categories = [...document.querySelectorAll('.pcv:checked')].map((x) => x.value);
  const sizes = [...document.querySelectorAll('.sc:checked')].map((x) => x.value);
  if (!categories.length) { flash('Select at least one category.', 'err'); hideLoader(); return; }
  const psoRaw = String(g('pso')?.value ?? '').trim();
  const rawSaleEnd = g('psd')?.value;
  const parsedEnd = normalizeSaleEndsAt(rawSaleEnd);
  
  // Decide start time logic
  let saleStartAt = null;
  if (parsedEnd) {
    // If it already had a known start date, preserve it. Else set it to now.
    const product = i ? S.p.find((x) => x.id === i) : null;
    saleStartAt = product?.sale_start_at || product?.saleStartAt || new Date().toISOString();
  }

  const body = {
    name: g('pn').value.trim(),
    price: Number(g('pp').value),
    discount_percent: normalizeDiscountPercent(g('pdp')?.value),
    sale_end_at: parsedEnd,
    ...(saleStartAt ? { sale_start_at: saleStartAt } : {}),
    description: g('pd').value.trim(),
    badge: g('pb').value,
    featured: g('pfd').checked,
    sold_out: g('pso_cb').checked,
    active: g('pa').checked,
    category: categories[0],
    categories,
    sizes,
    hide_price: g('php').checked,
    hide_storefront: g('phs').checked,
    ...(psoRaw !== '' ? { sort_order: Number(psoRaw) } : {}),
    ...(images ? { images } : {}),
    ...(imagesThumb ? { imagesThumb } : {})
  };
    try {
      const out = i ? await updateProductApi(i, body) : await createProductApi(body);
      if (!out || out.error) {
        flash('Error saving product', 'err');
        hideLoader();
        return;
      }
    } catch (err) {
      console.error('admin_save_error', err);
      flash('Error saving product', 'err');
      hideLoader();
      return;
    }
  te('admin_product_saved', { id: i || 'new' });
  await ra();
  productOrderBaseline = null;
  productOrderDirty = false;
  rpt();
  ras();
  flash('Product saved.', 'ok');
  g('pf').reset();
  g('pid').value = '';
  g('pa').checked = true;
  if (g('pdp')) g('pdp').value = '0';
  if (g('psd')) g('psd').value = '';
  if (g('pnp')) g('pnp').value = '';
  if (g('pso')) g('pso').value = '';
  g('sw').style.display = 'none';
  hideLoader();
}

function refreshProductDiscountPreview() {
  const price = Number(g('pp')?.value || 0);
  const discount = normalizeDiscountPercent(g('pdp')?.value);
  const target = g('pnp');
  if (!target) return;
  if (!Number.isFinite(price) || price <= 0) {
    target.value = '';
    return;
  }
  target.value = String(discountedPrice(price, discount));
}

function rpt() {
  const q = g('aps').value.trim().toLowerCase();
  const c = g('acf').value;
  const l = S.p.filter((p) => {
    const cats = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
    return (!q || p.name.toLowerCase().includes(q)) && (!c || cats.includes(c));
  }).sort((a, b) => Number(b.sortOrder ?? -999999) - Number(a.sortOrder ?? -999999) || String(a.name || '').localeCompare(String(b.name || '')));

  if (!productOrderDirty || !productOrderBaseline) captureProductOrderBaseline();
  syncProductDraftDirtyState();

  g('pt').innerHTML = `
    <thead>
      <tr>
        <th class='pt-col-idx' style='min-width:70px'>#</th>
        <th class='pt-col-thumb'>Thumb</th>
        <th class='pt-col-name'>Product Name</th>
        <th class='pt-col-cats'>Categories</th>
        <th class='pt-col-price'>Price</th>
        <th class='pt-col-discount'>Disc.</th>
        <th class='pt-col-badge'>Badge</th>
        <th class='pt-col-featured'>Featured</th>
        <th class='pt-col-hide-price'>Price Vis</th>
        <th class='pt-col-hide-store'>Store Vis</th>
        <th class='pt-col-sold-out'>Sold Out</th>
        <th class='pt-col-active'>Status</th>
        <th class='pt-col-actions'>Actions</th>
      </tr>
    </thead>
    <tbody>
      ${l.length ? l.map((p, i) => { 
        const badge = String(p.badge || 'None'); 
        const pricing = productPricing(p); 
        const timerText = pricing.expired ? 'EXPIRED' : (pricing.countdown ? `${String(pricing.countdown.days).padStart(2,'0')}:${String(pricing.countdown.hours).padStart(2,'0')}:${String(pricing.countdown.minutes).padStart(2,'0')}:${String(pricing.countdown.seconds).padStart(2,'0')}` : '');
        const alertClass = pricing.countdown?.redAlert ? ' red-alert' : '';
        const expiredClass = pricing.expired ? ' expired' : '';
        const floatingTimer = pricing.saleEndsAt ? `<div class='urgency-timer${alertClass}${expiredClass}' data-sale-ends='${pricing.saleEndsAt}' data-start-at='${p.sale_start_at || p.saleStartAt || p.created_at || ""}'>${timerText || 'No Timer'}</div>` : '';
        const floatingBadge = pricing.discountPercent > 0 ? `<span class='disc-tag${expiredClass}'>-${pricing.discountPercent}%</span>` : '';
        
        return `
          <tr data-id='${ehtml(p.id)}'>
            <td class='pt-col-idx'>
              <div class="pt-idx-wrap">
                ${sortHandleHtml}
                <span class="pt-idx-num">${i + 1}</span>
              </div>
            </td>
            <td class='pt-col-thumb' style="cursor:pointer" onclick="openImageLightbox('${(p.images && p.images[0]) || (p.thumbs && p.thumbs[0]) || PH}')">
              ${floatingBadge}${floatingTimer}
              <img src='${(p.thumbs && p.thumbs[0]) || (p.images && p.images[0]) || PH}' 
                   alt='${p.name}'>
            </td>
            <td class='pt-col-name'>
              <div class="pt-name-text">${p.name}</div>
              <div class="pt-id-text">ID: ${p.id.slice(0,8)}</div>
            </td>
            <td class='pt-col-cats'>
              ${(Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category]).map(cat => `<span class="pt-cat-tag">${cat}</span>`).join('')}
            </td>
            <td class='pt-col-price'>
              ${pricing.hasDiscount ? `
                <div class='price-stack${pricing.expired ? ' expired' : ''}'>
                  <div class="pt-price-old">${fx(pricing.originalPrice)}</div>
                  <strong class='pr-new pt-price-new'>${fx(pricing.finalPrice)}${pricing.timerActive ? ` <span class="pt-timer-emoji" title="Timed sale active">⏳</span>` : ''}</strong>
                </div>
              ` : `
                <span class="pt-price-regular">${fx(pricing.originalPrice)}</span>${pricing.timerActive ? ` <span class="pt-timer-emoji" title="Timed sale active">⏳</span>` : ''}
              `}
            </td>
            <td class='pt-col-discount'>
              ${pricing.discountPercent > 0 ? `<span class="${alertClass}${expiredClass} pt-discount-text">-${pricing.discountPercent}%</span>` : '<span class="pt-discount-zero">0%</span>'}
            </td>
            <td class='pt-col-badge'>
              <button class='tag-act tag-status ${badge.toLowerCase() !== 'none' ? 'is-on' : 'is-off'}' onclick="toggleProductBadge('${p.id}')">
                ${badge}
              </button>
            </td>
            <td class='pt-col-featured'>
              <button class='tag-act tag-status ${toBool(p.featured) ? 'is-on' : 'is-off'}' onclick="toggleProductFeatured('${p.id}')">
                ${toBool(p.featured) ? 'Yes' : 'No'}
              </button>
            </td>
            <td class='pt-col-hide-price'>
              <button class='tag-act tag-status ${toBool(p.hidePrice) ? 'is-off' : 'is-on'}' onclick="toggleProductHidePrice('${p.id}')">
                ${toBool(p.hidePrice) ? 'Hidden' : 'Visible'}
              </button>
            </td>
            <td class='pt-col-hide-store'>
              <button class='tag-act tag-status ${toBool(p.hideStorefront) ? 'is-off' : 'is-on'}' onclick="toggleProductHideStorefront('${p.id}')">
                ${toBool(p.hideStorefront) ? 'Hidden' : 'Visible'}
              </button>
            </td>
            <td class='pt-col-sold-out'>
              <button class='tag-act tag-status ${toBool(p.sold_out) ? 'is-off' : 'is-on'}' onclick="toggleProductSoldOut('${p.id}')">
                ${toBool(p.sold_out) ? '🚫' : '✅'}
              </button>
            </td>
              <td class='pt-col-active'>
                <button class='tag-act tag-status ${toBool(p.active) ? 'is-on' : 'is-off'}' onclick="toggleProductActive('${p.id}')">
                  ${toBool(p.active) ? 'Active' : 'Hidden'}
                </button>
              </td>
            <td class='pt-col-actions'>
              <div class="pt-actions-wrap">
                <button class='tag-act tag-edit' onclick="editProduct('${p.id}')">Edit</button>
                <button class='tag-act tag-delete' onclick="deleteProduct('${p.id}')">Del</button>
              </div>
            </td>
          </tr>`; 
      }).join('') : `<tr><td colspan='13' style="text-align:center; padding:40px; color:#8f8778">No products found.</td></tr>`}
    </tbody>`;


  if (productSortable) { productSortable.destroy(); productSortable = null; }
  const body = g('pt')?.querySelector('tbody');
  if (body && window.Sortable && l.length > 1 && !q && !c) {
    productSortable = new window.Sortable(body, sortableOpts(() => {
      const orderedIds = orderedIdsFromTable('pt');
      if (!orderedIds.length) return;
      const slots = productSortSlots();
      orderedIds.forEach((idValue, idx) => {
        const row = S.p.find((p) => String(p.id) === String(idValue));
        if (row) row.sortOrder = Number(slots[idx] ?? ((orderedIds.length - idx) * 10));
      });
      syncProductDraftDirtyState();
      rpt();
    }));
    bindDoubleTapSortMode(body, productSortable, 'Sort Products');
  }
}


function resetProductOrderDraft() {
  productOrderDirty = false;
  productOrderBaseline = null;
  const btn = g('prodSaveOrderBtn');
  if (btn) btn.style.display = 'none';
}

function setProductSortValue(idValue, rawValue) {
  const row = S.p.find((p) => String(p.id) === String(idValue));
  if (!row) return;
  const n = Number(rawValue);
  if (!Number.isFinite(n)) return;
  row.sortOrder = Math.max(0, Math.round(n));
  syncProductDraftDirtyState();
}
window.setProductSortValue = setProductSortValue;

function moveProductByDelta(idValue, delta) {
  const q = g('aps').value.trim().toLowerCase();
  const c = g('acf').value;
  const list = S.p.filter((p) => {
    const cats = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
    return (!q || p.name.toLowerCase().includes(q)) && (!c || cats.includes(c));
  }).sort((a, b) => Number(b.sortOrder ?? -999999) - Number(a.sortOrder ?? -999999) || String(a.name || '').localeCompare(String(b.name || '')));
  const idx = list.findIndex((p) => String(p.id) === String(idValue));
  const t = idx + delta;
  if (idx < 0 || t < 0 || t >= list.length) return;
  const a = list[idx];
  const b = list[t];
  const ra = S.p.find((p) => String(p.id) === String(a.id));
  const rb = S.p.find((p) => String(p.id) === String(b.id));
  if (!ra || !rb) return;
  const sa = Number(ra.sortOrder || 0);
  const sb = Number(rb.sortOrder || 0);
  ra.sortOrder = sb;
  rb.sortOrder = sa;
  syncProductDraftDirtyState();
  rpt();
}
function moveProductUp(idValue) { moveProductByDelta(idValue, -1); }
function moveProductDown(idValue) { moveProductByDelta(idValue, 1); }
window.moveProductUp = moveProductUp;
window.moveProductDown = moveProductDown;

function saveProductOrder() {
  if (!productOrderDirty) return;
  const rows = (Array.isArray(S.p) ? S.p : [])
    .slice()
    .sort((a, b) => Number(b.sortOrder ?? -999999) - Number(a.sortOrder ?? -999999) || String(a.name || '').localeCompare(String(b.name || '')));
  const changed = rows.filter((p) => {
    const base = productOrderBaseline?.get(String(p.id));
    const now = productDraftSnapshot(p);
    if (!base) return true;
    return base.sort !== now.sort
      || base.featured !== now.featured
      || base.active !== now.active
      || base.hidePrice !== now.hidePrice
      || base.hideStorefront !== now.hideStorefront
      || base.sold_out !== now.sold_out
      || base.badge !== now.badge;
  });
  if (!changed.length) {
    resetProductOrderDraft();
    rpt();
    return;
  }
  showLoader();
  (async () => {
    try {
      for (const row of changed) {
        const payload = {
          name: row.name,
          price: Number(row.price),
          description: row.description || '',
          badge: row.badge || 'None',
          featured: !!row.featured,
          active: row.active !== false,
          category: row.category,
          categories: Array.isArray(row.categories) && row.categories.length ? row.categories : [row.category],
          sizes: Array.isArray(row.sizes) ? row.sizes : [],
          images: Array.isArray(row.images) ? row.images : [],
          imagesThumb: Array.isArray(row.thumbs) ? row.thumbs : [],
          sort_order: Number(row.sortOrder || 0),
          hide_price: !!row.hidePrice,
          hide_storefront: !!row.hideStorefront,
          sold_out: row.sold_out === true,
          discount_percent: normalizeDiscountPercent(row.discountPercent),
          sale_end_at: normalizeSaleEndsAt(row.saleEndsAt)
        };
        const out = await updateProductApi(row.id, payload);
        if (!out || out.error) {
          flash('Failed to save product changes.', 'err');
          return;
        }
      }
      await syncProductsFromApi({ includeHidden: true });
      resetProductOrderDraft();
      rpt();
      rs();
      ras();
      flash('Product changes saved.', 'ok');
    } finally {
      hideLoader();
    }
  })();
}
window.saveProductOrder = saveProductOrder;

function ensureProductModal() {
  let modal = g('peModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'peModal';
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="mc pe-mc" style="width:min(820px,96vw);max-height:92vh;overflow:auto;border-radius:16px;padding:0">
      <div class="pe-header" style="display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid rgba(201,168,76,.22);position:sticky;top:0;z-index:10;background:linear-gradient(180deg,#111,#0d0d0d);backdrop-filter:blur(4px)">
        <div>
          <h3 style="margin:0;font-size:1.25rem;color:var(--g);font-family:'Playfair Display',serif">Product Editor</h3>
          <p id="pe_subtitle" style="margin:4px 0 0;font-size:.82rem;color:#8f8778"></p>
        </div>
        <button class="ct ol" id="peClose" style="padding:8px 14px;border-radius:8px"><i class="fa-solid fa-xmark"></i> Close</button>
      </div>
      <div style="padding:16px 20px;display:grid;gap:14px">
        <input type="hidden" id="e_pid">

        <!-- Row 1: Name + Category -->
        <div style="display:grid;gap:14px">
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Product Name</label>
            <input id="e_pn" required placeholder="Product name" style="width:100%;box-sizing:border-box">
          </div>
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Categories</label>
            <div id="e_pcat" style="display:flex;gap:8px;flex-wrap:wrap;padding:10px;border:1px solid rgba(201,168,76,.3);border-radius:8px;background:rgba(26,26,35,.8)"></div>
          </div>
        </div>

        <!-- Row 2: Price / Discount / Sale End / New Price -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px">
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Price (XAF)</label>
            <input id="e_pp" type="number" min="1" required style="width:100%;box-sizing:border-box">
          </div>
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Discount %</label>
            <input id="e_pdp" type="number" min="0" max="95" value="0" style="width:100%;box-sizing:border-box">
          </div>
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Sale Ends</label>
            <input id="e_psd" type="datetime-local" style="width:100%;box-sizing:border-box">
          </div>
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">New Price (auto)</label>
            <input id="e_pnp" type="number" readonly placeholder="Auto-calculated" style="width:100%;box-sizing:border-box;opacity:.6">
          </div>
        </div>

        <!-- Row 3: Sort / Rating / Badge / Images -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px">
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Sort Order</label>
            <input id="e_pso" type="number" min="0" placeholder="Auto" style="width:100%;box-sizing:border-box">
          </div>
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Star Rating (1-5)</label>
            <input id="e_pr" type="number" min="1" max="5" value="5" style="width:100%;box-sizing:border-box">
          </div>
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Badge</label>
            <select id="e_pb" style="width:100%;box-sizing:border-box">
              <option>None</option><option>NEW</option><option>BESTSELLER</option><option>LIMITED</option>
            </select>
          </div>
          <div>
            <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">New Images (optional)</label>
            <input id="e_pi" type="file" accept="image/*" multiple style="width:100%;box-sizing:border-box;font-size:.85rem">
          </div>
        </div>

        <!-- Description -->
        <div>
          <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Description</label>
          <textarea id="e_pd" style="width:100%;box-sizing:border-box;min-height:90px"></textarea>
        </div>

        <!-- Sizes -->
        <div>
          <label style="display:block;margin-bottom:6px;font-size:.85rem;color:#d8c9a5;font-weight:600">Sizes Available</label>
          <div id="e_sz" style="display:flex;gap:8px;flex-wrap:wrap;padding:10px;border:1px solid rgba(201,168,76,.3);border-radius:8px;background:rgba(26,26,35,.8)"></div>
        </div>

        <!-- Toggles -->
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;padding:14px;border:1px solid rgba(201,168,76,.2);border-radius:10px;background:rgba(26,26,46,.15)">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="e_pcs" type="checkbox" style="width:auto;accent-color:var(--g)"> Custom Size Accepted</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="e_pfd" type="checkbox" style="width:auto;accent-color:var(--g)"> Featured Product</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="e_pso_cb" type="checkbox" style="width:auto;accent-color:var(--g)"> Sold Out</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="e_pa" type="checkbox" style="width:auto;accent-color:var(--g)" checked> Active / Visible</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="e_php" type="checkbox" style="width:auto;accent-color:var(--g)"> Hide Price</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="e_phs" type="checkbox" style="width:auto;accent-color:var(--g)"> Hide from Storefront</label>
        </div>

        <!-- Current images preview -->
        <div id="pe_imgs_wrap" style="display:none">
          <label style="display:block;margin-bottom:8px;font-size:.85rem;color:#d8c9a5;font-weight:600">Current Images</label>
          <div id="pe_imgs" style="display:flex;gap:8px;flex-wrap:wrap"></div>
        </div>

        <!-- Actions -->
        <div style="display:flex;gap:10px;justify-content:flex-end;padding-top:4px;flex-wrap:wrap">
          <button class="ct ol" id="peCancel" style="padding:12px 20px">Cancel</button>
          <button class="ct gold" id="peSave" style="padding:12px 28px;font-weight:900;letter-spacing:.5px"><i class="fa-solid fa-floppy-disk"></i> Save Changes</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // Category checkboxes
  const eCat = g('e_pcat');
  if (eCat) {
    const cats = (typeof managedCategories === 'function' ? managedCategories() : [])
      .filter((c) => c && c.name)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    eCat.innerHTML = cats.length
      ? cats.map((c) => `<label style='display:flex;gap:6px;align-items:center;padding:4px 8px;border:1px solid rgba(201,168,76,.22);border-radius:6px;cursor:pointer'><input class='e_pcv' type='checkbox' value='${ehtml(c.name)}' style='width:auto;accent-color:var(--g)'> ${ehtml(c.name)}</label>`).join('')
      : '<span style="color:#b8aa89">No categories.</span>';
  }

  // Size checkboxes
  const eSz = g('e_sz');
  if (eSz) {
    const sizeOptions = (typeof SZ !== 'undefined' && Array.isArray(SZ) && SZ.length) ? SZ : ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
    eSz.innerHTML = sizeOptions.map((s) => `<label style='display:flex;gap:6px;align-items:center;padding:4px 8px;border:1px solid rgba(201,168,76,.22);border-radius:6px;cursor:pointer'><input class='e_sc' type='checkbox' value='${ehtml(s)}' style='width:auto;accent-color:var(--g)'> ${ehtml(s)}</label>`).join('');
  }

  // Auto-calculate discount preview
  const peCalc = () => {
    const price = Number(g('e_pp')?.value || 0);
    const disc = normalizeDiscountPercent(g('e_pdp')?.value);
    const target = g('e_pnp');
    if (!target) return;
    target.value = (Number.isFinite(price) && price > 0 && disc > 0) ? String(discountedPrice(price, disc)) : '';
  };
  if (g('e_pp')) g('e_pp').addEventListener('input', peCalc);
  if (g('e_pdp')) g('e_pdp').addEventListener('input', peCalc);
  if (g('e_psd')) g('e_psd').addEventListener('input', peCalc);

  // Close actions
  const closePe = () => { modal.classList.remove('s'); };
  if (g('peClose')) g('peClose').onclick = closePe;
  if (g('peCancel')) g('peCancel').onclick = closePe;
  modal.addEventListener('click', (e) => { if (e.target === modal) closePe(); });

  // Save action
  if (g('peSave')) {
    g('peSave').onclick = async () => {
      const sync = (from, to) => { const el = g(from); const t = g(to); if (el && t) t.value = el.value; };
      const syncChk = (from, to) => { const el = g(from); const t = g(to); if (el && t) t.checked = el.checked; };
      sync('e_pid', 'pid');
      sync('e_pn', 'pn');
      sync('e_pp', 'pp');
      sync('e_pdp', 'pdp');
      sync('e_psd', 'psd');
      sync('e_pso', 'pso');
      sync('e_pr', 'pr');
      sync('e_pb', 'pb');
      sync('e_pd', 'pd');
      syncChk('e_pcs', 'pcs');
      syncChk('e_pfd', 'pfd');
      syncChk('e_pso_cb', 'pso_cb');
      syncChk('e_pa', 'pa');
      syncChk('e_php', 'php');
      syncChk('e_phs', 'phs');
      const ecats = [...document.querySelectorAll('.e_pcv')];
      document.querySelectorAll('.pcv').forEach((x) => { x.checked = ecats.some((e) => e.value === x.value && e.checked); });
      const esizes = [...document.querySelectorAll('.e_sc')];
      document.querySelectorAll('.sc').forEach((x) => { x.checked = esizes.some((e) => e.value === x.value && e.checked); });
      const eFiles = g('e_pi');
      const oFiles = g('pi');
      if (eFiles && oFiles) {
        try {
          const dt = new DataTransfer();
          [...eFiles.files].forEach((f) => dt.items.add(f));
          oFiles.files = dt.files;
        } catch {}
      }
      closePe();
      await sp({ preventDefault: () => {} });
    };
  }

  return modal;
}

function editProduct(i) {
  const p = S.p.find((x) => x.id === i);
  if (!p) return;
  const modal = ensureProductModal();

  // ── Populate modal fields ─────────────────────────────────────────
  const cats = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
  const h3 = modal.querySelector('.pe-header h3');
  if (h3) h3.textContent = 'Edit Product';
  const subtitle = g('pe_subtitle');
  if (subtitle) subtitle.textContent = `ID: ${p.id.slice(0, 12)}…`;
  const saveBtn = g('peSave');
  if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';

  g('e_pid').value = p.id;
  g('e_pn').value = p.name;
  g('e_pp').value = p.price;
  if (g('e_pdp')) g('e_pdp').value = normalizeDiscountPercent(p.discountPercent);
  if (g('e_psd')) g('e_psd').value = adminSaleDateTimeValue(p.saleEndsAt);
  if (g('e_pso')) g('e_pso').value = Number.isInteger(Number(p.sortOrder)) ? Number(p.sortOrder) : 0;
  g('e_pd').value = p.description || '';
  if (g('e_pb')) g('e_pb').value = p.badge || 'None';
  if (g('e_pr')) g('e_pr').value = p.rating || 5;
  if (g('e_pfd')) g('e_pfd').checked = !!p.featured;
  if (g('e_pso_cb')) g('e_pso_cb').checked = !!p.sold_out;
  if (g('e_pa')) g('e_pa').checked = p.active !== false;
  if (g('e_pcs')) g('e_pcs').checked = !!p.customSize;
  if (g('e_php')) g('e_php').checked = !!p.hidePrice;
  if (g('e_phs')) g('e_phs').checked = !!p.hideStorefront;

  const eCalcNow = () => {
    const price = Number(g('e_pp')?.value || 0);
    const disc = normalizeDiscountPercent(g('e_pdp')?.value);
    const target = g('e_pnp');
    if (!target) return;
    target.value = (Number.isFinite(price) && price > 0 && disc > 0) ? String(discountedPrice(price, disc)) : '';
  };
  eCalcNow();
  document.querySelectorAll('.e_pcv').forEach((x) => { x.checked = cats.includes(x.value); });
  document.querySelectorAll('.e_sc').forEach((x) => { x.checked = (p.sizes || []).includes(x.value); });

  const imgs = (p.images && p.images.length) ? p.images : (p.thumbs && p.thumbs.length ? p.thumbs : []);
  const imgsWrap = g('pe_imgs_wrap');
  const imgsGrid = g('pe_imgs');
  if (imgsWrap && imgsGrid) {
    if (imgs.length) {
      imgsGrid.innerHTML = imgs.map((src) => `<img src="${ehtml(src)}" alt="product image" style="width:140px;height:140px;object-fit:cover;border-radius:10px;border:1px solid rgba(201,168,76,.35);cursor:pointer" onclick="openImageLightbox('${ehtml(src)}')">`).join('');
      imgsWrap.style.display = 'block';
    } else {
      imgsWrap.style.display = 'none';
    }
  }
  if (g('e_pi')) g('e_pi').value = '';
  modal.classList.add('s');
}


/* ── Open the product modal in CREATE mode ─────────────────────── */
function openCreateProductModal() {
  const modal = ensureProductModal();

  // ── Switch to CREATE mode ────────────────────────────────────────
  const h3 = modal.querySelector('.pe-header h3');
  if (h3) h3.textContent = 'New Product';
  const subtitle = g('pe_subtitle');
  if (subtitle) subtitle.textContent = 'Fill in the details below to add a new product.';

  // Clear all fields
  if (g('e_pid')) g('e_pid').value = '';
  if (g('e_pn')) g('e_pn').value = '';
  if (g('e_pp')) g('e_pp').value = '';
  if (g('e_pdp')) g('e_pdp').value = '0';
  if (g('e_psd')) g('e_psd').value = '';
  if (g('e_pnp')) g('e_pnp').value = '';
  if (g('e_pso')) g('e_pso').value = '';
  if (g('e_pr')) g('e_pr').value = '5';
  if (g('e_pb')) g('e_pb').value = 'None';
  if (g('e_pd')) g('e_pd').value = '';
  if (g('e_pcs')) g('e_pcs').checked = false;
  if (g('e_pfd')) g('e_pfd').checked = false;
  if (g('e_pso_cb')) g('e_pso_cb').checked = false;
  if (g('e_pa')) g('e_pa').checked = true;
  if (g('e_php')) g('e_php').checked = false;
  if (g('e_phs')) g('e_phs').checked = false;
  if (g('e_pi')) g('e_pi').value = '';
  document.querySelectorAll('.e_pcv').forEach((x) => { x.checked = false; });
  document.querySelectorAll('.e_sc').forEach((x) => { x.checked = false; });

  // Update save button label
  const saveBtn = g('peSave');
  if (saveBtn) saveBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Create Product';

  // Hide image strip (no existing images for a new product)
  const imgsWrap = g('pe_imgs_wrap');
  if (imgsWrap) imgsWrap.style.display = 'none';

  // Open
  modal.classList.add('s');
}
window.openCreateProductModal = openCreateProductModal;

function deleteProduct(i) {
  S.cf = async () => {
    showLoader();
    try {
      const out = await deleteProductApi(i);
      if (!out || out.error) {
        flash('Delete failed. Product was not removed from database.', 'err');
        return;
      }
      te('admin_product_deleted', { id: i });
      await ra();
      productOrderDirty = false;
      productOrderBaseline = null;
      rpt();
      ras();
      flash('Product deleted.', 'ok');
    } catch (err) {
      console.error('admin_delete_error', err);
    } finally {
      hideLoader();
    }
  };
  sc('Delete this product permanently?');
}
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.openCreateProductModal = openCreateProductModal;

function toggleProductActive(idValue) {
  const row = (Array.isArray(S.p) ? S.p : []).find((p) => String(p.id) === String(idValue));
  if (!row) return;
  row.active = !toBool(row.active);
  syncProductDraftDirtyState();
  rpt();
}
window.toggleProductActive = toggleProductActive;

function toggleProductSoldOut(idValue) {
  const row = (Array.isArray(S.p) ? S.p : []).find((p) => String(p.id) === String(idValue));
  if (!row) return;
  row.sold_out = !toBool(row.sold_out);
  syncProductDraftDirtyState();
  rpt();
}
window.toggleProductSoldOut = toggleProductSoldOut;

function toggleProductBadge(idValue) {
  const row = (Array.isArray(S.p) ? S.p : []).find((p) => String(p.id) === String(idValue));
  if (!row) return;
  const cycle = ['None', 'NEW', 'BESTSELLER', 'LIMITED'];
  const current = String(row.badge || 'None');
  let idx = cycle.indexOf(current);
  if (idx === -1) idx = 0;
  const next = cycle[(idx + 1) % cycle.length];
  row.badge = next;
  syncProductDraftDirtyState();
  rpt();
}
window.toggleProductBadge = toggleProductBadge;

function toggleProductFeatured(idValue) {
  const row = (Array.isArray(S.p) ? S.p : []).find((p) => String(p.id) === String(idValue));
  if (!row) return;
  row.featured = !toBool(row.featured);
  syncProductDraftDirtyState();
  rpt();
}
window.toggleProductFeatured = toggleProductFeatured;

function toggleProductHidePrice(idValue) {
  const row = (Array.isArray(S.p) ? S.p : []).find((p) => String(p.id) === String(idValue));
  if (!row) return;
  row.hidePrice = !toBool(row.hidePrice);
  syncProductDraftDirtyState();
  rpt();
}
window.toggleProductHidePrice = toggleProductHidePrice;

function toggleProductHideStorefront(idValue) {
  const row = (Array.isArray(S.p) ? S.p : []).find((p) => String(p.id) === String(idValue));
  if (!row) return;
  row.hideStorefront = !toBool(row.hideStorefront);
  syncProductDraftDirtyState();
  rpt();
}
window.toggleProductHideStorefront = toggleProductHideStorefront;

if (g('pp')) g('pp').addEventListener('input', refreshProductDiscountPreview);
if (g('pdp')) g('pdp').addEventListener('input', refreshProductDiscountPreview);
if (g('psd')) g('psd').addEventListener('input', refreshProductDiscountPreview);

function ensureOrdersLogFilters() {
  const root = g('ad3') || g('ot')?.closest?.('section');
  if (!root || g('otf')) return;
  const wrap = document.createElement('div');
  wrap.id = 'otf';
  wrap.style.display = 'flex';
  wrap.style.gap = '8px';
  wrap.style.flexWrap = 'wrap';
  wrap.style.alignItems = 'center';
  wrap.style.margin = '8px 0 10px 0';
  wrap.style.padding = '10px';
  wrap.style.border = '1px solid rgba(201,168,76,.18)';
  wrap.style.borderRadius = '12px';
  wrap.style.background = 'rgba(26, 26, 46, .15)';

  wrap.innerHTML = `
    <input id="otq" placeholder="Search: id, customer, phone, city" style="flex:1; min-width:220px; padding:10px 12px; border-radius:10px; border:1px solid rgba(201,168,76,.25); background:rgba(0,0,0,.18); color:var(--c); outline:none">
    <select id="otm" style="padding:10px 12px; border-radius:10px; border:1px solid rgba(201,168,76,.25); background:rgba(0,0,0,.18); color:var(--c); outline:none; min-width:140px">
      <option value="">All methods</option>
      <option value="delivery">Delivery</option>
      <option value="collect">Collect</option>
    </select>
    <button class="ct ol" id="otc" style="padding:10px 12px">Clear</button>
    <span id="otcount" style="color:#8f8778; font-size:12px; margin-left:auto"></span>
  `;

  const h2 = root.querySelector('h2');
  if (h2 && h2.nextSibling) {
    root.insertBefore(wrap, h2.nextSibling);
  } else {
    root.prepend(wrap);
  }

  const q = g('otq');
  const m = g('otm');
  const c = g('otc');
  const rerender = () => renderOrdersLog();
  if (q) q.addEventListener('input', rerender);
  if (m) m.addEventListener('change', rerender);
  if (c) {
    c.addEventListener('click', () => {
      if (q) q.value = '';
      if (m) m.value = '';
      renderOrdersLog();
    });
  }
}

function renderOrdersLog() {
  ensureOrdersLogFilters();
  const list = Array.isArray(S.o) ? S.o : [];
  const q = (g('otq')?.value || '').trim().toLowerCase();
  const method = (g('otm')?.value || '').trim().toLowerCase();
  const filtered = list.filter((order) => {
    if (method && String(order.method || '').toLowerCase() !== method) return false;
    if (!q) return true;
    const hay = [
      String(order.id || ''),
      String(order.customer || ''),
      String(order.phone || ''),
      String(order.city || '')
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });
  const countEl = g('otcount');
  if (countEl) countEl.textContent = `${filtered.length}/${list.length} orders`;

  g('ot').innerHTML = `
    <thead>
      <tr>
        <th style='min-width:8ch; text-align:center'>#</th>
        <th style='width:12ch; min-width:12ch'>Order ID</th>
        <th style='width:150px; min-width:150px'>Date</th>
        <th style='min-width:180px'>Customer</th>
        <th style='width:14ch; min-width:14ch'>Phone</th>
        <th style='width:12ch; min-width:12ch'>City</th>
        <th style='width:10ch; min-width:10ch'>Method</th>
        <th style='width:12ch; min-width:12ch; text-align:right'>Subtotal</th>
        <th style='width:12ch; min-width:12ch; text-align:right'>Delivery</th>
        <th style='min-width:280px'>Items</th>
        <th style='width:12ch; min-width:12ch; text-align:right'>Total</th>
      </tr>
    </thead>
    <tbody>
      ${filtered.length ? filtered.map((order, i) => {
        const dateSource = order.date || order.created_at || null;
        const dateStr = dateSource ? new Date(dateSource).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }) : '-';

        const items = Array.isArray(order.order_items) ? order.order_items : (Array.isArray(order.items) ? order.items : []);
        const itemsHtml = items.length ? `
          <div style="display:grid; gap:6px">
            ${items.map((item) => `
              <div style="display:grid; grid-template-columns:1fr auto; gap:10px; padding:8px; border:1px solid rgba(201,168,76,.18); border-radius:10px; background:rgba(0,0,0,.08)">
                <div style="min-width:0">
                  <div style="font-weight:650; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${ehtml(item.name || '')}</div>
                  ${String(item.size || '').trim() ? `<div style="color:#8f8778; font-size:12px">Size: <span style="color:#c9a84c">${ehtml(item.size)}</span></div>` : ``}
                </div>
                <div style="text-align:right; white-space:nowrap; font-size:13px">
                  <span style="color:#8f8778">Qty</span> <span style="color:#c9a84c; font-weight:700">${Number(item.qty || 1)}</span>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<span style="color:#8f8778">No items</span>`;

        const subtotal = order.subtotal ?? order.totals?.subtotal ?? 0;
        const delivery = order.delivery_fee ?? order.totals?.delivery ?? order.delivery ?? 0;
        const total = order.total ?? order.totals?.total ?? 0;
        const methodLabel = String(order.method || '').trim() || '-';

        return `
          <tr>
            <td style='white-space:nowrap; vertical-align:top; text-align:center; padding-top:12px'>
              <span style="font-weight:700; color:#c9a84c">${i + 1}</span>
            </td>
            <td style='white-space:nowrap; color:#8f8778; font-size:12px;'>${ehtml(order.id || '-')}</td>
            <td style='white-space:nowrap; color:#8f8778; font-size:12px;'>${dateStr}</td>
            <td style='font-weight:650; color:#fff'>${ehtml(order.customer || '-')}</td>
            <td style='white-space:nowrap'>
              ${order.phone ? `<a href='tel:${order.phone}' style='color:#c9a84c; text-decoration:none; font-weight:500;'>${ehtml(order.phone)}</a>` : `<span style="color:#8f8778">-</span>`}
            </td>
            <td style='white-space:nowrap'><span style='color:#c9a84c'>${ehtml(order.city || '-')}</span></td>
            <td style='white-space:nowrap; color:#8f8778'>${ehtml(methodLabel)}</td>
            <td style='text-align:right; white-space:nowrap; font-weight:650; color:#fff'>${fx(subtotal)}</td>
            <td style='text-align:right; white-space:nowrap; color:#8f8778'>${fx(delivery)}</td>
            <td>${itemsHtml}</td>
            <td style='text-align:right; white-space:nowrap; font-weight:800; color:#c9a84c; font-size:15px'>${fx(total)}</td>
          </tr>
        `;
      }).join('') : `<tr><td colspan='11' style='text-align:center; padding:40px; color:#8f8778'>No orders logged yet.</td></tr>`}
    </tbody>
  `;
}
const rot = renderOrdersLog;
window.renderOrdersLog = renderOrdersLog;

function rtt() {
  const list = (Array.isArray(S.t) ? S.t : [])
    .slice()
    .sort((a, b) => Number(b.sort_order || 0) - Number(a.sort_order || 0) || String(a.name || '').localeCompare(String(b.name || '')));
  if (!testimonialOrderDirty || !testimonialOrderBaseline) {
    testimonialOrderBaseline = new Map(list.map((t) => [String(t.id), { sort: Number(t.sort_order || 0), active: t.active !== false }]));
  }
  syncTestimonialDraftDirtyState();
  g('tbt').innerHTML = `
    <thead>
      <tr>
        <th style='min-width:70px'>#</th>
        <th style='width:80px; min-width:80px; max-width:80px'>Client</th>
        <th style='width:12ch'>City</th>
        <th>Message</th>
        <th style='width:10ch'>Rating</th>
        <th style='min-width:12ch'>Status</th>
        <th style='width:140px; text-align:center'>Actions</th>
      </tr>
    </thead>
    <tbody>
      ${list.length ? list.map((t, i) => {
        const stars = '★'.repeat(Number(t.rating || 5)) + '☆'.repeat(5 - Number(t.rating || 5));
        return `
          <tr data-id='${ehtml(t.id)}'>
            <td style='white-space:nowrap; vertical-align:middle'>
              <div style="display:flex; align-items:center; gap:0">
                ${sortHandleHtml}
                <span style="font-size:1.1rem; line-height:1; display:inline-block; vertical-align:middle">${i + 1}</span>
              </div>
            </td>
            <td style='width:80px; min-width:80px; max-width:80px; font-weight:600; color:#c9a84c; white-space:nowrap; overflow:hidden; text-overflow:ellipsis'>${ehtml(t.name)}</td>
            <td><span style='color:#c9a84c'>${ehtml(t.city)}</span></td>
            <td style='font-style:italic; color:#8f8778; font-size:0.9rem'>"${ehtml(t.message)}"</td>
            <td><span style='color:#c9a84c; letter-spacing:1px; font-size:0.85rem'>${stars}</span></td>
            <td>
              <button class='tag-act tag-status ${t.active === false ? 'is-off' : 'is-on'}' 
                      onclick="toggleTestimonialVisibility('${t.id}')">
                ${t.active === false ? 'Hidden' : 'Visible'}
              </button>
            </td>
            <td style='text-align:center'>
              <div style="display:flex; justify-content:center; gap:4px">
                <button class='tag-act tag-edit' onclick="et('${t.id}')">Edit</button>
                <button class='tag-act tag-delete' onclick="dt('${t.id}')">Del</button>
              </div>
            </td>
          </tr>
        `;
      }).join('') : `<tr><td colspan='7' style='text-align:center; padding:40px; color:#8f8778'>No testimonials yet.</td></tr>`}
    </tbody>
  `;
  if (testimonialSortable) { testimonialSortable.destroy(); testimonialSortable = null; }
  const body = g('tbt')?.querySelector('tbody');
  if (body && window.Sortable && list.length > 1) {
    testimonialSortable = new window.Sortable(body, sortableOpts(() => {
      const orderedIds = orderedIdsFromTable('tbt');
      const slots = testimonialSortSlots();
      orderedIds.forEach((idValue, idx) => {
        const row = S.t.find((t) => String(t.id) === String(idValue));
        if (row) row.sort_order = Number(slots[idx] ?? ((orderedIds.length - idx) * 10));
      });
      syncTestimonialDraftDirtyState();
      rtt();
    }));
    bindDoubleTapSortMode(body, testimonialSortable, 'Sort Testimonials');
  }
}

function resetTestimonialOrderDraft() {
  testimonialOrderDirty = false;
  testimonialOrderBaseline = null;
  const btn = g('testSaveOrderBtn');
  if (btn) btn.style.display = 'none';
}

function moveTestimonialByDelta(idValue, delta) {
  const list = (Array.isArray(S.t) ? S.t : [])
    .slice()
    .sort((a, b) => Number(b.sort_order || 0) - Number(a.sort_order || 0) || String(a.name || '').localeCompare(String(b.name || '')));
  const idx = list.findIndex((t) => String(t.id) === String(idValue));
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= list.length) return;
  const a = list[idx];
  const b = list[target];
  const rowA = S.t.find((t) => String(t.id) === String(a.id));
  const rowB = S.t.find((t) => String(t.id) === String(b.id));
  if (!rowA || !rowB) return;
  const sa = Number(rowA.sort_order || 100);
  const sb = Number(rowB.sort_order || 100);
  rowA.sort_order = sb;
  rowB.sort_order = sa;
  syncTestimonialDraftDirtyState();
  rtt();
}

function moveTestimonialUp(idValue) { moveTestimonialByDelta(idValue, -1); }
function moveTestimonialDown(idValue) { moveTestimonialByDelta(idValue, 1); }
window.moveTestimonialUp = moveTestimonialUp;
window.moveTestimonialDown = moveTestimonialDown;
function setTestimonialSortValue(idValue, rawValue) {
  const row = S.t.find((t) => String(t.id) === String(idValue));
  if (!row) return;
  const n = Number(rawValue);
  if (!Number.isFinite(n)) return;
  row.sort_order = Math.max(0, Math.round(n));
  syncTestimonialDraftDirtyState();
}
window.setTestimonialSortValue = setTestimonialSortValue;

function saveTestimonialOrder() {
  if (!testimonialOrderDirty) return;
  const rows = (Array.isArray(S.t) ? S.t : [])
    .slice()
    .sort((a, b) => Number(b.sort_order || 0) - Number(a.sort_order || 0) || String(a.name || '').localeCompare(String(b.name || '')));
  const changed = rows.filter((t) => {
    const prev = testimonialOrderBaseline?.get(String(t.id));
    if (!prev || typeof prev !== 'object') return true;
    return Number(prev.sort) !== Number(t.sort_order || 0) || Boolean(prev.active) !== (t.active !== false);
  });
  if (!changed.length) {
    resetTestimonialOrderDraft();
    rtt();
    return;
  }
  showLoader();
  (async () => {
    try {
      for (const t of changed) {
        const out = await updateTestimonialApi(t.id, {
          name: t.name,
          city: t.city,
          message: t.message,
          rating: Number(t.rating || 5),
          active: t.active !== false,
          sort_order: Number(t.sort_order || 0)
        });
        if (!out || out.error) {
          flash('Failed to save testimonial changes.', 'err');
          return;
        }
      }
      await ra();
      rtt();
      ras();
      resetTestimonialOrderDraft();
      flash('Testimonial changes saved.', 'ok');
    } finally {
      hideLoader();
    }
  })();
}
window.saveTestimonialOrder = saveTestimonialOrder;
function toggleTestimonialVisibility(idValue) {
  const row = S.t.find((t) => String(t.id) === String(idValue));
  if (!row) return;
  row.active = row.active === false;
  syncTestimonialDraftDirtyState();
  rtt();
}
window.toggleTestimonialVisibility = toggleTestimonialVisibility;

function et(i) {
  const t = S.t.find((x) => x.id === i);
  if (!t) return;
  g('tid').value = t.id;
  g('tnm').value = t.name;
  g('tct').value = t.city;
  g('tmg').value = t.message;
  g('trt').value = t.rating;
  if (g('tso')) g('tso').value = Number(t.sort_order || 100);
  if (g('ta')) g('ta').checked = t.active !== false;
}

function dt(i) {
  S.cf = async () => {
    showLoader();
    try {
      await deleteTestimonialApi(i);
      te('admin_testimonial_deleted', { id: i });
      await ra();
      rtt();
      ras();
      resetTestimonialOrderDraft();
      flash('Testimonial deleted.', 'ok');
    } catch (err) {
      console.error('testimonial_delete_error', err);
    } finally {
      hideLoader();
    }
  };
  sc('Delete this testimonial?');
}
window.et = et;
window.dt = dt;

function stf(e) {
  e.preventDefault();
  showLoader();
  const i = g('tid').value;
  const list = (Array.isArray(S.t) ? S.t : []);
  const nextSort = Math.max(100, ...list.map((t) => Number(t.sort_order || 100))) + 10;
  const existingSort = Number((list.find((t) => String(t.id) === String(i))?.sort_order || nextSort));
  const payload = {
    name: g('tnm').value.trim(),
    city: g('tct').value.trim(),
    message: g('tmg').value.trim(),
    rating: Number(g('trt').value || 5),
    sort_order: Number(g('tso')?.value || existingSort),
    active: !!g('ta')?.checked
  };
  (async () => {
    try {
      if (i) await updateTestimonialApi(i, payload);
      else await createTestimonialApi(payload);
      te('admin_testimonial_saved', { id: i || 'new' });
      g('tf').reset();
      g('tid').value = '';
      await ra();
      rtt();
      ras();
      resetTestimonialOrderDraft();
      flash('Testimonial saved.', 'ok');
    } catch (err) {
      console.error('testimonial_save_error', err);
    } finally {
      hideLoader();
    }
  })();
}

function rsf() {
  g('ssn').value = S.set.storeName;
  g('swn').value = S.set.whatsappNumber;

  const l = `https://wa.me/${S.set.whatsappNumber}`;
  g('ow').href = l;
  g('wac').href = l;
  g('fit').onclick = () => window.open(l, '_blank');
  renderDeliveryFeesEditor();
  renderStoreLocationsAdminTable();
  clearStoreLocationEditor();
  rsoc();
  resetSocialOrderDraft();
  captureSettingsBaseline();
  setSettingsDirty(false);
  if (typeof renderCityOptions === 'function') renderCityOptions();
  ram();
}

function currentStoreLocationDraft() {
  return {
    id: String(g('slId')?.value || '').trim(),
    store_name: String(g('slName')?.value || '').trim(),
    address: String(g('slAddr')?.value || '').trim(),
    lat: String(g('slLat')?.value || '').trim(),
    lng: String(g('slLng')?.value || '').trim(),
    directions_url: String(g('slDir')?.value || '').trim(),
    active: !!g('slVisible')?.checked
  };
}

function clearStoreLocationEditor() {
  if (g('slId')) g('slId').value = '';
  if (g('slName')) g('slName').value = '';
  if (g('slAddr')) g('slAddr').value = '';
  if (g('slLat')) g('slLat').value = '';
  if (g('slLng')) g('slLng').value = '';
  if (g('slDir')) g('slDir').value = '';
  if (g('slVisible')) g('slVisible').checked = true;
}
window.clearStoreLocationEditor = clearStoreLocationEditor;

function renderStoreLocationsAdminTable() {
  const host = g('slTbl');
  if (!host) return;
  const rows = (Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : [])
    .slice()
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.store_name || '').localeCompare(String(b.store_name || '')));
  host.innerHTML = `
    <thead>
      <tr>
        <th style='min-width:70px'>#</th>
        <th style='min-width:16ch'>Store</th>
        <th>Address</th>
        <th style='min-width:12ch'>Status</th>
        <th style='width:140px; text-align:center'>Actions</th>
      </tr>
    </thead>
    <tbody>
      ${rows.length ? rows.map((loc, i) => `
        <tr data-id='${ehtml(loc.id)}'>
          <td style='white-space:nowrap; vertical-align:middle'>
            <div style="display:flex; align-items:center; gap:0">
              ${sortHandleHtml}
              <span style="font-size:1.1rem; line-height:1; display:inline-block; vertical-align:middle">${i + 1}</span>
            </div>
          </td>
          <td class='sl-store' style='font-weight:600; color:#c9a84c'>${ehtml(loc.store_name)}</td>
          <td class='sl-address'>
            <a href='${ehtml(loc.directions_url || `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`)}' target='_blank' rel='noopener noreferrer' style='color:#8f8778; text-decoration:none;'>
              <i class="fa-solid fa-location-dot" style="margin-right:6px; color:#c9a84c"></i>${ehtml(loc.address)}
            </a>
          </td>
          <td class='sl-status'>
            <button type='button' class='tag-act tag-status ${loc.active === false ? 'is-off' : 'is-on'}' onclick="toggleStoreLocationStatus('${ehtml(loc.id)}')">
              ${loc.active === false ? 'Hidden' : 'Visible'}
            </button>
          </td>
          <td class='sl-actions' style='text-align:center'>
            <div style='display:flex; justify-content:center; gap:4px'>
              <button type='button' class='tag-act tag-edit' onclick="editStoreLocation('${ehtml(loc.id)}')">Edit</button>
              <button type='button' class='tag-act tag-delete' onclick="deleteStoreLocation('${ehtml(loc.id)}')">Del</button>
            </div>
          </td>
        </tr>
      `).join('') : `<tr><td colspan='5' style='text-align:center; padding:40px; color:#8f8778'>No store locations added.</td></tr>`}
    </tbody>
  `;
}

function saveStoreLocationFromForm(e) {
  if (e) e.preventDefault();
  const draft = currentStoreLocationDraft();
  if (!draft.store_name || !draft.address || !draft.lat || !draft.lng) {
    flash('Store name, address, and coordinates are required.', 'err');
    return;
  }
  const rows = Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : [];
  if (draft.id) {
    const idx = rows.findIndex((x) => String(x.id) === String(draft.id));
    if (idx >= 0) {
      const prev = rows[idx];
      rows[idx] = { ...prev, ...draft, sort_order: Number(prev.sort_order || 100) };
    }
  } else {
    const nextSort = Math.max(0, ...rows.map((x) => Number(x.sort_order || 0))) + 10;
    rows.push({ ...draft, id: id('loc'), sort_order: nextSort });
  }
  S.set.storeLocations = rows;
  renderStoreLocationsAdminTable();
  clearStoreLocationEditor();
  evaluateSettingsDirty();
  flash('Location staged. Click Save Settings to persist.', 'ok');
}
window.saveStoreLocationFromForm = saveStoreLocationFromForm;

function editStoreLocation(idValue) {
  const row = (Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : []).find((x) => String(x.id) === String(idValue));
  if (!row) return;
  if (g('slId')) g('slId').value = row.id;
  if (g('slName')) g('slName').value = row.store_name || '';
  if (g('slAddr')) g('slAddr').value = row.address || '';
  if (g('slLat')) g('slLat').value = row.lat || '';
  if (g('slLng')) g('slLng').value = row.lng || '';
  if (g('slDir')) g('slDir').value = row.directions_url || '';
  if (g('slVisible')) g('slVisible').checked = row.active !== false;
  
  // Scroll to editor
  const editor = g('slf');
  if (editor) editor.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
window.editStoreLocation = editStoreLocation;

function toggleStoreLocationStatus(idValue) {
  const rows = Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : [];
  const row = rows.find((x) => String(x.id) === String(idValue));
  if (!row) return;
  row.active = row.active === false;
  renderStoreLocationsAdminTable();
  evaluateSettingsDirty();
}
window.toggleStoreLocationStatus = toggleStoreLocationStatus;

function deleteStoreLocation(idValue) {
  const rows = Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : [];
  const row = rows.find((x) => String(x.id) === String(idValue));
  if (!row) return;
  S.cf = () => {
    S.set.storeLocations = rows.filter((x) => String(x.id) !== String(idValue));
    renderStoreLocationsAdminTable();
    evaluateSettingsDirty();
    flash('Location removed.', 'ok');
  };
  sc(`Delete store location "${row.store_name}"?`);
}
window.deleteStoreLocation = deleteStoreLocation;

let mapPicker = null;
let pickerMarker = null;

function openMapPicker() {
  const modal = g('mapPickerModal');
  if (!modal) return;
  modal.classList.add('s');
  
  if (!mapPicker) {
    // Default to Yaoundé coordinates from index.html metadata
    const defaultLat = 3.8667;
    const defaultLng = 11.5167;
    
    // Satellite layer
    const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    });
    
    // Street layer
    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    });

    mapPicker = L.map('mapPickerCanvas', {
      center: [defaultLat, defaultLng],
      zoom: 13,
      layers: [streetLayer]
    });

    const baseMaps = {
      "Streets": streetLayer,
      "Satellite": satLayer
    };

    const layerControl = L.control.layers(baseMaps, null, { position: 'bottomleft', collapsed: true }).addTo(mapPicker);
    setTimeout(() => layerControl?.collapse?.(), 0);

    // Search bar
    const geocoder = L.Control.geocoder({
      defaultMarkGeocode: false,
      collapsed: true,
      geocoder: L.Control.Geocoder.nominatim({
        geocodingQueryParams: { 
          limit: 50,
          addressdetails: 1,
          countrycodes: 'cm', // Restrict to Cameroon
          accept_language: 'en'
        }
      }),
      placeholder: 'Search (e.g. 3.887, 11.516) or address...',
      errorMessage: 'Location not found'
    })
    .on('markgeocode', function(e) {
      const bbox = e.geocode.bbox;
      const poly = L.polygon([
        bbox.getSouthEast(),
        bbox.getNorthEast(),
        bbox.getNorthWest(),
        bbox.getSouthWest()
      ]);
      mapPicker.fitBounds(poly.getBounds());
      
      const latlng = e.geocode.center;
      updatePickerSelection(latlng);
    })
    .addTo(mapPicker);
    setTimeout(() => {
      const container = geocoder && geocoder._container ? geocoder._container : null;
      const input = geocoder && geocoder._container
        ? geocoder._container.querySelector('.leaflet-control-geocoder-form input')
        : null;
      if (input) {
        input.placeholder = 'Search (e.g. 3.887, 11.516) or address...';
        input.autocomplete = 'off';
        input.spellcheck = 'false';
        const normalizeQuery = (raw) => {
          const v = String(raw || '').trim();
          if (!v) return v;
          const lowered = v.toLowerCase();
          // Handle common misspellings and variations
          const corrections = {
            'doula': 'Douala',
            'duala': 'Douala',
            'limber': 'Limbe',
            'limbay': 'Limbe',
            'kumbo': 'Kumba',
            'yaounde': 'Yaoundé',
            'yaounde': 'Yaoundé',
            'buea': 'Buea',
            'bafoussam': 'Bafoussam',
            'garoua': 'Garoua',
            'bamenda': 'Bamenda',
            'nkongsamba': 'Nkongsamba',
            'ebolowa': 'Ebolowa'
          };
          return corrections[lowered] || v;
        };
        const form = container ? container.querySelector('form') : null;
        if (form) {
          form.addEventListener('submit', () => {
            input.value = normalizeQuery(input.value);
          }, true);
        }
        
        // Search on Enter key
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            // Trigger the form submit
            if (form) {
              form.dispatchEvent(new Event('submit'));
            }
          }
        });

        // Make the magnifying glass an actual search button when text is present
        const icon = container ? container.querySelector('.leaflet-control-geocoder-icon') : null;
        if (icon) {
          icon.addEventListener('click', (e) => {
            if (input.value.trim() && container.classList.contains('leaflet-control-geocoder-expanded')) {
              e.preventDefault();
              e.stopPropagation();
              if (form) {
                form.dispatchEvent(new Event('submit'));
              }
            }
          }, true); // Use capture to intercept Leaflet's own click handler
        }
      }
    }, 0);

    function updatePickerSelection(latlng) {
      if (pickerMarker) {
        pickerMarker.setLatLng(latlng);
      } else {
        pickerMarker = L.marker(latlng).addTo(mapPicker);
      }
      const { lat, lng } = latlng;
      const coordsText = g('mapPickerCoords');
      if (coordsText) coordsText.textContent = `Selected: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      const applyBtn = g('mapPickerApply');
      if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.onclick = () => {
          const dirUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
          if (g('slLat')) g('slLat').value = lat.toFixed(6);
          if (g('slLng')) g('slLng').value = lng.toFixed(6);
          if (g('slDir')) g('slDir').value = dirUrl;
          closeMapPicker();
          evaluateSettingsDirty();
        };
      }
    }

    mapPicker.on('click', (e) => {
      updatePickerSelection(e.latlng);
    });
  } else {
    // Invalidate size to fix rendering issues when modal re-opens
    setTimeout(() => {
      if (mapPicker && mapPicker.invalidateSize) {
        mapPicker.invalidateSize();
      }
    }, 50);
  }
}
window.openMapPicker = openMapPicker;

function closeMapPicker() {
  const modal = g('mapPickerModal');
  if (modal) {
    modal.classList.remove('s');
  }
}
window.closeMapPicker = closeMapPicker;

function ssf(e) {
  e.preventDefault();
  showLoader();
  const storeName = g('ssn').value.trim() || 'Mabief Imperial Suits';
  const whatsappNumber = (g('swn').value || '237675785003').replace(/\D/g, '') || '237675785003';
  const storeLocations = (Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : [])
    .map((loc, i) => ({
      id: String(loc.id || id('loc')),
      store_name: String(loc.store_name || '').trim(),
      address: String(loc.address || '').trim(),
      lat: String(loc.lat || '').trim(),
      lng: String(loc.lng || '').trim(),
      directions_url: String(loc.directions_url || '').trim(),
      active: loc.active !== false,
      sort_order: Number.isFinite(Number(loc.sort_order)) ? Number(loc.sort_order) : ((i + 1) * 10)
    }))
    .filter((loc) => loc.store_name && loc.address && loc.lat && loc.lng);
  const fees = [];
  const feeMap = {};
  document.querySelectorAll('[data-fee-city]').forEach((row) => {
    const city = decodeURIComponent(row.dataset.feeCity);
    const input = row.querySelector('input[data-fee-input]');
    if (!input) return;
    const fee_xaf = Math.max(0, Number(input.value || 0));
    fees.push({ city, fee_xaf });
    feeMap[city] = fee_xaf;
  });
  (async () => {
    try {
      S.set.storeName = storeName;
      S.set.whatsappNumber = whatsappNumber;
      S.set.storeLocations = storeLocations;
      S.set.deliveryFees = { ...feeMap };
      save();
      const settingsResult = await updateSettingsApi({
        store_name: storeName,
        whatsapp_number: whatsappNumber,
        store_locations: storeLocations
      });
      const feesResult = await updateFeesApi(fees);
      te('admin_settings_saved', { whatsapp: whatsappNumber });
      await ra();
      rsf();
      ras();
      setSettingsDirty(false);
      if (settingsResult?.error || feesResult?.error) flash('Saved locally. Database sync will resume automatically.', 'warn');
      else flash('Settings saved.', 'ok');
    } catch (err) {
      console.error('settings_save_error', err);
    } finally {
      hideLoader();
    }
  })();
}

function renderDeliveryFeesEditor() {
  const wrap = g('sfees');
  if (!wrap) return;
  const keys = Object.keys(S.set.deliveryFees || {});
  wrap.innerHTML = `
    <table class='tbl'>
      <thead>
        <tr>
          <th style='min-width:70px'>#</th>
          <th style='min-width:16ch'>City</th>
          <th style='width:160px'>Delivery Fee (XAF)</th>
          <th style='width:100px; text-align:center'>Action</th>
        </tr>
      </thead>
      <tbody>
        ${keys.map((city, i) => `
          <tr data-fee-city='${encodeURIComponent(city)}'>
            <td style='white-space:nowrap; vertical-align:middle'>
              <div style="display:flex; align-items:center; gap:0">
                ${sortHandleHtml}
                <span style="font-size:1.1rem; line-height:1; display:inline-block; vertical-align:middle">${i + 1}</span>
              </div>
            </td>
            <td style='font-weight:600; color:#c9a84c'>${ehtml(city)}</td>
            <td>
              <div style='display:flex; align-items:center; gap:8px'>
                <span style='color:#8f8778; font-size:0.8rem'>XAF</span>
                <input data-fee-input type='number' min='0' value='${Number(S.set.deliveryFees?.[city] || 0)}' style='width:100px; padding:4px 8px; background:rgba(255,255,255,0.05); border:1px solid rgba(201,168,76,0.2); border-radius:4px; color:#fff'>
              </div>
            </td>
            <td style='text-align:center'>
              <button type='button' class='tag-act tag-delete' style='padding:6px 10px' onclick="removeCityFee('${encodeURIComponent(city)}')">Remove</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
  bindSettingsFormDirtyWatchers();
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
  evaluateSettingsDirty();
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
    evaluateSettingsDirty();
    flash('City removed.', 'ok');
  };
  sc(`Remove city "${city}" and its delivery fee?`);
}
window.removeCityFee = removeCityFee;

function currentSettingsSnapshot() {
  const storeName = (g('ssn')?.value || S.set.storeName || 'Mabief Imperial Suits').trim() || 'Mabief Imperial Suits';
  const whatsappNumber = (g('swn')?.value || S.set.whatsappNumber || '237675785003').replace(/\D/g, '') || '237675785003';
  const storeLocations = (Array.isArray(S.set?.storeLocations) ? S.set.storeLocations : [])
    .map((loc) => ({
      id: String(loc.id || ''),
      store_name: String(loc.store_name || '').trim(),
      address: String(loc.address || '').trim(),
      lat: String(loc.lat || '').trim(),
      lng: String(loc.lng || '').trim(),
      directions_url: String(loc.directions_url || '').trim(),
      active: loc.active !== false,
      sort_order: Number(loc.sort_order || 0)
    }))
    .sort((a, b) => Number(a.sort_order || 100) - Number(b.sort_order || 100) || String(a.id).localeCompare(String(b.id)));
  const fees = {};
  document.querySelectorAll('[data-fee-city]').forEach((row) => {
    const city = decodeURIComponent(row.dataset.feeCity);
    const input = row.querySelector('input[data-fee-input]');
    if (!input) return;
    fees[city] = Math.max(0, Number(input.value || 0));
  });
  return { storeName, whatsappNumber, storeLocations, fees };
}

function normalizeSettingsSnapshot(snap = {}) {
  const keys = Object.keys(snap.fees || {}).sort((a, b) => a.localeCompare(b));
  const outFees = {};
  keys.forEach((k) => { outFees[k] = Number(snap.fees[k] || 0); });
  return {
    storeName: String(snap.storeName || '').trim(),
    whatsappNumber: String(snap.whatsappNumber || '').replace(/\D/g, ''),
    storeLocations: Array.isArray(snap.storeLocations) ? snap.storeLocations : [],
    fees: outFees
  };
}

function setSettingsDirty(on) {
  settingsDirty = !!on;
  const btn = g('setSaveBtn');
  if (btn) btn.style.display = settingsDirty ? 'inline-block' : 'none';
}

function captureSettingsBaseline() {
  settingsBaseline = normalizeSettingsSnapshot(currentSettingsSnapshot());
}

function evaluateSettingsDirty() {
  if (!settingsBaseline) {
    captureSettingsBaseline();
    setSettingsDirty(false);
    return;
  }
  const now = normalizeSettingsSnapshot(currentSettingsSnapshot());
  setSettingsDirty(JSON.stringify(now) !== JSON.stringify(settingsBaseline));
}

function bindSettingsFormDirtyWatchers() {
  const ssn = g('ssn');
  const swn = g('swn');
  const slName = g('slName');
  const slAddr = g('slAddr');
  const slLat = g('slLat');
  const slLng = g('slLng');
  const slDir = g('slDir');
  const slVisible = g('slVisible');
  
  const preventEnter = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveStoreLocationFromForm();
    }
  };

  if (ssn && !ssn.dataset.dirtyBound) {
    ssn.addEventListener('input', evaluateSettingsDirty);
    ssn.addEventListener('change', evaluateSettingsDirty);
    ssn.dataset.dirtyBound = '1';
  }
  if (swn && !swn.dataset.dirtyBound) {
    swn.addEventListener('input', evaluateSettingsDirty);
    swn.addEventListener('change', evaluateSettingsDirty);
    swn.dataset.dirtyBound = '1';
  }
  if (slName && !slName.dataset.dirtyBound) { 
    slName.addEventListener('input', evaluateSettingsDirty); 
    slName.addEventListener('keydown', preventEnter);
    slName.dataset.dirtyBound = '1'; 
  }
  if (slAddr && !slAddr.dataset.dirtyBound) { 
    slAddr.addEventListener('input', evaluateSettingsDirty); 
    slAddr.addEventListener('keydown', preventEnter);
    slAddr.dataset.dirtyBound = '1'; 
  }
  if (slLat && !slLat.dataset.dirtyBound) { 
    slLat.addEventListener('input', evaluateSettingsDirty); 
    slLat.addEventListener('keydown', preventEnter);
    slLat.dataset.dirtyBound = '1'; 
  }
  if (slLng && !slLng.dataset.dirtyBound) { 
    slLng.addEventListener('input', evaluateSettingsDirty); 
    slLng.addEventListener('keydown', preventEnter);
    slLng.dataset.dirtyBound = '1'; 
  }
  if (slDir && !slDir.dataset.dirtyBound) { 
    slDir.addEventListener('input', evaluateSettingsDirty); 
    slDir.addEventListener('keydown', preventEnter);
    slDir.dataset.dirtyBound = '1'; 
  }
  if (slVisible && !slVisible.dataset.dirtyBound) { slVisible.addEventListener('change', evaluateSettingsDirty); slVisible.dataset.dirtyBound = '1'; }
  document.querySelectorAll('#sfees input[data-fee-input]').forEach((input) => {
    if (input.dataset.dirtyBound) return;
    input.addEventListener('input', evaluateSettingsDirty);
    input.addEventListener('change', evaluateSettingsDirty);
    input.dataset.dirtyBound = '1';
  });
}

function ram() {
  g('adt').innerHTML = `
    <thead>
      <tr>
        <th style='min-width:70px'>#</th>
        <th>Admin Name</th>
        <th style='width:140px; text-align:center'>Actions</th>
      </tr>
    </thead>
    <tbody>
      ${(Array.isArray(S.set?.admins) ? S.set.admins : []).map((a, i) => `
        <tr>
          <td style='white-space:nowrap; vertical-align:middle'>
            <div style="display:flex; align-items:center; gap:0">
              ${sortHandleHtml}
              <span style="font-size:1.1rem; line-height:1; display:inline-block; vertical-align:middle">${i + 1}</span>
            </div>
          </td>
          <td style='font-weight:600; color:#c9a84c'>${ehtml(a.name)}</td>
          <td style='text-align:center'>
            <button class='tag-act tag-delete' style='padding:6px 12px' onclick="da('${encodeURIComponent(a.name)}')">Remove</button>
          </td>
        </tr>
      `).join('')}
    </tbody>
  `;
}

function aa() {
  const n = g('sun').value.trim();
  const p = g('sup').value.trim();
  if (!n || !p) { flash('Enter admin name and password.', 'err'); return; }
  if (S.set.admins.some((a) => a.name.toLowerCase() === n.toLowerCase())) { flash('Admin name already exists.', 'err'); return; }

  S.set.admins.push({ name: n, passwordHash: h(p) });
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
    te('admin_removed', { name: dn });
    ra();
    flash('Admin removed.', 'ok');
  };
  sc(`Remove admin "${dn}"?`);
}
window.da = da;

function rad() {
  ras();
  ropt();
  rcat();
  rpt();
  rot();
  rtt();
  rsf();
}
