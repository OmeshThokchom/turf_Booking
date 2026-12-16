# Ima Lairembi Sports Arena (ILSA) — Turf Booking Platform

Complete single-framework football turf booking website + Capacitor Android Admin App for **Ima Lairembi Sports Arena (ILSA)**, Mayang Imphal, Manipur.

- **Address**: Mayang Imphal Bazar Maning, next to Sayon Gym, Imphal, Manipur 795132 (`JV8P+QC`)
- **Google Maps**: https://share.google/XGiNtXSELqPIESGzs
- **Hours**: Daily, 6:00 AM – 11:00 PM *(editable in Admin App)*

---

## Modular Monorepo Structure

```text
turf_booking/
├── .github/workflows/
│   └── build-android-apk.yml    # Automated GitHub Actions Android APK builder
├── shared/src/                  # Shared TS types, IST date/slot helpers, pricing, UPI & WhatsApp builders
├── web/src/                     # Customer Website (React + Vite + Tailwind -> Vercel)
│   ├── styles/                  # Modular CSS (tokens.css, utilities.css, index.css)
│   ├── lib/                     # Supabase client
│   ├── services/                # venueService.ts, bookingService.ts
│   ├── hooks/                   # useVenueData.ts, useSlotAvailability.ts
│   ├── components/              # ui/ (UpiQrCard, StatusBadge, LoadingScreen), layout/ (Navbar, TrustStrip, Footer)
│   └── features/                # hero/, booking/ (PitchSelector, DateStrip, SlotGrid, CheckoutForm, BookingReceiptCard), tracking/, training/, location/
├── admin/                       # Admin App (React + Vite + Tailwind + Capacitor Android)
│   ├── src/
│   │   ├── styles/              # Modular CSS (tokens.css, native.css, index.css)
│   │   ├── lib/                 # supabase.ts, native.ts (Capacitor Haptics/StatusBar)
│   │   ├── services/            # authService.ts, adminService.ts
│   │   ├── hooks/               # useAdminAuth.ts, useAdminData.ts
│   │   ├── components/          # ui/, layout/ (TopAppBar, BottomNavBar)
│   │   └── features/            # auth/, bookings/, slots/, revenue/, settings/
│   └── android/                 # Native Capacitor Android project
├── supabase/migrations/         # PostgreSQL schema, RLS, atomic slot lock & hardened RPCs
└── vercel.json                  # Zero-config Vercel deploy for web/
```

---

## Local Development

```bash
npm install

# Customer Website (http://localhost:5173)
npm run dev:web

# Admin App (http://localhost:5174)
npm run dev:admin
```

---

## Automated Android APK Build (GitHub Actions)

Workflow: `.github/workflows/build-android-apk.yml`

### Required GitHub Secrets (Environment: `android-admin`)
In your GitHub repo, go to **Settings → Environments → New environment (`android-admin`)** (or **Settings → Secrets and variables → Actions → Repository secrets**) and add:

- `VITE_SUPABASE_URL` — your Supabase project URL (`https://tznjygchxuxphomlndnc.supabase.co`)
- `VITE_SUPABASE_ANON_KEY` — your Supabase publishable key (`sb_publishable_...`)

Every push to `main` touching `admin/**` or `shared/**` (or manual **Actions → Build ILSA Admin Android APK → Run workflow**) builds and uploads an installable **`ILSA-Turf-Admin-debug-b<N>.apk`** under **Workflow Run → Artifacts**.

---

## Deploy Customer Website to Vercel

1. Import `OmeshThokchom/turf_Booking` in Vercel (keep root directory `.` — `vercel.json` builds `web/`).
2. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy!
