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
  Users,
  ArrowUpDown,
} from 'lucide-react';
import {
  fetchCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from '../store/slices/customerSlice';
import { fetchSalesExecutives } from '../store/slices/employeeSlice';
import { addToast } from '../store/slices/uiSlice';
import { downloadCsvFromApi } from '../api/axiosClient';
import { formatCurrency, formatDate } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import CustomerFormModal from '../components/customers/CustomerFormModal';

export default function CustomersPage() {
  const dispatch = useDispatch();
  const { items, industries, pagination, loading } = useSelector((state) => state.customers);
  const executives = useSelector((state) => state.employees.salesExecutives);
  const currentUser = useSelector((state) => state.auth.user);

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    industry: 'all',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deletingCustomer, setDeletingCustomer] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadCustomers = useCallback(() => {
    dispatch(fetchCustomers(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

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
      if (editingCustomer) {
        const res = await dispatch(updateCustomer({ id: editingCustomer._id, payload }));
        if (updateCustomer.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Customer updated successfully' }));
          setModalOpen(false);
          setEditingCustomer(null);
        } else {
          dispatch(addToast({ type: 'error', message: res.payload || 'Failed to update customer' }));
        }
      } else {
        const res = await dispatch(createCustomer(payload));
        if (createCustomer.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Customer created successfully' }));
          setModalOpen(false);
          loadCustomers();
        } else {
          dispatch(addToast({ type: 'error', message: res.payload || 'Failed to create customer' }));
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingCustomer) return;
    setSubmitting(true);
    try {
      const res = await dispatch(deleteCustomer(deletingCustomer._id));
      if (deleteCustomer.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Customer deleted' }));
        setDeletingCustomer(null);
      } else {
        dispatch(addToast({ type: 'error', message: res.payload || 'Unable to delete customer' }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await downloadCsvFromApi('/customers/export', filters, 'clientpro-customers.csv');
      dispatch(addToast({ type: 'success', message: 'Customer CSV exported' }));
    } catch {
      dispatch(addToast({ type: 'error', message: 'CSV export failed' }));
    }
  };

  const canDelete = ['admin', 'manager'].includes(currentUser?.role);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage client accounts, lifetime value, notes, and interaction history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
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
              setEditingCustomer(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
            placeholder="Search by name, company, email, or phone..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="vip">VIP</option>
          <option value="inactive">Inactive</option>
          <option value="churned">Churned</option>
        </select>
        <select
          value={filters.industry}
          onChange={(e) => setFilters((p) => ({ ...p, industry: e.target.value, page: 1 }))}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Industries</option>
          {industries.map((ind) => (
            <option key={ind} value={ind}>
              {ind}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {!loading && items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Try adjusting your search or filter criteria, or add a new customer."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingCustomer(null);
                setModalOpen(true);
              }}
              className="px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700"
            >
              Add First Customer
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
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Customer <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('company')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Company &amp; Industry <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('lifetimeValue')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Lifetime Value <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Assigned To</th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('createdAt')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Added <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((customer) => (
                  <tr key={customer._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/customers/${customer._id}`}
                        className="font-semibold text-slate-900 hover:text-brand-600"
                      >
                        {customer.name}
                      </Link>
                      <p className="text-xs text-slate-500">{customer.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">{customer.company}</p>
                      <p className="text-xs text-slate-500">{customer.industry || '—'}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge status={customer.status}>{customer.status}</Badge>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {formatCurrency(customer.lifetimeValue)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {customer.assignedTo?.name || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatDate(customer.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/customers/${customer._id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomer(customer);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50"
                          title="Edit Customer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeletingCustomer(customer)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                            title="Delete Customer"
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

      <CustomerFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingCustomer(null);
        }}
        onSubmit={handleSave}
        initialData={editingCustomer}
        executives={executives}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingCustomer)}
        onClose={() => setDeletingCustomer(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        message={`Are you sure you want to delete ${deletingCustomer?.name} (${deletingCustomer?.company})? Associated notes and reminders will also be removed.`}
        loading={submitting}
      />
    </div>
  );
}
