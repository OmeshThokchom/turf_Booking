import { ArrowUpRight, Clock, MapPin, Phone } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';

export function LocationSection({ venue }: { venue: VenueSettings }) {
  const embedSrc = `https://maps.google.com/maps?q=${venue.latitude},${venue.longitude}&z=16&output=embed`;

  return (
    <section id="location" className="mx-auto max-w-7xl px-4 sm:px-8 py-14 sm:py-16">
      <div className="mb-6">
        <p className="font-wc-hand text-xl text-[#c8442a]">Coordinates &amp; Route</p>
        <h2 className="font-wc-serif text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#221f1b] mt-0.5">
          Find us in {venue.city}
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 min-w-0 flex flex-col justify-between rounded-2xl border border-[#221f1b]/14 bg-[#f8f4ea] p-5 sm:p-6 space-y-6 shadow-[0_12px_32px_rgba(34,31,27,0.06)]">
          <div className="space-y-5">
            <div className="border-b border-[#221f1b]/10 pb-4">
              <h3 className="font-wc-serif text-2xl font-semibold text-[#221f1b]">{venue.name}</h3>
              <p className="font-wc-mono text-[11px] text-[#7a7062] mt-1">
                Plus Code · {venue.plus_code}
              </p>
            </div>

            <div className="space-y-3.5 text-sm text-[#4c443a]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#2b6b49] shrink-0 mt-0.5" strokeWidth={1.6} />
                <p className="text-[#221f1b] leading-relaxed">{venue.address}</p>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#2b6b49] shrink-0" strokeWidth={1.6} />
                <p className="font-wc-mono text-xs text-[#221f1b]">
                  Daily · {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#2b6b49] shrink-0" strokeWidth={1.6} />
                <a
                  href={`tel:${venue.contact_phone}`}
                  className="font-wc-mono text-xs text-[#221f1b] hover:text-[#2b6b49] transition-colors"
                >
                  {venue.contact_phone}
                </a>
              </div>
            </div>

            {venue.amenities && venue.amenities.length > 0 && (
              <div className="pt-4 border-t border-[#221f1b]/10">
                <p className="font-wc-mono text-[10px] uppercase tracking-wider text-[#7a7062] mb-2.5">
                  Facilities
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {venue.amenities.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-[#221f1b]/12 bg-[#f4efe2] px-3 py-1 text-xs text-[#4c443a]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={venue.maps_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#221f1b] hover:bg-[#35302a] px-4 text-xs font-medium text-[#f4efe2] transition-colors"
            >
              <span>Open Maps</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.7} />
            </a>
            <a
              href={buildWhatsAppUrl(
                venue.whatsapp_number,
                `Hello ${venue.short_name}, could you help with directions or turf availability?`
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#221f1b]/18 bg-[#f4efe2] hover:bg-[#eae2cf] px-4 text-xs font-medium text-[#221f1b] transition-colors"
            >
              <span>WhatsApp</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-70" strokeWidth={1.6} />
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-[#221f1b]/15 bg-[#f8f4ea] p-2 shadow-[0_12px_32px_rgba(34,31,27,0.06)] min-h-[360px]">
          <iframe
            title={`${venue.name} map`}
            src={embedSrc}
            className="h-full w-full min-h-[344px] rounded-xl border-0 sepia-[0.18] contrast-[0.98]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
