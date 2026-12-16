import { ArrowRight, Clock, Flame, MapPin, Navigation, Sparkles } from 'lucide-react';
import { formatHour, formatINR, type Pitch, type VenueSettings } from '@shared';

interface HeroSectionProps {
  venue: VenueSettings;
  pitches: Pitch[];
}

export function HeroSection({ venue, pitches }: HeroSectionProps) {
  const minPrice = pitches.length
    ? Math.min(...pitches.map((p) => Math.min(p.day_price, p.night_price)))
    : 800;

  return (
    <section id="top" className="relative overflow-hidden pitch-grid-bg">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                Open Daily · {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]">
                Play Under the Lights at{' '}
                <span className="bg-gradient-to-r from-emerald-300 via-emerald-400 to-lime-300 bg-clip-text text-transparent">
                  {venue.name}
                </span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-300/90 max-w-xl leading-relaxed">
                {venue.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#book"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 px-6 py-3.5 text-sm sm:text-base font-bold text-zinc-950 transition shadow-xl shadow-emerald-500/25"
              >
                <span>Book a Slot Now</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href={venue.maps_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-3.5 text-sm sm:text-base font-semibold text-white transition"
              >
                <Navigation className="w-4 h-4 text-emerald-400" />
                <span>Get Directions</span>
              </a>
            </div>

            <div className="flex items-start gap-2 text-xs sm:text-sm text-zinc-400 pt-1">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{venue.address}</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-3xl border border-emerald-500/20 bg-gradient-to-b from-emerald-950/50 to-zinc-950/90 p-6 shadow-2xl shadow-black/60 backdrop-blur">
              {/* Stylized Football Pitch Graphic */}
              <div className="relative mb-5 overflow-hidden rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-800/70 via-emerald-900/80 to-emerald-950 p-5">
                <div className="absolute inset-3 rounded-xl border border-white/20 pointer-events-none" />
                <div className="absolute left-1/2 top-3 bottom-3 w-px bg-white/20 pointer-events-none" />
                <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20 pointer-events-none" />
                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 border border-emerald-400/25">
                      <Sparkles className="w-3 h-3" />
                      {venue.short_name} Arena
                    </span>
                    <p className="mt-3 font-display text-2xl font-bold text-white">
                      From {formatINR(minPrice)}
                      <span className="text-sm font-normal text-emerald-200/80"> / hour</span>
                    </p>
                    <p className="text-xs text-emerald-100/75 mt-0.5">
                      Floodlights active from {formatHour(venue.floodlight_start_hour)}
                    </p>
                  </div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 border border-emerald-300/30">
                    <Flame className="w-7 h-7 text-emerald-300" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                  <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Playing Hours</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-white">
                    {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
                  </p>
                  <p className="text-[11px] text-zinc-400">Mon – Sun (All days)</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                  <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Payment Modes</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-white">
                    UPI {venue.allow_cash_booking ? '& Cash' : 'Only'}
                  </p>
                  <p className="text-[11px] text-zinc-400">Zero convenience fees</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {(venue.amenities || []).slice(0, 6).map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-300"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
