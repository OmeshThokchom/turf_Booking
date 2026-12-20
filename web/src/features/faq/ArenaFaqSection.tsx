import { ArrowRight, Plus } from 'lucide-react';
import { formatHour, formatINR, type Pitch, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';

interface ArenaFaqSectionProps {
  venue: VenueSettings;
  primaryPitch?: Pitch;
  compact?: boolean;
  onNavigate: (route: AppRoute) => void;
  onStartBooking: () => void;
}

export function ArenaFaqSection({
  venue,
  primaryPitch,
  compact = false,
  onNavigate,
  onStartBooking,
}: ArenaFaqSectionProps) {
  const dayRate = formatINR(primaryPitch?.day_price ?? 800);
  const nightRate = formatINR(primaryPitch?.night_price ?? 1200);
  const weekendDay = formatINR(primaryPitch?.weekend_day_price ?? 1000);
  const weekendNight = formatINR(primaryPitch?.weekend_night_price ?? 1400);
  const openTime = formatHour(venue.open_hour);
  const closeTime = formatHour(venue.close_hour);
  const lightsTime = formatHour(venue.floodlight_start_hour);

  const faqs: Array<{ q: string; a: string; linkLabel?: string; linkHref?: AppRoute }> = [
    {
      q: `What is ${venue.short_name} (${venue.name})?`,
      a: `${venue.name}, commonly called ${venue.short_name} or ${venue.short_name} Turf, is a FIFA-grade enclosed artificial football turf arena in Mayang Imphal, Manipur, India. Teams can book 5v5, 6v6, and 7v7 matches online at ilsaturf.vercel.app with zero online booking fees.`,
      linkLabel: 'About the ground & map',
      linkHref: '/about',
    },
    {
      q: `How much does ${venue.short_name} football turf booking cost per hour?`,
      a: `Weekday daylight slots (${openTime} – ${lightsTime}) cost ${dayRate}/hr and weekday 4-tower LED floodlight night slots (from ${lightsTime}) cost ${nightRate}/hr. Weekend daylight slots are ${weekendDay}/hr and weekend floodlight slots are ${weekendNight}/hr, with ₹0 online convenience fee.`,
      linkLabel: 'Check live slot prices',
      linkHref: '/book',
    },
    {
      q: `How do I book a 5v5, 6v6, or 7v7 turf slot online?`,
      a: `Open the booking page, pick your match date and length (1 to 6 hours in 30-minute steps), preview the 3D stadium, choose an open kickoff slot, optionally add rental gear, and confirm to get an instant QR PDF matchday pass. Settle directly at the turf counter via Cash or UPI.`,
      linkLabel: 'Open 3D booking studio',
      linkHref: '/book',
    },
    {
      q: `Where is ${venue.name} located and what are the timings?`,
      a: `${venue.address} (Plus Code: ${venue.plus_code}). The turf is open every day from ${openTime} to ${closeTime} IST, with four-tower LED floodlights operating from ${lightsTime} onwards.`,
      linkLabel: 'View directions & amenities',
      linkHref: '/about',
    },
    {
      q: `Can we rent football boots, jerseys, balls, or gloves at ${venue.short_name}?`,
      a: `Yes. During online checkout you can add turf-ready football boots/studs, a 7-shirt team jersey/bibs set, a size-5 FIFA match ball, goalkeeper gloves, or chilled mineral water packs for pickup at the counter.`,
    },
    {
      q: `Does ${venue.short_name} run football training or fitness batches?`,
      a: `Yes. We host structured youth football training & academy batches, morning and evening agility/HIIT turf conditioning sessions, and full-pitch club or tournament rentals.`,
      linkLabel: 'Explore training & academy',
      linkHref: '/training',
    },
  ];

  return (
    <section
      id="faq"
      aria-labelledby="ilsa-faq-heading"
      className={`border-t border-[#221f1b]/12 ${compact ? 'px-4 py-10' : 'px-8 py-20'}`}
    >
      <div className={compact ? 'space-y-4' : 'mx-auto max-w-7xl grid grid-cols-12 gap-12 items-start'}>
        <div className={compact ? 'space-y-1.5' : 'col-span-4 space-y-4 sticky top-20'}>
          <p className={`font-wc-hand text-[#2b6b49] ${compact ? 'text-lg' : 'text-xl'}`}>
            Quick Answers · {venue.short_name} Guide
          </p>
          <h2
            id="ilsa-faq-heading"
            className={`font-wc-serif font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.08] ${
              compact ? 'text-2xl' : 'text-4xl'
            }`}
          >
            {venue.short_name} Booking FAQ
          </h2>
          <p className={`text-[#5c5347] leading-relaxed ${compact ? 'text-xs' : 'text-sm'}`}>
            Straight answers on rates, floodlight timings, location in Mayang Imphal, rental gear,
            and academy batches.
          </p>

          {!compact && (
            <div className="pt-2">
              <a
                href="/book"
                onClick={(e) => {
                  e.preventDefault();
                  onStartBooking();
                }}
                className="inline-flex h-10 items-center gap-2 hud-cut hud-sheen bg-[#221f1b] hover:bg-[#35302a] px-5 text-xs font-medium text-[#f4efe2] transition-colors"
              >
                <span>Reserve a slot</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
              </a>
            </div>
          )}
        </div>

        <div className={compact ? 'space-y-2.5' : 'col-span-8 space-y-3'}>
          {faqs.map((item, idx) => (
            <details
              key={item.q}
              open={idx === 0}
              className="group hud-card-sm hud-frame hud-border-ink-soft bg-[#f8f4ea]/92 open:bg-[#f8f4ea] transition-colors"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 text-left select-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#2b6b49]"
                  />
                  <span
                    className={`font-medium text-[#221f1b] leading-snug ${
                      compact ? 'text-[13px]' : 'text-[15px]'
                    }`}
                  >
                    {item.q}
                  </span>
                </span>
                <Plus
                  className="h-4 w-4 shrink-0 text-[#6d6356] transition-transform duration-200 group-open:rotate-45 group-open:text-[#2b6b49]"
                  strokeWidth={1.8}
                />
              </summary>

              <div className="border-t border-[#221f1b]/10 px-4 pt-3 pb-4 sm:px-5 text-[#4c443a] leading-relaxed space-y-2.5 text-xs sm:text-sm">
                <p>{item.a}</p>
                {item.linkHref && item.linkLabel && (
                  <a
                    href={item.linkHref}
                    onClick={(e) => {
                      e.preventDefault();
                      if (item.linkHref === '/book') onStartBooking();
                      else onNavigate(item.linkHref!);
                    }}
                    className="inline-flex items-center gap-1 font-wc-mono text-[11px] font-medium text-[#2b6b49] hover:underline"
                  >
                    <span>{item.linkLabel}</span>
                    <ArrowRight className="w-3 h-3" strokeWidth={1.8} />
                  </a>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
