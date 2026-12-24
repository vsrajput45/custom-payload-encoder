import type { DetectionState } from '../types/lab';

interface StatusBadgeProps {
  status: DetectionState | 'VERIFIED' | 'FAILED' | 'DISPLAY-ONLY' | string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  let style = 'border-[#8293AA]/35 bg-[#8293AA]/10 text-[#8293AA]';

  if (status === 'DETECTED' || status === 'FAILED') {
    style = 'border-[#FF5263]/45 bg-[#FF5263]/15 text-[#FF5263]';
  } else if (status === 'NOT DETECTED' || status === 'VERIFIED' || status === 'PASSED') {
    style = 'border-[#18C98B]/45 bg-[#18C98B]/15 text-[#18C98B]';
  } else if (status === 'PARTIALLY MATCHED') {
    style = 'border-[#FFB547]/45 bg-[#FFB547]/15 text-[#FFB547]';
  } else if (status === 'UNABLE TO INSPECT') {
    style = 'border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#C4B5FD]';
  } else if (status === 'DISPLAY-ONLY') {
    style = 'border-[#00C8FF]/45 bg-[#00C8FF]/15 text-[#00C8FF]';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
