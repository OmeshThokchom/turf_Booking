import { useEffect, useState } from 'react';
import { ArrowUpRight, Globe, Loader2, MapPin, Phone, Save } from 'lucide-react';
import {
  buildWhatsAppUrl,
  normalizeSocialUrl,
  sanitizeWhatsAppNumber,
  type VenueSettings,
} from '@shared';
import { IlsaLogo } from '../../components/ui/IlsaLogo';
import { WhatsAppIcon } from '../../components/ui/WhatsAppIcon';
import { useDialog } from '../../components/ui/DialogProvider';
import { hapticTap } from '../../lib/native';
import { saveVenueProfile } from '../../services/adminService';

interface ArenaProfileCardProps {
  venue: VenueSettings;
  onSaved: (msg: string) => Promise<void>;
}

export function ArenaProfileCard({ venue, onSaved }: ArenaProfileCardProps) {
  const { toast } = useDialog();
  const [name, setName] = useState(venue.name);
  const [shortName, setShortName] = useState(venue.short_name);
  const [tagline, setTagline] = useState(venue.tagline);
  const [description, setDescription] = useState(venue.description);
  const [address, setAddress] = useState(venue.address);
  const [mapsUrl, setMapsUrl] = useState(venue.maps_url);
  const [whatsappNumber, setWhatsappNumber] = useState(venue.whatsapp_number);
  const [contactPhone, setContactPhone] = useState(venue.contact_phone);
  const [instagramUrl, setInstagramUrl] = useState(venue.instagram_url ?? '');
  const [facebookUrl, setFacebookUrl] = useState(venue.facebook_url ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(venue.name);
    setShortName(venue.short_name);
    setTagline(venue.tagline);
    setDescription(venue.description);
    setAddress(venue.address);
    setMapsUrl(venue.maps_url);
    setWhatsappNumber(venue.whatsapp_number);
    setContactPhone(venue.contact_phone);
    setInstagramUrl(venue.instagram_url ?? '');
    setFacebookUrl(venue.facebook_url ?? '');
  }, [venue]);

  const resolvedInsta = normalizeSocialUrl(instagramUrl, 'instagram');
  const resolvedFb = normalizeSocialUrl(facebookUrl, 'facebook');
  const resolvedWa = sanitizeWhatsAppNumber(whatsappNumber);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    hapticTap(true);
    setSaving(true);
    try {
      await saveVenueProfile({
        name,
        short_name: shortName,
        tagline,
        description,
        address,
        maps_url: mapsUrl,
        whatsapp_number: resolvedWa,
        contact_phone: contactPhone,
        instagram_url: resolvedInsta,
        facebook_url: resolvedFb,
      });
      await onSaved('Arena profile & social links updated on website');
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Failed to save arena profile',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] placeholder:text-[#696b73] focus:border-[#2bb673] focus:outline-none';

  return (
    <form
      onSubmit={handleSubmit}
      className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-5 space-y-5"
    >
      {/* Profile Identity Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 shrink-0 rounded-xl border border-white/[0.09] bg-[#131416] flex items-center justify-center">
            <IlsaLogo variant="mark" className="h-8 w-8" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{name || venue.name}</h3>
            <p className="text-xs text-[#85858b] truncate mt-0.5">
              Public brand profile, WhatsApp desk &amp; social links
            </p>
          </div>
        </div>

        <a
          href="https://ilsa-turf-booking.vercel.app"
          target="_blank"
          rel="noreferrer"
          className="h-8 shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#141518] hover:bg-[#1f2126] px-2.5 text-[11px] font-medium text-[#d4d5dc] transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-[#2bb673]" strokeWidth={1.7} />
          <span className="hidden sm:inline">Live site</span>
          <ArrowUpRight className="w-3 h-3 opacity-70" />
        </a>
      </div>

      {/* Section 1: WhatsApp & Direct Phone */}
      <div className="space-y-3">
        <p className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#74767e]">
          WhatsApp &amp; Phone Contact
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs text-[#a1a1a6] inline-flex items-center gap-1.5">
                <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                <span>WhatsApp number</span>
              </label>
              {resolvedWa.length >= 10 && (
                <a
                  href={buildWhatsAppUrl(resolvedWa, `Hello ${shortName || 'ILSA'}, testing booking link.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11px] text-[#4cc38a] hover:underline"
                >
                  <span>Test</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="919876543210"
              className={`${inputCls} font-mono-num`}
            />
            <p className="text-[10.5px] text-[#74767e] mt-1">
              10 digits auto-prefix +91 · updates all booking &amp; pass WhatsApp links
            </p>
          </div>

          <div>
            <label className="text-xs text-[#a1a1a6] inline-flex items-center gap-1.5 mb-1.5">
              <Phone className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.6} />
              <span>Display call phone</span>
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className={`${inputCls} font-mono-num`}
            />
            <p className="text-[10.5px] text-[#74767e] mt-1">
              Shown in website footer &amp; About page
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: Social Media Links (Live on Website) */}
      <div className="pt-3 border-t border-white/[0.06] space-y-3">
        <p className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#74767e]">
          Social Media Profiles (Reflected on Website)
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs text-[#a1a1a6]">Instagram link or @handle</label>
              {resolvedInsta && (
                <a
                  href={resolvedInsta}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11px] text-[#4cc38a] hover:underline"
                >
                  <span>Preview</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="text"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="@ilsa_sports_arena or https://instagram.com/..."
              className={inputCls}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs text-[#a1a1a6]">Facebook page link</label>
              {resolvedFb && (
                <a
                  href={resolvedFb}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11px] text-[#4cc38a] hover:underline"
                >
                  <span>Preview</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="text"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/ilsasportsarena"
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Section 3: Brand Identity & Location */}
      <div className="pt-3 border-t border-white/[0.06] space-y-3">
        <p className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#74767e]">
          Arena Identity &amp; Location
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Arena name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Short code</label>
            <input
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Arena bio / description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-white/[0.1] bg-[#141415] p-3 text-sm text-[#ededed] focus:border-[#2bb673] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-[#a1a1a6] inline-flex items-center gap-1.5 mb-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.6} />
              <span>Address</span>
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Google Maps URL</label>
            <input
              type="url"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Save Footer */}
      <div className="flex justify-end pt-2 border-t border-white/[0.06]">
        <button
          type="submit"
          disabled={saving}
          className="h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2bb673] hover:bg-[#34c780] disabled:opacity-60 px-4 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
          ) : (
            <Save className="w-3.5 h-3.5" strokeWidth={1.8} />
          )}
          <span>Save profile</span>
        </button>
      </div>
    </form>
  );
}
