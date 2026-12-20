import React, { useState } from 'react';
import {
  MessageSquarePlus,
  PhoneCall,
  Mail,
  Calendar,
  FileText,
  ArrowRightLeft,
  UserPlus,
  Trash2,
} from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

const TYPE_META = {
  note: { label: 'Note', icon: FileText, bg: 'bg-slate-100 text-slate-700' },
  call: { label: 'Call', icon: PhoneCall, bg: 'bg-emerald-100 text-emerald-700' },
  email: { label: 'Email', icon: Mail, bg: 'bg-sky-100 text-sky-700' },
  meeting: { label: 'Meeting', icon: Calendar, bg: 'bg-violet-100 text-violet-700' },
  status_change: { label: 'Stage/Status', icon: ArrowRightLeft, bg: 'bg-amber-100 text-amber-700' },
  assignment: { label: 'Assignment', icon: UserPlus, bg: 'bg-indigo-100 text-indigo-700' },
  deal_update: { label: 'Deal Update', icon: FileText, bg: 'bg-brand-100 text-brand-700' },
  follow_up: { label: 'Follow-up', icon: Calendar, bg: 'bg-rose-100 text-rose-700' },
};

export default function ActivityTimelinePanel({
  activities = [],
  onAddActivity,
  onDeleteActivity,
  currentUser,
}) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [form, setForm] = useState({
    type: 'note',
    title: '',
    description: '',
    outcome: '',
    durationMinutes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) return;
    setSubmitting(true);
    try {
      await onAddActivity({
        type: form.type,
        title: form.title.trim(),
        description: form.description.trim(),
        outcome: form.outcome.trim(),
        durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : null,
      });
      setForm({ type: 'note', title: '', description: '', outcome: '', durationMinutes: '' });
    } finally {
      setSubmitting(false);
    }
  };

  const filtered =
    typeFilter === 'all' ? activities : activities.filter((a) => a.type === typeFilter);

  return (
    <div className="space-y-6">
      {/* Add Note / Log Interaction Composer */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-brand-600" />
            Add Note or Log Interaction
          </h4>
          <div className="flex gap-1.5">
            {['note', 'call', 'email', 'meeting'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((p) => ({ ...p, type: t }))}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg capitalize transition-colors ${
                  form.type === t
                    ? 'bg-brand-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          required
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          placeholder={`Subject / ${form.type} summary...`}
          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
        />

        <textarea
          required
          rows={3}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Write detailed notes, comments, or conversation highlights..."
          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
        />

        {(form.type === 'call' || form.type === 'meeting') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={form.outcome}
              onChange={(e) => setForm((p) => ({ ...p, outcome: e.target.value }))}
              placeholder="Outcome (e.g. Demo agreed for Friday)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              type="number"
              min="0"
              value={form.durationMinutes}
              onChange={(e) => setForm((p) => ({ ...p, durationMinutes: e.target.value }))}
              placeholder="Duration (minutes)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : `Log ${form.type}`}
          </button>
        </div>
      </form>

      {/* Filter & Timeline */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h4 className="text-sm font-semibold text-slate-900">
            Interaction History ({filtered.length})
          </h4>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="all">All Activities</option>
            <option value="note">Notes</option>
            <option value="call">Calls</option>
            <option value="email">Emails</option>
            <option value="meeting">Meetings</option>
            <option value="status_change">Stage/Status Changes</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No interaction history recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((act) => {
              const meta = TYPE_META[act.type] || TYPE_META.note;
              const Icon = meta.icon;
              const canDelete =
                currentUser &&
                (['admin', 'manager'].includes(currentUser.role) ||
                  act.createdBy?._id === currentUser._id);

              return (
                <div
                  key={act._id}
                  className="flex gap-3 p-4 rounded-xl bg-white border border-slate-200 shadow-sm"
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${meta.bg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          {meta.label}
                        </span>
                        <h5 className="text-sm font-semibold text-slate-900">{act.title}</h5>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-slate-400">
                          {formatDateTime(act.interactionDate || act.createdAt)}
                        </span>
                        {canDelete && onDeleteActivity && (
                          <button
                            type="button"
                            onClick={() => onDeleteActivity(act._id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Delete note"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{act.description}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                      <span>By {act.createdBy?.name || 'System'}</span>
                      {act.outcome && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                          Outcome: {act.outcome}
                        </span>
                      )}
                      {act.durationMinutes ? <span>Duration: {act.durationMinutes} min</span> : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
