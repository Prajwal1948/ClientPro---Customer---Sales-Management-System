import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Users,
  DollarSign,
  TrendingUp,
  Target,
  BellRing,
  CheckCircle2,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { fetchAnalyticsOverview } from '../store/slices/analyticsSlice';
import { toggleCompleteReminder, fetchReminders } from '../store/slices/reminderSlice';
import { addToast } from '../store/slices/uiSlice';
import {
  formatCurrency,
  formatDateTime,
  formatRelativeDue,
  PIPELINE_STAGE_META,
} from '../utils/formatters';
import Badge from '../components/common/Badge';

function KpiCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-2">{value}</p>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { overview, loading } = useSelector((state) => state.analytics);

  useEffect(() => {
    dispatch(fetchAnalyticsOverview());
    dispatch(fetchReminders({ limit: 5 }));
  }, [dispatch]);

  const handleCompleteReminder = async (id) => {
    const res = await dispatch(toggleCompleteReminder(id));
    if (toggleCompleteReminder.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Reminder status updated' }));
      dispatch(fetchAnalyticsOverview());
    }
  };

  if (loading && !overview) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-2xl" />
          ))}
        </div>
        <div className="h-80 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  const kpis = overview?.kpis || {};
  const pipelineData = (overview?.pipelineByStage || []).map((s) => ({
    ...s,
    label: PIPELINE_STAGE_META[s.stage]?.label || s.stage,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Here is your live sales pipeline, customer health, and team performance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/pipeline"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            Open Pipeline
            <ArrowUpRight className="w-4 h-4" />
          </Link>
          <Link
            to="/leads"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-700 shadow-sm"
          >
            Manage Leads
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          title="Closed Won Revenue"
          value={formatCurrency(kpis.wonRevenue)}
          subtitle={`${kpis.wonLeads || 0} deals won (${kpis.conversionRate || 0}% win rate)`}
          icon={DollarSign}
          accent="bg-emerald-50 text-emerald-600"
        />
        <KpiCard
          title="Active Pipeline Value"
          value={formatCurrency(kpis.pipelineValue)}
          subtitle={`${kpis.openLeads || 0} active opportunities`}
          icon={TrendingUp}
          accent="bg-brand-50 text-brand-600"
        />
        <KpiCard
          title="Total Customers"
          value={kpis.totalCustomers || 0}
          subtitle={`${kpis.activeCustomers || 0} active · ${kpis.vipCustomers || 0} VIP`}
          icon={Users}
          accent="bg-sky-50 text-sky-600"
        />
        <KpiCard
          title="Follow-up Reminders"
          value={kpis.pendingReminders || 0}
          subtitle={
            kpis.overdueReminders > 0
              ? `${kpis.overdueReminders} overdue require attention`
              : 'All tasks on schedule'
          }
          icon={BellRing}
          accent={
            kpis.overdueReminders > 0
              ? 'bg-rose-50 text-rose-600'
              : 'bg-amber-50 text-amber-600'
          }
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">6-Month Revenue &amp; Pipeline Trend</h2>
              <p className="text-xs text-slate-500">Monthly closed-won revenue vs new pipeline added</p>
            </div>
            <Link to="/analytics" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              Full Analytics &rarr;
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview?.monthlyRevenue || []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pipeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Won Revenue"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="pipelineAdded"
                  name="Pipeline Added"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#pipeGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Pipeline by Stage</h2>
              <p className="text-xs text-slate-500">Deal value across stages</p>
            </div>
            <Target className="w-4 h-4 text-slate-400" />
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `$${v / 1000}k`} />
                <YAxis type="category" dataKey="label" width={88} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Bar dataKey="totalValue" name="Value" fill="#6366f1" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Widgets: Reminders, Recent Activity, Top Reps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Follow-ups */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Follow-ups</h2>
            <Link to="/reminders" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {(overview?.upcomingReminders || []).length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No pending reminders.</p>
            ) : (
              overview.upcomingReminders.map((rem) => {
                const dueInfo = formatRelativeDue(rem.dueDate);
                return (
                  <div
                    key={rem._id}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/60"
                  >
                    <button
                      type="button"
                      onClick={() => handleCompleteReminder(rem._id)}
                      className="mt-0.5 text-slate-400 hover:text-emerald-600 transition-colors"
                      title="Mark completed"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">{rem.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-xs font-medium flex items-center gap-1 ${
                            dueInfo.isOverdue ? 'text-rose-600' : 'text-slate-500'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {dueInfo.text}
                        </span>
                        <Badge status={rem.priority}>{rem.priority}</Badge>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Recent Activity</h2>
          <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
            {(overview?.recentActivities || []).map((act) => (
              <div key={act._id} className="flex items-start gap-3 text-sm">
                <span className="w-2 h-2 rounded-full bg-brand-500 mt-2 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-800">{act.title}</p>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{act.description}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {act.createdBy?.name || 'System'} &bull; {formatDateTime(act.interactionDate || act.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Sales Executives */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Top Sales Executives</h2>
            <Link to="/employees" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              Team
            </Link>
          </div>
          <div className="space-y-4">
            {(overview?.topExecutives || []).map((rep) => (
              <div key={rep._id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-full text-white text-xs font-semibold flex items-center justify-center"
                      style={{ backgroundColor: rep.avatarColor || '#4f46e5' }}
                    >
                      {rep.name?.charAt(0)}
                    </span>
                    <div>
                      <p className="font-medium text-slate-900">{rep.name}</p>
                      <p className="text-xs text-slate-500">{rep.wonLeads} deals won</p>
                    </div>
                  </div>
                  <span className="font-semibold text-slate-900">{formatCurrency(rep.wonRevenue)}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-600 rounded-full"
                    style={{ width: `${Math.min(100, rep.targetAttainment || 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
