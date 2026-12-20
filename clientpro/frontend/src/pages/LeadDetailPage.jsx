import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Edit2,
  BellPlus,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  fetchLeadDetail,
  updateLead,
  updateLeadStage,
  assignLead,
  clearLeadDetail,
} from '../store/slices/leadSlice';
import { fetchSalesExecutives } from '../store/slices/employeeSlice';
import { createActivity, deleteActivity } from '../store/slices/activitySlice';
import { createReminder, toggleCompleteReminder } from '../store/slices/reminderSlice';
import { addToast } from '../store/slices/uiSlice';
import {
  formatCurrency,
  formatDate,
  formatRelativeDue,
  PIPELINE_STAGE_META,
} from '../utils/formatters';
import Badge from '../components/common/Badge';
import LeadFormModal from '../components/leads/LeadFormModal';
import ReminderFormModal from '../components/reminders/ReminderFormModal';
import ActivityTimelinePanel from '../components/activities/ActivityTimelinePanel';

const STAGES = Object.keys(PIPELINE_STAGE_META);

export default function LeadDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { detail, detailLoading } = useSelector((state) => state.leads);
  const executives = useSelector((state) => state.employees.salesExecutives);
  const currentUser = useSelector((state) => state.auth.user);

  const [editOpen, setEditOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canManageAssignments = ['admin', 'manager'].includes(currentUser?.role);

  useEffect(() => {
    dispatch(fetchLeadDetail(id));
    dispatch(fetchSalesExecutives());
    return () => {
      dispatch(clearLeadDetail());
    };
  }, [dispatch, id]);

  if (detailLoading || !detail) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="h-44 bg-slate-200 rounded-2xl" />
        <div className="h-96 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  const { lead, activities = [], reminders = [] } = detail;

  const handleStageSelect = async (stage) => {
    if (stage === lead.stage) return;
    const res = await dispatch(updateLeadStage({ id: lead._id, stage }));
    if (updateLeadStage.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: `Moved to ${PIPELINE_STAGE_META[stage].label}` }));
      dispatch(fetchLeadDetail(id));
    }
  };

  const handleAssign = async (assignedTo) => {
    const res = await dispatch(assignLead({ id: lead._id, assignedTo: assignedTo || null }));
    if (assignLead.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Executive assigned' }));
      dispatch(fetchLeadDetail(id));
    }
  };

  const handleUpdateLead = async (payload) => {
    setSubmitting(true);
    try {
      const res = await dispatch(updateLead({ id: lead._id, payload }));
      if (updateLead.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Lead updated' }));
        setEditOpen(false);
        dispatch(fetchLeadDetail(id));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddActivity = async (payload) => {
    const res = await dispatch(createActivity({ ...payload, lead: lead._id }));
    if (createActivity.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Activity logged' }));
      dispatch(fetchLeadDetail(id));
    }
  };

  const handleDeleteActivity = async (activityId) => {
    const res = await dispatch(deleteActivity(activityId));
    if (deleteActivity.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Activity deleted' }));
      dispatch(fetchLeadDetail(id));
    }
  };

  const handleCreateReminder = async (payload) => {
    setSubmitting(true);
    try {
      const res = await dispatch(createReminder(payload));
      if (createReminder.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Follow-up scheduled' }));
        setReminderOpen(false);
        dispatch(fetchLeadDetail(id));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleReminder = async (reminderId) => {
    await dispatch(toggleCompleteReminder(reminderId));
    dispatch(fetchLeadDetail(id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/leads')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Leads
        </button>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setReminderOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <BellPlus className="w-4 h-4 text-brand-600" />
            Add Follow-up
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700"
          >
            <Edit2 className="w-4 h-4" />
            Edit Lead
          </button>
        </div>
      </div>

      {/* Lead Header & Stage Progress */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{lead.title}</h1>
              <Badge status={lead.priority}>{lead.priority}</Badge>
              <Badge status={lead.status}>{lead.status.replace('_', ' ')}</Badge>
            </div>
            <p className="text-sm text-slate-600 flex items-center gap-2 mt-1">
              <Building2 className="w-4 h-4 text-slate-400" />
              {lead.contactName} at {lead.company}
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Deal Value
              </p>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(lead.value)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Win Probability
              </p>
              <p className="text-2xl font-bold text-brand-600">{lead.probability}%</p>
            </div>
          </div>
        </div>

        {/* Interactive Pipeline Stage Stepper */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Pipeline Stage
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {STAGES.map((stageKey) => {
              const active = lead.stage === stageKey;
              return (
                <button
                  key={stageKey}
                  type="button"
                  onClick={() => handleStageSelect(stageKey)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {PIPELINE_STAGE_META[stageKey].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-slate-400" />
            <span className="truncate">{lead.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-slate-400" />
            <span>{lead.phone || 'No phone'}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Expected Close</span>
            <span className="font-medium text-slate-800">{formatDate(lead.expectedCloseDate)}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Assigned Sales Executive</span>
            {canManageAssignments ? (
              <select
                value={lead.assignedTo?._id || ''}
                onChange={(e) => handleAssign(e.target.value)}
                className="mt-0.5 text-sm font-medium px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800"
              >
                <option value="">Unassigned</option>
                {executives.map((exec) => (
                  <option key={exec._id} value={exec._id}>
                    {exec.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-medium text-slate-800">
                {lead.assignedTo?.name || 'Unassigned'}
              </span>
            )}
          </div>
        </div>

        {lead.customer && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between">
            <span>
              Linked Customer: <strong>{lead.customer.name}</strong> ({lead.customer.company})
            </span>
            <Link
              to={`/customers/${lead.customer._id}`}
              className="text-xs font-semibold underline hover:text-emerald-900"
            >
              View Customer Profile &rarr;
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <ActivityTimelinePanel
            activities={activities}
            onAddActivity={handleAddActivity}
            onDeleteActivity={handleDeleteActivity}
            currentUser={currentUser}
          />
        </div>

        <div className="space-y-6">
          {lead.notes && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Deal Summary</h3>
              <p className="text-sm text-slate-600 whitespace-pre-line">{lead.notes}</p>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Follow-up Reminders ({reminders.length})
              </h3>
              <button
                type="button"
                onClick={() => setReminderOpen(true)}
                className="text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                + Add
              </button>
            </div>
            {reminders.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No follow-ups scheduled.</p>
            ) : (
              <div className="space-y-2.5">
                {reminders.map((rem) => {
                  const due = formatRelativeDue(rem.dueDate);
                  return (
                    <div
                      key={rem._id}
                      className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-100 bg-slate-50/70"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleReminder(rem._id)}
                        className={`mt-0.5 ${
                          rem.status === 'completed'
                            ? 'text-emerald-600'
                            : 'text-slate-400 hover:text-emerald-600'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            rem.status === 'completed'
                              ? 'line-through text-slate-400'
                              : 'text-slate-800'
                          }`}
                        >
                          {rem.title}
                        </p>
                        <p
                          className={`text-xs mt-0.5 flex items-center gap-1 ${
                            rem.status !== 'completed' && due.isOverdue
                              ? 'text-rose-600'
                              : 'text-slate-500'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {formatDate(rem.dueDate)} ({due.text})
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <LeadFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateLead}
        initialData={lead}
        executives={executives}
        submitting={submitting}
      />

      <ReminderFormModal
        isOpen={reminderOpen}
        onClose={() => setReminderOpen(false)}
        onSubmit={handleCreateReminder}
        leadId={lead._id}
        submitting={submitting}
      />
    </div>
  );
}
