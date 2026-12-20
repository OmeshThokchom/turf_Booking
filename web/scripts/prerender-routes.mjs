import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const SITE_ORIGIN = 'https://ilsaturf.vercel.app';

const ARENA_BASE = {
  '@type': ['SportsActivityLocation', 'LocalBusiness'],
  '@id': `${SITE_ORIGIN}/#arena`,
  name: 'Ima Lairembi Sports Arena',
  alternateName: ['ILSA', 'ILSA Booking', 'ILSA Turf', 'ILSA Football Turf Mayang Imphal'],
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/brand/ilsa-official-logo.svg`,
  image: [
    `${SITE_ORIGIN}/images/ilsa-hero-pitch.jpg`,
    `${SITE_ORIGIN}/images/ilsa-night-match.jpg`,
    `${SITE_ORIGIN}/images/ilsa-training-session.jpg`,
  ],
  priceRange: '₹800 - ₹1400/hr',
  currenciesAccepted: 'INR',
  paymentAccepted: 'Cash, UPI',
  sport: 'Football',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Mayang Imphal Bazar Maning, next to Sayon Gym',
    addressLocality: 'Mayang Imphal',
    addressRegion: 'Manipur',
    postalCode: '795132',
    addressCountry: 'IN',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 24.6169897,
    longitude: 93.8860303,
  },
  hasMap: 'https://share.google/XGiNtXSELqPIESGzs',
  sameAs: [
    'https://www.facebook.com/share/1A7yqn5T9d/?mibextid=wwXIfr',
    'https://share.google/XGiNtXSELqPIESGzs',
  ],
};

const ROUTES = [
  {
    routePath: '/book',
    title: 'ILSA Booking — Book Football Turf Slot | Ima Lairembi Sports Arena',
    description:
      'Check live 30-minute turf availability, preview the 3D stadium (5v5, 6v6, 7v7), add matchday boots or jerseys, and lock your slot at Ima Lairembi Sports Arena (ILSA), Mayang Imphal with ₹0 online fee.',
    ogImage: `${SITE_ORIGIN}/images/ilsa-night-match.jpg`,
    ogAlt: 'Book a floodlit 5v5, 6v6, or 7v7 turf slot at ILSA Mayang Imphal',
    breadcrumbName: 'Book Turf Slot',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        ARENA_BASE,
        {
          '@type': 'WebPage',
          '@id': `${SITE_ORIGIN}/book#webpage`,
          url: `${SITE_ORIGIN}/book`,
          name: 'ILSA Booking — Online Football Turf Slot Reservation',
          description:
            'Real-time 30-minute slot booking for 5v5, 6v6, and 7v7 matches at Ima Lairembi Sports Arena (ILSA), Mayang Imphal, Manipur. Zero online booking fees.',
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          about: { '@id': `${SITE_ORIGIN}/#arena` },
          potentialAction: {
            '@type': 'ReserveAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${SITE_ORIGIN}/book`,
              inLanguage: 'en-IN',
            },
            result: { '@type': 'Reservation', name: 'Football Turf Slot Reservation' },
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Book Turf Slot', item: `${SITE_ORIGIN}/book` },
          ],
        },
      ],
    },
    noscriptHtml: `
      <main style="max-width:760px;margin:2rem auto;padding:1.5rem;font-family:system-ui,sans-serif;line-height:1.6;">
        <h1>ILSA Booking — Book a Football Turf Slot at Ima Lairembi Sports Arena</h1>
        <p>Reserve floodlit 5v5, 6v6, and 7v7 football turf slots online in 30-minute intervals (1 to 6 hours) in Mayang Imphal, Manipur with ₹0 online booking fee.</p>
        <ul>
          <li><strong>Weekday Daylight (6 AM – 5 PM):</strong> ₹800/hr</li>
          <li><strong>Weekday Floodlights (5 PM – 11 PM):</strong> ₹1,200/hr</li>
          <li><strong>Weekend Daylight:</strong> ₹1,000/hr</li>
          <li><strong>Weekend Floodlights:</strong> ₹1,400/hr</li>
          <li><strong>Add-ons:</strong> Boots ₹100 · Jerseys Set ₹150 · Match Ball ₹80 · Goalkeeper Gloves ₹60 · Chilled Water Pack ₹100</li>
        </ul>
        <p>
          <a href="${SITE_ORIGIN}/">Home</a> ·
          <a href="${SITE_ORIGIN}/training">Training &amp; Academy</a> ·
          <a href="${SITE_ORIGIN}/about">About ILSA &amp; Directions</a>
        </p>
      </main>`,
  },
  {
    routePath: '/training',
    title: 'ILSA Football Training Academy & Fitness — Ima Lairembi Sports Arena',
    description:
      'Join structured youth football coaching batches, agility & HIIT turf conditioning, or book full-pitch club drills at Ima Lairembi Sports Arena (ILSA), Mayang Imphal, Manipur.',
    ogImage: `${SITE_ORIGIN}/images/ilsa-training-session.jpg`,
    ogAlt: 'Football training academy and conditioning session at ILSA Mayang Imphal',
    breadcrumbName: 'Training & Academy',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        ARENA_BASE,
        {
          '@type': 'WebPage',
          '@id': `${SITE_ORIGIN}/training#webpage`,
          url: `${SITE_ORIGIN}/training`,
          name: 'ILSA Football Training Academy & Conditioning Programs',
          description:
            'Youth football coaching, agility conditioning, and club tournament rentals at Ima Lairembi Sports Arena (ILSA), Mayang Imphal, Manipur.',
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          about: { '@id': `${SITE_ORIGIN}/#arena` },
        },
        {
          '@type': 'ItemList',
          name: 'ILSA Training & Conditioning Programs',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              item: {
                '@type': 'Course',
                name: 'Football Training & Academy',
                description:
                  'Structured ball control, tactical drills, and match-readiness coaching for youth & amateur players (Mon – Sat, 6:00 AM – 8:00 AM).',
                provider: { '@id': `${SITE_ORIGIN}/#arena` },
              },
            },
            {
              '@type': 'ListItem',
              position: 2,
              item: {
                '@type': 'Course',
                name: 'Fitness & Conditioning',
                description:
                  'Agility ladders, HIIT turf circuits, stamina conditioning, and athletic recovery sessions (Morning & Evening Batches).',
                provider: { '@id': `${SITE_ORIGIN}/#arena` },
              },
            },
            {
              '@type': 'ListItem',
              position: 3,
              item: {
                '@type': 'Service',
                name: 'Tournament & Team Rentals',
                description:
                  'Multi-hour slots or full-day tournament blocks for clubs, schools, and local cups (Daily, 6:00 AM – 11:00 PM).',
                provider: { '@id': `${SITE_ORIGIN}/#arena` },
              },
            },
          ],
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Training & Academy', item: `${SITE_ORIGIN}/training` },
          ],
        },
      ],
    },
    noscriptHtml: `
      <main style="max-width:760px;margin:2rem auto;padding:1.5rem;font-family:system-ui,sans-serif;line-height:1.6;">
        <h1>ILSA Football Training Academy &amp; Fitness — Mayang Imphal</h1>
        <p>Train on FIFA-grade artificial football turf at Ima Lairembi Sports Arena (ILSA), Mayang Imphal, Manipur.</p>
        <ul>
          <li><strong>Football Training &amp; Academy:</strong> Mon – Sat, 6:00 AM – 8:00 AM — Youth &amp; amateur ball mastery, tactics, and match readiness.</li>
          <li><strong>Fitness &amp; Conditioning:</strong> Mon – Sat, Morning &amp; Evening — Agility ladders, HIIT turf circuits, and stamina conditioning.</li>
          <li><strong>Tournament &amp; Team Rentals:</strong> Daily, 6:00 AM – 11:00 PM — Club drills, school cups, and multi-hour pitch blocks.</li>
        </ul>
        <p>
          <a href="${SITE_ORIGIN}/">Home</a> ·
          <a href="${SITE_ORIGIN}/book">Book a Turf Slot</a> ·
          <a href="${SITE_ORIGIN}/about">About ILSA &amp; Directions</a>
        </p>
      </main>`,
  },
  {
    routePath: '/about',
    title: 'About ILSA — Ima Lairembi Sports Arena Turf, Amenities & Map',
    description:
      'Explore Ima Lairembi Sports Arena (ILSA) in Mayang Imphal, Manipur: FIFA-grade artificial turf, 4-tower LED floodlights, parking, drinking water, first-aid, and Google Maps directions.',
    ogImage: `${SITE_ORIGIN}/images/ilsa-hero-pitch.jpg`,
    ogAlt: 'Inside Ima Lairembi Sports Arena floodlit turf in Mayang Imphal',
    breadcrumbName: 'About & Location',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        ARENA_BASE,
        {
          '@type': 'AboutPage',
          '@id': `${SITE_ORIGIN}/about#webpage`,
          url: `${SITE_ORIGIN}/about`,
          name: 'About Ima Lairembi Sports Arena (ILSA)',
          description:
            'Arena surface, 4-tower LED floodlights, facilities, hours, and directions to ILSA in Mayang Imphal, Manipur 795132.',
          inLanguage: 'en-IN',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
          about: { '@id': `${SITE_ORIGIN}/#arena` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'About & Location', item: `${SITE_ORIGIN}/about` },
          ],
        },
      ],
    },
    noscriptHtml: `
      <main style="max-width:760px;margin:2rem auto;padding:1.5rem;font-family:system-ui,sans-serif;line-height:1.6;">
        <h1>About Ima Lairembi Sports Arena (ILSA) — Mayang Imphal, Manipur</h1>
        <p>Located at Mayang Imphal Bazar Maning, next to Sayon Gym, Imphal, Manipur 795132 (Plus Code: JV8P+QC Mayang Imphal, Manipur).</p>
        <ul>
          <li><strong>Hours:</strong> Open daily, 6:00 AM – 11:00 PM IST (4-tower LED floodlights from 5:00 PM)</li>
          <li><strong>Amenities:</strong> FIFA-Grade Artificial Turf, LED Floodlights, Drinking Water, Parking Space, First-Aid Kit, Training &amp; Fitness Zone</li>
          <li><strong>Directions:</strong> <a href="https://share.google/XGiNtXSELqPIESGzs">Google Maps</a></li>
        </ul>
        <p>
          <a href="${SITE_ORIGIN}/">Home</a> ·
          <a href="${SITE_ORIGIN}/book">Book a Turf Slot</a> ·
          <a href="${SITE_ORIGIN}/training">Training &amp; Academy</a>
        </p>
      </main>`,
  },
];

function escapeHtmlAttr(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

function buildRouteHtml(baseHtml, route) {
  const canonicalUrl = `${SITE_ORIGIN}${route.routePath}`;
  const safeTitle = escapeHtmlAttr(route.title);
  const safeDesc = escapeHtmlAttr(route.description);
  const safeAlt = escapeHtmlAttr(route.ogAlt);

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${route.title.replaceAll('&', '&amp;')}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image" content="${route.ogImage}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image:alt" content="${safeAlt}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:image" content="${route.ogImage}" />`
  );
  html = html.replace(
    /<script\s+id="ilsa-structured-data"\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script id="ilsa-structured-data" type="application/ld+json">${JSON.stringify(route.jsonLd)}</script>`
  );
  html = html.replace(
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript>${route.noscriptHtml}</noscript>`
  );

  return html;
}

const baseIndexPath = path.join(DIST_DIR, 'index.html');
if (!fs.existsSync(baseIndexPath)) {
  throw new Error(`Missing build output: ${baseIndexPath}`);
}
const baseHtml = fs.readFileSync(baseIndexPath, 'utf8');

for (const route of ROUTES) {
  const outDir = path.join(DIST_DIR, route.routePath.replace(/^\//, ''));
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'index.html');
  const rendered = buildRouteHtml(baseHtml, route);
  fs.writeFileSync(outPath, rendered, 'utf8');
  console.log(`[prerender] ${route.routePath} -> ${path.relative(DIST_DIR, outPath)} (${rendered.length} bytes)`);
}
