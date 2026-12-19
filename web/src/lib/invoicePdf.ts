import QRCode from 'qrcode';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getHalfHourPrice,
  getHourlyPrice,
  normalizeBookingAddons,
  sumSelectedAddons,
  type BookingStatus,
  type PaymentMethod,
  type PaymentStatus,
  type Pitch,
  type SelectedBookingAddon,
  type VenueSettings,
} from '@shared';

export interface BookingInvoiceInput {
  venue: VenueSettings;
  pitch?: Pitch | null;
  bookingCode: string;
  pitchName: string;
  bookingDate: string; // YYYY-MM-DD
  startMinute: number;
  durationMinutes: number;
  teamName?: string;
  customerName?: string;
  customerPhone?: string;
  customerNotes?: string;
  squadFormat?: string;
  addons?: SelectedBookingAddon[];
  totalAmount: number;
  paidAmount?: number;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  status: BookingStatus;
  upiUtr?: string;
  createdAt?: string;
}

interface LineItem {
  code: string;
  description: string;
  sublabel?: string;
  rateLabel: string;
  qtyLabel: string;
  amount: number;
}

const PALETTE = {
  obsidian: [15, 31, 24] as [number, number, number], // #0F1F18
  emerald: [27, 94, 60] as [number, number, number], // #1B5E3C
  gold: [197, 162, 83] as [number, number, number], // #C5A253
  ink: [24, 26, 25] as [number, number, number], // #181A19
  slate: [82, 90, 85] as [number, number, number], // #525A55
  muted: [123, 132, 126] as [number, number, number], // #7B847E
  hairline: [216, 221, 217] as [number, number, number], // #D8DDD9
  zebra: [247, 249, 248] as [number, number, number], // #F7F9F8
  watermark: [240, 244, 241] as [number, number, number], // #F0F4F1
  silver: [204, 214, 208] as [number, number, number], // #CCD6D0
  white: [255, 255, 255] as [number, number, number],
  amber: [217, 146, 43] as [number, number, number],
  crimson: [201, 66, 52] as [number, number, number],
};

/** Pure-ASCII INR formatter so built-in PDF fonts never render missing-glyph boxes. */
function formatPdfINR(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `Rs. ${safe.toLocaleString('en-IN')}`;
}

/** Sanitize strings to Latin-1 safe characters for standard PDF fonts. */
function pdfText(text: string): string {
  return text
    .replace(/₹/g, 'Rs. ')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/•/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLightingLabel(startMinute: number, floodlightStartHour: number): string {
  const floodlightMinute = floodlightStartHour * 60;
  const goldenStart = Math.max(15 * 60, floodlightMinute - 60);
  const nightStart = Math.max(18 * 60, floodlightMinute + 60);

  if (startMinute < 12 * 60) return 'Morning / Sunrise';
  if (startMinute < goldenStart) return 'Standard Daylight';
  if (startMinute < nightStart) return 'Golden Hour Evening';
  return 'Night · 4-Tower Floodlights';
}

function formatIssuedAt(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
}

function getStatusSpec(status: BookingStatus): {
  label: string;
  accent: [number, number, number];
} {
  switch (status) {
    case 'confirmed':
      return { label: 'CONFIRMED', accent: [92, 214, 148] };
    case 'completed':
      return { label: 'COMPLETED', accent: [92, 214, 148] };
    case 'cancelled':
      return { label: 'CANCELLED', accent: PALETTE.crimson };
    case 'no_show':
      return { label: 'NO SHOW', accent: PALETTE.crimson };
    case 'pending':
    default:
      return { label: 'PENDING', accent: PALETTE.gold };
  }
}

function buildLineItems(input: BookingInvoiceInput): LineItem[] {
  const { pitch, bookingDate, startMinute, durationMinutes, venue, totalAmount, pitchName } = input;
  const floodlightStartHour = venue.floodlight_start_hour;
  const addons = normalizeBookingAddons(input.addons);
  const addonsTotal = sumSelectedAddons(addons);
  const expectedPitchTotal = Math.max(0, Math.round(totalAmount) - addonsTotal);
  const items: LineItem[] = [];
  let idx = 1;

  if (pitch) {
    let dayMinutes = 0;
    let nightMinutes = 0;
    let dayAmount = 0;
    let nightAmount = 0;

    for (let m = startMinute; m < startMinute + durationMinutes; m += 30) {
      const hour = Math.floor(m / 60);
      const halfPrice = getHalfHourPrice(pitch, bookingDate, m, floodlightStartHour);
      if (hour >= floodlightStartHour) {
        nightMinutes += 30;
        nightAmount += halfPrice;
      } else {
        dayMinutes += 30;
        dayAmount += halfPrice;
      }
    }

    const computedPitchTotal = Math.round(dayAmount + nightAmount);
    if (computedPitchTotal === expectedPitchTotal && (dayMinutes > 0 || nightMinutes > 0)) {
      if (dayMinutes > 0) {
        const dayRate = getHourlyPrice(
          pitch,
          bookingDate,
          Math.max(venue.open_hour, floodlightStartHour - 1),
          floodlightStartHour
        );
        items.push({
          code: String(idx++).padStart(2, '0'),
          description: `${pitchName} - Daytime Pitch Allocation`,
          sublabel: `Artificial FIFA-grade turf session (${formatDurationLabel(dayMinutes)})`,
          rateLabel: `${formatPdfINR(dayRate)}/hr`,
          qtyLabel: formatDurationLabel(dayMinutes),
          amount: Math.round(dayAmount),
        });
      }
      if (nightMinutes > 0) {
        const nightRate = getHourlyPrice(
          pitch,
          bookingDate,
          floodlightStartHour,
          floodlightStartHour
        );
        items.push({
          code: String(idx++).padStart(2, '0'),
          description: `${pitchName} - Floodlight Pitch Allocation`,
          sublabel: `4-tower LED stadium lighting included (${formatDurationLabel(nightMinutes)})`,
          rateLabel: `${formatPdfINR(nightRate)}/hr`,
          qtyLabel: formatDurationLabel(nightMinutes),
          amount: Math.round(nightAmount),
        });
      }
    }
  }

  if (items.length === 0) {
    const effectiveRate =
      durationMinutes > 0 ? Math.round((expectedPitchTotal * 60) / durationMinutes) : expectedPitchTotal;
    items.push({
      code: String(idx++).padStart(2, '0'),
      description: `${pitchName} - Official Matchday Allocation`,
      sublabel: `${formatDisplayDate(bookingDate)} · ${formatMinuteRange(startMinute, durationMinutes)}`,
      rateLabel: `${formatPdfINR(effectiveRate)}/hr`,
      qtyLabel: formatDurationLabel(durationMinutes),
      amount: expectedPitchTotal,
    });
  }

  // Append each selected Matchday Gear Add-on as an itemized invoice row
  for (const addon of addons) {
    items.push({
      code: String(idx++).padStart(2, '0'),
      description: `${addon.name} (Matchday Add-on)`,
      sublabel: `Turf counter pickup · ${addon.qty} ${addon.unit_label}${addon.qty > 1 ? 's' : ''}`,
      rateLabel: `${formatPdfINR(addon.unit_price)}/${addon.unit_label}`,
      qtyLabel: `x${addon.qty}`,
      amount: Math.round(addon.subtotal),
    });
  }

  return items;
}

export function buildBookingVerificationPayload(params: {
  bookingCode: string;
  pitchName: string;
  bookingDate: string;
  startMinute: number;
  durationMinutes: number;
  totalAmount: number;
  status: BookingStatus;
  teamName?: string;
}): string {
  const lines = [
    'ILSA OFFICIAL MATCHDAY PASS',
    `ID: ${params.bookingCode}`,
    `STATUS: ${params.status.toUpperCase()}`,
    `PITCH: ${params.pitchName}`,
    `DATE: ${params.bookingDate}`,
    `SLOT: ${formatMinuteRange(params.startMinute, params.durationMinutes)}`,
    `AMOUNT: ${formatPdfINR(params.totalAmount)}`,
  ];
  if (params.teamName?.trim()) {
    lines.push(`SQUAD: ${params.teamName.trim()}`);
  }
  return lines.join('\n');
}

let cachedCrestPng: string | null | undefined;

async function loadCrestPngDataUrl(): Promise<string | null> {
  if (cachedCrestPng !== undefined) return cachedCrestPng;
  try {
    const res = await fetch('/brand/ilsa-official-logo.svg');
    if (!res.ok) {
      cachedCrestPng = null;
      return null;
    }
    const svgText = await res.text();
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const pngUrl = await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const size = 320;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          const scale = Math.min(size / img.width, size / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });

    cachedCrestPng = pngUrl;
    return pngUrl;
  } catch {
    cachedCrestPng = null;
    return null;
  }
}

async function generateVerificationQr(input: BookingInvoiceInput): Promise<string | null> {
  try {
    const payload = buildBookingVerificationPayload({
      bookingCode: input.bookingCode,
      pitchName: input.pitchName,
      bookingDate: input.bookingDate,
      startMinute: input.startMinute,
      durationMinutes: input.durationMinutes,
      totalAmount: input.totalAmount,
      status: input.status,
      teamName: input.teamName,
    });

    return await QRCode.toDataURL(payload, {
      width: 300,
      margin: 1,
      color: {
        dark: '#0f1f18',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    });
  } catch {
    return null;
  }
}

async function buildInvoiceDoc(input: BookingInvoiceInput) {
  const [{ jsPDF }, crestPng, qrPng] = await Promise.all([
    import('jspdf'),
    loadCrestPngDataUrl(),
    generateVerificationQr(input),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = 210;
  const pageH = 297;
  const margin = 16;
  const contentW = pageW - margin * 2; // 178mm
  const rightX = pageW - margin; // 194mm

  // =========================================================================
  // 0. Subtle Architectural Football Pitch Watermark (Center Circle & Line)
  // =========================================================================
  doc.setDrawColor(...PALETTE.watermark);
  doc.setLineWidth(0.5);
  doc.circle(162, 160, 44, 'S');
  doc.circle(162, 160, 2.2, 'S');
  doc.line(110, 160, 210, 160);

  // =========================================================================
  // 1. FIFA-Style Full-Bleed Dark Stadium Masthead + Championship Gold Trim
  // =========================================================================
  const mastheadH = 42;
  doc.setFillColor(...PALETTE.obsidian);
  doc.rect(0, 0, pageW, mastheadH, 'F');

  // Subtle decorative diagonal pitch accent stripe on right of masthead
  doc.setFillColor(21, 44, 34);
  doc.triangle(138, 0, pageW, 0, pageW, mastheadH, 'F');

  // Championship Gold Trim Line directly beneath masthead
  doc.setFillColor(...PALETTE.gold);
  doc.rect(0, mastheadH, pageW, 1.1, 'F');

  // Left: Official ILSA Crest + Association Title
  let brandX = margin;
  if (crestPng) {
    doc.addImage(crestPng, 'PNG', margin, 8.5, 25, 25);
    brandX = margin + 29;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(...PALETTE.gold);
  doc.text('OFFICIAL ARENA & FOOTBALL TURF · ESTD 2026', brandX, 13.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(...PALETTE.white);
  doc.text(pdfText(input.venue.name.toUpperCase()), brandX, 20.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...PALETTE.silver);
  const fullAddr = pdfText(
    `${input.venue.address}${input.venue.city ? `, ${input.venue.city}` : ''}`
  );
  doc.text(doc.splitTextToSize(fullAddr, 92)[0], brandX, 26.8);

  const deskPhone = input.venue.contact_phone || input.venue.whatsapp_number;
  if (deskPhone) {
    doc.text(pdfText(`Match Desk & WhatsApp: ${deskPhone}`), brandX, 32.2);
  }

  // Right: OFFICIAL INVOICE + Sharp Architectural Status Stamp
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...PALETTE.white);
  doc.text('INVOICE', rightX, 17, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...PALETTE.gold);
  doc.text('OFFICIAL MATCHDAY RECEIPT', rightX, 22, { align: 'right' });

  const statusSpec = getStatusSpec(input.status);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  const stampLabel = `STATUS: ${statusSpec.label}`;
  const stampW = doc.getTextWidth(stampLabel) + 7;
  const stampH = 6;
  const stampX = rightX - stampW;
  const stampY = 26.5;

  doc.setDrawColor(...statusSpec.accent);
  doc.setLineWidth(0.35);
  doc.rect(stampX, stampY, stampW, stampH, 'S');
  doc.setTextColor(...statusSpec.accent);
  doc.text(stampLabel, stampX + stampW / 2, stampY + 4.1, { align: 'center' });

  // =========================================================================
  // 2. Flat 4-Column Architectural Metadata Strip (Hairlines Only, No Cards)
  // =========================================================================
  const metaTopY = mastheadH + 8;
  const metaH = 15;
  const metaCols = [
    { label: 'INVOICE / PASS NO.', value: pdfText(input.bookingCode), mono: true },
    { label: 'ISSUED (IST)', value: pdfText(formatIssuedAt(input.createdAt)), mono: false },
    { label: 'MATCH DATE', value: pdfText(formatDisplayDate(input.bookingDate)), mono: false },
    {
      label: 'PAYMENT METHOD',
      value: pdfText(formatPaymentMethodLabel(input.paymentMethod)),
      mono: false,
    },
  ];
  const metaColW = contentW / 4;

  metaCols.forEach((col, idx) => {
    const cx = margin + idx * metaColW;
    if (idx > 0) {
      doc.setDrawColor(...PALETTE.hairline);
      doc.setLineWidth(0.25);
      doc.line(cx, metaTopY + 1, cx, metaTopY + metaH - 2);
    }
    const textX = idx === 0 ? cx : cx + 4;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...PALETTE.muted);
    doc.text(col.label, textX, metaTopY + 4.2);

    doc.setFont(col.mono ? 'courier' : 'helvetica', 'bold');
    doc.setFontSize(col.mono ? 9.5 : 9);
    doc.setTextColor(...(col.mono ? PALETTE.emerald : PALETTE.ink));
    doc.text(doc.splitTextToSize(col.value, metaColW - 6)[0], textX, metaTopY + 10.6);
  });

  // Clean horizontal separator under metadata strip
  const metaBottomY = metaTopY + metaH + 1;
  doc.setDrawColor(...PALETTE.hairline);
  doc.setLineWidth(0.35);
  doc.line(margin, metaBottomY, rightX, metaBottomY);

  // =========================================================================
  // 3. Open Two-Column Typographic Details (No Boxes / No Cards)
  // =========================================================================
  const detailsY = metaBottomY + 9;
  const leftColX = margin;
  const rightColX = margin + 96;

  // Left Section Heading + Emerald Keyline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...PALETTE.emerald);
  doc.text('BILLED TO / PARTICIPATING SQUAD', leftColX, detailsY);
  doc.setDrawColor(...PALETTE.emerald);
  doc.setLineWidth(0.6);
  doc.line(leftColX, detailsY + 2, leftColX + 16, detailsY + 2);

  // Right Section Heading + Emerald Keyline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...PALETTE.emerald);
  doc.text('FIXTURE & PITCH SPECIFICATION', rightColX, detailsY);
  doc.line(rightColX, detailsY + 2, rightColX + 16, detailsY + 2);

  // Left Column Content
  let ly = detailsY + 9;
  const cleanTeam = pdfText(input.teamName || '');
  const cleanCustomer = pdfText(input.customerName || 'Turf Guest');
  const cleanPhone = pdfText(input.customerPhone || '');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...PALETTE.ink);
  doc.text(
    doc.splitTextToSize(cleanTeam || cleanCustomer, 86)[0],
    leftColX,
    ly
  );

  ly += 6;
  const drawDetailPair = (
    x: number,
    yPos: number,
    label: string,
    val: string,
    mono = false
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...PALETTE.muted);
    doc.text(label, x, yPos);

    doc.setFont(mono ? 'courier' : 'helvetica', mono ? 'bold' : 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(...PALETTE.ink);
    doc.text(pdfText(val), x + 28, yPos);
  };

  if (cleanTeam) {
    drawDetailPair(leftColX, ly, 'Captain', cleanCustomer);
    ly += 5.2;
  }
  if (cleanPhone) {
    drawDetailPair(leftColX, ly, 'Contact No.', cleanPhone, true);
    ly += 5.2;
  }
  drawDetailPair(
    leftColX,
    ly,
    'Booking Ref.',
    input.bookingCode,
    true
  );
  if (input.upiUtr?.trim()) {
    ly += 5.2;
    drawDetailPair(leftColX, ly, 'UPI UTR', input.upiUtr, true);
  }

  // Right Column Content
  let ry = detailsY + 9;
  const pitchHeadline = input.squadFormat
    ? `${input.pitchName} (${input.squadFormat})`
    : input.pitchName;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...PALETTE.ink);
  doc.text(doc.splitTextToSize(pdfText(pitchHeadline), 82)[0], rightColX, ry);

  ry += 6;
  drawDetailPair(
    rightColX,
    ry,
    'Kickoff',
    formatMinuteRange(input.startMinute, input.durationMinutes),
    true
  );
  ry += 5.2;
  drawDetailPair(
    rightColX,
    ry,
    'Duration',
    `${formatDurationLabel(input.durationMinutes)} (${input.durationMinutes} mins)`
  );
  ry += 5.2;
  drawDetailPair(
    rightColX,
    ry,
    'Lighting',
    getLightingLabel(input.startMinute, input.venue.floodlight_start_hour)
  );

  // =========================================================================
  // 4. Swiss-Style Numbered Financial Schedule Table (Sharp Architectural Lines)
  // =========================================================================
  let y = Math.max(ly, ry) + 10;
  const colNoX = margin + 3;
  const colDescX = margin + 13;
  const colRateX = margin + 118;
  const colQtyX = margin + 146;
  const colAmtX = rightX - 3;

  // Sharp Obsidian Table Header
  doc.setFillColor(...PALETTE.obsidian);
  doc.rect(margin, y, contentW, 8.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...PALETTE.white);
  doc.text('NO.', colNoX, y + 5.5);
  doc.text('SERVICE DESCRIPTION', colDescX, y + 5.5);
  doc.text('RATE', colRateX, y + 5.5, { align: 'right' });
  doc.text('DURATION', colQtyX, y + 5.5, { align: 'right' });
  doc.text('AMOUNT (INR)', colAmtX, y + 5.5, { align: 'right' });

  y += 8.5;

  const lineItems = buildLineItems(input);
  lineItems.push({
    code: String(lineItems.length + 1).padStart(2, '0'),
    description: 'Online Reservation & Platform Fee',
    sublabel: 'Direct arena booking desk - zero online surcharge',
    rateLabel: 'Rs. 0',
    qtyLabel: 'Waived',
    amount: 0,
  });

  lineItems.forEach((item, idx) => {
    const rowH = item.sublabel ? 13.5 : 10;
    if (idx % 2 === 1) {
      doc.setFillColor(...PALETTE.zebra);
      doc.rect(margin, y, contentW, rowH, 'F');
    }

    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETTE.muted);
    doc.text(item.code, colNoX, y + 5.6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...PALETTE.ink);
    doc.text(pdfText(item.description), colDescX, y + 5.5);

    if (item.sublabel) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(...PALETTE.muted);
      doc.text(pdfText(item.sublabel), colDescX, y + 10.2);
    }

    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETTE.slate);
    doc.text(pdfText(item.rateLabel), colRateX, y + 5.8, { align: 'right' });
    doc.text(pdfText(item.qtyLabel), colQtyX, y + 5.8, { align: 'right' });

    doc.setFont('courier', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...PALETTE.ink);
    doc.text(formatPdfINR(item.amount), colAmtX, y + 5.8, { align: 'right' });

    y += rowH;
    doc.setDrawColor(...PALETTE.hairline);
    doc.setLineWidth(0.22);
    doc.line(margin, y, rightX, y);
  });

  if (input.customerNotes?.trim()) {
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...PALETTE.muted);
    doc.text('REMARKS:', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...PALETTE.slate);
    const noteText = doc.splitTextToSize(pdfText(input.customerNotes), contentW - 18)[0];
    doc.text(noteText, margin + 17, y);
    y += 3;
  }

  // =========================================================================
  // 5. Side-by-Side Executive Block:
  //    LEFT: Prominent Corner-Bracketed QR Verification Pass
  //    RIGHT: Architectural Financial Ledger Totals
  // =========================================================================
  y += 10;
  const blockStartY = y;

  // LEFT: Prominent QR Code with FIFA-Ticket Scanner Corner Brackets
  if (qrPng) {
    const qrSize = 34;
    const qrX = margin + 2;
    const qrY = blockStartY + 2;

    doc.addImage(qrPng, 'PNG', qrX, qrY, qrSize, qrSize);

    // Architectural corner scanner brackets around QR
    const pad = 2;
    const bLen = 5;
    const x1 = qrX - pad;
    const y1 = qrY - pad;
    const x2 = qrX + qrSize + pad;
    const y2 = qrY + qrSize + pad;

    doc.setDrawColor(...PALETTE.emerald);
    doc.setLineWidth(0.65);
    // Top-left
    doc.line(x1, y1, x1 + bLen, y1);
    doc.line(x1, y1, x1, y1 + bLen);
    // Top-right
    doc.line(x2, y1, x2 - bLen, y1);
    doc.line(x2, y1, x2, y1 + bLen);
    // Bottom-left
    doc.line(x1, y2, x1 + bLen, y2);
    doc.line(x1, y2, x1, y2 - bLen);
    // Bottom-right
    doc.line(x2, y2, x2 - bLen, y2);
    doc.line(x2, y2, x2, y2 - bLen);

    // Verification Copy Beside QR
    const qrInfoX = qrX + qrSize + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...PALETTE.emerald);
    doc.text('DIGITAL GATE PASS', qrInfoX, qrY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...PALETTE.ink);
    doc.text('Scan to Verify', qrInfoX, qrY + 11);

    doc.setDrawColor(...PALETTE.gold);
    doc.setLineWidth(0.5);
    doc.line(qrInfoX, qrY + 13.5, qrInfoX + 14, qrY + 13.5);

    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETTE.obsidian);
    doc.text(pdfText(input.bookingCode), qrInfoX, qrY + 19.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...PALETTE.slate);
    const qrHint = doc.splitTextToSize(
      'Present this QR pass at the ILSA reception counter for instant check-in.',
      46
    );
    doc.text(qrHint, qrInfoX, qrY + 24.5);
  }

  // RIGHT: Clean Ledger Totals (No Card Border)
  const totalsX = margin + 98;
  const totalsW = contentW - 98; // 80mm
  const totalAmount = Math.max(0, Math.round(input.totalAmount));
  const paidAmount = Math.max(0, Math.round(input.paidAmount ?? 0));
  const balanceDue = Math.max(0, totalAmount - paidAmount);

  let ty = blockStartY + 4;
  const drawLedgerRow = (
    label: string,
    value: string,
    valueColor: [number, number, number] = PALETTE.ink,
    bold = false
  ) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(...(bold ? PALETTE.ink : PALETTE.slate));
    doc.text(label, totalsX, ty);

    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...valueColor);
    doc.text(value, rightX, ty, { align: 'right' });

    ty += 6.2;
  };

  drawLedgerRow('Subtotal', formatPdfINR(totalAmount));
  drawLedgerRow('Online Platform Fee', 'Rs. 0', PALETTE.emerald);
  drawLedgerRow('Invoice Total', formatPdfINR(totalAmount), PALETTE.ink, true);

  if (paidAmount > 0) {
    drawLedgerRow('Amount Received', `- ${formatPdfINR(paidAmount)}`, PALETTE.emerald, true);
  }

  // Sharp Obsidian Grand Total Bar with Thin Gold Top Rule
  ty += 2;
  const grandH = 12;
  doc.setFillColor(...PALETTE.gold);
  doc.rect(totalsX, ty, totalsW, 0.8, 'F');
  doc.setFillColor(...PALETTE.obsidian);
  doc.rect(totalsX, ty + 0.8, totalsW, grandH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...PALETTE.gold);
  doc.text(
    balanceDue > 0 ? 'BALANCE DUE AT ARENA' : 'SETTLED IN FULL',
    totalsX + 4,
    ty + 8.1
  );

  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...PALETTE.white);
  doc.text(
    formatPdfINR(balanceDue > 0 ? balanceDue : totalAmount),
    rightX - 4,
    ty + 8.3,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...PALETTE.muted);
  doc.text(
    'All figures in INR · Cash or UPI accepted at arena desk',
    rightX,
    ty + grandH + 5,
    { align: 'right' }
  );

  // =========================================================================
  // 6. Terms & Official Circular Vector Stamp (Open Editorial Footer)
  // =========================================================================
  const footerBlockY = Math.max(ty + grandH + 16, 232);
  doc.setDrawColor(...PALETTE.hairline);
  doc.setLineWidth(0.35);
  doc.line(margin, footerBlockY, rightX, footerBlockY);

  // Left: Terms & Regulations
  let termY = footerBlockY + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...PALETTE.obsidian);
  doc.text('MATCHDAY REGULATIONS & TERMS', margin, termY);

  termY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.7);
  doc.setTextColor(...PALETTE.slate);

  const terms = [
    '1. Present this official invoice or QR pass at the ILSA reception counter prior to pitch entry.',
    '2. Teams should report at least 10 minutes before kickoff. Turf shoes or flat-sole studs recommended.',
    '3. Any outstanding balance must be settled at the venue desk via Cash or UPI before kickoff.',
    input.venue.cancellation_policy
      ? `4. Policy: ${pdfText(input.venue.cancellation_policy)}`
      : '4. Contact the ILSA WhatsApp desk in advance for any rescheduling requests.',
  ];

  for (const line of terms) {
    const wrapped = doc.splitTextToSize(pdfText(line), 124);
    doc.text(wrapped.slice(0, 2), margin, termY);
    termY += wrapped.slice(0, 2).length * 3.8 + 1.3;
  }

  // Right: Official Vector Circular Arena Seal (Authentic Federation Stamp)
  const sealCx = rightX - 18;
  const sealCy = footerBlockY + 22;

  doc.setDrawColor(...PALETTE.emerald);
  doc.setLineWidth(0.55);
  doc.circle(sealCx, sealCy, 14.5, 'S');
  doc.setDrawColor(...PALETTE.gold);
  doc.setLineWidth(0.3);
  doc.circle(sealCx, sealCy, 12.2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...PALETTE.emerald);
  doc.text('ILSA ARENA', sealCx, sealCy - 5.2, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...PALETTE.obsidian);
  doc.text('VERIFIED', sealCx, sealCy + 0.8, { align: 'center' });

  doc.setDrawColor(...PALETTE.gold);
  doc.setLineWidth(0.35);
  doc.line(sealCx - 7, sealCy + 2.8, sealCx + 7, sealCy + 2.8);

  doc.setFont('courier', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(...PALETTE.emerald);
  doc.text('ESTD 2026', sealCx, sealCy + 7, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...PALETTE.muted);
  doc.text('Authorised Electronic Issue', sealCx, sealCy + 19, { align: 'center' });

  // =========================================================================
  // 7. Bottom Edge Colophon + Obsidian/Gold Bar
  // =========================================================================
  const bottomTextY = pageH - 9;
  doc.setDrawColor(...PALETTE.hairline);
  doc.setLineWidth(0.2);
  doc.line(margin, bottomTextY - 4, rightX, bottomTextY - 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...PALETTE.muted);
  doc.text(
    pdfText(`${input.venue.name.toUpperCase()} · MAYANG IMPHAL, MANIPUR · COMPUTER-GENERATED INVOICE`),
    margin,
    bottomTextY
  );
  doc.text('ilsa-turf-booking.vercel.app', rightX, bottomTextY, { align: 'right' });

  doc.setFillColor(...PALETTE.gold);
  doc.rect(0, pageH - 3.6, pageW, 0.6, 'F');
  doc.setFillColor(...PALETTE.obsidian);
  doc.rect(0, pageH - 3, pageW, 3, 'F');

  return doc;
}

export function getInvoiceFileName(bookingCode: string): string {
  const safeCode = bookingCode.replace(/[^A-Za-z0-9_-]/g, '');
  return `ILSA-Invoice-${safeCode || 'Booking'}.pdf`;
}

export function canNativeSharePdf(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
  if (typeof navigator.canShare !== 'function' || typeof File === 'undefined') return false;
  try {
    const probe = new File([''], 'probe.pdf', { type: 'application/pdf' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export async function downloadBookingInvoicePdf(input: BookingInvoiceInput): Promise<void> {
  const doc = await buildInvoiceDoc(input);
  doc.save(getInvoiceFileName(input.bookingCode));
}

export async function shareBookingInvoicePdf(
  input: BookingInvoiceInput
): Promise<'shared' | 'downloaded'> {
  const doc = await buildInvoiceDoc(input);
  const fileName = getInvoiceFileName(input.bookingCode);

  if (canNativeSharePdf()) {
    try {
      const blob = doc.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });
      await navigator.share({
        title: `ILSA Official Invoice · ${input.bookingCode}`,
        text: `${input.venue.name} booking confirmation (${input.bookingCode}) for ${formatDisplayDate(input.bookingDate)}, ${formatMinuteRange(input.startMinute, input.durationMinutes)}.`,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  doc.save(fileName);
  return 'downloaded';
}
