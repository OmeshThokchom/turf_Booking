import { ArrowUpRight, Clock, MapPin, Phone } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';

export function LocationSection({ venue }: { venue: VenueSettings }) {
  const embedSrc = `https://maps.google.com/maps?q=${venue.latitude},${venue.longitude}&z=16&output=embed`;

  return (
    <section id="location" className="border-t border-white/[0.08]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 min-w-0 flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#17181b] p-5 sm:p-6 space-y-6">
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#ededee]">
                  {venue.name}
                </h2>
                <p className="text-xs font-mono-num text-[#7c7f87] mt-1">{venue.plus_code}</p>
              </div>

              <div className="space-y-3.5 text-sm text-[#a1a3a8]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#7c7f87] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <p className="text-[#ededee]">{venue.address}</p>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-[#7c7f87] shrink-0" strokeWidth={1.5} />
                  <p className="font-mono-num">
                    Daily · {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#7c7f87] shrink-0" strokeWidth={1.5} />
                  <a
                    href={`tel:${venue.contact_phone}`}
                    className="font-mono-num hover:text-[#ededee] transition-colors duration-150"
                  >
                    {venue.contact_phone}
                  </a>
                </div>
              </div>

              {venue.amenities && venue.amenities.length > 0 && (
                <div className="pt-4 border-t border-white/[0.08]">
                  <p className="text-xs text-[#7c7f87] mb-2.5">Facilities</p>
                  <div className="flex flex-wrap gap-1.5">
                    {venue.amenities.map((item) => (
                      <span
                        key={item}
                        className="rounded-md border border-white/[0.08] bg-[#141518] px-2.5 py-1 text-xs text-[#a1a3a8]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={venue.maps_url}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#ededee] hover:bg-white px-4 text-sm font-medium text-[#111214] transition-colors duration-150"
              >
                <span>Open Maps</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
              </a>
              <a
                href={buildWhatsAppUrl(
                  venue.whatsapp_number,
                  `Hello ${venue.short_name}, could you help with directions or turf availability?`
                )}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#202226] hover:bg-[#272a2f] px-4 text-sm font-medium text-[#ededee] transition-colors duration-150"
              >
                <span>WhatsApp</span>
                <ArrowUpRight className="w-4 h-4 text-[#a1a3a8]" strokeWidth={1.5} />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17181b] min-h-[340px]">
            <iframe
              title={`${venue.name} map`}
              src={embedSrc}
              className="h-full w-full min-h-[340px] border-0 grayscale-[35%] contrast-105"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
