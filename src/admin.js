import { cloneDefaultConfig, loadConfig, resetConfig, saveConfig } from './store.js';

let config = loadConfig() || cloneDefaultConfig();
const AUTH_KEY = 'harlow_admin_authed';

const toast = document.getElementById('toast');
const saveStatus = document.getElementById('saveStatus');
let toastTimer = 0;

const esc = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('opacity-0', 'translate-y-2', 'pointer-events-none');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none');
  }, 2400);
}

function logAction(action) {
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  config.crm.security.logs.unshift({
    time: now,
    actor: config.crm.security.adminEmail || 'Admin',
    action
  });
  if (config.crm.security.logs.length > 50) {
    config.crm.security.logs.length = 50;
  }
}

function markUnsaved() {
  saveStatus.textContent = 'Unsaved changes';
  saveStatus.classList.add('text-brass-hi');
}

function persist(msg = 'Changes saved & synced!') {
  saveConfig(config);
  saveStatus.textContent = 'Synced';
  saveStatus.classList.remove('text-brass-hi');
  showToast(msg);
}

// ============================================================================
// Authentication (Login / Logout)
// ============================================================================
const loginGate = document.getElementById('loginGate');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');

if (sessionStorage.getItem(AUTH_KEY) === '1') {
  loginGate.classList.add('hidden');
}

loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPassword').value;
  if (email === config.crm.security.adminEmail && pass === config.crm.security.adminPass) {
    sessionStorage.setItem(AUTH_KEY, '1');
    loginGate.classList.add('hidden');
    loginError.classList.add('hidden');
    logAction('Signed in to CRM');
    saveConfig(config);
    renderSecurity();
  } else {
    loginError.classList.remove('hidden');
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  logAction('Signed out');
  saveConfig(config);
  sessionStorage.removeItem(AUTH_KEY);
  loginGate.classList.remove('hidden');
});

// ============================================================================
// Sidebar Navigation
// ============================================================================
const sidebar = document.getElementById('sidebar');
document.getElementById('mobileMenuBtn').addEventListener('click', () => {
  sidebar.classList.toggle('-translate-x-full');
});

const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    tabBtns.forEach((b) => {
      const active = b === btn;
      b.className = active
        ? 'tab-btn active flex items-center gap-3 text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition bg-gradient-to-r from-brass-hi to-brass text-ink'
        : 'tab-btn flex items-center gap-3 text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition text-bone/75 hover:bg-card hover:text-bone';
    });
    tabPanels.forEach((p) => p.classList.toggle('hidden', p.id !== `tab-${target}`));
    sidebar.classList.add('-translate-x-full');
    if (target === 'dashboard') renderDashboard();
  });
});

// ============================================================================
// 1. Dashboard
// ============================================================================
function renderDashboard() {
  const appts = config.crm.appointments;
  const totalRev = appts.filter((a) => a.paid).reduce((s, a) => s + Number(a.price || 0), 0) + 24650;
  const todayStr = '2026-12-20';
  const todayAppts = appts.filter((a) => a.date === todayStr);

  const kpis = [
    { label: 'Total Revenue', value: `${totalRev.toLocaleString()} DH`, sub: '+15.6% vs last month' },
    { label: 'Total Bookings', value: appts.length, sub: `${appts.filter((a) => a.status === 'Pending').length} pending` },
    { label: 'Total Clients', value: config.crm.clients.length, sub: 'Active directory' },
    { label: 'Total Barbers', value: config.crm.barbers.length, sub: 'On roster' },
    { label: "Today's Appointments", value: todayAppts.length, sub: todayStr }
  ];

  document.getElementById('kpiGrid').innerHTML = kpis
    .map(
      (k) => `
      <div class="bg-card border border-stroke rounded-xl p-5 space-y-2">
        <p class="font-mono text-[11px] uppercase tracking-wider text-bone/55">${k.label}</p>
        <p class="font-wide font-black text-2xl text-brass-hi">${k.value}</p>
        <p class="text-xs text-bone/45">${k.sub}</p>
      </div>`
    )
    .join('');

  // Monthly Revenue Chart
  const revData = config.crm.monthlyRevenue;
  const maxRev = Math.max(...revData.map((d) => d.amount), 1);
  document.getElementById('revenueChart').innerHTML = revData
    .map((d) => {
      const pct = Math.max(12, Math.round((d.amount / maxRev) * 100));
      return `
        <div class="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
          <span class="font-mono text-[10px] text-bone/60 group-hover:text-brass-hi transition">${(d.amount / 1000).toFixed(1)}k</span>
          <div class="w-full max-w-[44px] rounded-t-md bg-gradient-to-t from-brass/70 to-brass-hi transition-all duration-300 group-hover:brightness-110" style="height:${pct}%"></div>
          <span class="font-mono text-[11px] text-bone/55">${d.month}</span>
        </div>`;
    })
    .join('');

  // Top Barbers
  document.getElementById('topBarbersList').innerHTML = config.crm.barbers
    .map((b) => {
      const count = appts.filter((a) => a.barberName === b.name).length;
      return `
        <div class="flex items-center gap-3 p-2.5 rounded-lg bg-obsidian border border-stroke/70">
          <img src="${esc(b.photo)}" alt="${esc(b.name)}" class="w-10 h-10 rounded-full object-cover border border-brass-hi/40" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-bone truncate">${esc(b.name)}</p>
            <p class="text-[11px] text-bone/50 truncate">${esc(b.specialty)}</p>
          </div>
          <div class="text-right">
            <p class="font-mono text-xs text-brass-hi">★ ${b.rating}</p>
            <p class="font-mono text-[10px] text-bone/45">${count} bookings</p>
          </div>
        </div>`;
    })
    .join('');

  const rowHtml = (a) => `
    <div class="flex items-center justify-between gap-3 p-3 rounded-lg bg-obsidian border border-stroke/70">
      <div class="min-w-0">
        <p class="text-sm font-medium text-bone truncate">${esc(a.clientName)} <span class="text-bone/45 font-normal">· ${esc(a.service)}</span></p>
        <p class="font-mono text-[11px] text-bone/50">${esc(a.barberName)} · ${a.date} ${a.time}</p>
      </div>
      <span class="px-2.5 py-1 rounded text-[10px] font-mono uppercase ${statusBadge(a.status)}">${a.status}</span>
    </div>`;

  document.getElementById('todayAppointmentsList').innerHTML = todayAppts.length
    ? todayAppts.map(rowHtml).join('')
    : '<p class="text-xs text-bone/45">No appointments scheduled for today.</p>';

  document.getElementById('latestBookingsList').innerHTML = appts.slice(0, 4).map(rowHtml).join('');
}

function statusBadge(status) {
  switch (status) {
    case 'Confirmed': return 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
    case 'Completed': return 'bg-brass/20 text-brass-hi border border-brass-hi/30';
    case 'Cancelled': return 'bg-red-500/15 text-red-300 border border-red-500/30';
    default: return 'bg-amber-500/15 text-amber-300 border border-amber-500/30';
  }
}

// ============================================================================
// 2. Appointments
// ============================================================================
let calendarMode = false;
const apptForm = document.getElementById('apptForm');
const apptTableWrap = document.getElementById('appointmentsTableWrap');
const apptCalendar = document.getElementById('appointmentsCalendar');

function populateBarberSelect() {
  document.getElementById('apptBarber').innerHTML = config.crm.barbers
    .map((b) => `<option value="${esc(b.name)}">${esc(b.name)}</option>`)
    .join('');
}

function renderAppointments() {
  populateBarberSelect();
  const filter = document.getElementById('apptFilterStatus').value;
  const list = config.crm.appointments.filter((a) => filter === 'All' || a.status === filter);

  document.getElementById('appointmentsBody').innerHTML = list
    .map(
      (a) => `
      <tr class="hover:bg-obsidian/50">
        <td class="p-4 font-medium text-bone">${esc(a.clientName)}</td>
        <td class="p-4 text-bone/75">${esc(a.barberName)}</td>
        <td class="p-4 text-bone/75">${esc(a.service)}</td>
        <td class="p-4 font-mono text-xs text-bone/70">${a.date} · ${a.time}</td>
        <td class="p-4 font-mono text-brass-hi">${a.price} DH</td>
        <td class="p-4"><span class="px-2 py-1 rounded text-[10px] font-mono uppercase ${statusBadge(a.status)}">${a.status}</span></td>
        <td class="p-4 text-right space-x-1 whitespace-nowrap">
          <button data-appt-act="confirm" data-id="${a.id}" class="px-2 py-1 text-[11px] rounded bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25">Accept</button>
          <button data-appt-act="complete" data-id="${a.id}" class="px-2 py-1 text-[11px] rounded bg-brass/20 text-brass-hi hover:bg-brass/30">Done</button>
          <button data-appt-act="cancel" data-id="${a.id}" class="px-2 py-1 text-[11px] rounded bg-red-500/15 text-red-300 hover:bg-red-500/25">Reject</button>
          <button data-appt-act="edit" data-id="${a.id}" class="px-2 py-1 text-[11px] rounded border border-stroke hover:border-brass-hi">Edit</button>
        </td>
      </tr>`
    )
    .join('');

  // Calendar grouping by date
  const byDate = {};
  list.forEach((a) => {
    (byDate[a.date] ||= []).push(a);
  });
  apptCalendar.innerHTML = Object.entries(byDate)
    .sort(([d1], [d2]) => d1.localeCompare(d2))
    .map(
      ([date, items]) => `
      <div class="bg-card border border-stroke rounded-xl p-4 space-y-3">
        <h3 class="font-mono text-xs uppercase tracking-wider text-brass-hi border-b border-stroke pb-2">${date}</h3>
        ${items
          .map(
            (it) => `
          <div class="p-2.5 rounded bg-obsidian border border-stroke/70 space-y-1">
            <div class="flex justify-between text-xs font-medium">
              <span>${it.time} · ${esc(it.clientName)}</span>
              <span class="text-brass-hi">${it.price} DH</span>
            </div>
            <p class="text-[11px] text-bone/55">${esc(it.service)} with ${esc(it.barberName)}</p>
          </div>`
          )
          .join('')}
      </div>`
    )
    .join('');
}

document.getElementById('apptFilterStatus').addEventListener('change', renderAppointments);
document.getElementById('toggleCalendarBtn').addEventListener('click', (e) => {
  calendarMode = !calendarMode;
  apptTableWrap.classList.toggle('hidden', calendarMode);
  apptCalendar.classList.toggle('hidden', !calendarMode);
  e.target.textContent = calendarMode ? 'List View' : 'Calendar View';
});

document.getElementById('newApptBtn').addEventListener('click', () => {
  document.getElementById('apptEditId').value = '';
  apptForm.reset();
  document.getElementById('apptDate').value = '2026-12-20';
  document.getElementById('apptTime').value = '14:00';
  apptForm.classList.remove('hidden');
});
document.getElementById('cancelApptFormBtn').addEventListener('click', () => apptForm.classList.add('hidden'));

apptForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('apptEditId').value;
  const payload = {
    clientName: document.getElementById('apptClient').value.trim(),
    barberName: document.getElementById('apptBarber').value,
    service: document.getElementById('apptService').value.trim(),
    date: document.getElementById('apptDate').value,
    time: document.getElementById('apptTime').value
  };

  if (id) {
    const existing = config.crm.appointments.find((a) => a.id === id);
    if (existing) Object.assign(existing, payload);
    logAction(`Updated appointment for ${payload.clientName}`);
  } else {
    config.crm.appointments.unshift({
      id: 'a' + Date.now(),
      ...payload,
      price: 80,
      status: 'Confirmed',
      paid: false,
      method: 'Cash'
    });
    logAction(`Added booking for ${payload.clientName}`);
  }
  apptForm.classList.add('hidden');
  markUnsaved();
  renderAppointments();
  renderPayments();
});

document.getElementById('appointmentsBody').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-appt-act]');
  if (!btn) return;
  const appt = config.crm.appointments.find((a) => a.id === btn.dataset.id);
  if (!appt) return;
  const act = btn.dataset.apptAct;
  if (act === 'confirm') appt.status = 'Confirmed';
  else if (act === 'complete') appt.status = 'Completed';
  else if (act === 'cancel') appt.status = 'Cancelled';
  else if (act === 'edit') {
    document.getElementById('apptEditId').value = appt.id;
    document.getElementById('apptClient').value = appt.clientName;
    document.getElementById('apptBarber').value = appt.barberName;
    document.getElementById('apptService').value = appt.service;
    document.getElementById('apptDate').value = appt.date;
    document.getElementById('apptTime').value = appt.time;
    apptForm.classList.remove('hidden');
    return;
  }
  logAction(`Marked ${appt.clientName} as ${appt.status}`);
  markUnsaved();
  renderAppointments();
});

// ============================================================================
// 3. Clients
// ============================================================================
function renderClients() {
  const q = document.getElementById('clientSearch').value.trim().toLowerCase();
  const list = config.crm.clients.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.email.toLowerCase().includes(q)
  );
  document.getElementById('clientsBody').innerHTML = list
    .map(
      (c) => `
      <tr class="hover:bg-obsidian/50">
        <td class="p-4 font-medium text-bone">${esc(c.name)}</td>
        <td class="p-4 font-mono text-xs text-bone/75">${esc(c.phone)}</td>
        <td class="p-4 text-xs text-bone/70">${esc(c.email)}</td>
        <td class="p-4 font-mono text-brass-hi">${c.visits}</td>
        <td class="p-4 font-mono text-xs text-bone/60">${esc(c.lastVisit)}</td>
        <td class="p-4 text-right">
          <button data-del-client="${c.id}" class="px-2.5 py-1 text-xs rounded border border-red-500/30 text-red-300 hover:bg-red-500/15">Delete</button>
        </td>
      </tr>`
    )
    .join('');
}

document.getElementById('clientSearch').addEventListener('input', renderClients);
document.getElementById('addClientBtn').addEventListener('click', () => {
  const name = window.prompt('Client full name:');
  if (!name) return;
  const phone = window.prompt('Phone number:', '+212 6 00 00 00 00') || '';
  const email = window.prompt('Email:', 'client@example.com') || '';
  config.crm.clients.unshift({
    id: 'c' + Date.now(),
    name,
    phone,
    email,
    visits: 1,
    lastVisit: '2026-12-20'
  });
  logAction(`Added client ${name}`);
  markUnsaved();
  renderClients();
});

document.getElementById('clientsBody').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-del-client]');
  if (!btn) return;
  config.crm.clients = config.crm.clients.filter((c) => c.id !== btn.dataset.delClient);
  markUnsaved();
  renderClients();
});

// ============================================================================
// 4. Barbers
// ============================================================================
function renderBarbers() {
  document.getElementById('barbersGrid').innerHTML = config.crm.barbers
    .map((b, idx) => {
      const bookings = config.crm.appointments.filter((a) => a.barberName === b.name).length;
      return `
      <div class="bg-card border border-stroke rounded-xl p-5 space-y-4">
        <div class="flex items-center gap-4">
          <img src="${esc(b.photo)}" alt="${esc(b.name)}" class="w-16 h-16 rounded-full object-cover border-2 border-brass-hi/50 bg-obsidian" />
          <div class="flex-1 min-w-0">
            <input data-b-idx="${idx}" data-b-field="name" value="${esc(b.name)}" class="w-full bg-transparent font-wide font-bold text-sm text-bone border-b border-transparent focus:border-brass-hi focus:outline-none" />
            <p class="font-mono text-xs text-brass-hi mt-1">★ ${b.rating} · ${bookings} bookings</p>
          </div>
          <button data-del-barber="${idx}" class="text-xs text-red-300 px-2 py-1 border border-red-500/30 rounded hover:bg-red-500/15">✕</button>
        </div>
        <div class="space-y-2 text-xs">
          <label class="block space-y-1">
            <span class="font-mono text-[10px] uppercase text-bone/50">Specialty</span>
            <input data-b-idx="${idx}" data-b-field="specialty" value="${esc(b.specialty)}" class="w-full bg-obsidian border border-stroke rounded px-2.5 py-1.5 text-bone" />
          </label>
          <div class="grid grid-cols-2 gap-2">
            <label class="block space-y-1">
              <span class="font-mono text-[10px] uppercase text-bone/50">Experience</span>
              <input data-b-idx="${idx}" data-b-field="experience" value="${esc(b.experience)}" class="w-full bg-obsidian border border-stroke rounded px-2.5 py-1.5 text-bone" />
            </label>
            <label class="block space-y-1">
              <span class="font-mono text-[10px] uppercase text-bone/50">Day Off</span>
              <input data-b-idx="${idx}" data-b-field="daysOff" value="${esc(b.daysOff)}" class="w-full bg-obsidian border border-stroke rounded px-2.5 py-1.5 text-bone" />
            </label>
          </div>
          <label class="block space-y-1">
            <span class="font-mono text-[10px] uppercase text-bone/50">Working Hours</span>
            <input data-b-idx="${idx}" data-b-field="hours" value="${esc(b.hours)}" class="w-full bg-obsidian border border-stroke rounded px-2.5 py-1.5 text-bone" />
          </label>
          <label class="block space-y-1">
            <span class="font-mono text-[10px] uppercase text-bone/50">Photo Path / URL</span>
            <input data-b-idx="${idx}" data-b-field="photo" value="${esc(b.photo)}" class="w-full bg-obsidian border border-stroke rounded px-2.5 py-1.5 font-mono text-bone" />
          </label>
        </div>
      </div>`;
    })
    .join('');

  document.querySelectorAll('#barbersGrid input[data-b-field]').forEach((inp) => {
    inp.addEventListener('input', () => {
      config.crm.barbers[Number(inp.dataset.bIdx)][inp.dataset.bField] = inp.value;
      markUnsaved();
    });
  });

  document.querySelectorAll('#barbersGrid button[data-del-barber]').forEach((btn) => {
    btn.addEventListener('click', () => {
      config.crm.barbers.splice(Number(btn.dataset.delBarber), 1);
      markUnsaved();
      renderBarbers();
    });
  });
}

document.getElementById('addBarberBtn').addEventListener('click', () => {
  config.crm.barbers.push({
    id: 'b' + Date.now(),
    name: 'New Barber',
    specialty: 'Classic Cuts & Fade',
    experience: '3 years',
    hours: '10:00 – 20:00',
    daysOff: 'Sunday',
    photo: 'images/BUZZ CUT.webp',
    rating: 5.0
  });
  logAction('Added new barber');
  markUnsaved();
  renderBarbers();
});

// ============================================================================
// 5. Services (Synced with Landing Page)
// ============================================================================
function renderServices() {
  const listEl = document.getElementById('servicesList');
  listEl.innerHTML = '';
  config.services.forEach((srv, idx) => {
    const card = document.createElement('div');
    card.className = 'bg-card border border-stroke rounded-xl p-5 flex flex-col md:flex-row gap-5 items-start';

    const preview =
      srv.type === 'sprite'
        ? `<div class="w-full h-full bg-no-repeat" style="background-image:url('https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261216_071314_2a52c290-db5f-4d07-8388-a64048ba0516.png&w=896&q=85');background-size:200% 200%;background-position:${srv.bgX} ${srv.bgY};"></div>`
        : `<img src="${esc(srv.imgUrl)}" alt="${esc(srv.title)}" class="w-full h-full object-cover object-center" />`;

    card.innerHTML = `
      <div class="w-24 aspect-[268/318] shrink-0 rounded-lg overflow-hidden bg-obsidian border border-stroke">${preview}</div>
      <div class="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label class="block space-y-1">
          <span class="text-[11px] font-mono uppercase text-bone/55">Title</span>
          <input data-field="title" type="text" value="${esc(srv.title)}" class="w-full bg-obsidian border border-stroke rounded px-3 py-2 text-xs text-bone" />
        </label>
        <label class="block space-y-1">
          <span class="text-[11px] font-mono uppercase text-bone/55">Caption</span>
          <input data-field="caption" type="text" value="${esc(srv.caption)}" class="w-full bg-obsidian border border-stroke rounded px-3 py-2 text-xs text-bone" />
        </label>
        <label class="block space-y-1">
          <span class="text-[11px] font-mono uppercase text-bone/55">Price (DH)</span>
          <input data-field="price" type="number" min="0" value="${Number(srv.price || 80)}" class="w-full bg-obsidian border border-stroke rounded px-3 py-2 text-xs font-mono text-brass-hi" />
        </label>
        <label class="block space-y-1">
          <span class="text-[11px] font-mono uppercase text-bone/55">Duration (min)</span>
          <input data-field="duration" type="number" min="5" step="5" value="${Number(srv.duration || 30)}" class="w-full bg-obsidian border border-stroke rounded px-3 py-2 text-xs font-mono text-bone" />
        </label>
        <div class="sm:col-span-2 lg:col-span-4 flex flex-wrap items-end gap-3">
          <label class="block space-y-1 w-36">
            <span class="text-[11px] font-mono uppercase text-bone/55">Image Source</span>
            <select data-field="type" class="w-full bg-obsidian border border-stroke rounded px-3 py-2 text-xs text-bone">
              <option value="image" ${srv.type === 'image' ? 'selected' : ''}>Custom Image</option>
              <option value="sprite" ${srv.type === 'sprite' ? 'selected' : ''}>Default 2×2 Sheet</option>
            </select>
          </label>
          <label class="block space-y-1 flex-1 min-w-[180px] ${srv.type === 'sprite' ? 'opacity-40 pointer-events-none' : ''}">
            <span class="text-[11px] font-mono uppercase text-bone/55">Image Path or URL</span>
            <input data-field="imgUrl" type="text" value="${esc(srv.imgUrl || '')}" class="w-full bg-obsidian border border-stroke rounded px-3 py-2 text-xs font-mono text-bone" />
          </label>
          <label class="px-3 py-2 text-xs font-wide font-bold border border-stroke rounded hover:border-brass-hi cursor-pointer">
            Upload
            <input data-upload type="file" accept="image/*" class="hidden" />
          </label>
          <label class="flex items-center gap-2 px-3 py-2 rounded border border-stroke text-xs cursor-pointer">
            <input data-active type="checkbox" ${srv.active !== false ? 'checked' : ''} class="accent-[#D2A65A]" />
            <span>Active</span>
          </label>
        </div>
      </div>
      <div class="flex md:flex-col gap-1.5 shrink-0">
        <button data-act="up" class="px-2.5 py-1 text-xs border border-stroke rounded hover:border-brass-hi">↑</button>
        <button data-act="down" class="px-2.5 py-1 text-xs border border-stroke rounded hover:border-brass-hi">↓</button>
        <button data-act="del" class="px-2.5 py-1 text-xs border border-red-500/30 text-red-300 rounded hover:bg-red-500/15">✕</button>
      </div>
    `;

    card.querySelectorAll('[data-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const f = el.dataset.field;
        srv[f] = f === 'price' || f === 'duration' ? Number(el.value || 0) : el.value;
        markUnsaved();
        if (f === 'type') renderServices();
      });
    });

    card.querySelector('[data-active]').addEventListener('change', (e) => {
      srv.active = e.target.checked;
      markUnsaved();
    });

    card.querySelector('[data-upload]').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        srv.type = 'image';
        srv.imgUrl = r.result;
        markUnsaved();
        renderServices();
      };
      r.readAsDataURL(file);
    });

    card.querySelector('[data-act="up"]').addEventListener('click', () => {
      if (idx === 0) return;
      [config.services[idx - 1], config.services[idx]] = [config.services[idx], config.services[idx - 1]];
      markUnsaved();
      renderServices();
    });
    card.querySelector('[data-act="down"]').addEventListener('click', () => {
      if (idx >= config.services.length - 1) return;
      [config.services[idx + 1], config.services[idx]] = [config.services[idx], config.services[idx + 1]];
      markUnsaved();
      renderServices();
    });
    card.querySelector('[data-act="del"]').addEventListener('click', () => {
      config.services.splice(idx, 1);
      markUnsaved();
      renderServices();
    });

    listEl.appendChild(card);
  });
}

document.getElementById('addServiceBtn').addEventListener('click', () => {
  config.services.push({
    title: 'NEW SERVICE',
    caption: 'Precision cut and finish.',
    price: 80,
    duration: 30,
    active: true,
    type: 'image',
    bgX: '0%',
    bgY: '0%',
    imgUrl: 'images/BUZZ CUT.webp'
  });
  logAction('Added new service');
  markUnsaved();
  renderServices();
});

// ============================================================================
// 6. Payments & Revenue
// ============================================================================
function renderPayments() {
  const appts = config.crm.appointments;
  const paidList = appts.filter((a) => a.paid);
  const paidTotal = paidList.reduce((s, a) => s + Number(a.price || 0), 0);
  const unpaidTotal = appts.filter((a) => !a.paid && a.status !== 'Cancelled').reduce((s, a) => s + Number(a.price || 0), 0);
  const cashTotal = paidList.filter((a) => a.method === 'Cash').reduce((s, a) => s + Number(a.price || 0), 0);
  const cardTotal = paidList.filter((a) => a.method === 'Card').reduce((s, a) => s + Number(a.price || 0), 0);

  const cards = [
    { label: 'Collected (Current)', value: `${paidTotal} DH` },
    { label: 'Pending / Unpaid', value: `${unpaidTotal} DH` },
    { label: 'Cash Payments', value: `${cashTotal} DH` },
    { label: 'Card Payments', value: `${cardTotal} DH` }
  ];
  document.getElementById('paymentStats').innerHTML = cards
    .map(
      (c) => `
      <div class="bg-card border border-stroke rounded-xl p-5">
        <p class="font-mono text-[11px] uppercase text-bone/55">${c.label}</p>
        <p class="font-wide font-black text-xl text-brass-hi mt-1">${c.value}</p>
      </div>`
    )
    .join('');

  document.getElementById('paymentsBody').innerHTML = appts
    .map(
      (a) => `
      <tr class="hover:bg-obsidian/50">
        <td class="p-4 font-medium">${esc(a.clientName)}</td>
        <td class="p-4 text-bone/75">${esc(a.service)}</td>
        <td class="p-4 font-mono text-xs text-bone/60">${a.date}</td>
        <td class="p-4 font-mono text-xs">${a.method}</td>
        <td class="p-4 font-mono text-brass-hi">${a.price} DH</td>
        <td class="p-4">
          <span class="px-2 py-1 rounded text-[10px] font-mono uppercase ${a.paid ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}">
            ${a.paid ? 'Paid' : 'Unpaid'}
          </span>
        </td>
        <td class="p-4 text-right space-x-1">
          <button data-pay-toggle="${a.id}" class="px-2.5 py-1 text-xs rounded border border-stroke hover:border-brass-hi">
            ${a.paid ? 'Mark Unpaid' : 'Mark Paid'}
          </button>
        </td>
      </tr>`
    )
    .join('');
}

document.getElementById('paymentsBody').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-pay-toggle]');
  if (!btn) return;
  const appt = config.crm.appointments.find((a) => a.id === btn.dataset.payToggle);
  if (!appt) return;
  appt.paid = !appt.paid;
  logAction(`Marked payment for ${appt.clientName} as ${appt.paid ? 'Paid' : 'Unpaid'}`);
  markUnsaved();
  renderPayments();
});

// ============================================================================
// 7. Reviews
// ============================================================================
function renderReviews() {
  document.getElementById('reviewsList').innerHTML = config.crm.reviews
    .map(
      (r, idx) => `
      <div class="bg-card border border-stroke rounded-xl p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <span class="font-medium text-bone">${esc(r.client)}</span>
            <span class="font-mono text-xs text-brass-hi ml-2">${'★'.repeat(r.rating)}</span>
            <span class="font-mono text-[11px] text-bone/45 ml-2">${r.date}</span>
          </div>
          <button data-del-rev="${idx}" class="text-xs text-red-300 px-2.5 py-1 border border-red-500/30 rounded hover:bg-red-500/15">Delete</button>
        </div>
        <p class="text-sm text-bone/80">"${esc(r.comment)}"</p>
        <div class="flex gap-2">
          <input data-rep-rev="${idx}" type="text" value="${esc(r.reply || '')}" placeholder="Write a reply..." class="flex-1 bg-obsidian border border-stroke rounded px-3 py-2 text-xs text-bone focus:outline-none focus:border-brass-hi" />
        </div>
      </div>`
    )
    .join('');

  document.querySelectorAll('[data-rep-rev]').forEach((inp) => {
    inp.addEventListener('input', () => {
      config.crm.reviews[Number(inp.dataset.repRev)].reply = inp.value;
      markUnsaved();
    });
  });

  document.querySelectorAll('[data-del-rev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      config.crm.reviews.splice(Number(btn.dataset.delRev), 1);
      logAction('Deleted a review');
      markUnsaved();
      renderReviews();
    });
  });
}

// ============================================================================
// 8. Working Hours
// ============================================================================
function renderWorkingHours() {
  const slotSel = document.getElementById('slotMinutes');
  slotSel.value = String(config.crm.workingHours.slotMinutes || 30);
  slotSel.onchange = () => {
    config.crm.workingHours.slotMinutes = Number(slotSel.value);
    markUnsaved();
  };

  document.getElementById('workingDaysList').innerHTML = config.crm.workingHours.days
    .map(
      (d, idx) => `
      <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-obsidian border border-stroke/70">
        <label class="flex items-center gap-2.5 w-32 cursor-pointer">
          <input data-wh-active="${idx}" type="checkbox" ${d.active ? 'checked' : ''} class="accent-[#D2A65A]" />
          <span class="text-sm font-medium">${d.day}</span>
        </label>
        <div class="flex items-center gap-2 font-mono text-xs ${d.active ? '' : 'opacity-40 pointer-events-none'}">
          <input data-wh-open="${idx}" type="time" value="${d.open}" class="bg-card border border-stroke rounded px-2 py-1 text-bone" />
          <span>→</span>
          <input data-wh-close="${idx}" type="time" value="${d.close}" class="bg-card border border-stroke rounded px-2 py-1 text-bone" />
        </div>
      </div>`
    )
    .join('');

  document.querySelectorAll('[data-wh-active]').forEach((el) => {
    el.addEventListener('change', () => {
      config.crm.workingHours.days[Number(el.dataset.whActive)].active = el.checked;
      markUnsaved();
      renderWorkingHours();
    });
  });
  document.querySelectorAll('[data-wh-open]').forEach((el) => {
    el.addEventListener('input', () => {
      config.crm.workingHours.days[Number(el.dataset.whOpen)].open = el.value;
      markUnsaved();
    });
  });
  document.querySelectorAll('[data-wh-close]').forEach((el) => {
    el.addEventListener('input', () => {
      config.crm.workingHours.days[Number(el.dataset.whClose)].close = el.value;
      markUnsaved();
    });
  });

  document.getElementById('daysOffList').innerHTML = config.crm.workingHours.daysOff
    .map(
      (off, idx) => `
      <div class="flex items-center justify-between p-2.5 rounded bg-obsidian border border-stroke/70 text-xs">
        <div>
          <span class="font-mono text-brass-hi">${off.date}</span>
          <span class="text-bone/75 ml-2">${esc(off.reason)}</span>
        </div>
        <button data-del-off="${idx}" class="text-red-300 px-2 py-0.5 hover:bg-red-500/15 rounded">✕</button>
      </div>`
    )
    .join('');

  document.querySelectorAll('[data-del-off]').forEach((btn) => {
    btn.addEventListener('click', () => {
      config.crm.workingHours.daysOff.splice(Number(btn.dataset.delOff), 1);
      markUnsaved();
      renderWorkingHours();
    });
  });
}

document.getElementById('dayOffForm').addEventListener('submit', (e) => {
  e.preventDefault();
  config.crm.workingHours.daysOff.push({
    date: document.getElementById('dayOffDate').value,
    reason: document.getElementById('dayOffReason').value.trim()
  });
  e.target.reset();
  markUnsaved();
  renderWorkingHours();
});

// ============================================================================
// 9. Website Settings
// ============================================================================
const bind = (id, get, set) => {
  const el = document.getElementById(id);
  el.value = get() ?? '';
  el.oninput = () => {
    set(el.value);
    markUnsaved();
  };
};

function renderSettings() {
  bind('brandWordmark', () => config.brand.wordmark, (v) => (config.brand.wordmark = v));
  bind('brandPayoff', () => config.brand.payoffLine, (v) => (config.brand.payoffLine = v));
  bind('contactLogoUrl', () => config.crm.contact.logoUrl, (v) => (config.crm.contact.logoUrl = v));
  bind('heroPosterUrl', () => config.hero.posterUrl, (v) => (config.hero.posterUrl = v));
  bind('storyBody', () => config.story.body, (v) => (config.story.body = v));

  bind('contactPhone', () => config.crm.contact.phone, (v) => (config.crm.contact.phone = v));
  bind('contactEmail', () => config.crm.contact.email, (v) => (config.crm.contact.email = v));
  bind('contactAddress', () => config.crm.contact.address, (v) => (config.crm.contact.address = v));
  bind('contactMaps', () => config.crm.contact.mapsUrl, (v) => (config.crm.contact.mapsUrl = v));
  bind('socialIg', () => config.crm.contact.instagram, (v) => (config.crm.contact.instagram = v));
  bind('socialFb', () => config.crm.contact.facebook, (v) => (config.crm.contact.facebook = v));
  bind('socialTt', () => config.crm.contact.tiktok, (v) => (config.crm.contact.tiktok = v));

  // Theme colors
  const themeGrid = document.getElementById('themeColorsGrid');
  themeGrid.innerHTML = Object.entries(config.theme)
    .map(
      ([k, val]) => `
      <label class="flex items-center gap-2.5 bg-obsidian border border-stroke rounded-lg p-2.5 cursor-pointer">
        <input data-theme-key="${k}" type="color" value="${esc(val)}" class="w-8 h-8 rounded bg-transparent border-0 cursor-pointer" />
        <div class="min-w-0">
          <div class="text-[11px] font-mono uppercase text-bone/80">${k}</div>
          <div class="text-[10px] font-mono text-bone/45">${esc(val)}</div>
        </div>
      </label>`
    )
    .join('');

  themeGrid.querySelectorAll('input[data-theme-key]').forEach((inp) => {
    inp.addEventListener('input', () => {
      config.theme[inp.dataset.themeKey] = inp.value;
      markUnsaved();
    });
  });

  // Calculators
  const calcList = document.getElementById('calculatorsList');
  calcList.innerHTML = '';
  config.prices.calculators.forEach((calc, cIdx) => {
    const total = calc.items.reduce((s, it) => s + Number(it.price || 0), 0);
    const box = document.createElement('div');
    box.className = 'bg-obsidian border border-stroke rounded-lg p-4 space-y-3';
    box.innerHTML = `
      <div class="flex justify-between text-xs font-mono">
        <span class="text-brass-hi">Receipt #${cIdx + 1}</span>
        <span>Total: $${total}</span>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <input data-c-brand type="text" value="${esc(calc.brand)}" placeholder="Tier Title" class="bg-card border border-stroke rounded px-2 py-1 text-xs font-mono text-bone" />
        <input data-c-sub type="text" value="${esc(calc.sub)}" placeholder="Subtitle" class="bg-card border border-stroke rounded px-2 py-1 text-xs font-mono text-bone" />
      </div>
      <div class="space-y-2" data-c-items></div>
      <button data-c-add class="w-full py-1.5 text-xs font-wide border border-stroke rounded hover:border-brass-hi">+ Add Line</button>
    `;
    box.querySelector('[data-c-brand]').oninput = (e) => {
      calc.brand = e.target.value;
      markUnsaved();
    };
    box.querySelector('[data-c-sub]').oninput = (e) => {
      calc.sub = e.target.value;
      markUnsaved();
    };
    const container = box.querySelector('[data-c-items]');
    calc.items.forEach((it, iIdx) => {
      const row = document.createElement('div');
      row.className = 'flex gap-2';
      row.innerHTML = `
        <input data-n type="text" value="${esc(it.name)}" class="flex-1 min-w-0 bg-card border border-stroke rounded px-2 py-1 text-xs text-bone" />
        <input data-p type="number" value="${Number(it.price || 0)}" class="w-16 bg-card border border-stroke rounded px-2 py-1 text-xs font-mono text-bone" />
        <button data-d class="px-2 text-xs text-red-300 border border-red-500/30 rounded">✕</button>
      `;
      row.querySelector('[data-n]').oninput = (e) => {
        it.name = e.target.value;
        markUnsaved();
      };
      row.querySelector('[data-p]').oninput = (e) => {
        it.price = Number(e.target.value || 0);
        markUnsaved();
        renderSettings();
      };
      row.querySelector('[data-d]').onclick = () => {
        calc.items.splice(iIdx, 1);
        markUnsaved();
        renderSettings();
      };
      container.appendChild(row);
    });
    box.querySelector('[data-c-add]').onclick = () => {
      calc.items.push({ name: 'New Item', price: 20 });
      markUnsaved();
      renderSettings();
    };
    calcList.appendChild(box);
  });
}

// ============================================================================
// 10. Admin & Security
// ============================================================================
function renderSecurity() {
  document.getElementById('secEmail').value = config.crm.security.adminEmail || '';
  document.getElementById('adminsList').innerHTML = config.crm.security.admins
    .map(
      (ad, idx) => `
      <div class="flex items-center justify-between p-3 rounded-lg bg-obsidian border border-stroke/70">
        <div>
          <p class="text-sm font-medium text-bone">${esc(ad.name)}</p>
          <p class="font-mono text-[11px] text-bone/50">${esc(ad.email)}</p>
        </div>
        <select data-role-idx="${idx}" class="bg-card border border-stroke rounded px-2.5 py-1 text-xs text-brass-hi">
          <option ${ad.role === 'Super Admin' ? 'selected' : ''}>Super Admin</option>
          <option ${ad.role === 'Manager' ? 'selected' : ''}>Manager</option>
          <option ${ad.role === 'Reception' ? 'selected' : ''}>Reception</option>
        </select>
      </div>`
    )
    .join('');

  document.querySelectorAll('[data-role-idx]').forEach((sel) => {
    sel.addEventListener('change', () => {
      config.crm.security.admins[Number(sel.dataset.roleIdx)].role = sel.value;
      logAction(`Changed role to ${sel.value}`);
      markUnsaved();
      renderSecurity();
    });
  });

  document.getElementById('activityLogsList').innerHTML = config.crm.security.logs
    .map(
      (l) => `
      <div class="flex items-center justify-between gap-3 p-2.5 rounded bg-obsidian border border-stroke/60">
        <span class="text-bone/80">${esc(l.action)}</span>
        <span class="text-bone/45 shrink-0">${esc(l.actor)} · ${l.time}</span>
      </div>`
    )
    .join('');
}

document.getElementById('passwordForm').addEventListener('submit', (e) => {
  e.preventDefault();
  config.crm.security.adminEmail = document.getElementById('secEmail').value.trim();
  config.crm.security.adminPass = document.getElementById('secNewPass').value;
  document.getElementById('secNewPass').value = '';
  logAction('Updated admin credentials');
  persist('Admin credentials updated!');
  renderSecurity();
});

// ============================================================================
// Save / Export / Import / Reset
// ============================================================================
document.getElementById('saveAllBtn').addEventListener('click', () => {
  logAction('Saved all CRM & website settings');
  persist();
  renderSecurity();
});

document.getElementById('exportJsonBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'harlow-sons-crm.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('JSON backup exported.');
});

document.getElementById('importJsonInput').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      config = JSON.parse(String(r.result));
      renderAll();
      persist('Backup imported!');
    } catch {
      showToast('Invalid JSON file.');
    }
  };
  r.readAsText(file);
});

document.getElementById('resetAllBtn').addEventListener('click', () => {
  if (!window.confirm('Reset all CRM data & website settings to defaults?')) return;
  resetConfig();
  config = cloneDefaultConfig();
  renderAll();
  showToast('Reset to defaults.');
});

function renderAll() {
  renderDashboard();
  renderAppointments();
  renderClients();
  renderBarbers();
  renderServices();
  renderPayments();
  renderReviews();
  renderWorkingHours();
  renderSettings();
  renderSecurity();
}

renderAll();
