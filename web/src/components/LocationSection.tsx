import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';

interface LocationSectionProps {
  venue: VenueSettings;
}

export function LocationSection({ venue }: LocationSectionProps) {
  const embedSrc = `https://maps.google.com/maps?q=${venue.latitude},${venue.longitude}&z=16&output=embed`;

  return (
    <section id="location" className="border-t border-white/10">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-white/10 bg-zinc-950/90 p-6 sm:p-8 space-y-6">
            <div className="space-y-4">
              <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                Visit the Arena
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {venue.name}
              </h2>

              <div className="space-y-3.5 text-sm text-zinc-300">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-white">{venue.address}</p>
                    <p className="text-xs text-zinc-400 mt-0.5">Plus Code: {venue.plus_code}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-emerald-400 shrink-0" />
                  <p>
                    Open Daily: {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-emerald-400 shrink-0" />
                  <a href={`tel:${venue.contact_phone}`} className="hover:text-emerald-300 transition">
                    {venue.contact_phone}
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={venue.maps_url}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-white text-zinc-950 hover:bg-zinc-200 px-4 py-3 text-sm font-bold transition"
              >
                <Navigation className="w-4 h-4" />
                <span>Open Google Maps</span>
              </a>
              <a
                href={buildWhatsAppUrl(
                  venue.whatsapp_number,
                  `Hello ${venue.short_name}! Could you help me with directions or turf availability?`
                )}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#22c55e] text-zinc-950 px-4 py-3 text-sm font-bold transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Us</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 min-h-[320px]">
            <iframe
              title={`${venue.name} Map`}
              src={embedSrc}
              className="h-full w-full min-h-[320px] border-0 grayscale-[20%] contrast-110"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
