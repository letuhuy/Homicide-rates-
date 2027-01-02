import { EssayReadingMode } from './types';

interface ModeToggleProps {
  mode: EssayReadingMode;
  onChange: (mode: EssayReadingMode) => void;
}

/** Discreet segmented Read / Collaborate switch matching the essay's warm editorial style */
export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Essay reading mode"
      className="inline-flex items-center border border-[#E8E3D5] rounded-full p-0.5 bg-[#FFFDF5] text-[12px]"
    >
      <button
        type="button"
        aria-pressed={mode === 'read'}
        onClick={() => onChange('read')}
        className={`px-3 py-1 rounded-full transition-colors whitespace-nowrap ${
          mode === 'read'
            ? 'bg-[#303438] text-[#FFFDF5] font-medium'
            : 'text-[#7E8387] hover:text-[#303438]'
        }`}
      >
        Read
      </button>
      <button
        type="button"
        aria-pressed={mode === 'collaborate'}
        onClick={() => onChange('collaborate')}
        className={`px-3 py-1 rounded-full transition-colors whitespace-nowrap ${
          mode === 'collaborate'
            ? 'bg-[#246D78] text-[#FFFDF5] font-medium'
            : 'text-[#7E8387] hover:text-[#303438]'
        }`}
      >
        Collaborate
      </button>
    </div>
  );
}
