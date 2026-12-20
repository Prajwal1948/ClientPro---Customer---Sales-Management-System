import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Edit2,
  BellRing,
} from 'lucide-react';
import {
  fetchReminders,
  createReminder,
  updateReminder,
  toggleCompleteReminder,
  deleteReminder,
} from '../store/slices/reminderSlice';
import { addToast } from '../store/slices/uiSlice';
import { formatDateTime, formatRelativeDue } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ReminderFormModal from '../components/reminders/ReminderFormModal';

const SCOPES = [
  { key: 'all', label: 'All Reminders' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Completed' },
];

export default function RemindersPage() {
  const dispatch = useDispatch();
  const { items, summary, pagination, loading } = useSelector((state) => state.reminders);

  const [filters, setFilters] = useState({
    search: '',
    scope: 'all',
    priority: 'all',
    type: 'all',
    page: 1,
    limit: 12,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [deletingReminder, setDeletingReminder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadReminders = useCallback(() => {
    dispatch(fetchReminders(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editingReminder) {
        const res = await dispatch(updateReminder({ id: editingReminder._id, payload }));
        if (updateReminder.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Reminder updated' }));
          setModalOpen(false);
          setEditingReminder(null);
          loadReminders();
        }
      } else {
        const res = await dispatch(createReminder(payload));
        if (createReminder.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Reminder scheduled' }));
          setModalOpen(false);
          loadReminders();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    const res = await dispatch(toggleCompleteReminder(id));
    if (toggleCompleteReminder.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Reminder status updated' }));
      loadReminders();
    }
  };

  const handleDelete = async () => {
    if (!deletingReminder) return;
    setSubmitting(true);
    try {
      const res = await dispatch(deleteReminder(deletingReminder._id));
      if (deleteReminder.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Reminder deleted' }));
        setDeletingReminder(null);
        loadReminders();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Follow-up Reminders</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {summary.pendingCount} pending &bull;{' '}
            <span className={summary.overdueCount > 0 ? 'text-rose-600 font-semibold' : ''}>
              {summary.overdueCount} overdue
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingReminder(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Schedule Follow-up
        </button>
      </div>

      {/* Scope Tabs + Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap gap-2">
          {SCOPES.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setFilters((p) => ({ ...p, scope: s.key, page: 1 }))}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-xl transition-colors ${
                filters.scope === s.key
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
              placeholder="Search reminders..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <select
            value={filters.priority}
            onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value, page: 1 }))}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <select
            value={filters.type}
            onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value, page: 1 }))}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Types</option>
            <option value="follow_up">Follow-up</option>
            <option value="call">Call</option>
            <option value="email">Email</option>
            <option value="meeting">Meeting</option>
            <option value="demo">Demo</option>
          </select>
        </div>
      </div>

      {!loading && items.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No follow-up reminders here"
          description="Stay on top of deals and client check-ins by scheduling a reminder."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="divide-y divide-slate-100">
            {items.map((rem) => {
              const due = formatRelativeDue(rem.dueDate);
              const isCompleted = rem.status === 'completed';

              return (
                <div
                  key={rem._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggle(rem._id)}
                      className={`mt-1 transition-colors ${
                        isCompleted ? 'text-emerald-600' : 'text-slate-300 hover:text-emerald-600'
                      }`}
                      title={isCompleted ? 'Reopen reminder' : 'Mark complete'}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-sm font-semibold ${
                            isCompleted ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {rem.title}
                        </h3>
                        <Badge status={rem.priority}>{rem.priority}</Badge>
                        <Badge variant="slate">{rem.type.replace('_', ' ')}</Badge>
                      </div>
                      {rem.description && (
                        <p className="text-xs text-slate-500 mt-1">{rem.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            !isCompleted && due.isOverdue ? 'text-rose-600' : 'text-slate-500'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {formatDateTime(rem.dueDate)} ({due.text})
                        </span>
                        {rem.customer && (
                          <Link
                            to={`/customers/${rem.customer._id}`}
                            className="text-brand-600 hover:underline font-medium"
                          >
                            Customer: {rem.customer.name}
                          </Link>
                        )}
                        {rem.lead && (
                          <Link
                            to={`/leads/${rem.lead._id}`}
                            className="text-brand-600 hover:underline font-medium"
                          >
                            Lead: {rem.lead.title}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pl-8 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingReminder(rem);
                        setModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingReminder(rem)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
          />
        </div>
      )}

      <ReminderFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingReminder(null);
        }}
        onSubmit={handleSave}
        initialData={editingReminder}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingReminder)}
        onClose={() => setDeletingReminder(null)}
        onConfirm={handleDelete}
        title="Delete Reminder"
        message={`Delete reminder "${deletingReminder?.title}"?`}
        loading={submitting}
      />
    </div>
  );
}
