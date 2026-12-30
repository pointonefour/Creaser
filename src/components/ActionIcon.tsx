import { Settings } from 'lucide-react';
import type { LucideProps } from 'lucide-react';

export function ActionIcon({ kind, ...props }: LucideProps & { kind: 'export' | 'save' | 'settings' }) {
  if (kind === 'settings') return <Settings {...props} className={`action-icon icon-gear ${props.className ?? ''}`} />;
  if (kind === 'save') return (
    <svg {...props} className={`action-icon icon-save ${props.className ?? ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 3h13l4 4v14H4z" />
      <path d="M8 3v6h9V3" />
      <path className="save-detail" d="M8 21v-8h9v8" />
    </svg>
  );
  return (
    <svg {...props} className={`action-icon icon-export ${props.className ?? ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 5H4v15h13v-5" />
      <g className="export-arrow"><path d="M10 13 21 3M15 3h6v6" /></g>
    </svg>
  );
}
