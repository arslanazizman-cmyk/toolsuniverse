import { Trash2 } from 'lucide-react';

interface ClearButtonProps {
  onClick: () => void;
  label?: string;
  className?: string;
  ariaLabel?: string;
}

/**
 * Distinct, permanently visible Clear action button used across all text-writing
 * workspaces so it stands apart from white secondary buttons and red primary CTAs.
 */
export function ClearButton({
  onClick,
  label = 'Clear',
  className = '',
  ariaLabel,
}: ClearButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#9A3412] bg-[#C2410C] px-3 py-1 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#9A3412] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/35 active:bg-[#7C2D12] ${className}`}
    >
      <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
