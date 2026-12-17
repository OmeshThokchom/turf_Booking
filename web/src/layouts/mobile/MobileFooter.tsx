import { ArrowUpRight, Clock, MapPin, Phone } from 'lucide-react';
import { buildWhatsAppUrl, formatHour, type VenueSettings } from '@shared';
import type { AppRoute } from '../../hooks/useRoute';
import { IlsaLogo } from '../../components/ui/IlsaLogo';

interface MobileFooterProps {
  venue: VenueSettings;
  paperTheme?: boolean;
  onNavigate: (route: AppRoute, sectionHash?: string) => void;
  onOpenBooking: () => void;
  onOpenTrack: () => void;
}

export function MobileFooter({
  venue,
  paperTheme = false,
  onNavigate,
  onOpenBooking,
  onOpenTrack,
}: MobileFooterProps) {
  const whatsappUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    `Hello ${venue.name}, I would like to enquire about turf bookings.`
  );

  return (
    <footer
      className={`border-t safe-bottom ${
        paperTheme
          ? 'border-[#221f1b]/14 bg-[#eae2cf] text-[#221f1b]'
          : 'border-white/[0.08] bg-[#0c0d0f] text-[#ededee]'
      }`}
    >
      <div className="px-4 pt-9 pb-8 space-y-6">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            <IlsaLogo variant="mark" className="h-9 w-9 shrink-0" />
            <p className={paperTheme ? 'font-wc-serif text-xl font-semibold text-[#221f1b]' : 'text-sm font-semibold text-[#ededee]'}>
              {venue.name}
            </p>
          </div>
          <p className={`text-xs leading-relaxed ${paperTheme ? 'text-[#5c5347]' : 'text-[#a1a3a8]'}`}>
            Floodlit artificial football turf, youth coaching, and fitness conditioning in Mayang
            Imphal.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenBooking}
            className={`h-10 rounded-full text-xs font-medium cursor-pointer active:scale-[0.98] ${
              paperTheme ? 'bg-[#2b6b49] text-[#f4efe2]' : 'bg-[#2bb673] text-[#111214]'
            }`}
          >
            Book a slot
          </button>
          <button
            type="button"
            onClick={onOpenTrack}
            className={`h-10 rounded-full border text-xs font-medium cursor-pointer active:scale-[0.98] ${
              paperTheme
                ? 'border-[#221f1b]/18 bg-[#f4efe2] text-[#221f1b]'
                : 'border-white/[0.1] bg-[#17181b] text-[#ededee]'
            }`}
          >
            Track booking
          </button>
        </div>

        <div
          className={`rounded-xl border p-4 space-y-2.5 text-xs ${
            paperTheme
              ? 'border-[#221f1b]/12 bg-[#f4efe2]/85 text-[#5c5347]'
              : 'border-white/[0.08] bg-[#141518] text-[#a1a3a8]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Clock
              className={`w-3.5 h-3.5 shrink-0 ${paperTheme ? 'text-[#2b6b49]' : 'text-[#2bb673]'}`}
              strokeWidth={1.6}
            />
            <span className={`font-mono-num ${paperTheme ? 'text-[#221f1b]' : 'text-[#ededee]'}`}>
              Daily · {formatHour(venue.open_hour)} – {formatHour(venue.close_hour)}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-70" strokeWidth={1.6} />
            <span className="leading-relaxed">{venue.address}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 shrink-0 opacity-70" strokeWidth={1.6} />
            <a
              href={`tel:${venue.contact_phone}`}
              className={`font-mono-num ${paperTheme ? 'text-[#221f1b]' : 'text-[#ededee]'}`}
            >
              {venue.contact_phone}
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex h-9 items-center justify-center gap-1 rounded-full border text-xs font-medium ${
                paperTheme
                  ? 'border-[#221f1b]/18 bg-[#221f1b] text-[#f4efe2]'
                  : 'border-white/[0.1] bg-[#1a1c20] text-[#ededee]'
              }`}
            >
              <span>WhatsApp</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-80" strokeWidth={1.5} />
            </a>
            <a
              href={venue.maps_url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex h-9 items-center justify-center gap-1 rounded-full border text-xs font-medium ${
                paperTheme
                  ? 'border-[#221f1b]/18 bg-[#f8f4ea] text-[#221f1b]'
                  : 'border-white/[0.1] bg-[#1a1c20] text-[#a1a3a8]'
              }`}
            >
              <span>Google Maps</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-70" strokeWidth={1.5} />
            </a>
          </div>
        </div>

        <div
          className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs ${
            paperTheme ? 'text-[#6d6356]' : 'text-[#7c7f87]'
          }`}
        >
          <button type="button" onClick={() => onNavigate('/')} className="cursor-pointer">
            Home
          </button>
          <button type="button" onClick={() => onNavigate('/training')} className="cursor-pointer">
            Training
          </button>
          <button type="button" onClick={() => onNavigate('/about')} className="cursor-pointer">
            About &amp; map
          </button>
        </div>

        <div
          className={`border-t pt-4 text-center text-[11px] space-y-1 ${
            paperTheme
              ? 'border-[#221f1b]/10 text-[#7a7062]'
              : 'border-white/[0.06] text-[#6d7078]'
          }`}
        >
          <p>© {new Date().getFullYear()} {venue.name}</p>
          <p className="font-mono-num">{venue.city} · ESTD 2026</p>
        </div>
      </div>
    </footer>
  );
}
