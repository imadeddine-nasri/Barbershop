import { cloneDefaultConfig, loadConfig } from './store.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderPublicReviews(reviews) {
  const grid = document.getElementById('reviewsPublicGrid');
  if (!grid) return;
  grid.innerHTML = (reviews || [])
    .map(
      (r) => `
      <article class="bg-paper border border-ink/10 p-[calc(22*var(--u))] max-md:p-[calc(16*var(--u))] space-y-[calc(8*var(--u))]">
        <div class="flex items-center justify-between gap-3">
          <span class="font-wide font-bold text-[calc(14*var(--u))] max-md:text-[calc(13*var(--u))] text-ink">${escapeHtml(r.client)}</span>
          <span class="font-mono text-[calc(13*var(--u))] text-brass">${'★'.repeat(Number(r.rating || 5))}</span>
        </div>
        <p class="text-[calc(15*var(--u))] max-md:text-[calc(14*var(--u))] text-body leading-relaxed">"${escapeHtml(r.comment)}"</p>
        ${
          r.reply
            ? `<div class="mt-[calc(8*var(--u))] pl-[calc(12*var(--u))] border-l-2 border-brass text-[calc(13*var(--u))] max-md:text-[calc(12*var(--u))] text-ink/75"><span class="font-mono uppercase text-[10px] text-brass mr-1.5">Reply:</span>${escapeHtml(r.reply)}</div>`
            : ''
        }
      </article>`
    )
    .join('');
}

export function populateBookingModal(cfg) {
  const bookService = document.getElementById('bookService');
  const bookBarber = document.getElementById('bookBarber');
  const bookTime = document.getElementById('bookTime');
  const bookDate = document.getElementById('bookDate');

  if (bookService && Array.isArray(cfg.services)) {
    bookService.innerHTML = cfg.services
      .filter((s) => s.active !== false)
      .map(
        (s) =>
          `<option value="${escapeHtml(s.title)}" data-price="${Number(s.price || 80)}">${escapeHtml(s.title)} — ${Number(s.price || 80)} DH (${Number(s.duration || 30)} min)</option>`
      )
      .join('');
  }

  if (bookBarber && cfg.crm?.barbers) {
    bookBarber.innerHTML = cfg.crm.barbers
      .map((b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`)
      .join('');
  }

  if (bookDate && !bookDate.value) {
    bookDate.value = new Date().toISOString().slice(0, 10);
  }

  if (bookTime) {
    const step = Number(cfg.crm?.workingHours?.slotMinutes || 30);
    const slots = [];
    for (let mins = 9 * 60; mins <= 20 * 60; mins += step) {
      const h = String(Math.floor(mins / 60)).padStart(2, '0');
      const m = String(mins % 60).padStart(2, '0');
      slots.push(`${h}:${m}`);
    }
    bookTime.innerHTML = slots.map((t) => `<option value="${t}">${t}</option>`).join('');
  }
}

export function applySavedConfig() {
  const saved = loadConfig();
  const cfg = saved || cloneDefaultConfig();

  if (saved) {
    // Theme CSS variables
    if (cfg.theme) {
      const root = document.documentElement.style;
      if (cfg.theme.ink) root.setProperty('--ink', cfg.theme.ink);
      if (cfg.theme.dark) root.setProperty('--dark', cfg.theme.dark);
      if (cfg.theme.mid) root.setProperty('--mid', cfg.theme.mid);
      if (cfg.theme.brass) root.setProperty('--brass', cfg.theme.brass);
      if (cfg.theme.brassHi) root.setProperty('--brass-hi', cfg.theme.brassHi);
      if (cfg.theme.bone) root.setProperty('--bone', cfg.theme.bone);
      if (cfg.theme.paper) root.setProperty('--paper', cfg.theme.paper);
    }

    // Brand & Hero
    if (cfg.brand) {
      const wordmarkText = document.querySelector('#wordmark .font-serif');
      const navBook = document.querySelector('#nav .js-open-booking span');
      const cueText = document.querySelector('#scrollCue span');
      const payoffLine = document.querySelector('#heroPayoff .payoff-line p');
      if (wordmarkText && cfg.brand.wordmark) wordmarkText.textContent = cfg.brand.wordmark;
      if (navBook && cfg.brand.navBookText) navBook.textContent = cfg.brand.navBookText;
      if (cueText && cfg.brand.cueText) cueText.textContent = cfg.brand.cueText;
      if (payoffLine && cfg.brand.payoffLine) payoffLine.innerHTML = escapeHtml(cfg.brand.payoffLine);
    }

    if (cfg.hero) {
      const poster = document.getElementById('heroPoster');
      const idleA = document.getElementById('idleVideoA');
      const idleB = document.getElementById('idleVideoB');
      if (poster && cfg.hero.posterUrl) poster.src = cfg.hero.posterUrl;
      if (idleA && cfg.hero.idleMp4Url) idleA.src = cfg.hero.idleMp4Url;
      if (idleB && cfg.hero.idleMp4Url) idleB.src = cfg.hero.idleMp4Url;
    }

    // Our Story
    if (cfg.story) {
      const storySection = document.getElementById('story');
      if (storySection) {
        const label = storySection.querySelector('p.font-serif');
        const headline = storySection.querySelector('h1');
        const body = storySection.querySelector('p.text-body');
        const cta = storySection.querySelector('.js-open-booking');
        const still = document.querySelector('#storyCard img');
        const vidA = document.getElementById('storyVideoA');
        const vidB = document.getElementById('storyVideoB');

        if (label && cfg.story.label) label.textContent = cfg.story.label;
        if (headline && Array.isArray(cfg.story.headlineLines)) {
          headline.innerHTML = cfg.story.headlineLines
            .map((l) => `<span class="block">${escapeHtml(l)}</span>`)
            .join('');
        }
        if (body && cfg.story.body) body.textContent = cfg.story.body;
        if (cta && cfg.story.ctaText) cta.textContent = cfg.story.ctaText;
        if (still && cfg.story.stillUrl) still.src = cfg.story.stillUrl;
        if (vidA && cfg.story.videoUrl) vidA.src = cfg.story.videoUrl;
        if (vidB && cfg.story.videoUrl) vidB.src = cfg.story.videoUrl;
      }
    }

    // Services
    if (Array.isArray(cfg.services)) {
      const grid = document.querySelector('#services .grid');
      if (grid) {
        grid.innerHTML = cfg.services
          .filter((srv) => srv.active !== false)
          .map((srv, idx) => {
            const mediaHtml =
              srv.type === 'sprite'
                ? `<div class="service-photo w-full aspect-[4/5]" style="--bg-x: ${escapeHtml(srv.bgX || '0%')}; --bg-y: ${escapeHtml(srv.bgY || '0%')};"></div>`
                : `<img src="${escapeHtml(srv.imgUrl)}" alt="${escapeHtml(srv.title)}" class="service-photo w-full h-full object-cover object-center" />`;
            return `
              <div class="service-slot" data-index="${idx}">
                <article class="service-card will-change-transform">
                  <div class="w-full aspect-[268/318] overflow-hidden bg-[#d8d3c9]">
                    ${mediaHtml}
                  </div>
                  <h2 class="font-wide font-black leading-[1.05] text-ink mt-[calc(24*var(--u))] text-[calc(22*var(--u))] max-lg:text-[calc(28*var(--u))] max-md:text-[calc(15*var(--u))]">
                    ${escapeHtml(srv.title)}
                  </h2>
                  <p class="leading-[1.4] text-caption mt-[calc(6*var(--u))] text-[calc(15*var(--u))] max-lg:text-[calc(18*var(--u))] max-md:text-[calc(13.5*var(--u))]">
                    ${escapeHtml(srv.caption)}
                  </p>
                  <button
                    type="button"
                    data-service="${escapeHtml(srv.title)}"
                    class="js-open-booking mt-[calc(14*var(--u))] font-wide inline-flex items-center justify-center font-bold leading-none tracking-[0.06em] text-[calc(11*var(--u))] max-md:text-[calc(10.5*var(--u))] py-[calc(11*var(--u))] px-[calc(18*var(--u))] bg-ink text-bone hover:bg-brass hover:text-ink transition-colors duration-300 cursor-pointer"
                  >
                    BOOK NOW
                  </button>
                </article>
              </div>
            `;
          })
          .join('');
      }
    }

    // Price Lists
    if (cfg.prices) {
      const headline = document.querySelector('#prices h2');
      if (headline && cfg.prices.headline) headline.textContent = cfg.prices.headline;

      if (Array.isArray(cfg.prices.calculators)) {
        const defaultTiers = [
          { brand: 'CLASSIC CUTS', sub: 'ESSENTIALS' },
          { brand: 'SIGNATURE', sub: 'MASTER BARBER' },
          { brand: 'VIP GROOMING', sub: 'FULL RITUAL' }
        ];
        const cols = document.querySelectorAll('#prices .calc-column');
        cfg.prices.calculators.forEach((calcCfg, i) => {
          const col = cols[i];
          if (!col) return;
          const receipt = col.querySelector('.receipt');
          if (!receipt) return;

          const tierBrand =
            !calcCfg.brand || calcCfg.brand === 'HARLOW & SONS'
              ? defaultTiers[i]?.brand || 'HARLOW & SONS'
              : calcCfg.brand;
          const tierSub =
            !calcCfg.sub || calcCfg.sub === 'BARBERSHOP'
              ? defaultTiers[i]?.sub || 'BARBERSHOP'
              : calcCfg.sub;

          const total = calcCfg.items.reduce((sum, it) => sum + Number(it.price || 0), 0);
          const linesHtml = calcCfg.items
            .map(
              (it) =>
                `<div class="receipt-line flex justify-between items-baseline gap-[calc(8*var(--u))] py-[calc(2*var(--u))]" data-price="${Number(it.price || 0)}"><span>${escapeHtml(it.name)}</span><span>$${Number(it.price || 0)}</span></div>`
            )
            .join('');

          receipt.innerHTML = `
            <div class="text-center font-medium text-[calc(15*var(--u))] tracking-[0.12em] leading-[1.2]">${escapeHtml(tierBrand)}</div>
            <div class="text-center text-[calc(11.5*var(--u))] tracking-[0.14em] mt-[calc(3*var(--u))]">${escapeHtml(tierSub)}</div>
            <div class="border-t border-dashed border-[rgba(20,24,33,0.35)] my-[calc(12*var(--u))]"></div>
            ${linesHtml}
            <div class="border-t border-dashed border-[rgba(20,24,33,0.35)] my-[calc(12*var(--u))]"></div>
            <div class="receipt-total flex justify-between items-baseline gap-[calc(8*var(--u))] py-[calc(2*var(--u))] font-medium" data-total="${total}"><span>TOTAL</span><span>$${total}</span></div>
          `;
        });
      }
    }
  }

  // Always render Barbers, Reviews, Hours, Contact Footer, and Booking Modal from active config
  const barbersGrid = document.getElementById('barbersPublicGrid');
  if (barbersGrid && cfg.crm?.barbers) {
    barbersGrid.innerHTML = cfg.crm.barbers
      .map(
        (b) => `
        <article class="bg-paper border border-ink/10 overflow-hidden shadow-[0_6px_20px_rgba(20,24,33,0.06)]">
          <div class="w-full aspect-[4/3] overflow-hidden bg-dark">
            <img src="${escapeHtml(b.photo)}" alt="${escapeHtml(b.name)}" class="w-full h-full object-cover object-center" />
          </div>
          <div class="p-[calc(20*var(--u))] max-md:p-[calc(16*var(--u))] space-y-[calc(6*var(--u))]">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-wide font-black text-[calc(18*var(--u))] max-md:text-[calc(16*var(--u))] text-ink">${escapeHtml(b.name)}</h3>
              <span class="font-mono text-[calc(12*var(--u))] text-brass">★ ${b.rating}</span>
            </div>
            <p class="text-[calc(14*var(--u))] max-md:text-[calc(13*var(--u))] text-body">${escapeHtml(b.specialty)}</p>
            <p class="font-mono text-[calc(11.5*var(--u))] text-ink/60 uppercase">${escapeHtml(b.experience)} · ${escapeHtml(b.hours)}</p>
          </div>
        </article>`
      )
      .join('');
  }

  renderPublicReviews(cfg.crm?.reviews);

  const hoursList = document.getElementById('hoursPublicList');
  if (hoursList && cfg.crm?.workingHours?.days) {
    hoursList.innerHTML = cfg.crm.workingHours.days
      .map(
        (d) => `
        <div class="flex justify-between gap-4 border-b border-white/10 pb-[calc(4*var(--u))]">
          <span>${escapeHtml(d.day)}</span>
          <span class="${d.active ? 'text-bone' : 'text-brass-hi/60'}">${d.active ? `${d.open} – ${d.close}` : 'Closed'}</span>
        </div>`
      )
      .join('');
  }

  if (cfg.crm?.contact) {
    const c = cfg.crm.contact;
    const brandWrap = document.getElementById('footerBrandWrap');
    const maps = document.getElementById('footerMapsLink');
    const callLink = document.getElementById('footerCallLink');
    const emailLink = document.getElementById('footerEmailLink');
    const socials = document.getElementById('socialPublicLinks');

    if (brandWrap) {
      brandWrap.innerHTML = c.logoUrl
        ? `<img src="${escapeHtml(c.logoUrl)}" alt="${escapeHtml(cfg.brand?.wordmark || 'Harlow & Sons')}" class="h-[calc(32*var(--u))] object-contain" />`
        : escapeHtml(cfg.brand?.wordmark || 'HARLOW & SONS');
    }
    if (maps && c.mapsUrl) maps.href = c.mapsUrl;
    if (callLink && c.phone) callLink.href = `tel:${c.phone.replace(/\s+/g, '')}`;
    if (emailLink && c.email) emailLink.href = `mailto:${c.email}`;

    const heroAddr = document.getElementById('heroCardAddress');
    const heroPhone = document.getElementById('heroCardPhone');
    if (heroAddr && c.address) heroAddr.textContent = c.address;
    if (heroPhone && c.phone) heroPhone.textContent = c.phone;

    const modalFb = document.getElementById('modalSocialFb');
    const modalIg = document.getElementById('modalSocialIg');
    const modalTt = document.getElementById('modalSocialTt');
    const modalMaps = document.getElementById('modalSocialMaps');
    if (modalFb && c.facebook) modalFb.href = c.facebook;
    if (modalIg && c.instagram) modalIg.href = c.instagram;
    if (modalTt && c.tiktok) modalTt.href = c.tiktok;
    if (modalMaps && c.mapsUrl) modalMaps.href = c.mapsUrl;

    if (socials) {
      const iconMap = {
        Facebook: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.5-1.5h1.7V5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V11H7.5v3h2.8v8h3.2z"/></svg>`,
        Instagram: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/></svg>`,
        TikTok: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.8a8.18 8.18 0 0 0 4.76 1.52V6.87a4.84 4.84 0 0 1-1-.18z"/></svg>`,
        Maps: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`
      };
      const links = [
        ['Facebook', c.facebook],
        ['Instagram', c.instagram],
        ['TikTok', c.tiktok],
        ['Maps', c.mapsUrl]
      ].filter(([, url]) => Boolean(url));
      socials.innerHTML = links
        .map(
          ([name, url]) =>
            `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" aria-label="${name}" class="w-9 h-9 rounded-full border border-brass-hi/50 bg-black/45 flex items-center justify-center text-brass-hi hover:bg-brass hover:text-ink transition">${iconMap[name]}</a>`
        )
        .join('');
    }
  }

  populateBookingModal(cfg);
  return saved;
}
