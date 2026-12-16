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

  const [activeId, setActiveId] = useState(slides[1].id);
  const current = slides.find((s) => s.id === activeId) ?? slides[0];

  return (
    <section id="arena" className="border-t border-white/[0.08] bg-[#0e0f11]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededee]">
              Inside {venue.short_name}
            </h2>
            <p className="mt-1.5 text-sm text-[#a1a3a8]">
              Switch views to inspect the turf surface, evening floodlights, and training setup.
            </p>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            {slides.map((s) => {
              const active = s.id === current.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className={`shrink-0 h-8 px-3 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'border-[#ededee] bg-[#ededee] text-[#111214]'
                      : 'border-white/[0.08] bg-[#17181b] text-[#a1a3a8] hover:text-[#ededee]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* Primary Active Photograph */}
          <div className="lg:col-span-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17181b] relative">
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#111214]">
              <img
                key={current.image}
                src={current.image}
                alt={current.title}
                loading="lazy"
                className="h-full w-full object-cover enter-rise"
              />
            </div>
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/[0.08]">
              <div>
                <h3 className="text-base font-medium text-[#ededee]">{current.title}</h3>
                <p className="text-xs text-[#a1a3a8] mt-1 max-w-xl leading-relaxed">
                  {current.caption}
                </p>
              </div>
              <span className="shrink-0 font-mono-num text-xs text-[#2bb673]">{current.meta}</span>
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
                  className={`group text-left overflow-hidden rounded-xl border transition-colors duration-150 cursor-pointer flex flex-col lg:flex-row lg:items-center gap-3 p-2.5 ${
                    active
                      ? 'border-[#2bb673]/60 bg-[#202226]'
                      : 'border-white/[0.08] bg-[#17181b] hover:bg-[#1c1e22]'
                  }`}
                >
                  <div className="w-full lg:w-24 aspect-[16/10] lg:aspect-[4/3] shrink-0 overflow-hidden rounded-lg bg-[#111214]">
                    <img
                      src={s.image}
                      alt={s.label}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[#ededee] truncate">
                      {s.label}
                    </p>
                    <p className="hidden lg:block font-mono-num text-xs text-[#7c7f87] mt-0.5 truncate">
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
