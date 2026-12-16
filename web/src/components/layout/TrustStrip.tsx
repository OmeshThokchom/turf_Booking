import { formatHour, formatINR, type Pitch, type VenueSettings } from '@shared';

interface TrustStripProps {
  venue: VenueSettings;
  pitches: Pitch[];
}

export function TrustStrip({ venue, pitches }: TrustStripProps) {
  const minPrice = pitches.length
    ? Math.min(...pitches.map((p) => Math.min(p.day_price, p.night_price)))
    : 800;

  const items = [
    { label: 'Hours', value: `${formatHour(venue.open_hour)} – ${formatHour(venue.close_hour)}` },
    { label: 'Floodlights', value: `From ${formatHour(venue.floodlight_start_hour)}` },
    { label: 'Rates', value: `From ${formatINR(minPrice)} / hr` },
    {
      label: 'Payment',
      value: venue.allow_cash_booking ? 'Direct UPI or Cash' : 'Direct UPI',
    },
  ];

  return (
    <div className="border-y border-white/[0.08] bg-[#141518]">
      <div className="mx-auto grid max-w-6xl grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] px-4 sm:px-6">
        {items.map((item) => (
          <div key={item.label} className="py-4 px-2 md:px-6 first:md:pl-0 last:md:pr-0 min-w-0">
            <p className="text-xs text-[#7c7f87]">{item.label}</p>
            <p className="mt-1 font-mono-num text-sm font-medium text-[#ededee]">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
