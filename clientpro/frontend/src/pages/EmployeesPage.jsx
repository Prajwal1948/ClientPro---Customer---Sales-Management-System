import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Search, Edit2, Trash2, UserCheck } from 'lucide-react';
import {
  fetchEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from '../store/slices/employeeSlice';
import { addToast } from '../store/slices/uiSlice';
import { formatCurrency } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import EmployeeFormModal from '../components/employees/EmployeeFormModal';

export default function EmployeesPage() {
  const dispatch = useDispatch();
  const { items, pagination, loading } = useSelector((state) => state.employees);
  const currentUser = useSelector((state) => state.auth.user);

  const [filters, setFilters] = useState({
    search: '',
    department: 'all',
    status: 'all',
    page: 1,
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [deletingEmployee, setDeletingEmployee] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const canCreateOrEdit = ['admin', 'manager'].includes(currentUser?.role);
  const canDelete = currentUser?.role === 'admin';

  const loadEmployees = useCallback(() => {
    dispatch(fetchEmployees(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editingEmployee) {
        const res = await dispatch(updateEmployee({ id: editingEmployee._id, payload }));
        if (updateEmployee.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Employee updated' }));
          setModalOpen(false);
          setEditingEmployee(null);
        } else {
          dispatch(addToast({ type: 'error', message: res.payload || 'Update failed' }));
        }
      } else {
        const res = await dispatch(createEmployee(payload));
        if (createEmployee.fulfilled.match(res)) {
          dispatch(addToast({ type: 'success', message: 'Team member added' }));
          setModalOpen(false);
          loadEmployees();
        } else {
          dispatch(addToast({ type: 'error', message: res.payload || 'Creation failed' }));
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingEmployee) return;
    setSubmitting(true);
    try {
      const res = await dispatch(deleteEmployee(deletingEmployee._id));
      if (deleteEmployee.fulfilled.match(res)) {
        dispatch(addToast({ type: 'success', message: 'Employee removed' }));
        setDeletingEmployee(null);
      } else {
        dispatch(addToast({ type: 'error', message: res.payload || 'Delete failed' }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employee &amp; Team Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track sales executives, territories, monthly targets, and closed revenue.
          </p>
        </div>
        {canCreateOrEdit && (
          <button
            type="button"
            onClick={() => {
              setEditingEmployee(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Employee
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
            placeholder="Search name, code, territory..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={filters.department}
          onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value, page: 1 }))}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Departments</option>
          <option value="Sales">Sales</option>
          <option value="Marketing">Marketing</option>
          <option value="Customer Success">Customer Success</option>
          <option value="Operations">Operations</option>
          <option value="Management">Management</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="on_leave">On Leave</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {!loading && items.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No employees found"
          description="Adjust your filters or add a new team member."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Employee</th>
                  <th className="py-3.5 px-4">Role &amp; Dept</th>
                  <th className="py-3.5 px-4">Territory</th>
                  <th className="py-3.5 px-4">Deals / Won</th>
                  <th className="py-3.5 px-4">Closed vs Target</th>
                  <th className="py-3.5 px-4">Status</th>
                  {canCreateOrEdit && <th className="py-3.5 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((emp) => {
                  const wonRev = emp.stats?.wonRevenue || 0;
                  const target = emp.monthlyTarget || 1;
                  const pct = Math.min(100, Math.round((wonRev / target) * 100));

                  return (
                    <tr key={emp._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: emp.avatarColor || '#4f46e5' }}
                          >
                            {emp.name?.charAt(0)}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{emp.name}</p>
                            <p className="text-xs text-slate-500">
                              {emp.employeeCode} &bull; {emp.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800">{emp.designation}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs text-slate-500">{emp.department}</span>
                          <Badge status={emp.role}>{emp.role.replace('_', ' ')}</Badge>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{emp.territory}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-900">
                          {emp.stats?.totalLeads || 0}
                        </span>{' '}
                        <span className="text-xs text-emerald-600 font-medium">
                          ({emp.stats?.wonLeads || 0} won)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-slate-800">
                            {formatCurrency(wonRev)}
                          </span>
                          <span className="text-slate-500">/ {formatCurrency(emp.monthlyTarget)}</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand-600 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge status={emp.status}>{emp.status.replace('_', ' ')}</Badge>
                      </td>
                      {canCreateOrEdit && (
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEmployee(emp);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeletingEmployee(emp)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
          />
        </div>
      )}

      <EmployeeFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingEmployee(null);
        }}
        onSubmit={handleSave}
        initialData={editingEmployee}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingEmployee)}
        onClose={() => setDeletingEmployee(null)}
        onConfirm={handleDelete}
        title="Remove Team Member"
        message={`Remove ${deletingEmployee?.name} (${deletingEmployee?.employeeCode})? Assigned leads and customers will become unassigned.`}
        loading={submitting}
      />
    </div>
  );
}
