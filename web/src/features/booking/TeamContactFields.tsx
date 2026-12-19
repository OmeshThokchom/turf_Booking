interface TeamContactFieldsProps {
  idPrefix: string;
  teamName: string;
  onTeamNameChange: (v: string) => void;
  customerName: string;
  onCustomerNameChange: (v: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (v: string) => void;
  customerNotes: string;
  onCustomerNotesChange: (v: string) => void;
  twoColumn?: boolean;
}

export function TeamContactFields({
  idPrefix,
  teamName,
  onTeamNameChange,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  customerNotes,
  onCustomerNotesChange,
  twoColumn = false,
}: TeamContactFieldsProps) {
  const inputCls =
    'w-full h-10 hud-cell hud-outline hud-border-ink-soft bg-[#f4efe2] px-3.5 text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:outline-none';

  return (
    <div className={twoColumn ? 'grid grid-cols-2 gap-3' : 'space-y-3'}>
      <div className={twoColumn ? 'col-span-2' : ''}>
        <label htmlFor={`${idPrefix}-team`} className="block text-xs text-[#6d6356] mb-1">
          Team or club name
        </label>
        <input
          id={`${idPrefix}-team`}
          type="text"
          placeholder="Mayang Imphal FC (optional)"
          value={teamName}
          onChange={(e) => onTeamNameChange(e.target.value)}
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-captain`} className="block text-xs text-[#6d6356] mb-1">
          Captain / contact name
        </label>
        <input
          id={`${idPrefix}-captain`}
          type="text"
          required
          placeholder="Sanatomba Singh"
          value={customerName}
          onChange={(e) => onCustomerNameChange(e.target.value)}
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-whatsapp`} className="block text-xs text-[#6d6356] mb-1">
          WhatsApp number
        </label>
        <div className="flex hud-cell hud-outline hud-border-ink-soft bg-[#f4efe2] overflow-hidden">
          <span className="inline-flex h-10 items-center border-r border-[#221f1b]/14 bg-[#e8e0ce] px-3 font-wc-mono text-xs text-[#5c5347]">
            +91
          </span>
          <input
            id={`${idPrefix}-whatsapp`}
            type="tel"
            required
            inputMode="numeric"
            placeholder="9876543210"
            value={customerPhone}
            onChange={(e) => onCustomerPhoneChange(e.target.value)}
            className="w-full h-10 bg-transparent px-3.5 font-wc-mono text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:outline-none"
          />
        </div>
      </div>

      <div className={twoColumn ? 'col-span-2' : ''}>
        <label htmlFor={`${idPrefix}-notes`} className="block text-xs text-[#6d6356] mb-1">
          Notes (optional)
        </label>
        <input
          id={`${idPrefix}-notes`}
          type="text"
          placeholder="Extra bibs, match ball"
          value={customerNotes}
          onChange={(e) => onCustomerNotesChange(e.target.value)}
          className={inputCls}
        />
      </div>
    </div>
  );
}
