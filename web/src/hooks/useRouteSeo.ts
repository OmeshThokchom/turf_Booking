import { useEffect } from 'react';
import { formatHour, formatINR, normalizeSocialUrl, type Pitch, type VenueSettings } from '@shared';
import type { AppRoute } from './useRoute';

const SITE_ORIGIN = 'https://ilsa-turf-booking.vercel.app';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Keeps document title, meta description, Open Graph, canonical link, and live
 * LocalBusiness JSON-LD fields synced with the active route and Supabase venue settings.
 */
export function useRouteSeo(route: AppRoute, venue: VenueSettings | null, pitches: Pitch[]) {
  useEffect(() => {
    const arenaName = venue?.name || 'Ima Lairembi Sports Arena';
    const shortName = venue?.short_name || 'ILSA';
    const city = venue?.city || 'Mayang Imphal, Manipur';
    const primary = pitches[0];
    const minRate = primary ? formatINR(primary.day_price) : '₹800';
    const hoursLabel = venue
      ? `${formatHour(venue.open_hour)} – ${formatHour(venue.close_hour)}`
      : '6:00 AM – 11:00 PM';

    const metaByRoute: Record<AppRoute, { title: string; description: string; path: string }> = {
      '/': {
        title: `${arenaName} (${shortName}) — Football Turf Booking in Mayang Imphal, Manipur`,
        description: `Book FIFA-grade floodlit 5v5, 6v6 & 7v7 football turf slots online at ${arenaName} (${shortName}), ${city}. Open daily ${hoursLabel}, from ${minRate}/hr with ₹0 online fee.`,
        path: '/',
      },
      '/book': {
        title: `Book Football Turf Slot — ${arenaName} (${shortName})`,
        description: `Check live 30-minute turf availability, preview the 3D stadium (5v5, 6v6, 7v7), add matchday boots or jerseys, and lock your slot at ${arenaName} with ₹0 online booking fee.`,
        path: '/book',
      },
      '/training': {
        title: `Football Training Academy & Fitness — ${arenaName} (${shortName})`,
        description: `Join structured youth football coaching, agility & HIIT turf conditioning batches, or book full-pitch club drills at ${arenaName}, ${city}.`,
        path: '/training',
      },
      '/about': {
        title: `About ${arenaName} (${shortName}) — Amenities, Floodlights & Map`,
        description: `Explore ${arenaName} in ${city}: FIFA-grade artificial turf, 4-tower LED floodlights, facilities, directions, and venue contact details.`,
        path: '/about',
      },
    };

    const meta = metaByRoute[route] ?? metaByRoute['/'];
    const canonicalUrl = `${SITE_ORIGIN}${meta.path}`;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertCanonical(canonicalUrl);

    // Sync live venue profile details (social links, phone, hours) into structured data
    if (!venue) return;
    const ldEl = document.getElementById('ilsa-structured-data');
    if (!ldEl?.textContent) return;

    try {
      const parsed = JSON.parse(ldEl.textContent) as { '@graph'?: Array<Record<string, unknown>> };
      const arena = parsed['@graph']?.find(
        (node) => node['@id'] === `${SITE_ORIGIN}/#arena`
      );
      if (!arena) return;

      const sameAs = [
        normalizeSocialUrl(venue.instagram_url, 'instagram'),
        normalizeSocialUrl(venue.facebook_url, 'facebook'),
        venue.maps_url,
      ].filter((u): u is string => Boolean(u));

      arena.name = venue.name;
      arena.telephone = venue.contact_phone;
      if (sameAs.length > 0) arena.sameAs = sameAs;
      if (primary) {
        arena.priceRange = `₹${primary.day_price} - ₹${primary.weekend_night_price}/hr`;
      }
      ldEl.textContent = JSON.stringify(parsed);
    } catch {
      // Ignore malformed JSON-LD edits
    }
  }, [route, venue, pitches]);
}
