import { Calendar, Dumbbell, MessageCircle } from 'lucide-react';
import {
  buildProgramEnquiryMessage,
  buildWhatsAppUrl,
  type TrainingProgram,
  type VenueSettings,
} from '@shared';

interface TrainingSectionProps {
  venue: VenueSettings;
  programs: TrainingProgram[];
}

export function TrainingSection({ venue, programs }: TrainingSectionProps) {
  if (programs.length === 0) return null;

  return (
    <section id="programs" className="border-t border-white/10 bg-white/[0.015]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-8 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Training & Fitness</span>
          </span>
          <h2 className="mt-1 font-display text-2xl sm:text-4xl font-bold text-white">
            More Than Just Turf Rentals
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Train, condition, and compete at {venue.name}. Message us directly on WhatsApp to join any batch or organize a tournament.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {programs.map((prog) => (
            <div
              key={prog.id}
              className="flex flex-col justify-between rounded-3xl border border-white/10 bg-zinc-950/80 p-6 hover:border-emerald-500/35 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-white">{prog.title}</h3>
                  <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    {prog.price_label}
                  </span>
                </div>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{prog.schedule}</span>
                </p>
                <p className="mt-3 text-sm text-zinc-400 leading-relaxed">{prog.description}</p>
              </div>

              <a
                href={buildWhatsAppUrl(
                  venue.whatsapp_number,
                  buildProgramEnquiryMessage(venue, prog.title)
                )}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500 hover:text-zinc-950 px-4 py-2.5 text-xs font-bold text-emerald-300 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enquire on WhatsApp</span>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
