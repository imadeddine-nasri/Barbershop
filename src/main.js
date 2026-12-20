import { applySavedConfig, renderPublicReviews } from './applyConfig.js';
import { createSeamlessLooper } from './looper.js';
import { cloneDefaultConfig, loadConfig, saveConfig } from './store.js';
import { createWalkFilmRenderer } from './walkFilm.js';

const checkSecretAdminRoute = () => {
  if (
    window.location.hash === '#JNE4YNEadmin' ||
    window.location.search.includes('JNE4YNEadmin')
  ) {
    window.location.replace('JNE4YNEadmin.html');
  }
};
checkSecretAdminRoute();
window.addEventListener('hashchange', checkSecretAdminRoute);

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

const savedConfig = applySavedConfig();

const WALK_MP4_URL =
  savedConfig?.hero?.walkMp4Url ||
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_084447_3bbaa061-ffaa-47af-b573-8e48391b3571.mp4';

const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

const nav = document.getElementById('nav');
const burgerBtn = document.getElementById('burgerBtn');
const menuOverlay = document.getElementById('menuOverlay');
const wordmark = document.getElementById('wordmark');
const navDivider = document.getElementById('navDivider');
const navPill = document.getElementById('navPill');
const navBookPill = document.getElementById('navBookPill');

const heroStage = document.getElementById('heroStage');
const heroPoster = document.getElementById('heroPoster');
const heroCanvas = document.getElementById('heroCanvas');
const idleLayer = document.getElementById('idleLayer');
const idleVideoA = document.getElementById('idleVideoA');
const idleVideoB = document.getElementById('idleVideoB');
const heroGradient = document.getElementById('heroGradient');
const scrollCue = document.getElementById('scrollCue');
const heroPayoff = document.getElementById('heroPayoff');

const sheet = document.getElementById('sheet');
const storyCard = document.getElementById('storyCard');
const storyVideoA = document.getElementById('storyVideoA');
const storyVideoB = document.getElementById('storyVideoB');

const serviceSlots = Array.from(document.querySelectorAll('.service-slot')).map((slot, i) => ({
  slot,
  index: i,
  card: slot.querySelector('.service-card'),
  photo: slot.querySelector('.service-photo')
}));

const pricesTrack = document.getElementById('prices');
const calcColumns = Array.from(document.querySelectorAll('.calc-column')).map((col) => {
  const receiptWrap = col.querySelector('.receipt-wrap');
  const lcd = col.querySelector('.calc-lcd');
  const lines = Array.from(col.querySelectorAll('.receipt-line')).map((el) => ({
    el,
    price: Number(el.dataset.price || 0),
    threshold: 0
  }));
  const totalEl = col.querySelector('.receipt-total');
  return {
    col,
    offset: Number(col.dataset.offset || 0),
    receiptWrap,
    lcd,
    lines,
    totalEl,
    totalValue: Number(totalEl?.dataset.total || 0),
    totalThreshold: 0.92,
    lastShown: ''
  };
});

const state = {
  vw: window.innerWidth,
  vh: window.innerHeight,
  isMobile: window.innerWidth <= 767,
  u: 1,
  WALK: 0,
  HOLD: 0,
  PRINT: 0,
  sheetTop: 0,
  servicesTop: 0,
  pricesTop: 0,
  scrollY: 0,
  menuOpen: false,
  atChair: false,
  inWalk: true
};

function measureLayout() {
  state.vw = window.innerWidth;
  state.vh = heroStage.clientHeight || window.innerHeight;
  state.isMobile = state.vw <= 767;
  state.u = state.isMobile
    ? state.vw / 420
    : state.vw <= 1023
      ? state.vw / 1000
      : state.vw / 1440;

  state.WALK = 1.2 * state.vh;
  state.HOLD = 0.35 * state.vh;
  state.PRINT = 0.75 * state.vh;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(1, Math.round(heroStage.clientWidth * dpr));
  const ch = Math.max(1, Math.round(heroStage.clientHeight * dpr));
  if (heroCanvas.width !== cw || heroCanvas.height !== ch) {
    heroCanvas.width = cw;
    heroCanvas.height = ch;
  }

  const currentY = window.scrollY || window.pageYOffset || 0;
  state.sheetTop = sheet.getBoundingClientRect().top + currentY;
  state.servicesTop = document.getElementById('services').getBoundingClientRect().top + currentY;
  state.pricesTop = pricesTrack.getBoundingClientRect().top + currentY;

  for (const calc of calcColumns) {
    const wrapH = calc.receiptWrap.offsetHeight || 1;
    for (const line of calc.lines) {
      line.threshold = clamp((line.el.offsetTop + line.el.offsetHeight * 0.6) / wrapH, 0.05, 0.95);
    }
    if (calc.totalEl) {
      calc.totalThreshold = clamp(
        (calc.totalEl.offsetTop + calc.totalEl.offsetHeight * 0.6) / wrapH,
        0.1,
        0.98
      );
    }
  }
}

const idleLooper = createSeamlessLooper(idleVideoA, idleVideoB, 4.0, 0.2);
const storyLooper = createSeamlessLooper(storyVideoA, storyVideoB, 4.0, 0.2);
const walkFilm = createWalkFilmRenderer(heroCanvas, WALK_MP4_URL, 36);

// Lenis Smooth Scrolling
const lenis = new Lenis({
  lerp: 0.1,
  wheelMultiplier: 1
});

const scrollToTarget = (y) => {
  lenis.scrollTo(Math.max(0, y), {
    duration: 2.2,
    easing: easeOutQuart
  });
};

const closeMenu = () => {};

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.menuOpen) closeMenu();
    closeBookingModal();
  }
});

// ============================================================================
// Public Booking Modal & Review Form (Synced with Admin Panel)
// ============================================================================
const bookingModal = document.getElementById('bookingModal');
const publicBookingForm = document.getElementById('publicBookingForm');
const bookNotice = document.getElementById('bookNotice');

function openBookingModal(serviceTitle = '') {
  if (!bookingModal) return;
  closeMenu();
  if (serviceTitle) {
    const sel = document.getElementById('bookService');
    if (sel) {
      const match = Array.from(sel.options).find(
        (opt) => opt.value.toUpperCase() === serviceTitle.toUpperCase()
      );
      if (match) sel.value = match.value;
    }
  }
  bookingModal.classList.remove('hidden');
  bookingModal.classList.add('flex');
  bookingModal.setAttribute('aria-hidden', 'false');
  bookNotice.classList.add('hidden');
  lenis.stop();
}

function closeBookingModal() {
  if (!bookingModal || bookingModal.classList.contains('hidden')) return;
  bookingModal.classList.add('hidden');
  bookingModal.classList.remove('flex');
  bookingModal.setAttribute('aria-hidden', 'true');
  lenis.start();
}

document.addEventListener('click', (e) => {
  const trigger = e.target.closest('.js-open-booking');
  if (!trigger) return;
  e.preventDefault();
  openBookingModal(trigger.dataset.service || '');
});

document.getElementById('closeBookingBtn')?.addEventListener('click', closeBookingModal);
bookingModal?.addEventListener('click', (e) => {
  if (e.target === bookingModal) closeBookingModal();
});

publicBookingForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const cfg = loadConfig() || cloneDefaultConfig();
  const name = document.getElementById('bookName').value.trim();
  const phone = document.getElementById('bookPhone').value.trim();
  const email = document.getElementById('bookEmail').value.trim();
  const serviceSel = document.getElementById('bookService');
  const service = serviceSel.value;
  const price = Number(serviceSel.selectedOptions[0]?.dataset.price || 80);
  const barberName = document.getElementById('bookBarber').value;
  const date = document.getElementById('bookDate').value;
  const time = document.getElementById('bookTime').value;

  cfg.crm.appointments.unshift({
    id: 'a' + Date.now(),
    clientName: name,
    barberName,
    service,
    date,
    time,
    price,
    status: 'Pending',
    paid: false,
    method: 'Cash'
  });

  const existingClient = cfg.crm.clients.find(
    (c) => c.name.toLowerCase() === name.toLowerCase() || (phone && c.phone === phone)
  );
  if (existingClient) {
    existingClient.visits = Number(existingClient.visits || 0) + 1;
    existingClient.lastVisit = date;
  } else {
    cfg.crm.clients.unshift({
      id: 'c' + Date.now(),
      name,
      phone,
      email,
      visits: 1,
      lastVisit: date
    });
  }

  saveConfig(cfg);
  bookNotice.textContent = `Confirmed! ${service} with ${barberName} on ${date} at ${time}.`;
  bookNotice.classList.remove('hidden');
  publicBookingForm.reset();
});

const publicReviewForm = document.getElementById('publicReviewForm');
publicReviewForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const cfg = loadConfig() || cloneDefaultConfig();
  const client = document.getElementById('revName').value.trim();
  const rating = Number(document.getElementById('revRating').value || 5);
  const comment = document.getElementById('revComment').value.trim();

  cfg.crm.reviews.unshift({
    id: 'r' + Date.now(),
    client,
    rating,
    date: new Date().toISOString().slice(0, 10),
    comment,
    reply: ''
  });

  saveConfig(cfg);
  renderPublicReviews(cfg.crm.reviews);
  publicReviewForm.reset();
  const revSuccess = document.getElementById('revSuccess');
  revSuccess.classList.remove('hidden');
  setTimeout(() => revSuccess.classList.add('hidden'), 3000);
});

document.querySelectorAll('.js-scroll-prices').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    closeMenu();
    scrollToTarget(state.isMobile ? state.pricesTop : state.pricesTop + state.PRINT);
  });
});

document.querySelectorAll('.js-scroll-story').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    closeMenu();
    scrollToTarget(state.sheetTop);
  });
});

document.querySelectorAll('.js-scroll-top').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    closeMenu();
    scrollToTarget(0);
  });
});

document.querySelectorAll('.js-menu-link').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const { target } = el.dataset;
    closeMenu();
    if (target === 'story') scrollToTarget(state.sheetTop);
    else if (target === 'services') scrollToTarget(state.servicesTop);
    else if (target === 'prices') {
      scrollToTarget(state.isMobile ? state.pricesTop : state.pricesTop + state.PRINT);
    }
  });
});

// Intersection Observers
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.2 }
);

document.querySelectorAll('.js-reveal').forEach((el) => revealObserver.observe(el));

const storyObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) storyLooper.start();
      else storyLooper.pause();
    }
  },
  { threshold: 0.05 }
);
storyObserver.observe(storyCard);

function updateScrollDrivenUI() {
  const scrollY = window.scrollY || window.pageYOffset || 0;
  state.scrollY = scrollY;

  const { vh, WALK, HOLD, PRINT, u, isMobile, pricesTop } = state;
  const p = clamp(scrollY / (WALK || 1), 0, 1);

  const navInnerOpacity = clamp((p - 0.14) / 0.1, 0, 1);
  wordmark.style.opacity = navInnerOpacity.toFixed(3);
  if (navDivider) navDivider.style.opacity = navInnerOpacity.toFixed(3);
  if (navPill) {
    navPill.style.opacity = navInnerOpacity.toFixed(3);
    navPill.style.pointerEvents = navInnerOpacity > 0.1 ? 'auto' : 'none';
  }
  if (navBookPill) {
    navBookPill.style.opacity = navInnerOpacity.toFixed(3);
    navBookPill.style.pointerEvents = navInnerOpacity > 0.1 ? 'auto' : 'none';
  }

  const cueOpacity = clamp(1 - p / 0.06, 0, 1);
  scrollCue.style.opacity = cueOpacity.toFixed(3);
  scrollCue.style.visibility = cueOpacity <= 0.001 ? 'hidden' : 'visible';

  nav.classList.toggle('is-light', sheet.getBoundingClientRect().top <= 40);

  // Scroll-driven zoom animation into the shop before the chair video takes over
  const posterScale = 1 + 0.35 * easeOutCubic(p);
  heroPoster.style.transform = `scale(${posterScale.toFixed(4)})`;

  const canvasScale = 1 + 0.12 * Math.sin(p * Math.PI);
  heroCanvas.style.transform = `scale(${canvasScale.toFixed(4)})`;

  walkFilm.render(p, isMobile);

  const atChair = p >= 0.995 && scrollY < WALK + HOLD + vh;
  if (atChair !== state.atChair) {
    state.atChair = atChair;
    idleLayer.classList.toggle('is-visible', atChair);
    heroGradient.classList.toggle('is-visible', atChair);
    heroPayoff.classList.toggle('is-visible', atChair);
    heroPayoff.setAttribute('aria-hidden', atChair ? 'false' : 'true');

    if (atChair) {
      idleLooper.start();
    } else if (p < 0.995) {
      idleLooper.reset();
    } else {
      idleLooper.pause();
    }
  } else if (!atChair && p < 0.995 && state.inWalk === false) {
    idleLooper.reset();
  }
  state.inWalk = p < 0.995;

  for (const item of serviceSlots) {
    const rect = item.slot.getBoundingClientRect();
    const cardTop = rect.top;
    const cardHeight = rect.height;

    const cols = state.vw <= 1023 ? 2 : 4;
    const stagger = (item.index % cols) * (isMobile ? 0.08 : 0.07);
    const rawQ = clamp((vh - cardTop) / (0.6 * vh) - stagger, 0, 1);
    const translateY = (1 - easeOutCubic(rawQ)) * 160 * u;
    item.card.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;

    const k = clamp((vh - cardTop) / (vh + cardHeight || 1), 0, 1);
    const parallax = (0.5 - k) * 0.1 * cardHeight;
    item.photo.style.setProperty('--parallax', `${parallax.toFixed(2)}px`);
  }

  for (const calc of calcColumns) {
    const print = isMobile
      ? clamp((0.92 * vh - calc.col.getBoundingClientRect().top) / (0.55 * vh), 0, 1)
      : clamp(((scrollY - pricesTop) / (PRINT || 1) - calc.offset) / 0.88, 0, 1);

    calc.receiptWrap.style.setProperty('--print', print.toFixed(4));

    let displayAmount = 0;
    if (print >= calc.totalThreshold || print >= 0.99) {
      displayAmount = calc.totalValue;
    } else {
      for (const line of calc.lines) {
        if (print >= line.threshold) displayAmount += line.price;
      }
    }

    const formatted = `$${displayAmount.toFixed(2)}`;
    if (calc.lastShown !== formatted) {
      calc.lastShown = formatted;
      calc.lcd.textContent = formatted;
    }
  }
}

function raf(time) {
  lenis.raf(time);
  updateScrollDrivenUI();
  requestAnimationFrame(raf);
}

let lastResizeW = window.innerWidth;
let lastResizeH = window.innerHeight;
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w !== lastResizeW || Math.abs(h - lastResizeH) > 120) {
    lastResizeW = w;
    lastResizeH = h;
    measureLayout();
  }
});

if (document.fonts?.ready) {
  document.fonts.ready.then(measureLayout);
}

measureLayout();
walkFilm.load(() => clamp(state.scrollY / (state.WALK || 1), 0, 1));
requestAnimationFrame(raf);
