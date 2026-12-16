import { ArrowUpRight } from 'lucide-react';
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
    <section id="programs" className="border-t border-white/[0.08]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
        <div className="mb-10 max-w-xl">
          <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededee]">
            Training and fitness at {venue.short_name}
          </h2>
          <p className="mt-2 text-sm text-[#a1a3a8]">
            Structured football coaching, conditioning batches, and full-day tournament rentals in Mayang Imphal.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {programs.map((prog) => (
            <div
              key={prog.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#17181b] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-medium text-[#ededee]">{prog.title}</h3>
                  <span className="shrink-0 font-mono-num text-xs text-[#a1a3a8]">
                    {prog.price_label}
                  </span>
                </div>
                <p className="mt-2 font-mono-num text-xs text-[#7c7f87]">{prog.schedule}</p>
                <p className="mt-3 text-sm text-[#a1a3a8] leading-relaxed">{prog.description}</p>
              </div>

              <a
                href={buildWhatsAppUrl(
                  venue.whatsapp_number,
                  buildProgramEnquiryMessage(venue, prog.title)
                )}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#202226] hover:bg-[#272a2f] px-3.5 text-xs font-medium text-[#ededee] transition-colors duration-150"
              >
                <span>Enquire on WhatsApp</span>
                <ArrowUpRight className="w-4 h-4 text-[#a1a3a8]" strokeWidth={1.5} />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
