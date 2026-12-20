import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Eye,
  Target,
  Kanban,
  ArrowUpDown,
} from 'lucide-react';
import {
  fetchLeads,
  createLead,
  updateLead,
  updateLeadStatus,
  assignLead,
  deleteLead,
} from '../store/slices/leadSlice';
import { fetchSalesExecutives } from '../store/slices/employeeSlice';
import { addToast } from '../store/slices/uiSlice';
import { downloadCsvFromApi } from '../api/axiosClient';
import { formatCurrency, formatDate, PIPELINE_STAGE_META } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import LeadFormModal from '../components/leads/LeadFormModal';

export default function LeadsPage() {
  const dispatch = useDispatch();
  const { items, pagination, loading } = useSelector((state) => state.leads);
  const executives = useSelector((state) => state.employees.salesExecutives);
  const currentUser = useSelector((state) => state.auth.user);

  const [filters, setFilters] = useState({
    search: '',
    stage: 'all',
    priority: 'all',
    assignedTo: 'all',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const canManageAssignments = ['admin', 'manager'].includes(currentUser?.role);

  const loadLeads = useCallback(() => {
    dispatch(fetchLeads(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    dispatch(fetchSalesExecutives());
  }, [dispatch]);

  const handleSort = (field) => {
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  };

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editingLead) {
        const res = await dispatch(updateLead({ id: editingLead._id, payload }));
        if (updateLead.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Lead updated successfully' }));
          setModalOpen(false);
          setEditingLead(null);
        } else {
          dispatch(addToast({ type: 'error', message: res.payload || 'Update failed' }));
        }
      } else {
        const res = await dispatch(createLead(payload));
        if (createLead.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Lead created successfully' }));
          setModalOpen(false);
          loadLeads();
        } else {
          dispatch(addToast({ type: 'error', message: res.payload || 'Creation failed' }));
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusChange = async (leadId, status) => {
    const res = await dispatch(updateLeadStatus({ id: leadId, status }));
    if (updateLeadStatus.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: `Lead marked as ${status.replace('_', ' ')}` }));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Failed to update status' }));
    }
  };

  const handleAssignExecutive = async (leadId, assignedTo) => {
    const res = await dispatch(assignLead({ id: leadId, assignedTo: assignedTo || null }));
    if (assignLead.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Sales executive assigned' }));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Assignment failed' }));
    }
  };

  const handleDelete = async () => {
    if (!deletingLead) return;
    setSubmitting(true);
    try {
      const res = await dispatch(deleteLead(deletingLead._id));
      if (deleteLead.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Lead deleted' }));
        setDeletingLead(null);
      } else {
        dispatch(addToast({ type: 'error', message: res.payload || 'Delete failed' }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await downloadCsvFromApi('/leads/export', filters, 'clientpro-leads.csv');
      dispatch(addToast({ type: 'success', message: 'Leads CSV exported' }));
    } catch {
      dispatch(addToast({ type: 'error', message: 'CSV export failed' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lead Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track prospects, assign sales executives, and manage deal status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/pipeline"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            <Kanban className="w-4 h-4 text-brand-600" />
            Pipeline View
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingLead(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
            placeholder="Search deals, contacts, companies..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={filters.stage}
          onChange={(e) => setFilters((p) => ({ ...p, stage: e.target.value, page: 1 }))}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Stages</option>
          {Object.entries(PIPELINE_STAGE_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value, page: 1 }))}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select
          value={filters.assignedTo}
          onChange={(e) => setFilters((p) => ({ ...p, assignedTo: e.target.value, page: 1 }))}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Executives</option>
          {executives.map((exec) => (
            <option key={exec._id} value={exec._id}>
              {exec.name}
            </option>
          ))}
        </select>
      </div>

      {!loading && items.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No leads match your filters"
          description="Create a new lead or clear your search filters to view opportunities."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingLead(null);
                setModalOpen(true);
              }}
              className="px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700"
            >
              Create Lead
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('title')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Lead / Deal <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('value')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Value <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Stage</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Sales Executive</th>
                  <th className="py-3.5 px-4">Close Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((lead) => (
                  <tr key={lead._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/leads/${lead._id}`}
                        className="font-semibold text-slate-900 hover:text-brand-600"
                      >
                        {lead.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {lead.contactName} &bull; {lead.company}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {formatCurrency(lead.value)}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge status={lead.stage}>
                        {PIPELINE_STAGE_META[lead.stage]?.label || lead.stage}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={lead.status}
                        onChange={(e) => handleQuickStatusChange(lead._id, e.target.value)}
                        className="text-xs font-medium px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="won">Won</option>
                        <option value="lost">Lost</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge status={lead.priority}>{lead.priority}</Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      {canManageAssignments ? (
                        <select
                          value={lead.assignedTo?._id || ''}
                          onChange={(e) => handleAssignExecutive(lead._id, e.target.value)}
                          className="text-xs font-medium px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 max-w-[160px]"
                        >
                          <option value="">Unassigned</option>
                          {executives.map((exec) => (
                            <option key={exec._id} value={exec._id}>
                              {exec.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-slate-600">
                          {lead.assignedTo?.name || 'Unassigned'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatDate(lead.expectedCloseDate)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/leads/${lead._id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLead(lead);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50"
                          title="Edit Lead"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {canManageAssignments && (
                          <button
                            type="button"
                            onClick={() => setDeletingLead(lead)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                            title="Delete Lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
          />
        </div>
      )}

      <LeadFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingLead(null);
        }}
        onSubmit={handleSave}
        initialData={editingLead}
        executives={executives}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingLead)}
        onClose={() => setDeletingLead(null)}
        onConfirm={handleDelete}
        title="Delete Lead"
        message={`Are you sure you want to delete "${deletingLead?.title}"?`}
        loading={submitting}
      />
    </div>
  );
}
