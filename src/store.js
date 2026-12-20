export const CONFIG_STORAGE_KEY = 'harlow_sons_config_v1';

export const DEFAULT_CONFIG = {
  brand: {
    wordmark: 'HARLOW & SONS',
    navBookText: 'BOOK NOW',
    cueText: 'SCROLL TO STEP INSIDE',
    payoffLine: 'Your chair is ready.'
  },
  hero: {
    posterUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261216_083718_c8524a81-d2b0-4a54-85db-53b3a2b15cec.png&w=1344&q=85',
    walkMp4Url:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_084447_3bbaa061-ffaa-47af-b573-8e48391b3571.mp4',
    idleMp4Url:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_084449_c9b2a33a-5a71-44e2-b94c-ac8a12eb23c4.mp4'
  },
  story: {
    label: 'Our story',
    headlineLines: ['20 years,', 'set in', 'brass.'],
    body: 'Since 2004, Harlow & Sons has been a home for classic barbering — sharp cuts, closer shaves and unwavering attention to detail. Built on craft, community and modern tradition, we keep things simple: great service, properly done.',
    ctaText: 'BOOK NOW',
    stillUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261216_071326_00ec99b9-b53f-4f94-a50b-c5d0f9f9551e.png&w=1120&q=85',
    videoUrl:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_071431_af41ba8e-788d-4ad6-a33a-8429b27a69e9.mp4'
  },
  services: [
    {
      title: 'SLICK BACK',
      caption: 'A clean, timeless finish.',
      price: 80,
      duration: 40,
      active: true,
      type: 'sprite',
      bgX: '0%',
      bgY: '0%',
      imgUrl: ''
    },
    {
      title: 'BUZZ CUT',
      caption: 'A low-maintenance classic.',
      price: 60,
      duration: 25,
      active: true,
      type: 'image',
      bgX: '100%',
      bgY: '0%',
      imgUrl: 'images/BUZZ CUT.webp'
    },
    {
      title: 'MODERN MULLET',
      caption: 'Texture and shape, with attitude.',
      price: 95,
      duration: 45,
      active: true,
      type: 'sprite',
      bgX: '0%',
      bgY: '100%',
      imgUrl: ''
    },
    {
      title: 'CURLY TOP',
      caption: 'Natural volume, defined and controlled.',
      price: 90,
      duration: 40,
      active: true,
      type: 'image',
      bgX: '100%',
      bgY: '100%',
      imgUrl: 'images/CURLY TOP.webp'
    },
    {
      title: 'LINE UP & BEARD',
      caption: 'Sharp taper and razor-clean beard.',
      price: 110,
      duration: 50,
      active: true,
      type: 'image',
      bgX: '0%',
      bgY: '0%',
      imgUrl: 'images/40 Boys Line Up Ideas.webp'
    }
  ],
  prices: {
    headline: 'SEE OUR PRICE LIST.',
    ctaText: 'BOOK NOW',
    calculators: [
      {
        brand: 'CLASSIC CUTS',
        sub: 'ESSENTIALS',
        items: [
          { name: 'Haircut', price: 45 },
          { name: 'Skin Fade', price: 30 },
          { name: 'Beard Trim', price: 20 },
          { name: 'Hot Towel Shave', price: 25 },
          { name: 'Haircut + Beard', price: 15 }
        ]
      },
      {
        brand: 'SIGNATURE',
        sub: 'MASTER BARBER',
        items: [
          { name: 'Master Haircut', price: 50 },
          { name: 'Zero Skin Fade', price: 35 },
          { name: 'Beard Sculpting', price: 20 },
          { name: 'Steam Razor Shave', price: 25 },
          { name: 'Cut & Beard Combo', price: 15 }
        ]
      },
      {
        brand: 'VIP GROOMING',
        sub: 'FULL RITUAL',
        items: [
          { name: 'Executive Cut', price: 55 },
          { name: 'Taper & Design', price: 40 },
          { name: 'Deluxe Beard Spa', price: 25 },
          { name: 'Royal Hot Shave', price: 30 },
          { name: 'Facial & Espresso', price: 15 }
        ]
      }
    ]
  },
  theme: {
    ink: '#141821',
    dark: '#0F141E',
    mid: '#433A2D',
    brass: '#B8893A',
    brassHi: '#D2A65A',
    bone: '#F1EEE8',
    paper: '#F7F4ED'
  },
  crm: {
    barbers: [
      {
        id: 'b1',
        name: 'Youssef El Amrani',
        specialty: 'Classic Scissor & Hot Towel Shave',
        experience: '11 years',
        hours: '09:00 – 19:00',
        daysOff: 'Sunday',
        photo: 'images/BUZZ CUT.webp',
        rating: 4.9
      },
      {
        id: 'b2',
        name: 'Karim Bennani',
        specialty: 'Skin Fade & Modern Texture',
        experience: '7 years',
        hours: '10:00 – 20:00',
        daysOff: 'Monday',
        photo: 'images/CURLY TOP.webp',
        rating: 4.8
      },
      {
        id: 'b3',
        name: 'Amine Tazi',
        specialty: 'Beard Sculpting & Line Up',
        experience: '5 years',
        hours: '10:00 – 20:00',
        daysOff: 'Wednesday',
        photo: 'images/40 Boys Line Up Ideas.webp',
        rating: 4.7
      }
    ],
    clients: [
      {
        id: 'c1',
        name: 'Mehdi Alaoui',
        phone: '+212 6 12 34 56 78',
        email: 'mehdi.alaoui@gmail.com',
        visits: 14,
        lastVisit: '2026-12-19'
      },
      {
        id: 'c2',
        name: 'Saad Berrada',
        phone: '+212 6 55 44 33 22',
        email: 'saad.berrada@gmail.com',
        visits: 8,
        lastVisit: '2026-12-18'
      },
      {
        id: 'c3',
        name: 'Omar Chraibi',
        phone: '+212 6 77 88 99 00',
        email: 'omar.chraibi@gmail.com',
        visits: 21,
        lastVisit: '2026-12-20'
      },
      {
        id: 'c4',
        name: 'Hamza Idrissi',
        phone: '+212 6 22 11 44 55',
        email: 'hamza.idrissi@gmail.com',
        visits: 3,
        lastVisit: '2026-12-12'
      }
    ],
    appointments: [
      {
        id: 'a1',
        clientName: 'Omar Chraibi',
        barberName: 'Youssef El Amrani',
        service: 'Haircut + Beard',
        date: '2026-12-20',
        time: '10:30',
        price: 110,
        status: 'Confirmed',
        paid: true,
        method: 'Card'
      },
      {
        id: 'a2',
        clientName: 'Mehdi Alaoui',
        barberName: 'Karim Bennani',
        service: 'Skin Fade',
        date: '2026-12-20',
        time: '12:00',
        price: 80,
        status: 'Pending',
        paid: false,
        method: 'Cash'
      },
      {
        id: 'a3',
        clientName: 'Saad Berrada',
        barberName: 'Amine Tazi',
        service: 'Beard Trim',
        date: '2026-12-20',
        time: '15:30',
        price: 40,
        status: 'Confirmed',
        paid: false,
        method: 'Cash'
      },
      {
        id: 'a4',
        clientName: 'Hamza Idrissi',
        barberName: 'Youssef El Amrani',
        service: 'Slick Back',
        date: '2026-12-19',
        time: '17:00',
        price: 80,
        status: 'Completed',
        paid: true,
        method: 'Card'
      },
      {
        id: 'a5',
        clientName: 'Yassine Fassi',
        barberName: 'Karim Bennani',
        service: 'Curly Top',
        date: '2026-12-18',
        time: '14:00',
        price: 90,
        status: 'Cancelled',
        paid: false,
        method: 'Cash'
      }
    ],
    monthlyRevenue: [
      { month: 'Jul', amount: 14200 },
      { month: 'Aug', amount: 16800 },
      { month: 'Sep', amount: 15400 },
      { month: 'Oct', amount: 18900 },
      { month: 'Nov', amount: 21300 },
      { month: 'Dec', amount: 24650 }
    ],
    reviews: [
      {
        id: 'r1',
        client: 'Omar Chraibi',
        rating: 5,
        date: '2026-12-19',
        comment: 'Best hot towel shave in town. Clean brass interior and sharp attention to detail.',
        reply: 'Thank you Omar! Always a pleasure having you in the chair.'
      },
      {
        id: 'r2',
        client: 'Mehdi Alaoui',
        rating: 5,
        date: '2026-12-16',
        comment: 'Karim nailed the skin fade. Zero wait time and great espresso.',
        reply: ''
      },
      {
        id: 'r3',
        client: 'Hamza Idrissi',
        rating: 4,
        date: '2026-12-12',
        comment: 'Classic atmosphere and very professional barbers.',
        reply: ''
      }
    ],
    workingHours: {
      slotMinutes: 30,
      days: [
        { day: 'Monday', open: '10:00', close: '20:00', active: true },
        { day: 'Tuesday', open: '09:00', close: '20:00', active: true },
        { day: 'Wednesday', open: '09:00', close: '20:00', active: true },
        { day: 'Thursday', open: '09:00', close: '20:00', active: true },
        { day: 'Friday', open: '09:00', close: '21:00', active: true },
        { day: 'Saturday', open: '09:00', close: '21:00', active: true },
        { day: 'Sunday', open: '10:00', close: '16:00', active: false }
      ],
      daysOff: [
        { date: '2026-12-25', reason: 'Winter Holiday' },
        { date: '2027-01-01', reason: 'New Year Day' }
      ]
    },
    contact: {
      logoUrl: '',
      phone: '+212 5 22 98 76 54',
      email: 'booking@harlowandsons.ma',
      address: '24 Rue de la Liberté, Casablanca',
      mapsUrl: 'https://maps.google.com/?q=Casablanca',
      instagram: 'https://instagram.com/harlowandsons',
      facebook: 'https://facebook.com/harlowandsons',
      tiktok: 'https://tiktok.com/@harlowandsons'
    },
    security: {
      adminEmail: 'admin@harlow.ma',
      adminPass: 'harlow2024',
      admins: [
        { id: 'ad1', name: 'Imad Harlow', email: 'admin@harlow.ma', role: 'Super Admin', active: true },
        { id: 'ad2', name: 'Youssef El Amrani', email: 'youssef@harlow.ma', role: 'Manager', active: true },
        { id: 'ad3', name: 'Salma Reception', email: 'desk@harlow.ma', role: 'Reception', active: true }
      ],
      logs: [
        { time: '2026-12-20 10:15', actor: 'Imad Harlow', action: 'Signed in to Admin CRM' },
        { time: '2026-12-20 10:42', actor: 'Imad Harlow', action: 'Confirmed appointment #a1 (Omar Chraibi)' }
      ]
    }
  }
};

function deepMerge(target, source) {
  if (!source || typeof source !== 'object') return target;
  const out = Array.isArray(target) ? [...target] : { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object' &&
      !Array.isArray(target[key])
    ) {
      out[key] = deepMerge(target[key], source[key]);
    } else {
      out[key] = source[key];
    }
  }
  return out;
}

export function loadConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    return deepMerge(cloneDefaultConfig(), JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveConfig(config) {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function resetConfig() {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
}

export function cloneDefaultConfig() {
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}
