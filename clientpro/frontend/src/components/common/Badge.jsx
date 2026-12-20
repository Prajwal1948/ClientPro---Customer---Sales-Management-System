import React from 'react';

const VARIANT_CLASSES = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  violet: 'bg-violet-50 text-violet-700 border-violet-200',
};

export const STATUS_VARIANT_MAP = {
  active: 'emerald',
  vip: 'violet',
  inactive: 'slate',
  churned: 'rose',
  open: 'sky',
  in_progress: 'indigo',
  won: 'emerald',
  lost: 'rose',
  new: 'slate',
  contacted: 'sky',
  qualified: 'indigo',
  proposal: 'violet',
  negotiation: 'amber',
  low: 'slate',
  medium: 'sky',
  high: 'amber',
  urgent: 'rose',
  pending: 'amber',
  completed: 'emerald',
  cancelled: 'slate',
  on_leave: 'amber',
  admin: 'violet',
  manager: 'indigo',
  sales_executive: 'sky',
  support: 'emerald',
};

export default function Badge({ children, variant, status, className = '' }) {
  const resolvedVariant = variant || STATUS_VARIANT_MAP[status] || 'slate';
  const classes = VARIANT_CLASSES[resolvedVariant] || VARIANT_CLASSES.slate;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${classes} ${className}`}
    >
      {children}
    </span>
  );
}
