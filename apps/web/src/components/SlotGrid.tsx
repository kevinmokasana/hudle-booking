import { formatTime } from '../lib/format';
import { Slot, SlotStatus } from '../lib/types';

const STYLE: Record<SlotStatus, string> = {
  AVAILABLE:
    'border-brand-500 bg-white text-brand-800 hover:bg-brand-50 active:bg-brand-100 cursor-pointer',
  BOOKED: 'border-slate-200 bg-slate-100 text-slate-400 line-through cursor-not-allowed',
  BLOCKED:
    'border-amber-200 bg-[repeating-linear-gradient(135deg,#fffbeb_0,#fffbeb_6px,#fef3c7_6px,#fef3c7_12px)] text-amber-700 cursor-not-allowed',
  PAST: 'border-slate-200 bg-white text-slate-300 cursor-not-allowed',
};

const LABEL: Record<SlotStatus, string> = {
  AVAILABLE: 'Available',
  BOOKED: 'Booked',
  BLOCKED: 'Blocked',
  PAST: 'Past',
};

export function SlotGrid({
  slots,
  selectedId,
  onSelect,
}: {
  slots: Slot[];
  selectedId?: number | null;
  onSelect: (slot: Slot) => void;
}) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
      {slots.map((slot) => {
        const selected = slot.id === selectedId;
        return (
          <li key={slot.id}>
            <button
              type="button"
              disabled={!slot.available}
              onClick={() => onSelect(slot)}
              aria-pressed={selected}
              aria-label={`${formatTime(slot.startsAt)} to ${formatTime(slot.endsAt)}, ${LABEL[slot.status]}`}
              className={`flex min-h-14 w-full flex-col items-center justify-center rounded-lg border-2 px-1 py-2 text-sm font-semibold transition ${
                STYLE[slot.status]
              } ${selected ? '!bg-brand-600 !text-white ring-2 ring-brand-200' : ''}`}
            >
              <span>{formatTime(slot.startsAt)}</span>
              <span className="text-[11px] font-medium no-underline opacity-80">
                {slot.status === 'AVAILABLE' ? `to ${formatTime(slot.endsAt)}` : LABEL[slot.status]}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function SlotLegend() {
  const items: [SlotStatus, string][] = [
    ['AVAILABLE', 'border-brand-500 bg-white'],
    ['BOOKED', 'border-slate-200 bg-slate-100'],
    ['BLOCKED', 'border-amber-200 bg-amber-100'],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {items.map(([status, cls]) => (
        <li key={status} className="flex items-center gap-1.5">
          <span className={`inline-block h-3.5 w-3.5 rounded border-2 ${cls}`} aria-hidden="true" />
          {LABEL[status]}
        </li>
      ))}
    </ul>
  );
}
