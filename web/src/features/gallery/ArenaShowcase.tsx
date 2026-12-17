import { useState } from 'react';
import { formatHour, type VenueSettings } from '@shared';

interface ShowcaseSlide {
  id: string;
  label: string;
  title: string;
  meta: string;
  caption: string;
  image: string;
}

export function ArenaShowcase({ venue }: { venue: VenueSettings }) {
  const slides: ShowcaseSlide[] = [
    {
      id: 'floodlights',
      label: 'Evening floodlights',
      title: 'Night kickoffs under overhead LEDs',
      meta: `Lights on from ${formatHour(venue.floodlight_start_hour)}`,
      caption:
        'Even overhead lighting across the full artificial surface with crisp white touchlines and enclosed perimeter netting.',
      image: '/images/ilsa-hero-pitch.jpg',
    },
    {
      id: 'matchday',
      label: 'Match surface',
      title: 'True bounce for 5v5 and 7v7 games',
      meta: 'FIFA-grade artificial turf',
      caption:
        'Brushed high-density turf built for fast passing, clean traction, and year-round play even after Manipur showers.',
      image: '/images/ilsa-night-match.jpg',
    },
    {
      id: 'training',
      label: 'Morning training',
      title: 'Structured drills and fitness conditioning',
      meta: `Open from ${formatHour(venue.open_hour)}`,
      caption:
        'Dedicated morning and evening slots for youth football coaching, agility ladder circuits, and team tactical practice.',
      image: '/images/ilsa-training-session.jpg',
    },
  ];

  const [activeId, setActiveId] = useState(slides[0].id);
  const current = slides.find((s) => s.id === activeId) ?? slides[0];

  return (
    <section id="arena" className="border-b border-[#221f1b]/12 bg-[#eee7d6]/65">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-wc-hand text-xl text-[#2b6b49]">Inside the Ground</p>
            <h2 className="font-wc-serif text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] mt-0.5">
              Surface, floodlights &amp; turf views
            </h2>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            {slides.map((s) => {
              const active = s.id === current.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className={`shrink-0 h-8 px-3.5 rounded-full border text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'border-[#221f1b] bg-[#221f1b] text-[#f4efe2]'
                      : 'border-[#221f1b]/16 bg-[#f8f4ea] text-[#5c5347] hover:border-[#221f1b]/40 hover:text-[#221f1b]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Primary Framed Arena Plate */}
          <div className="lg:col-span-8 overflow-hidden rounded-2xl border border-[#221f1b]/15 bg-[#f8f4ea] p-2.5 shadow-[0_14px_34px_rgba(34,31,27,0.07)]">
            <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#e5dcc6]">
              <img
                key={current.image}
                src={current.image}
                alt={current.title}
                loading="lazy"
                className="h-full w-full object-cover sepia-[0.1] contrast-[0.98] enter-rise"
              />
            </div>
            <div className="px-3 pt-4 pb-2 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h3 className="font-wc-serif text-2xl font-semibold text-[#221f1b] leading-snug">
                  {current.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5c5347] mt-1 max-w-xl leading-relaxed">
                  {current.caption}
                </p>
              </div>
              <span className="shrink-0 font-wc-mono text-xs text-[#2b6b49]">{current.meta}</span>
            </div>
          </div>

          {/* Interactive Selector Stack */}
          <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3">
            {slides.map((s) => {
              const active = s.id === current.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className={`group text-left overflow-hidden rounded-2xl border transition-all duration-150 cursor-pointer flex flex-col lg:flex-row lg:items-center gap-3 p-2.5 ${
                    active
                      ? 'border-[#2b6b49] bg-[#f8f4ea] shadow-[0_8px_22px_rgba(43,107,73,0.12)]'
                      : 'border-[#221f1b]/12 bg-[#f8f4ea]/70 hover:border-[#221f1b]/30 hover:bg-[#f8f4ea]'
                  }`}
                >
                  <div className="w-full lg:w-24 aspect-[16/10] lg:aspect-[4/3] shrink-0 overflow-hidden rounded-xl bg-[#e5dcc6]">
                    <img
                      src={s.image}
                      alt={s.label}
                      loading="lazy"
                      className="h-full w-full object-cover sepia-[0.1]"
                    />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`font-wc-serif text-base sm:text-lg font-semibold leading-tight truncate ${
                        active ? 'text-[#2b6b49]' : 'text-[#221f1b]'
                      }`}
                    >
                      {s.label}
                    </p>
                    <p className="hidden lg:block font-wc-mono text-[11px] text-[#7a7062] mt-1 truncate">
                      {s.meta}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
