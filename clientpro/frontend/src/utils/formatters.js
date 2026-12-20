export const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const formatRelativeDue = (dateStr) => {
  if (!dateStr) return { text: 'No date', isOverdue: false };
  const due = new Date(dateStr);
  const now = new Date();
  const diffMs = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    const overdueDays = Math.abs(Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    return {
      text: overdueDays === 0 ? 'Overdue today' : `${overdueDays}d overdue`,
      isOverdue: true,
    };
  }
  if (diffDays === 0) return { text: 'Due today', isOverdue: false };
  if (diffDays === 1) return { text: 'Due tomorrow', isOverdue: false };
  return { text: `In ${diffDays} days`, isOverdue: false };
};

export const PIPELINE_STAGE_META = {
  new: { label: 'New', color: 'bg-slate-100 text-slate-700 border-slate-300', dot: 'bg-slate-500' },
  contacted: { label: 'Contacted', color: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  qualified: { label: 'Qualified', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  proposal: { label: 'Proposal', color: 'bg-violet-50 text-violet-700 border-violet-200', dot: 'bg-violet-500' },
  negotiation: { label: 'Negotiation', color: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  won: { label: 'Closed Won', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  lost: { label: 'Closed Lost', color: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
};

export const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'CP';
