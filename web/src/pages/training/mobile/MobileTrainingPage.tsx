import { ArrowRight, ArrowUpRight, Dumbbell } from 'lucide-react';
import {
  buildProgramEnquiryMessage,
  buildWhatsAppUrl,
  formatHour,
  type TrainingProgram,
  type VenueSettings,
} from '@shared';

interface MobileTrainingPageProps {
  venue: VenueSettings;
  programs: TrainingProgram[];
  onOpenBooking: () => void;
}

export function MobileTrainingPage({
  venue,
  programs,
  onOpenBooking,
}: MobileTrainingPageProps) {
  const generalEnquiryUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I would like to know more about football training batches and academy admissions.`
  );

  return (
    <div className="wc-sheet wc-paper-grain min-h-dvh pb-14">
      <section className="border-b border-[#221f1b]/12 px-4 pt-16 pb-8 space-y-5 enter-rise">
        <div className="overflow-hidden rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-2 shadow-[0_10px_28px_rgba(34,31,27,0.07)]">
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#e5dcc6]">
            <img
              src="/images/ilsa-training-session.jpg"
              alt={`Football training at ${venue.name}`}
              className="h-full w-full object-cover sepia-[0.12]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="wc-stamp rounded-sm px-2 py-0.5 font-wc-mono text-[10px] font-medium">
              Coaching Desk
            </span>
            <span className="font-wc-mono text-[11px] text-[#6d6356]">
              {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </span>
          </div>
          <h1 className="font-wc-serif text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] leading-[1.04]">
            Training &amp; Academy
          </h1>
          <p className="font-wc-hand text-xl text-[#2b6b49]">
            Youth coaching, agility circuits &amp; club drills
          </p>
          <p className="text-sm text-[#4c443a] leading-relaxed">
            Join a structured batch on FIFA-grade artificial turf or reserve the pitch for private
            team practice.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={generalEnquiryUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#2b6b49] px-3 text-xs font-medium text-[#f4efe2]"
          >
            <span>WhatsApp</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.8} />
          </a>
          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#221f1b]/18 bg-[#f8f4ea] px-3 text-xs font-medium text-[#221f1b] cursor-pointer"
          >
            <span>Book practice</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.65} />
          </button>
        </div>
      </section>

      <section className="px-4 pt-8 space-y-4">
        <div>
          <p className="font-wc-hand text-lg text-[#2b6b49]">Active Batches</p>
          <h2 className="font-wc-serif text-2xl font-semibold text-[#221f1b]">
            Coaching &amp; conditioning
          </h2>
        </div>

        {programs.length > 0 ? (
          <div className="space-y-3">
            {programs.map((prog) => (
              <article
                key={prog.id}
                className="rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-4 space-y-3 shadow-[0_8px_22px_rgba(34,31,27,0.05)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-wc-serif text-xl font-semibold text-[#221f1b] leading-snug">
                    {prog.title}
                  </h3>
                  <span className="shrink-0 rounded-full border border-[#2b6b49]/30 bg-[#2b6b49]/[0.09] px-2.5 py-0.5 font-wc-mono text-[11px] font-medium text-[#2b6b49]">
                    {prog.price_label}
                  </span>
                </div>
                <p className="font-wc-mono text-xs text-[#5c5347] border-y border-[#221f1b]/10 py-1.5">
                  {prog.schedule}
                </p>
                <p className="text-xs text-[#4c443a] leading-relaxed">{prog.description}</p>
                <a
                  href={buildWhatsAppUrl(
                    venue.whatsapp_number,
                    buildProgramEnquiryMessage(venue, prog.title)
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full h-10 items-center justify-center gap-1.5 rounded-full border border-[#221f1b]/18 bg-[#f4efe2] text-xs font-medium text-[#221f1b]"
                >
                  <span>Enquire on WhatsApp</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-70" strokeWidth={1.6} />
                </a>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-6 text-center space-y-3">
            <Dumbbell className="w-7 h-7 mx-auto text-[#2b6b49]" strokeWidth={1.5} />
            <p className="font-wc-serif text-xl font-semibold text-[#221f1b]">
              New batches opening soon
            </p>
            <p className="text-xs text-[#5c5347]">
              Contact our coaching desk on WhatsApp for upcoming youth and conditioning schedules.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default MobileTrainingPage;
