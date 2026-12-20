import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Globe,
  MapPin,
  Edit2,
  BellPlus,
  CheckCircle2,
  Clock,
  DollarSign,
} from 'lucide-react';
import {
  fetchCustomerDetail,
  updateCustomer,
  clearCustomerDetail,
} from '../store/slices/customerSlice';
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
import CustomerFormModal from '../components/customers/CustomerFormModal';
import ReminderFormModal from '../components/reminders/ReminderFormModal';
import ActivityTimelinePanel from '../components/activities/ActivityTimelinePanel';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { detail, detailLoading } = useSelector((state) => state.customers);
  const executives = useSelector((state) => state.employees.salesExecutives);
  const currentUser = useSelector((state) => state.auth.user);

  const [editOpen, setEditOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dispatch(fetchCustomerDetail(id));
    dispatch(fetchSalesExecutives());
    return () => {
      dispatch(clearCustomerDetail());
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

  const { customer, leads = [], activities = [], reminders = [] } = detail;

  const handleUpdateCustomer = async (payload) => {
    setSubmitting(true);
    try {
      const res = await dispatch(updateCustomer({ id: customer._id, payload }));
      if (updateCustomer.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Customer updated' }));
        setEditOpen(false);
        dispatch(fetchCustomerDetail(id));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddActivity = async (payload) => {
    const res = await dispatch(createActivity({ ...payload, customer: customer._id }));
    if (createActivity.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Interaction logged' }));
      dispatch(fetchCustomerDetail(id));
    }
  };

  const handleDeleteActivity = async (activityId) => {
    const res = await dispatch(deleteActivity(activityId));
    if (deleteActivity.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Activity removed' }));
      dispatch(fetchCustomerDetail(id));
    }
  };

  const handleCreateReminder = async (payload) => {
    setSubmitting(true);
    try {
      const res = await dispatch(createReminder(payload));
      if (createReminder.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Follow-up reminder scheduled' }));
        setReminderOpen(false);
        dispatch(fetchCustomerDetail(id));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleReminder = async (reminderId) => {
    await dispatch(toggleCompleteReminder(reminderId));
    dispatch(fetchCustomerDetail(id));
  };

  const fullAddress = [
    customer.address?.street,
    customer.address?.city,
    customer.address?.state,
    customer.address?.country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Customers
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
            Edit Customer
          </button>
        </div>
      </div>

      {/* Customer Summary Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{customer.name}</h1>
              <Badge status={customer.status}>{customer.status}</Badge>
            </div>
            <p className="text-sm text-slate-600 flex items-center gap-2 mt-1">
              <Building2 className="w-4 h-4 text-slate-400" />
              {customer.company} &bull; {customer.industry || 'General'}
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Lifetime Value
              </p>
              <p className="text-2xl font-bold text-emerald-600 flex items-center gap-1">
                <DollarSign className="w-5 h-5" />
                {formatCurrency(customer.lifetimeValue).replace('$', '')}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account Owner
              </p>
              <p className="text-sm font-semibold text-slate-800 mt-1">
                {customer.assignedTo?.name || 'Unassigned'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-slate-400" />
            <span className="truncate">{customer.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-slate-400" />
            <span>{customer.phone || 'No phone'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-slate-400" />
            <span className="truncate">{customer.website || 'No website'}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">{fullAddress || 'No address'}</span>
          </div>
        </div>

        {customer.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {customer.tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-600"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Main 2-column detail workspace */}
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
          {/* Reminders Panel */}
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

          {/* Associated Leads/Deals */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Associated Deals ({leads.length})
            </h3>
            {leads.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No linked deals yet.</p>
            ) : (
              <div className="space-y-2.5">
                {leads.map((lead) => (
                  <Link
                    key={lead._id}
                    to={`/leads/${lead._id}`}
                    className="block p-3 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{lead.title}</p>
                      <span className="text-xs font-bold text-slate-800">
                        {formatCurrency(lead.value)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1.5">
                      <Badge status={lead.stage}>
                        {PIPELINE_STAGE_META[lead.stage]?.label || lead.stage}
                      </Badge>
                      <span className="text-xs text-slate-500">{lead.assignedTo?.name || 'Unassigned'}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <CustomerFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateCustomer}
        initialData={customer}
        executives={executives}
        submitting={submitting}
      />

      <ReminderFormModal
        isOpen={reminderOpen}
        onClose={() => setReminderOpen(false)}
        onSubmit={handleCreateReminder}
        customerId={customer._id}
        submitting={submitting}
      />
    </div>
  );
}
