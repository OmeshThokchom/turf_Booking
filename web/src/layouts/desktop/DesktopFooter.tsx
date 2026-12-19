import { ArrowUpRight, Clock, MapPin, Phone } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { IlsaLogo } from '../../components/ui/IlsaLogo';
import { SocialLinksRow } from '../../components/ui/SocialLinksRow';

interface DesktopFooterProps {
  venue: VenueSettings;
  paperTheme?: boolean;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

export function DesktopFooter({
  venue,
  paperTheme = false,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
}: DesktopFooterProps) {
  const whatsappUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I would like to enquire about turf bookings.`
  );

  return (
    <footer
      className={
        paperTheme
          ? 'border-t border-[#221f1b]/14 bg-[#eae2cf] text-[#221f1b]'
          : 'border-t border-white/[0.08] bg-[#0c0d0f] text-[#ededee]'
      }
    >
      <div className="mx-auto max-w-7xl px-8 pt-14 pb-9">
        <div
          className={`grid grid-cols-12 gap-10 pb-10 border-b ${
            paperTheme ? 'border-[#221f1b]/12' : 'border-white/[0.08]'
          }`}
        >
          {/* Brand & Arena Overview */}
          <div className="col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <IlsaLogo variant="mark" className="h-11 w-11 shrink-0" />
              <div>
                <p
                  className={
                    paperTheme
                      ? 'font-wc-serif text-xl font-semibold text-[#221f1b] leading-none'
                      : 'text-sm font-semibold text-[#ededee] leading-none'
                  }
                >
                  {venue.name}
                </p>
                <p
                  className={`text-[11px] mt-1 ${
                    paperTheme ? 'font-wc-mono text-[#6d6356]' : 'text-[#7c7f87]'
                  }`}
                >
                  {venue.short_name} · Football Turf Arena
                </p>
              </div>
            </div>
            <p
              className={`text-xs leading-relaxed max-w-sm ${
                paperTheme ? 'text-[#5c5347]' : 'text-[#a1a3a8]'
              }`}
            >
              {venue.name} offers floodlit artificial football turf rentals, structured youth
              coaching, and fitness conditioning in Mayang Imphal.
            </p>
            <p className={`font-mono-num text-[11px] ${paperTheme ? 'text-[#7a7062]' : 'text-[#7c7f87]'}`}>
              Plus Code · {venue.plus_code}
            </p>
            <SocialLinksRow venue={venue} paperTheme={paperTheme} compact className="pt-1" />
          </div>

          {/* Quick Links */}
          <div className="col-span-2 space-y-3">
            <p className={`text-xs font-medium ${paperTheme ? 'text-[#221f1b]' : 'text-[#ededee]'}`}>
              Navigation
            </p>
            <ul
              className={`space-y-2.5 text-xs ${
                paperTheme ? 'text-[#5c5347]' : 'text-[#a1a3a8]'
              }`}
            >
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/');
                  }}
                  className={paperTheme ? 'hover:text-[#221f1b]' : 'hover:text-[#ededee]'}
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/book"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenBooking();
                  }}
                  className={paperTheme ? 'hover:text-[#221f1b]' : 'hover:text-[#ededee]'}
                >
                  Booking
                </a>
              </li>
              <li>
                <a
                  href="/training"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/training');
                  }}
                  className={paperTheme ? 'hover:text-[#221f1b]' : 'hover:text-[#ededee]'}
                >
                  Training &amp; academy
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/about');
                  }}
                  className={paperTheme ? 'hover:text-[#221f1b]' : 'hover:text-[#ededee]'}
                >
                  About &amp; location
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTrack}
                  className={`cursor-pointer ${
                    paperTheme ? 'hover:text-[#221f1b]' : 'hover:text-[#ededee]'
                  }`}
                >
                  Track booking
                </button>
              </li>
            </ul>
          </div>

          {/* Match Hours & Payment */}
          <div className="col-span-3 space-y-3">
            <p className={`text-xs font-medium ${paperTheme ? 'text-[#221f1b]' : 'text-[#ededee]'}`}>
              Match hours &amp; payment
            </p>
            <div
              className={`space-y-2.5 text-xs ${
                paperTheme ? 'text-[#5c5347]' : 'text-[#a1a3a8]'
              }`}
            >
              <div className="flex items-start gap-2">
                <Clock
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    paperTheme ? 'text-[#2b6b49]' : 'text-[#7c7f87]'
                  }`}
                  strokeWidth={1.5}
                />
                <div>
                  <p className={`font-mono-num ${paperTheme ? 'text-[#221f1b]' : 'text-[#ededee]'}`}>
                    {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
                  </p>
                  <p className={`mt-0.5 ${paperTheme ? 'text-[#7a7062]' : 'text-[#7c7f87]'}`}>
                    Open daily · Floodlights from {formatHour(venue.floodlight_start_hour)}
                  </p>
                </div>
              </div>
              <div className={`pt-1 space-y-1 ${paperTheme ? 'text-[#6d6356]' : 'text-[#7c7f87]'}`}>
                <p>Pay at the turf counter before kickoff</p>
                <p>Zero online booking or gateway fee</p>
              </div>
            </div>
          </div>

          {/* Contact & Location */}
          <div className="col-span-3 space-y-3">
            <p className={`text-xs font-medium ${paperTheme ? 'text-[#221f1b]' : 'text-[#ededee]'}`}>
              Contact &amp; directions
            </p>
            <div
              className={`space-y-2.5 text-xs ${
                paperTheme ? 'text-[#5c5347]' : 'text-[#a1a3a8]'
              }`}
            >
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-70" strokeWidth={1.5} />
                <p className="leading-relaxed">{venue.address}</p>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 shrink-0 opacity-70" strokeWidth={1.5} />
                <a
                  href={`tel:${venue.contact_phone}`}
                  className={`font-mono-num ${
                    paperTheme ? 'hover:text-[#221f1b]' : 'hover:text-[#ededee]'
                  }`}
                >
                  {venue.contact_phone}
                </a>
              </div>
              <div className="flex flex-wrap gap-2 pt-1.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex h-8 items-center gap-1 hud-cut-sm hud-outline px-3.5 text-xs font-medium transition-colors ${
                    paperTheme
                      ? 'hud-border-ink bg-[#f4efe2] hover:bg-[#221f1b] hover:text-[#f4efe2] text-[#221f1b]'
                      : 'hud-border-dark bg-[#17181b] hover:bg-[#202226] text-[#ededee]'
                  }`}
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-70" strokeWidth={1.5} />
                </a>
                <a
                  href={venue.maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex h-8 items-center gap-1 hud-cut-sm hud-outline px-3.5 text-xs font-medium transition-colors ${
                    paperTheme
                      ? 'hud-border-ink bg-[#f4efe2]/60 hover:bg-[#f4efe2] text-[#4c443a]'
                      : 'hud-border-dark bg-[#17181b] hover:bg-[#202226] text-[#a1a3a8] hover:text-[#ededee]'
                  }`}
                >
                  <span>Google Maps</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-70" strokeWidth={1.5} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div
          className={`pt-6 flex items-center justify-between gap-2 text-[11px] ${
            paperTheme ? 'text-[#7a7062]' : 'text-[#7c7f87]'
          }`}
        >
          <p>
            © {new Date().getFullYear()} {venue.name} ({venue.short_name}). All rights reserved.
          </p>
          <p className="font-mono-num">{venue.city} · ESTD 2026</p>
        </div>
      </div>
    </footer>
  );
}
