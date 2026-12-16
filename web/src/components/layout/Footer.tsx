import { ArrowUpRight, Clock, MapPin, Phone } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { IlsaLogo } from '../ui/IlsaLogo';

interface FooterProps {
  venue: VenueSettings;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

export function Footer({ venue, onNavigate, onOpenBooking, onOpenTrack }: FooterProps) {
  const whatsappUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I would like to enquire about turf bookings.`
  );

  return (
    <footer className="border-t border-white/[0.08] bg-[#0c0d0f]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 pb-10 border-b border-white/[0.08]">
          {/* Brand & Arena Overview */}
          <div className="lg:col-span-4 space-y-4">
            <IlsaLogo variant="lockup" className="h-11 w-11 shrink-0" />
            <p className="text-xs text-[#a1a3a8] leading-relaxed max-w-sm">
              {venue.name} offers floodlit artificial football turf rentals, structured youth coaching, and fitness conditioning in Mayang Imphal.
            </p>
            <p className="font-mono-num text-[11px] text-[#7c7f87]">
              Plus Code · {venue.plus_code}
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <p className="text-xs font-medium text-[#ededee]">Navigation</p>
            <ul className="space-y-2 text-xs text-[#a1a3a8]">
              <li>
                <a
                  href="/book"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenBooking();
                  }}
                  className="hover:text-[#ededee] transition-colors duration-150"
                >
                  Book a slot
                </a>
              </li>
              <li>
                <a
                  href="/#arena"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'arena');
                  }}
                  className="hover:text-[#ededee] transition-colors duration-150"
                >
                  Inside {venue.short_name}
                </a>
              </li>
              <li>
                <a
                  href="/#programs"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'programs');
                  }}
                  className="hover:text-[#ededee] transition-colors duration-150"
                >
                  Training and fitness
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTrack}
                  className="hover:text-[#ededee] transition-colors duration-150 cursor-pointer"
                >
                  Track booking
                </button>
              </li>
              <li>
                <a
                  href="/#location"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'location');
                  }}
                  className="hover:text-[#ededee] transition-colors duration-150"
                >
                  Location and map
                </a>
              </li>
            </ul>
          </div>

          {/* Hours & Payment */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-xs font-medium text-[#ededee]">Match hours and payment</p>
            <div className="space-y-2.5 text-xs text-[#a1a3a8]">
              <div className="flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 text-[#7c7f87] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="font-mono-num text-[#ededee]">
                    {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
                  </p>
                  <p className="text-[#7c7f87] mt-0.5">
                    Open daily · Floodlights from {formatHour(venue.floodlight_start_hour)}
                  </p>
                </div>
              </div>
              <div className="pt-1 text-[#7c7f87] space-y-1">
                <p>Direct UPI and {venue.allow_cash_booking ? 'cash at turf' : 'advance transfer'}</p>
                <p>Zero gateway or convenience fee</p>
              </div>
            </div>
          </div>

          {/* Contact & Location */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-xs font-medium text-[#ededee]">Contact and directions</p>
            <div className="space-y-2.5 text-xs text-[#a1a3a8]">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#7c7f87] shrink-0 mt-0.5" strokeWidth={1.5} />
                <p className="leading-relaxed">{venue.address}</p>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#7c7f87] shrink-0" strokeWidth={1.5} />
                <a
                  href={`tel:${venue.contact_phone}`}
                  className="font-mono-num hover:text-[#ededee] transition-colors duration-150"
                >
                  {venue.contact_phone}
                </a>
              </div>
              <div className="flex flex-wrap gap-2 pt-1.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.1] bg-[#17181b] hover:bg-[#202226] px-3 text-xs font-medium text-[#ededee] transition-colors duration-150"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#7c7f87]" strokeWidth={1.5} />
                </a>
                <a
                  href={venue.maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.1] bg-[#17181b] hover:bg-[#202226] px-3 text-xs font-medium text-[#a1a3a8] hover:text-[#ededee] transition-colors duration-150"
                >
                  <span>Google Maps</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#7c7f87]" strokeWidth={1.5} />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#7c7f87]">
          <p>
            © {new Date().getFullYear()} {venue.name} ({venue.short_name}). All rights reserved.
          </p>
          <p className="font-mono-num">
            {venue.city} · ESTD 2026
          </p>
        </div>
      </div>
    </footer>
  );
}
