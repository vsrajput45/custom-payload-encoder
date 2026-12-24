import type { DetectionState } from '../types/lab';

interface StatusBadgeProps {
  status: DetectionState | 'VERIFIED' | 'FAILED' | 'DISPLAY-ONLY' | 'READY' | string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  let dotColor = 'bg-[#8B949E]';
  let textColor = 'text-[#8B949E]';

  if (status === 'DETECTED' || status === 'FAILED') {
    dotColor = 'bg-[#F85149]';
    textColor = 'text-[#F85149]';
  } else if (
    status === 'NOT DETECTED' ||
    status === 'VERIFIED' ||
    status === 'PASSED' ||
    status === 'READY' ||
    status === 'COMPLETED'
  ) {
    dotColor = 'bg-[#3FB950]';
    textColor = 'text-[#3FB950]';
  } else if (status === 'PARTIALLY MATCHED') {
    dotColor = 'bg-[#D29922]';
    textColor = 'text-[#D29922]';
  } else if (status === 'DISPLAY-ONLY') {
    dotColor = 'bg-[#2F81F7]';
    textColor = 'text-[#E6EDF3]';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-[12px] font-medium ${textColor}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
