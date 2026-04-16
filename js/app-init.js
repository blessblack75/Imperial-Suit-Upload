function rs() {
  renderCategories();
  renderProducts();
  renderFeatured();
  renderTestimonials();
  renderCart();
  renderWishlist();
}

function ra() {
  read();
  rs();
  rad();
  save();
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

function route() {
  const hash = (location.hash || '#customer').toLowerCase();
  const hasSession = localStorage.getItem(K.a) === '1';
  if (hash === '#admin' || hash === '#login') {
    if (hasSession) {
      g('store').style.display = 'none';
      g('admin').style.display = 'block';
      g('alog').classList.remove('s');
    } else {
      g('alog').classList.add('s');
    }
  } else {
    g('store').style.display = 'block';
    g('admin').style.display = 'none';
    g('alog').classList.remove('s');
  }
}

function checkSessionTimeout() {
  const loginTime = localStorage.getItem('admin_login_time');
  if (!loginTime) return;
  const elapsed = Date.now() - parseInt(loginTime);
  const timeout = SESSION_TIMEOUT || (2 * 60 * 60 * 1000);
  if (elapsed > timeout) {
    localStorage.setItem(K.a, '0');
    localStorage.removeItem('admin_login_time');
    flash('Session expired. Please login again.', 'warn');
    location.hash = '#login';
    route();
  }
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
  anime({ targets: '.ht .ch', opacity: [0, 1], translateY: [18, 0], delay: anime.stagger(45), duration: 600, easing: 'easeOutCubic' });
}

function parts() {
  const w = g('parts');
  w.innerHTML = '';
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
    fcy.innerHTML = cities.map((c) => `<option>${c}</option>`).join('');
    if (cities.includes(current)) fcy.value = current;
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
  const wrap = g('amainWrap');
  const main = g('amain');
  const admin = g('admin');
  if (!wrap || !main || !admin) return;

  const onAdmin = admin.style.display === 'block';
  const isMobile = window.innerWidth <= 1024;
  if (!onAdmin || !isMobile) {
    wrap.classList.remove('shrink');
    wrap.style.height = '';
    main.style.width = '';
    main.style.transform = '';
    main.style.left = '';
    main.style.top = '';
    main.style.position = '';
    return;
  }

  const baseWidth = 1320;
  const leftPad = 8;
  const rightPad = 8;
  const available = Math.max(280, (window.innerWidth - leftPad - rightPad));
  const scale = Math.min(1, Math.max(0.45, available / baseWidth));
  wrap.classList.add('shrink');
  main.style.width = `${baseWidth}px`;
  main.style.transform = `scale(${scale})`;
  main.style.position = 'absolute';
  main.style.left = `${leftPad}px`;
  main.style.top = '74px';
  requestAnimationFrame(() => {
    wrap.style.height = `${Math.ceil(main.scrollHeight * scale) + 88}px`;
  });
}

function ui() {
  document.querySelectorAll('[data-sc]').forEach((x) => {
    x.onclick = () => {
      const t = document.querySelector(x.dataset.sc);
      if (t) t.scrollIntoView({ behavior: 'smooth' });
    };
  });

  g('cb').onclick = () => td('cart', 1);
  g('wb').onclick = () => td('wish', 1);
  g('po').onclick = oo;
  g('sr').onclick = () => g('ps').focus();
  g('ps').oninput = renderProducts;

  g('qc').onclick = () => g('qm').classList.remove('s');
  g('qm1').onclick = () => { S.qq = Math.max(1, S.qq - 1); g('qq').textContent = S.qq; };
  g('qp1').onclick = () => { S.qq++; g('qq').textContent = S.qq; };
  g('qac').onclick = tqc;
  g('qsw').onclick = tqw;
  g('qwa').onclick = qwa;
  g('cow').onclick = cwa;
  if (g('printOrderBtn')) g('printOrderBtn').onclick = previewLastOrderSummary;

  g('tp').onclick = () => { S.ti = (S.ti - 1 + Math.max(1, S.t.length)) % Math.max(1, S.t.length); updateTestimonialsSlide(); };
  g('tn').onclick = () => { S.ti = (S.ti + 1) % Math.max(1, S.t.length); updateTestimonialsSlide(); };

  setInterval(() => {
    if (S.t.length > 1) {
      S.ti = (S.ti + 1) % S.t.length;
      updateTestimonialsSlide();
    }
  }, 6000);

  setInterval(lv, 30000);

  g('pf').addEventListener('submit', sp);
  g('aps').oninput = rpt;
  g('acf').onchange = rpt;
  g('tf').addEventListener('submit', stf);
  g('sf').addEventListener('submit', ssf);
  if (g('addcity')) g('addcity').onclick = addCityFee;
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
    g('aun').value = '';
    g('api').value = '';
    location.hash = '#customer';
    route();
  };

  g('bs').onclick = () => location.hash = '#customer';
  g('al').onclick = () => {
    const un = g('aun').value.trim();
    const pw = g('api').value;
    const isSuper = un.toLowerCase() === SUPER_ADMIN_USER.toLowerCase() && h(pw) === SUPER_ADMIN_PASS_HASH;
    const ok = isSuper || S.set.admins.find((a) => a.name.toLowerCase() === un.toLowerCase() && a.passwordHash === h(pw));
    if (ok) {
      localStorage.setItem(K.a, '1');
      localStorage.setItem('admin_login_time', Date.now().toString());
      g('aun').value = '';
      g('api').value = '';
      g('ae').style.display = 'none';
      te('admin_login_success', { user: un });
      route();
      scaleAdminLayout();
      checkSessionTimeout();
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
    const c = g('fcy').value || 'Yaoundé';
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

  document.addEventListener('scroll', () => {
    const y = window.scrollY;
    g('nav').classList.toggle('sc', y > 80);
    g('top').style.display = y > 360 ? 'block' : 'none';
    g('hero').style.backgroundPositionY = `${y * 0.35}px`;
  });

  window.addEventListener('hashchange', () => { route(); syncAdminMenuDefault(); scaleAdminLayout(); });

  document.addEventListener('mousemove', (e) => {
    g('cur').style.left = `${e.clientX}px`;
    g('cur').style.top = `${e.clientY}px`;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm') {
      SE = !SE;
      console.log(`Sound ${SE ? 'enabled' : 'disabled'}`);
    }
  });
}

function loadA() {
  const v = localStorage.getItem('mabief_intro_seen') === '1';
  const x = g('loader');
  if (v) {
    x.style.display = 'none';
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
        x.style.display = 'none';
        localStorage.setItem('mabief_intro_seen', '1');
      }
    });
}

function init() {
  seed();
  read();
  ropt();
  ra();
  renderCityOptions();
  loadProfile();
  title();
  parts();
  obs();
  ui();
  mag();
  loadA();
  refreshFulfillmentUI();
  route();
  syncAdminMenuDefault();
  scaleAdminLayout();
  if (window.ResizeObserver && g('amain')) {
    const ro = new ResizeObserver(() => scaleAdminLayout());
    ro.observe(g('amain'));
  }
  anime({ targets: '.rv', opacity: [0, 1], translateY: [18, 0], delay: anime.stagger(120), duration: 700, easing: 'easeOutCubic' });
}

init();
