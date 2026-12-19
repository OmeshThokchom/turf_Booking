import type { SlotReservation } from '@shared';

export type SlotVisualKind =
  | 'open'
  | 'kickoff'
  | 'included'
  | 'booked'
  | 'pending'
  | 'training'
  | 'maintenance'
  | 'weather'
  | 'event'
  | 'blocked'
  | 'gap'
  | 'past';

export interface SlotVisualSpec {
  kind: SlotVisualKind;
  disabled: boolean;
  showPhoto: boolean;
  badgeLabel: string;
  subLabel: string;
  cardClass: string;
  timeClass: string;
  badgeClass: string;
  subClass: string;
  dotClass: string;
  stripeCss?: string;
}

const HATCH_TERRACOTTA =
  'repeating-linear-gradient(-45deg, rgba(200,68,42,0.06) 0px, rgba(200,68,42,0.06) 5px, transparent 5px, transparent 11px)';
const HATCH_INDIGO =
  'repeating-linear-gradient(-45deg, rgba(44,90,160,0.065) 0px, rgba(44,90,160,0.065) 5px, transparent 5px, transparent 11px)';
const HATCH_AMBER =
  'repeating-linear-gradient(-45deg, rgba(201,132,44,0.07) 0px, rgba(201,132,44,0.07) 5px, transparent 5px, transparent 11px)';
const HATCH_SLATE =
  'repeating-linear-gradient(-45deg, rgba(92,83,71,0.07) 0px, rgba(92,83,71,0.07) 5px, transparent 5px, transparent 11px)';
const HATCH_PLUM =
  'repeating-linear-gradient(-45deg, rgba(122,66,143,0.065) 0px, rgba(122,66,143,0.065) 5px, transparent 5px, transparent 11px)';

function classifyBlockReason(reasonRaw: string | null | undefined): {
  kind: 'training' | 'maintenance' | 'weather' | 'event' | 'blocked';
  badge: string;
  sub: string;
} {
  const r = (reasonRaw || '').trim();
  const lower = r.toLowerCase();

  if (/train|academ|coach|batch|youth|drill|camp|practice/.test(lower)) {
    return { kind: 'training', badge: 'Training', sub: 'Academy' };
  }
  if (/weather|rain|wet|storm|flood/.test(lower)) {
    return { kind: 'weather', badge: 'Weather', sub: 'Wet pitch' };
  }
  if (/maint|repair|mow|clean|turf|work|fix/.test(lower)) {
    return { kind: 'maintenance', badge: 'Maintenance', sub: 'Turf care' };
  }
  if (/event|private|tourn|cup|league|match|clinic/.test(lower)) {
    return { kind: 'event', badge: 'Event', sub: r.length <= 16 ? r : 'Private' };
  }
  return {
    kind: 'blocked',
    badge: 'Reserved',
    sub: r && r.length <= 16 ? r : 'Arena hold',
  };
}

export function resolveSlotVisual(params: {
  res?: SlotReservation;
  past: boolean;
  isStart: boolean;
  inRange: boolean;
  orphanGap: boolean;
  hourlyLabel: string;
  sessionLabel: string;
}): SlotVisualSpec {
  const { res, past, isStart, inRange, orphanGap, hourlyLabel, sessionLabel } = params;

  if (past) {
    return {
      kind: 'past',
      disabled: true,
      showPhoto: false,
      badgeLabel: 'Passed',
      subLabel: 'Closed',
      cardClass:
        'hud-border-ink-soft bg-[#ede6d6]/55 text-[#9d9280] opacity-70 cursor-not-allowed',
      timeClass: 'line-through decoration-[#9d9280]/70',
      badgeClass: 'text-[#9d9280]',
      subClass: 'text-[#aba190]',
      dotClass: 'bg-[#c4baa8]',
    };
  }

  if (res?.reservation_type === 'confirmed') {
    return {
      kind: 'booked',
      disabled: true,
      showPhoto: false,
      badgeLabel: 'Booked',
      subLabel: 'Match locked',
      cardClass:
        'hud-border-rust bg-[#f7ece8] text-[#7a291a] cursor-not-allowed',
      timeClass: 'text-[#5b1d12]',
      badgeClass: 'font-semibold text-[#b8371e]',
      subClass: 'text-[#9d4f3f]',
      dotClass: 'bg-[#c8442a]',
      stripeCss: HATCH_TERRACOTTA,
    };
  }

  if (res?.reservation_type === 'pending') {
    return {
      kind: 'pending',
      disabled: true,
      showPhoto: false,
      badgeLabel: 'On hold',
      subLabel: 'Pending',
      cardClass:
        'hud-border-ink-soft bg-[#f8efde] text-[#7b4f15] cursor-not-allowed',
      timeClass: 'text-[#5e3b0e]',
      badgeClass: 'font-semibold text-[#b26f17]',
      subClass: 'text-[#9a6b2d]',
      dotClass: 'bg-[#d48b28]',
      stripeCss: HATCH_AMBER,
    };
  }

  if (res?.reservation_type === 'blocked') {
    const info = classifyBlockReason(res.block_reason);
    if (info.kind === 'training') {
      return {
        kind: 'training',
        disabled: true,
        showPhoto: false,
        badgeLabel: info.badge,
        subLabel: info.sub,
        cardClass:
          'hud-border-ink-soft bg-[#e9eff8] text-[#1f4277] cursor-not-allowed',
        timeClass: 'text-[#17335e]',
        badgeClass: 'font-semibold text-[#244e8f]',
        subClass: 'text-[#4b6ea1]',
        dotClass: 'bg-[#2c5aa0]',
        stripeCss: HATCH_INDIGO,
      };
    }
    if (info.kind === 'event') {
      return {
        kind: 'event',
        disabled: true,
        showPhoto: false,
        badgeLabel: info.badge,
        subLabel: info.sub,
        cardClass:
          'hud-border-ink-soft bg-[#f1eaf6] text-[#552b66] cursor-not-allowed',
        timeClass: 'text-[#411f4f]',
        badgeClass: 'font-semibold text-[#6d3782]',
        subClass: 'text-[#825994]',
        dotClass: 'bg-[#7a428f]',
        stripeCss: HATCH_PLUM,
      };
    }
    return {
      kind: info.kind,
      disabled: true,
      showPhoto: false,
      badgeLabel: info.badge,
      subLabel: info.sub,
      cardClass:
        'hud-border-ink-soft bg-[#ece8df] text-[#4c443a] cursor-not-allowed',
      timeClass: 'text-[#39332b]',
      badgeClass: 'font-semibold text-[#5c5347]',
      subClass: 'text-[#7a7062]',
      dotClass: 'bg-[#6d6356]',
      stripeCss: HATCH_SLATE,
    };
  }

  if (orphanGap) {
    return {
      kind: 'gap',
      disabled: true,
      showPhoto: false,
      badgeLabel: '30m gap',
      subLabel: 'Min 1 hr',
      cardClass:
        'hud-border-ink-soft bg-[#efe9dc]/70 text-[#857a68] cursor-not-allowed',
      timeClass: 'text-[#6d6356]',
      badgeClass: 'text-[#7a7062]',
      subClass: 'text-[#998e7c]',
      dotClass: 'bg-[#bdb3a1]',
    };
  }

  if (isStart) {
    return {
      kind: 'kickoff',
      disabled: false,
      showPhoto: false,
      badgeLabel: 'Kickoff',
      subLabel: sessionLabel,
      cardClass:
        'hud-border-forest bg-[#2b6b49] text-[#f4efe2] cursor-pointer active:scale-[0.98]',
      timeClass: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]',
      badgeClass: 'font-medium text-[#f4efe2]',
      subClass: 'text-[#f4efe2]/80',
      dotClass: 'bg-[#f4efe2]',
    };
  }

  if (inRange) {
    return {
      kind: 'included',
      disabled: false,
      showPhoto: true,
      badgeLabel: 'Included',
      subLabel: sessionLabel,
      cardClass:
        'hud-border-emerald bg-[#1e4b33] text-[#f4efe2] cursor-pointer active:scale-[0.98]',
      timeClass: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]',
      badgeClass: 'font-medium text-[#a8ecc5]',
      subClass: 'text-[#d5e8dd]',
      dotClass: 'bg-[#7ee0a8]',
    };
  }

  return {
    kind: 'open',
    disabled: false,
    showPhoto: true,
    badgeLabel: hourlyLabel,
    subLabel: sessionLabel,
    cardClass:
      'hud-border-ink bg-[#1b221e] text-[#faf6ec] cursor-pointer',
    timeClass: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]',
    badgeClass: 'font-medium text-[#faf6ec]',
    subClass: 'text-[#dfd9cc]',
    dotClass: 'bg-[#4ade80]',
  };
}
