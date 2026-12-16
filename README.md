# Ima Lairembi Sports Arena (ILSA) — Turf Booking Platform

Complete single-framework football turf booking website + Android Admin App for **Ima Lairembi Sports Arena (ILSA)**, Mayang Imphal, Manipur.

- **Address**: Mayang Imphal Bazar Maning, next to Sayon Gym, Imphal, Manipur 795132 (`JV8P+QC`)
- **Google Maps**: https://share.google/XGiNtXSELqPIESGzs
- **Hours**: Daily, 6:00 AM – 11:00 PM (editable in Admin App)

---

## Architecture

```text
turf_booking/
├── shared/     # Shared TypeScript types, IST date/slot helpers, dynamic pricing, UPI & WhatsApp builders
├── web/        # React + Vite (TSX) + Tailwind -> Customer Booking Website (Vercel)
├── admin/      # React + Vite (TSX) + Tailwind + Capacitor -> Android Admin APK (+ Web fallback)
├── supabase/   # Version-controlled PostgreSQL migrations, RLS policies & atomic booking RPCs
└── vercel.json # Zero-config Vercel deployment for web/
```

### Key Features
- **Zero Double-Booking**: Atomic Postgres `slot_reservations` unique constraint + server-side pricing validation (`create_public_booking`).
- **Live Sync**: Supabase Realtime keeps slot availability, admin bookings, and venue pricing synced in real time.
- **Manual UPI & Cash (0% Gateway Fee)**: Client-side dynamic UPI QR code + mobile `upi://pay` deep link (GPay / PhonePe / Paytm) + optional UTR entry + advance UPI / balance cash tracking.
- **100% Free WhatsApp Integration**: Pre-filled `wa.me` links on the website (send booking & UPI screenshot) and 1-tap Confirm / Payment Reminder buttons in the Admin App.
- **Fully Editable in Supabase**: Edit venue info, WhatsApp number, UPI ID, opening hours, floodlight start hour, pitches, weekday/weekend day/night prices, and training programs directly from the Admin App.

---

## Quick Start (Local Development)

```bash
npm install

# Run Customer Website (http://localhost:5173)
npm run dev:web

# Run Admin App in browser (http://localhost:5174)
npm run dev:admin
```

Copy `web/.env.example` -> `web/.env.local` and `admin/.env.example` -> `admin/.env.local` with your Supabase URL and publishable key.

---

## Deploy Customer Website to Vercel

1. Import `OmeshThokchom/turf_Booking` in Vercel (keep root directory as `.` — `vercel.json` builds `web/` automatically).
2. Add environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy!

---

## Build Android Admin APK (Capacitor)

```bash
npm run cap:sync
npm run cap:open
```

This opens `admin/android` in Android Studio, where you can run on a device or build a signed **APK / AAB** (`Build → Generate Signed Bundle / APK`).

### First-Time Admin Setup
1. Open the Admin App (`npm run dev:admin` or the Android APK).
2. On first launch (when no admin exists yet), the app opens **First-Time Owner Setup** — register with your email & password to claim Owner access.
3. Go to the **Settings** tab and update the real **WhatsApp Number**, **UPI ID**, and **Hourly Pitch Rates**.
