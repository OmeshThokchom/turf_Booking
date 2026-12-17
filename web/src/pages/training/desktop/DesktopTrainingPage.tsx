import { ArrowRight, ArrowUpRight, CalendarClock, Clock, Dumbbell } from 'lucide-react';
import {
  buildProgramEnquiryMessage,
  buildWhatsAppUrl,
  formatHour,
  type TrainingProgram,
  type VenueSettings,
} from '@shared';

interface DesktopTrainingPageProps {
  venue: VenueSettings;
  programs: TrainingProgram[];
  onOpenBooking: () => void;
}

export function DesktopTrainingPage({
  venue,
  programs,
  onOpenBooking,
}: DesktopTrainingPageProps) {
  const generalEnquiryUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I would like to know more about football training batches and academy admissions.`
  );

  return (
    <div className="wc-sheet wc-paper-grain min-h-screen">
      {/* Editorial Watercolor Hero */}
      <section className="border-b border-[#221f1b]/12">
        <div className="mx-auto max-w-7xl px-8 pt-24 pb-16">
          <div className="grid grid-cols-12 gap-12 items-center">
            {/* Left 7 Cols: Editorial Copy */}
            <div className="col-span-7 space-y-5 wc-wash-enter">
              <div className="flex items-center gap-3">
                <span className="wc-stamp inline-flex items-center gap-1.5 rounded-sm px-2.5 py-0.5 font-wc-mono text-[11px] font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c8442a]" />
                  Coaching Desk · Mayang Imphal
                </span>
                <span className="font-wc-mono text-xs text-[#6d6356]">
                  {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)} daily
                </span>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-wc-serif text-[52px] xl:text-[60px] font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.02]">
                  Training &amp; Academy
                </h1>
                <p className="font-wc-hand text-2xl text-[#2b6b49]">
                  — structured youth coaching, agility circuits &amp; team tactical sessions
                </p>
              </div>

              <p className="text-[15.5px] text-[#4c443a] leading-relaxed max-w-xl">
                Build ball mastery, match fitness, and positional discipline on FIFA-grade
                artificial turf. Join a scheduled batch or book the full pitch for club practice.
              </p>

              <div className="flex items-center gap-3 pt-2">
                <a
                  href={generalEnquiryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2b6b49] hover:bg-[#23593c] px-6 text-sm font-medium text-[#f4efe2] shadow-[0_6px_18px_rgba(43,107,73,0.2)] transition-colors"
                >
                  <span>Enquire on WhatsApp</span>
                  <ArrowUpRight className="w-4 h-4" strokeWidth={1.8} />
                </a>
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#221f1b]/18 bg-[#f8f4ea] hover:bg-[#221f1b] hover:text-[#f4efe2] px-5 text-sm font-medium text-[#221f1b] transition-colors cursor-pointer"
                >
                  <CalendarClock className="w-4 h-4 opacity-75" strokeWidth={1.65} />
                  <span>Book team practice</span>
                </button>
              </div>
            </div>

            {/* Right 5 Cols: Framed Field-Journal Photograph */}
            <div className="col-span-5 wc-wash-enter wc-delay-1">
              <div className="overflow-hidden rounded-2xl border border-[#221f1b]/15 bg-[#f8f4ea] p-2.5 shadow-[0_18px_44px_rgba(34,31,27,0.09)]">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#e5dcc6]">
                  <img
                    src="/images/ilsa-training-session.jpg"
                    alt={`Football training at ${venue.name}`}
                    className="h-full w-full object-cover sepia-[0.12] contrast-[0.97]"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(244,239,226,0) 62%, rgba(248,244,234,0.85) 100%)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 px-2 pt-3 pb-1">
                  <div>
                    <p className="font-wc-hand text-lg text-[#221f1b] leading-none">
                      Morning &amp; evening sessions
                    </p>
                    <p className="font-wc-mono text-[11px] text-[#7a7062] mt-1">
                      {venue.short_name} · FIFA-grade artificial turf
                    </p>
                  </div>
                  <span className="font-wc-mono text-xs text-[#2b6b49]">
                    {programs.length > 0 ? `${programs.length} active` : 'Open'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Programs Grid */}
      <section className="mx-auto max-w-7xl px-8 py-16 space-y-10">
        <div className="flex items-end justify-between gap-6">
          <div className="max-w-xl">
            <p className="font-wc-hand text-xl text-[#2b6b49]">Active Batches</p>
            <h2 className="font-wc-serif text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] mt-0.5">
              Coaching &amp; conditioning programs
            </h2>
            <p className="mt-2 text-sm text-[#5c5347]">
              Select a batch below to message our coaching desk on WhatsApp and schedule a trial
              session.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 font-wc-mono text-xs text-[#6d6356]">
            <Clock className="w-3.5 h-3.5 text-[#2b6b49]" strokeWidth={1.6} />
            <span>
              Arena hours {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </span>
          </div>
        </div>

        {programs.length > 0 ? (
          <div className="grid grid-cols-3 gap-6">
            {programs.map((prog, idx) => (
              <article
                key={prog.id}
                className="flex flex-col justify-between rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-6 shadow-[0_10px_28px_rgba(34,31,27,0.05)] transition-colors hover:border-[#221f1b]/32"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-wc-mono text-[10px] text-[#7a7062]">
                        Batch 0{idx + 1}
                      </p>
                      <h3 className="font-wc-serif text-2xl font-semibold text-[#221f1b] leading-snug mt-0.5">
                        {prog.title}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#2b6b49]/30 bg-[#2b6b49]/[0.09] px-3 py-1 font-wc-mono text-xs font-medium text-[#2b6b49]">
                      {prog.price_label}
                    </span>
                  </div>

                  <p className="font-wc-mono text-xs text-[#5c5347] border-y border-[#221f1b]/10 py-2">
                    {prog.schedule}
                  </p>

                  <p className="text-sm text-[#4c443a] leading-relaxed">{prog.description}</p>
                </div>

                <a
                  href={buildWhatsAppUrl(
                    venue.whatsapp_number,
                    buildProgramEnquiryMessage(venue, prog.title)
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-7 inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#221f1b]/18 bg-[#f4efe2] hover:bg-[#221f1b] hover:text-[#f4efe2] px-4 text-xs font-medium text-[#221f1b] transition-colors"
                >
                  <span>Join batch via WhatsApp</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-75" strokeWidth={1.7} />
                </a>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-10 text-center space-y-4">
            <Dumbbell className="w-8 h-8 mx-auto text-[#2b6b49]" strokeWidth={1.5} />
            <div className="space-y-1">
              <p className="font-wc-serif text-2xl font-semibold text-[#221f1b]">
                New seasonal batches opening soon
              </p>
              <p className="text-sm text-[#5c5347]">
                Message our coaching desk on WhatsApp for upcoming youth academy schedules and
                private training slots.
              </p>
            </div>
            <a
              href={generalEnquiryUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#221f1b] hover:bg-[#35302a] px-5 text-xs font-medium text-[#f4efe2]"
            >
              <span>Message coaching desk</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </a>
          </div>
        )}

        {/* Private Club Drills & Tournament Rental Callout */}
        <div className="rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-8 flex items-center justify-between gap-8 shadow-[0_10px_28px_rgba(34,31,27,0.05)]">
          <div className="max-w-xl space-y-1.5">
            <p className="font-wc-hand text-lg text-[#c8442a]">Private Pitch Access</p>
            <h3 className="font-wc-serif text-3xl font-semibold text-[#221f1b]">
              Need the full pitch for club drills or a tournament?
            </h3>
            <p className="text-sm text-[#5c5347]">
              Reserve consecutive 30-minute blocks from 1 hour up to 6 hours directly in our 3D
              booking studio.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBooking}
            className="shrink-0 inline-flex h-11 items-center gap-2 rounded-full bg-[#221f1b] hover:bg-[#35302a] px-6 text-sm font-medium text-[#f4efe2] transition-colors cursor-pointer active:scale-[0.98]"
          >
            <span>Open 3D booking studio</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </section>
    </div>
  );
}

export default DesktopTrainingPage;
