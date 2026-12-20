import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Download, TrendingUp, Award, PieChart as PieIcon } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { fetchAnalyticsOverview } from '../store/slices/analyticsSlice';
import { downloadCsvFromApi } from '../api/axiosClient';
import { addToast } from '../store/slices/uiSlice';
import { formatCurrency, PIPELINE_STAGE_META } from '../utils/formatters';

const PIE_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#64748b'];

export default function AnalyticsPage() {
  const dispatch = useDispatch();
  const { overview, loading } = useSelector((state) => state.analytics);

  useEffect(() => {
    dispatch(fetchAnalyticsOverview());
  }, [dispatch]);

  const handleExport = async (type, filename) => {
    try {
      await downloadCsvFromApi('/analytics/export', { type }, filename);
      dispatch(addToast({ type: 'success', message: `Exported ${filename}` }));
    } catch {
      dispatch(addToast({ type: 'error', message: 'Report export failed' }));
    }
  };

  if (loading && !overview) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-slate-200 rounded-2xl" />
          <div className="h-80 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  const kpis = overview?.kpis || {};
  const stageData = (overview?.pipelineByStage || []).map((s) => ({
    ...s,
    label: PIPELINE_STAGE_META[s.stage]?.label || s.stage,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics &amp; Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Visualize revenue velocity, conversion efficiency, and export CSV reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport('sales_performance', 'clientpro-sales-performance.csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Sales Report CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('leads', 'clientpro-leads-report.csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Leads CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('customers', 'clientpro-customers-report.csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Customers CSV
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Win Rate</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{kpis.conversionRate || 0}%</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Won Revenue</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {formatCurrency(kpis.wonRevenue)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Open Pipeline</p>
          <p className="text-2xl font-bold text-brand-600 mt-1">
            {formatCurrency(kpis.pipelineValue)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Total Deals</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{kpis.totalLeads || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue & New Deals */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">Monthly Revenue Trajectory</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview?.monthlyRevenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Closed Revenue"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="pipelineAdded"
                  name="New Pipeline"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Leads by Source */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <PieIcon className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">Lead Acquisition Sources</h2>
          </div>
          <div className="h-72 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overview?.leadsBySource || []}
                  dataKey="count"
                  nameKey="source"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={4}
                  label={({ source, count }) => `${source} (${count})`}
                >
                  {(overview?.leadsBySource || []).map((entry, idx) => (
                    <Cell key={entry.source} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pipeline Stage Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Pipeline Deal Count &amp; Value by Stage
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Bar dataKey="totalValue" name="Stage Value" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Executive Target Comparison */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Sales Executive Revenue vs Target
            </h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview?.topExecutives || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend />
                <Bar dataKey="wonRevenue" name="Won Revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="monthlyTarget" name="Target" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
