function waitForSupabase(timeout = 5000) {
  if (window.supabase) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const interval = setInterval(() => {
      if (window.supabase) {
        clearInterval(interval);
        resolve();
        return;
      }
      if (Date.now() - start > timeout) {
        clearInterval(interval);
        reject(new Error('Supabase client timed out'));
      }
    }, 50);
  });
}

function rs() {
  renderCategories();
  renderProducts();
  renderFeatured();
  renderTestimonials();
  renderCart();
  renderWishlist();
  if (typeof renderSocialLinks === 'function') renderSocialLinks();
  if (typeof renderStoreLocationMap === 'function') renderStoreLocationMap();
  if (typeof ensureSaleCountdownTimer === 'function') ensureSaleCountdownTimer();
}

const PREFERS_REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HAS_FINE_POINTER = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
let sessionLockTimer = null;
let uiBound = false;

async function ra() {
  try {
    await waitForSupabase();
  } catch (err) {
    console.error('supabase_ready_error', err);
    throw err;
  }
  read();
  const tasks = [
    fetchCategoriesFromApi(),
    syncProductsFromApi({ includeHidden: localStorage.getItem(K.a) === '1' }),
    fetchSettingsFromApi(),
    fetchFeesFromApi(),
    fetchSocialsFromApi(),
    fetchTestimonialsFromApi(),
    fetchOrdersFromApi()
  ];
  const settled = await Promise.allSettled(tasks);
  settled.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`init_data_fetch_failed_${i}`, r.reason);
  });
  if (settled.some((r) => r.status === 'rejected') && typeof flash === 'function') {
    flash('Unable to reach Supabase. Check your connection and try reloading.', 'err');
  }
  rs();
  if (typeof rad === 'function') rad();
  save();
}

// Loading bar functions
function showLoader() {
  const ldr = g('admin-loader');
  if (ldr) { ldr.classList.add('show'); ldr.classList.remove('complete'); }
}

function hideLoader() {
  const ldr = g('admin-loader');
  if (ldr) { ldr.classList.add('complete'); setTimeout(() => { ldr.classList.remove('show', 'complete'); }, 600); }
}

// Persist admin panel on reload
function saveAdminPanel() {
  const hash = (location.hash || '#admin').toLowerCase();
  if (hash.includes('admin')) localStorage.setItem('mabief_admin_panel', hash.replace('#admin', '').replace('#', '') || 'ad1');
}

function restoreAdminPanel() {
  const panel = localStorage.getItem('mabief_admin_panel') || 'ad1';
  const panelId = `ad${panel.replace(/ad/, '')}`;
  const target = g(panelId);
  if (target) {
    document.querySelectorAll('.ap.on').forEach(p => p.classList.remove('on'));
    target.classList.add('on');
    document.querySelectorAll('.side button.on').forEach(b => b.classList.remove('on'));
    const btn = document.querySelector(`.side button[data-p="${panelId}"]`);
    if (btn) btn.classList.add('on');
  }
}

function sc(t) { g('cft').textContent = t; g('cf').classList.add('s'); }
function cc() { g('cf').classList.remove('s'); S.cf = null; }
function flash(msg, kind = 'ok') {
  const host = g('toast');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `ts ${kind}`;
  el.textContent = msg;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add('s'));
  setTimeout(() => {
    el.classList.remove('s');
    setTimeout(() => el.remove(), 240);
  }, 2300);
}
window.flash = flash;

function ensureDbModeBanner() {
  if (g('dbModeBanner')) return;
  const host = document.querySelector('#admin .main');
  if (!host) return;
  const el = document.createElement('div');
  el.id = 'dbModeBanner';
  el.style.display = 'none';
  el.style.margin = '0 0 10px';
  el.style.padding = '10  #store section{max-width:1280px;margin:auto;padding:58px 16px}  #store section{max-width:1280px;margin:auto;padding:58px 16px}  #store section{max-width:1280px;margin:auto;padding:58px 16px}px 12px';
  el.style.borderRadius = '10px';
  el.style.border = '1px solid rgba(233,95,108,.55)';
  el.style.background = 'rgba(143,47,47,.22)';
  el.style.color = '#ffd6da';
  el.style.fontWeight = '700';
  host.prepend(el);
}

function renderDbModeBanner() {
  ensureDbModeBanner();
  const el = g('dbModeBanner');
  if (!el) return;
  const mode = window.getDataMode ? window.getDataMode() : 'db';
  if (mode !== 'local') {
    el.style.display = 'none';
    el.textContent = '';
    return;
  }
  el.style.display = 'block';
  el.textContent = 'Emergency Mode: Database unavailable. Data is currently saved to LocalStorage only and is not synced to cloud yet.';
}

function isAdminPanelVisible() {
  return !!(g('admin') && g('admin').style.display === 'block');
}

function toggleFrontFab(show) {
  const fab = g('frontFab');
  if (!fab) return;
  fab.style.display = show ? 'grid' : 'none';
}

function route() {
  const hash = (location.hash || '#customer').toLowerCase();
  if (localStorage.getItem(K.a) === '1') checkSessionTimeout();
  const hasSession = localStorage.getItem(K.a) === '1';
  if (hash === '#admin' || hash === '#login') {
    if (hasSession) {
      g('store').style.display = 'none';
      g('admin').style.display = 'block';
      g('alog').classList.remove('s');
      toggleFrontFab(true);
      restoreAdminPanel();
    } else {
      g('alog').classList.add('s');
      toggleFrontFab(false);
    }
  } else {
    g('store').style.display = 'block';
    g('admin').style.display = 'none';
    g('alog').classList.remove('s');
    toggleFrontFab(false);
  }
  renderDbModeBanner();
  if (typeof syncAdminMenuDefault === 'function') syncAdminMenuDefault();
}

function syncStoreSearchFromUrl() {
  const input = g('ps');
  if (!input) return;
  const params = new URLSearchParams(window.location.search || '');
  const q = String(params.get('search') || params.get('q') || '').trim();
  if (!q) return;
  input.value = q;
  renderProducts();
}

function observeCatsSticky() {
  const cats = g('cats');
  if (!cats) return;
  const top = parseInt(getComputedStyle(cats).top || '64', 10) || 64;
  const origin = cats.offsetTop;
  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    const stuck = y + top >= origin - 1;
    cats.classList.toggle('stuck', stuck);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function markRequiredLabels(scope = document) {
  const fields = scope.querySelectorAll('input[required], textarea[required], select[required]');
  fields.forEach((el) => {
    const parent = el.closest('div, label, form, section') || el.parentElement;
    let lbl = null;
    if (el.previousElementSibling && el.previousElementSibling.tagName === 'LABEL') lbl = el.previousElementSibling;
    else if (parent) lbl = parent.querySelector('label');
    if (lbl) lbl.classList.add('req');
  });
}

function addViewReceiptToStep2() {
  const os2 = g('os2');
  if (!os2) return;
  const bar = os2.querySelector('.step2-actions');
  if (bar) return;
  Array.from(os2.children).forEach((child) => {
    if (child && child.tagName === 'BUTTON') child.remove();
  });
  const btns = document.createElement('div');
  btns.className = 'step2-actions';
  btns.style.display = 'flex';
  btns.style.gap = '8px';
  btns.style.marginTop = '8px';
  const back = document.createElement('button');
  back.className = 'ct ol';
  back.textContent = 'Back';
  back.onclick = () => gos(1);
  const view = document.createElement('button');
  view.className = 'ct ol';
  view.id = 'vrbtn';
  view.textContent = 'View Receipt';
  view.onclick = () => {
    if (typeof previewOrderReceipt === 'function') previewOrderReceipt();
  };
  const cont = document.createElement('button');
  cont.className = 'ct gold';
  cont.textContent = 'CONFIRM ORDER ON WHATSAPP';
  cont.onclick = () => {
    if (!window._receiptViewedStep2) {
      if (typeof flash === 'function') flash('Please View Receipt before continuing.', 'warn');
      return;
    }
    if (typeof cwa === 'function') cwa();
  };
  btns.append(back, view, cont);
  os2.appendChild(btns);
}

function checkSessionTimeout() {
  if (localStorage.getItem(K.a) !== '1') return;
  const loginTime = Number(localStorage.getItem('admin_login_time') || 0);
  if (!loginTime || !Number.isFinite(loginTime)) {
    localStorage.setItem(K.a, '0');
    localStorage.removeItem('admin_login_time');
    if (sessionLockTimer) {
      clearTimeout(sessionLockTimer);
      sessionLockTimer = null;
    }
    location.hash = '#login';
    route();
    return;
  }
  const elapsed = Date.now() - loginTime;
  const timeout = SESSION_TIMEOUT || (2 * 60 * 60 * 1000);
  if (elapsed > timeout) {
    localStorage.setItem(K.a, '0');
    localStorage.removeItem('admin_login_time');
    if (sessionLockTimer) {
      clearTimeout(sessionLockTimer);
      sessionLockTimer = null;
    }
    flash('Session expired. Please login again.', 'warn');
    location.hash = '#login';
    route();
  }
}

function scheduleSessionAutoLock() {
  if (sessionLockTimer) {
    clearTimeout(sessionLockTimer);
    sessionLockTimer = null;
  }
  const loginTime = Number(localStorage.getItem('admin_login_time') || 0);
  if (localStorage.getItem(K.a) !== '1' || !loginTime) return;
  const timeout = SESSION_TIMEOUT || (2 * 60 * 60 * 1000);
  const remaining = Math.max(0, timeout - (Date.now() - loginTime));
  sessionLockTimer = setTimeout(() => {
    checkSessionTimeout();
    scheduleSessionAutoLock();
  }, remaining + 250);
}

function title() {
  const x = g('ht');
  if (!x) return;
  const raw = (x.dataset.lines || 'DRESSED FOR|EMPIRE').trim();
  const lines = raw.split('|').map((s) => s.trim()).filter(Boolean);
  x.innerHTML = '';
  lines.forEach((line, lineIndex) => {
    const lineWrap = document.createElement('span');
    lineWrap.className = 'hl';
    const words = line.split(/\s+/).filter(Boolean);
    words.forEach((word, wordIndex) => {
      const w = document.createElement('span');
      w.className = 'hw';
      word.split('').forEach((c) => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c;
        w.appendChild(s);
      });
      lineWrap.appendChild(w);
      if (wordIndex < words.length - 1) lineWrap.appendChild(document.createTextNode(' '));
    });
    x.appendChild(lineWrap);
    if (lineIndex < lines.length - 1) x.appendChild(document.createElement('br'));
  });
  if (!PREFERS_REDUCED_MOTION && window.anime) {
    anime({ targets: '.ht .ch', opacity: [0, 1], translateY: [18, 0], delay: anime.stagger(45), duration: 600, easing: 'easeOutCubic' });
  } else {
    x.querySelectorAll('.ch').forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; });
  }
}

function parts() {
  const w = g('parts');
  if (!w) return;
  w.innerHTML = '';
  if (PREFERS_REDUCED_MOTION) return;
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('span');
    p.className = 'p';
    p.style.left = `${Math.random() * 100}%`;
    p.style.bottom = `${Math.random() * 100}%`;
    p.style.animationDuration = `${4 + Math.random() * 5}s`;
    p.style.animationDelay = `${Math.random() * 3}s`;
    w.appendChild(p);
  }
}

function obs() {
  const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.15 });
  document.querySelectorAll('.rv').forEach((x) => o.observe(x));
}

function mag() {
  if (PREFERS_REDUCED_MOTION || !HAS_FINE_POINTER) return;
  document.querySelectorAll('.mag').forEach((b) => {
    b.onmousemove = (e) => {
      const r = b.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      b.style.transform = `translate(${x * 0.08}px,${y * 0.08}px)`;
      b.style.boxShadow = '0 0 16px rgba(201,168,76,.45)';
    };
    b.onmouseleave = () => {
      b.style.transform = 'translate(0,0)';
      b.style.boxShadow = '';
    };
  });
}

let AC = null;
let SE = false;
function tone() {
  if (!SE) return;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator();
    const gn = AC.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(820, AC.currentTime);
    gn.gain.setValueAtTime(0.0001, AC.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.02, AC.currentTime + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.1);
    o.connect(gn);
    gn.connect(AC.destination);
    o.start();
    o.stop(AC.currentTime + 0.1);
  } catch {}
}

function refreshFulfillmentUI() {
  const method = (g('odm')?.value || 'delivery').toLowerCase();
  const isDelivery = method === 'delivery';
  if (g('oad')) g('oad').required = isDelivery;
  if (g('oadl')) g('oadl').textContent = isDelivery ? 'Delivery Address' : 'Pickup Notes (optional)';
  if (g('oadh')) g('oadh').style.display = isDelivery ? 'block' : 'none';
}

function renderCityOptions() {
  const cities = Object.keys(S.set.deliveryFees || {});
  const ocy = g('ocy');
  const fcy = g('fcy');
  if (ocy) {
    const current = ocy.value;
    ocy.innerHTML = cities.map((c) => `<option>${c}</option>`).join('');
    if (cities.includes(current)) ocy.value = current;
  }
  if (fcy) {
    const current = fcy.value;
    // City field can be a <select> (legacy) or an <input list> (editable dropdown).
    if (String(fcy.tagName || '').toUpperCase() === 'SELECT') {
      fcy.innerHTML = cities.map((c) => `<option>${c}</option>`).join('');
    } else {
      const dl = g('fcyList');
      if (dl) dl.innerHTML = cities.map((c) => `<option value="${c}"></option>`).join('');
    }
    if (current) fcy.value = current;
  }
}

function loadProfile() {
  const p = r(PROFILE_KEY, {});
  if (g('onm')) g('onm').value = p.orderName || '';
  if (g('oph')) g('oph').value = p.orderPhone || '+237';
  if (g('oad')) g('oad').value = p.orderAddress || '';
  if (g('ont')) g('ont').value = p.orderNotes || '';
  if (g('ocy') && p.orderCity) g('ocy').value = p.orderCity;
  if (g('odm') && p.orderMethod) g('odm').value = p.orderMethod;
  if (g('fnm')) g('fnm').value = p.fitName || '';
  if (g('fph')) g('fph').value = p.fitPhone || '';
  if (g('fcy') && p.fitCity) g('fcy').value = p.fitCity;
  if (g('fdt')) g('fdt').value = p.fitDate || '';
  if (g('ftm')) g('ftm').value = p.fitTime || '';
  if (g('fmt') && p.fitMeetingType) g('fmt').value = p.fitMeetingType;
  if (g('fct') && p.fitConsultType) g('fct').value = p.fitConsultType;
  if (g('fed')) g('fed').value = p.fitEventDate || '';
  if (g('fbg') && p.fitBudget) g('fbg').value = p.fitBudget;
  if (g('fcm') && p.fitComm) g('fcm').value = p.fitComm;
  if (g('fmc')) g('fmc').value = p.fitChest || '';
  if (g('fmw')) g('fmw').value = p.fitWaist || '';
  if (g('fms')) g('fms').value = p.fitShoulder || '';
  if (g('fmi')) g('fmi').value = p.fitInseam || '';
  if (g('fnt')) g('fnt').value = p.fitNotes || '';
}

function saveProfile() {
  const p = r(PROFILE_KEY, {});
  p.orderName = g('onm')?.value || '';
  p.orderPhone = g('oph')?.value || '';
  p.orderAddress = g('oad')?.value || '';
  p.orderNotes = g('ont')?.value || '';
  p.orderCity = g('ocy')?.value || '';
  p.orderMethod = g('odm')?.value || 'delivery';
  p.fitName = g('fnm')?.value || '';
  p.fitPhone = g('fph')?.value || '';
  p.fitCity = g('fcy')?.value || '';
  p.fitDate = g('fdt')?.value || '';
  p.fitTime = g('ftm')?.value || '';
  p.fitMeetingType = g('fmt')?.value || '';
  p.fitConsultType = g('fct')?.value || '';
  p.fitEventDate = g('fed')?.value || '';
  p.fitBudget = g('fbg')?.value || '';
  p.fitComm = g('fcm')?.value || '';
  p.fitChest = g('fmc')?.value || '';
  p.fitWaist = g('fmw')?.value || '';
  p.fitShoulder = g('fms')?.value || '';
  p.fitInseam = g('fmi')?.value || '';
  p.fitNotes = g('fnt')?.value || '';
  j(PROFILE_KEY, p);
}

function scaleAdminLayout() {
  const admin = g('admin');
  if (!admin) return;
}

function syncAdminMenuDefault() {
  const admin = g('admin');
  const shell = g('ashell');
  const btn = g('amt');
  const ov = g('abo');
  if (!admin || !shell || !btn) return;
  const onAdmin = admin.style.display === 'block';
  if (!onAdmin) {
    shell.classList.add('closed');
    btn.classList.remove('open');
    if (ov) ov.classList.remove('s');
    return;
  }
  const open = window.innerWidth > 1024;
  shell.classList.toggle('closed', !open);
  btn.classList.toggle('open', open);
  if (ov) ov.classList.toggle('s', open && window.innerWidth <= 1024);
}

function ui() {
  if (uiBound) return;
  uiBound = true;
  document.querySelectorAll('[data-sc]').forEach((x) => {
    x.onclick = () => {
      const t = document.querySelector(x.dataset.sc);
      if (t) t.scrollIntoView({ behavior: 'smooth' });
    };
  });

  g('cb').onclick = () => td('cart', 1);
  g('wb').onclick = () => td('wish', 1);
  g('po').onclick = oo;
  g('sr').onclick = () => {
    const input = g('ps');
    if (!input) return;
    g('prods')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    input.focus();
    input.select?.();
    renderProducts();
  };
  g('ps').oninput = renderProducts;
  g('ps').onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    renderProducts();
  };

  g('qc').onclick = () => g('qm').classList.remove('s');
  g('qm1').onclick = () => { S.qq = Math.max(1, S.qq - 1); g('qq').textContent = S.qq; };
  g('qp1').onclick = () => { S.qq++; g('qq').textContent = S.qq; };
  g('qac').onclick = tqc;
  g('qsw').onclick = tqw;
  g('qwa').onclick = qwa;
  g('cow').onclick = cwa;
  if (g('printOrderBtn')) g('printOrderBtn').onclick = previewLastOrderSummary;

  const visibleTestimonialsCount = () => Math.max(1, (Array.isArray(S.t) ? S.t.filter((t) => t && t.active !== false).length : 0));
  g('tp').onclick = () => { const n = visibleTestimonialsCount(); S.ti = (S.ti - 1 + n) % n; updateTestimonialsSlide(); };
  g('tn').onclick = () => { const n = visibleTestimonialsCount(); S.ti = (S.ti + 1) % n; updateTestimonialsSlide(); };

  setInterval(() => {
    if (document.hidden) return;
    const n = visibleTestimonialsCount();
    if (n > 1) {
      S.ti = (S.ti + 1) % n;
      updateTestimonialsSlide();
    }
  }, 6000);

  setInterval(() => {
    if (g('qm').classList.contains('s')) lv();
  }, 30000);

  g('pf').addEventListener('submit', sp);
  g('aps').oninput = rpt;
  g('acf').onchange = rpt;
  g('tf').addEventListener('submit', stf);
  g('sf').addEventListener('submit', ssf);
  if (g('socf')) g('socf').addEventListener('submit', saveSocial);
  if (g('socCancel')) g('socCancel').onclick = clearSocialEditor;
  if (g('socIconBtn')) g('socIconBtn').onclick = openSocialIconPicker;
  if (g('socIconClose')) g('socIconClose').onclick = closeSocialIconPicker;
  if (g('socSaveOrderBtn')) g('socSaveOrderBtn').onclick = saveSocialOrder;
  if (g('prodSaveOrderBtn')) g('prodSaveOrderBtn').onclick = saveProductOrder;
  if (g('catSaveOrderBtn')) g('catSaveOrderBtn').onclick = saveCategoryOrder;
  if (g('testSaveOrderBtn')) g('testSaveOrderBtn').onclick = saveTestimonialOrder;
  if (g('catf')) g('catf').addEventListener('submit', saveCategory);
  if (g('catCancel')) g('catCancel').onclick = clearCategoryEditor;
  if (g('catIconBtn')) g('catIconBtn').onclick = openCategoryIconPicker;
  if (g('catIconClose')) g('catIconClose').onclick = closeCategoryIconPicker;
  if (g('addcity')) g('addcity').onclick = addCityFee;
  if (g('slSave') && typeof window.saveStoreLocationFromForm === 'function') g('slSave').onclick = window.saveStoreLocationFromForm;
  if (g('slCancel') && typeof window.clearStoreLocationEditor === 'function') g('slCancel').onclick = window.clearStoreLocationEditor;
  if (g('odm')) g('odm').onchange = () => { refreshFulfillmentUI(); if (g('order').classList.contains('s')) ror(); };
  if (g('ocy')) g('ocy').onchange = () => { if (g('order').classList.contains('s')) ror(); };
  ['onm','oph','oad','ont','ocy','odm','fnm','fph','fcy','fdt','ftm','fmt','fct','fed','fbg','fcm','fmc','fmw','fms','fmi','fnt'].forEach((id) => {
    const el = g(id);
    if (!el) return;
    el.addEventListener('input', saveProfile);
    el.addEventListener('change', saveProfile);
  });

  document.querySelectorAll('.side button[data-p]').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.side button[data-p]').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      const p = b.dataset.p;
      document.querySelectorAll('.ap').forEach((x) => x.classList.remove('on'));
      g(p).classList.add('on');
      localStorage.setItem('mabief_admin_panel', p);
      if (window.innerWidth <= 1024) setAdminMenu(false);
      scaleAdminLayout();
    };
  });

  const setAdminMenu = (open) => {
    const shell = g('ashell');
    const btn = g('amt');
    const ov = g('abo');
    if (!shell || !btn) return;
    shell.classList.toggle('closed', !open);
    btn.classList.toggle('open', !!open);
    if (ov) ov.classList.toggle('s', !!open && window.innerWidth <= 1024);
  };
  const syncAdminMenuDefault = () => {
    const onAdmin = g('admin') && g('admin').style.display === 'block';
    if (!onAdmin) {
      setAdminMenu(false);
      return;
    }
    setAdminMenu(window.innerWidth > 1024);
    scaleAdminLayout();
  };
  if (g('amt')) g('amt').onclick = () => {
    const shell = g('ashell');
    if (!shell) return;
    setAdminMenu(shell.classList.contains('closed'));
  };
  if (g('abo')) g('abo').onclick = () => setAdminMenu(false);
  window.addEventListener('resize', () => { syncAdminMenuDefault(); scaleAdminLayout(); });

  setInterval(() => {
    if (localStorage.getItem(K.a) === '1') checkSessionTimeout();
  }, 5 * 60 * 1000);

  g('lo').onclick = () => {
    localStorage.setItem(K.a, '0');
    localStorage.removeItem('admin_login_time');
    if (sessionLockTimer) {
      clearTimeout(sessionLockTimer);
      sessionLockTimer = null;
    }
    g('aun').value = '';
    g('api').value = '';
    location.hash = '#customer';
    route();
  };

  g('bs').onclick = () => location.hash = '#customer';
  if (g('frontFab')) {
    g('frontFab').onclick = () => {
      location.hash = '#customer';
      route();
    };
  }
  g('al').onclick = () => {
    const un = g('aun').value.trim();
    const pw = g('api').value;
    const isSuper = un.toLowerCase() === SUPER_ADMIN_USER.toLowerCase() && h(pw) === SUPER_ADMIN_PASS_HASH;
    const ok = isSuper || S.set.admins.find((a) => a.name.toLowerCase() === un.toLowerCase() && a.passwordHash === h(pw));
    if (ok) {
      showLoader();
      localStorage.setItem(K.a, '1');
      localStorage.setItem('admin_login_time', Date.now().toString());
      g('aun').value = '';
      g('api').value = '';
      g('ae').style.display = 'none';
      te('admin_login_success', { user: un });
       setTimeout(() => {
         route();
         scaleAdminLayout();
         checkSessionTimeout();
         scheduleSessionAutoLock();
         if (typeof syncProductsFromApi === 'function') {
           syncProductsFromApi({ includeHidden: true }).then(() => {
             if (typeof rad === 'function') rad();
           });
         }
         hideLoader();
       }, 500);
     } else {
        g('ae').style.display = 'block';
     }
  };
  [g('aun'), g('api')].forEach((el) => {
    if (!el) return;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        g('al').click();
      }
    });
  });

  g('ac').onclick = () => location.hash = '#customer';
  g('cy').onclick = () => { if (typeof S.cf === 'function') S.cf(); cc(); };
  g('cn').onclick = cc;
  g('sat').onclick = aa;

  g('apl').onclick = (e) => { e.preventDefault(); location.hash = '#login'; };
  g('top').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  g('wac').onclick = (e) => {
    e.preventDefault();
    te('consultation_start', { source: 'customer_section' });
    const msg = `Hello Mabief Imperial Suits,\nI need a consultation.\n\nIdeas:\n1. Wedding suit consultation\n2. Corporate style package\n3. Full package recommendation (Silver / Gold / Diamond)\n4. Measurement + fitting appointment`;
    window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(msg)}`, '_blank');
  };
  g('fit').onclick = () => g('fitm').classList.add('s');
  if (g('fit2')) g('fit2').onclick = () => g('fitm').classList.add('s');
  g('fitc').onclick = () => g('fitm').classList.remove('s');
  if (g('fdt')) {
    g('fdt').min = new Date().toISOString().split('T')[0];
    g('fdt').addEventListener('focus', () => g('fdt').showPicker?.());
    g('fdt').addEventListener('click', () => g('fdt').showPicker?.());
  }
  if (g('fed')) {
    g('fed').min = new Date().toISOString().split('T')[0];
    g('fed').addEventListener('focus', () => g('fed').showPicker?.());
    g('fed').addEventListener('click', () => g('fed').showPicker?.());
  }
  if (g('ftm')) {
    g('ftm').addEventListener('focus', () => g('ftm').showPicker?.());
    g('ftm').addEventListener('click', () => g('ftm').showPicker?.());
  }
  g('fitf').onsubmit = (e) => {
    e.preventDefault();
    const n = g('fnm').value.trim();
    const p = g('fph').value.trim();
    const d = g('fdt').value;
    const t = g('ftm').value;
    const c = g('fcy').value || 'Douala';
    const m = g('fmt').value;
    const ct = g('fct').value;
    const ed = g('fed').value || 'Not specified';
    const bg = g('fbg').value;
    const cm = g('fcm').value;
    const mc = g('fmc').value || '-';
    const mw = g('fmw').value || '-';
    const ms = g('fms').value || '-';
    const mi = g('fmi').value || '-';
    const note = g('fnt').value.trim() || 'None';
    te('fitting_submit', { city: c, meeting: m, consultation: ct, hasDate: !!d, hasTime: !!t });
    const msg = `${EM.calendar} FITTING / CONSULTATION REQUEST — MABIEF IMPERIAL SUITS\n\n${EM.person} Name: ${n}\n${EM.phone} Phone: ${p}\n${EM.location} City: ${c}\n${EM.calendar} Preferred Date: ${d}\n${EM.clock} Preferred Time: ${t}\n${EM.handshake} Meeting Type: ${m}\n${EM.target} Consultation Type: ${ct}\n${EM.alert} Event Date / Urgency: ${ed}\n${EM.money} Budget Range: ${bg}\n${EM.chat} Preferred Communication: ${cm}\n${EM.ruler} Measurements (cm): Chest ${mc}, Waist ${mw}, Shoulder ${ms}, Inseam ${mi}\n${EM.note} Notes: ${note}`;
    window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(msg)}`, '_blank');
    g('fitm').classList.remove('s');
    saveProfile();
  };

  let scrollTicking = false;
  const onScroll = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const nav = g('nav');
      if (nav) {
        nav.classList.toggle('sc', y > 80);
        const prods = g('prods');
        if (prods) {
          const rect = prods.getBoundingClientRect();
          const inCollection = rect.top <= 100 && rect.bottom > 120;
          nav.classList.toggle('in-collection', inCollection);
        } else {
          nav.classList.remove('in-collection');
        }
      }
      g('top').style.display = y > 360 ? 'block' : 'none';
      if (!PREFERS_REDUCED_MOTION) g('hero').style.backgroundPositionY = `${y * 0.35}px`;
      scrollTicking = false;
    });
  };
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  window.addEventListener('hashchange', () => { route(); syncAdminMenuDefault(); scaleAdminLayout(); });
  window.addEventListener('focus', () => checkSessionTimeout());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkSessionTimeout();
  });

  const cur = g('cur');
  if (!PREFERS_REDUCED_MOTION && HAS_FINE_POINTER && cur) {
    document.body.classList.add('custom-cursor');
    let cursorTicking = false;
    let mx = 0;
    let my = 0;
    document.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (cursorTicking) return;
      cursorTicking = true;
      requestAnimationFrame(() => {
        cur.style.left = `${mx}px`;
        cur.style.top = `${my}px`;
        cursorTicking = false;
      });
    });
  } else {
    if (cur) cur.style.display = 'none';
    document.body.classList.remove('custom-cursor');
    document.body.style.cursor = 'auto';
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && g('catIconPicker')?.classList.contains('s')) {
      closeCategoryIconPicker();
      return;
    }
    if (e.key.toLowerCase() === 'm') {
      SE = !SE;
      console.log(`Sound ${SE ? 'enabled' : 'disabled'}`);
    }
  });
}

function bindCriticalControls() {
  const setClick = (idValue, handler) => {
    const el = g(idValue);
    if (!el || typeof handler !== 'function') return;
    el.onclick = handler;
  };

  setClick('cb', () => { if (typeof td === 'function') td('cart', 1); });
  setClick('wb', () => { if (typeof td === 'function') td('wish', 1); });
  setClick('po', () => { if (typeof oo === 'function') oo(); });
  setClick('qc', () => { const qm = g('qm'); if (qm) qm.classList.remove('s'); });
  setClick('fit', () => { const fitm = g('fitm'); if (fitm) fitm.classList.add('s'); });
  setClick('fit2', () => { const fitm = g('fitm'); if (fitm) fitm.classList.add('s'); });
  setClick('fitc', () => { const fitm = g('fitm'); if (fitm) fitm.classList.remove('s'); });
  setClick('apl', (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    location.hash = '#login';
    if (typeof route === 'function') route();
  });
  setClick('ac', () => {
    location.hash = '#customer';
    if (typeof route === 'function') route();
  });
  setClick('slSave', () => { if (typeof saveStoreLocationFromForm === 'function') saveStoreLocationFromForm(); });
  setClick('slCancel', () => { if (typeof clearStoreLocationEditor === 'function') clearStoreLocationEditor(); });
  setClick('addcity', () => { if (typeof addCityFee === 'function') addCityFee(); });
  setClick('setSaveBtn', (e) => { if (typeof ssf === 'function') ssf(e); });
  setClick('al', () => {
    const un = g('aun')?.value?.trim() || '';
    const pw = g('api')?.value || '';
    const isSuper = un.toLowerCase() === String(SUPER_ADMIN_USER || '').toLowerCase() && h(pw) === SUPER_ADMIN_PASS_HASH;
    const admins = Array.isArray(S.set?.admins) ? S.set.admins : [];
    const ok = isSuper || admins.find((a) => a.name.toLowerCase() === un.toLowerCase() && a.passwordHash === h(pw));
    if (!ok) {
      if (g('ae')) g('ae').style.display = 'block';
      return;
    }
    localStorage.setItem(K.a, '1');
    localStorage.setItem('admin_login_time', Date.now().toString());
    if (g('ae')) g('ae').style.display = 'none';
    if (g('aun')) g('aun').value = '';
    if (g('api')) g('api').value = '';
    if (typeof route === 'function') route();
  });

  ['aun', 'api'].forEach((idValue) => {
    const el = g(idValue);
    if (!el || el.dataset.criticalBound) return;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        g('al')?.click();
      }
    });
    el.dataset.criticalBound = '1';
  });

  const toggleApi = g('toggleApi');
  if (toggleApi) {
    toggleApi.onclick = () => {
      const api = g('api');
      if (!api) return;
      const isPass = api.type === 'password';
      api.type = isPass ? 'text' : 'password';
      toggleApi.className = isPass ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
    };
  }

  const fitf = g('fitf');
  if (fitf && !fitf.dataset.criticalBound) {
    fitf.onsubmit = (e) => {
      e.preventDefault();
      const n = g('fnm')?.value?.trim() || '';
      const p = g('fph')?.value?.trim() || '';
      const d = g('fdt')?.value || '';
      const t = g('ftm')?.value || '';
      const c = g('fcy')?.value || 'Douala';
      const m = g('fmt')?.value || '';
      const ct = g('fct')?.value || '';
      const ed = g('fed')?.value || 'Not specified';
      const bg = g('fbg')?.value || '';
      const cm = g('fcm')?.value || '';
      const mc = g('fmc')?.value || '-';
      const mw = g('fmw')?.value || '-';
      const ms = g('fms')?.value || '-';
      const mi = g('fmi')?.value || '-';
      const note = g('fnt')?.value?.trim() || 'None';
      const msg = `${EM.calendar} FITTING / CONSULTATION REQUEST - MABIEF IMPERIAL SUITS\n\n${EM.person} Name: ${n}\n${EM.phone} Phone: ${p}\n${EM.location} City: ${c}\n${EM.calendar} Preferred Date: ${d}\n${EM.clock} Preferred Time: ${t}\n${EM.handshake} Meeting Type: ${m}\n${EM.target} Consultation Type: ${ct}\n${EM.alert} Event Date / Urgency: ${ed}\n${EM.money} Budget Range: ${bg}\n${EM.chat} Preferred Communication: ${cm}\n${EM.ruler} Measurements (cm): Chest ${mc}, Waist ${mw}, Shoulder ${ms}, Inseam ${mi}\n${EM.note} Notes: ${note}`;
      window.open(`https://wa.me/${S.set.whatsappNumber}?text=${encodeURIComponent(msg)}`, '_blank');
      g('fitm')?.classList.remove('s');
      if (typeof saveProfile === 'function') saveProfile();
    };
    fitf.dataset.criticalBound = '1';
  }
}

function loadA() {
  const v = localStorage.getItem('mabief_intro_seen') === '1';
  const x = g('loader');
  if (!x) return;
  if (v) {
    x.style.pointerEvents = 'none';
    x.style.display = 'none';
    return;
  }

  if (PREFERS_REDUCED_MOTION || !window.anime) {
    x.style.pointerEvents = 'none';
    x.style.display = 'none';
    localStorage.setItem('mabief_intro_seen', '1');
    return;
  }

  anime.timeline({ easing: 'easeOutExpo' })
    .add({ targets: '#loader h1', opacity: [0, 1], translateY: [30, 0], duration: 700 })
    .add({ targets: '#loader p', opacity: [0, 1], duration: 400 }, '-=350')
    .add({
      targets: '#loader',
      opacity: [1, 0],
      duration: 650,
      delay: 800,
      complete: () => {
        x.style.pointerEvents = 'none';
        x.style.display = 'none';
        localStorage.setItem('mabief_intro_seen', '1');
      }
    });
}

async function init() {
  try {
    if (window.isLocalFailoverMode && window.isLocalFailoverMode()) seed();
    read();
    ropt();
    await ra();
    renderCityOptions();
    loadProfile();
    title();
    parts();
    obs();
    ui();
    bindCriticalControls();
    mag();
    refreshFulfillmentUI();
    route();
    syncStoreSearchFromUrl();
    markRequiredLabels(document);
    addViewReceiptToStep2();
    scheduleSessionAutoLock();
    renderDbModeBanner();
    if (isAdminPanelVisible() && window.getDataMode && window.getDataMode() === 'local') {
      flash('Emergency Mode enabled: using LocalStorage until DB is reachable.', 'err');
    }
    window.addEventListener('db_mode_changed', () => {
      renderDbModeBanner();
      if (!isAdminPanelVisible()) return;
      if ((window.getDataMode && window.getDataMode() === 'local')) {
        flash('Emergency Mode enabled: using LocalStorage until DB is reachable.', 'err');
      } else {
        flash('Database connection restored. Cloud sync mode active.', 'ok');
      }
    });
    syncAdminMenuDefault();
    scaleAdminLayout();
    if (window.ResizeObserver && g('amain')) {
      const ro = new ResizeObserver(() => scaleAdminLayout());
      ro.observe(g('amain'));
    }
    if (!PREFERS_REDUCED_MOTION && window.anime) {
      anime({ targets: '.rv', opacity: [0, 1], translateY: [18, 0], delay: anime.stagger(120), duration: 700, easing: 'easeOutCubic' });
    } else {
      document.querySelectorAll('.rv').forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; });
    }
    observeCatsSticky();
  } catch (err) {
    console.error('init_failed', err);
    try {
      read();
      rs();
      renderCityOptions();
      loadProfile();
      title();
      parts();
      obs();
      ui();
      bindCriticalControls();
      mag();
      route();
      const store = g('store');
      const admin = g('admin');
      if (store) store.style.display = 'block';
      if (admin) admin.style.display = 'none';
    } catch {}
  } finally {
    try { bindCriticalControls(); } catch {}
    try { loadA(); } catch {}
    try { route(); } catch {}
    try {
      const store = g('store');
      const admin = g('admin');
      if ((location.hash || '#customer').toLowerCase() !== '#admin' && (location.hash || '#customer').toLowerCase() !== '#login') {
        if (store) store.style.display = 'block';
        if (admin) admin.style.display = 'none';
      }
    } catch {}
    const x = g('loader');
    if (x) {
      x.style.pointerEvents = 'none';
      x.style.display = 'none';
    }
  }
}

init();
