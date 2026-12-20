const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const Employee = require('../models/Employee');
const Activity = require('../models/Activity');
const Reminder = require('../models/Reminder');
const { toCsv } = require('../utils/csvExporter');
const customerService = require('./customerService');
const leadService = require('./leadService');

const getMonthLabels = (monthsCount = 6) => {
  const labels = [];
  const now = new Date();
  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
    });
  }
  return labels;
};

const getOverview = async () => {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    totalCustomers,
    activeCustomers,
    vipCustomers,
    totalLeads,
    wonLeads,
    lostLeads,
    stageAgg,
    sourceAgg,
    monthlyWonAgg,
    monthlyNewLeadsAgg,
    executiveAgg,
    pendingReminders,
    overdueReminders,
    recentActivities,
    upcomingReminders,
  ] = await Promise.all([
    Customer.countDocuments(),
    Customer.countDocuments({ status: { $in: ['active', 'vip'] } }),
    Customer.countDocuments({ status: 'vip' }),
    Lead.countDocuments(),
    Lead.countDocuments({ stage: 'won' }),
    Lead.countDocuments({ stage: 'lost' }),
    Lead.aggregate([
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          totalValue: { $sum: '$value' },
        },
      },
    ]),
    Lead.aggregate([
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
          totalValue: { $sum: '$value' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Lead.aggregate([
      {
        $match: {
          stage: 'won',
          $or: [{ closedAt: { $gte: sixMonthsAgo } }, { updatedAt: { $gte: sixMonthsAgo } }],
        },
      },
      {
        $project: {
          value: 1,
          refDate: { $ifNull: ['$closedAt', '$updatedAt'] },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$refDate' },
            month: { $month: '$refDate' },
          },
          revenue: { $sum: '$value' },
          dealsWon: { $sum: 1 },
        },
      },
    ]),
    Lead.aggregate([
      {
        $match: { createdAt: { $gte: sixMonthsAgo } },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          newLeads: { $sum: 1 },
          pipelineAdded: { $sum: '$value' },
        },
      },
    ]),
    Lead.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          totalLeads: { $sum: 1 },
          wonLeads: { $sum: { $cond: [{ $eq: ['$stage', 'won'] }, 1, 0] } },
          wonRevenue: { $sum: { $cond: [{ $eq: ['$stage', 'won'] }, '$value', 0] } },
          pipelineValue: {
            $sum: {
              $cond: [{ $not: [{ $in: ['$stage', ['won', 'lost']] }] }, '$value', 0],
            },
          },
        },
      },
      { $sort: { wonRevenue: -1, pipelineValue: -1 } },
      { $limit: 6 },
    ]),
    Reminder.countDocuments({ status: 'pending' }),
    Reminder.countDocuments({ status: 'pending', dueDate: { $lt: now } }),
    Activity.find()
      .populate('createdBy', 'name role')
      .populate('customer', 'name company')
      .populate('lead', 'title company')
      .sort({ interactionDate: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Reminder.find({ status: 'pending' })
      .populate('assignedTo', 'name')
      .populate('customer', 'name company')
      .populate('lead', 'title company')
      .sort({ dueDate: 1 })
      .limit(6)
      .lean(),
  ]);

  const stageMap = new Map(stageAgg.map((s) => [s._id, s]));
  const pipelineByStage = Lead.PIPELINE_STAGES.map((stage) => {
    const item = stageMap.get(stage) || { count: 0, totalValue: 0 };
    return {
      stage,
      count: item.count,
      totalValue: item.totalValue,
    };
  });

  const pipelineValue = pipelineByStage
    .filter((s) => s.stage !== 'won' && s.stage !== 'lost')
    .reduce((sum, s) => sum + s.totalValue, 0);

  const wonRevenue = (stageMap.get('won') || { totalValue: 0 }).totalValue;
  const openLeads = totalLeads - wonLeads - lostLeads;
  const closedCount = wonLeads + lostLeads;
  const conversionRate = closedCount > 0 ? Number(((wonLeads / closedCount) * 100).toFixed(1)) : 0;

  const wonMap = new Map(
    monthlyWonAgg.map((m) => [
      `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
      { revenue: m.revenue, dealsWon: m.dealsWon },
    ])
  );
  const newLeadsMap = new Map(
    monthlyNewLeadsAgg.map((m) => [
      `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
      { newLeads: m.newLeads, pipelineAdded: m.pipelineAdded },
    ])
  );

  const monthlyRevenue = getMonthLabels(6).map(({ key, label }) => {
    const won = wonMap.get(key) || { revenue: 0, dealsWon: 0 };
    const added = newLeadsMap.get(key) || { newLeads: 0, pipelineAdded: 0 };
    return {
      month: label,
      revenue: won.revenue,
      dealsWon: won.dealsWon,
      newLeads: added.newLeads,
      pipelineAdded: added.pipelineAdded,
    };
  });

  const empIds = executiveAgg.map((e) => e._id);
  const employees = await Employee.find({ _id: { $in: empIds } })
    .select('name email designation territory monthlyTarget avatarColor')
    .lean();
  const empMap = new Map(employees.map((e) => [String(e._id), e]));

  const topExecutives = executiveAgg
    .map((stat) => {
      const emp = empMap.get(String(stat._id));
      if (!emp) return null;
      return {
        _id: emp._id,
        name: emp.name,
        designation: emp.designation,
        territory: emp.territory,
        monthlyTarget: emp.monthlyTarget,
        avatarColor: emp.avatarColor,
        totalLeads: stat.totalLeads,
        wonLeads: stat.wonLeads,
        wonRevenue: stat.wonRevenue,
        pipelineValue: stat.pipelineValue,
        targetAttainment:
          emp.monthlyTarget > 0 ? Math.round((stat.wonRevenue / emp.monthlyTarget) * 100) : 0,
      };
    })
    .filter(Boolean);

  return {
    kpis: {
      totalCustomers,
      activeCustomers,
      vipCustomers,
      totalLeads,
      openLeads,
      wonLeads,
      lostLeads,
      pipelineValue,
      wonRevenue,
      conversionRate,
      pendingReminders,
      overdueReminders,
    },
    pipelineByStage,
    leadsBySource: sourceAgg.map((s) => ({
      source: s._id || 'other',
      count: s.count,
      totalValue: s.totalValue,
    })),
    monthlyRevenue,
    topExecutives,
    recentActivities,
    upcomingReminders,
  };
};

const exportReportCsv = async (type = 'sales_performance', query = {}) => {
  if (type === 'customers') {
    return customerService.exportCustomersCsv(query);
  }
  if (type === 'leads') {
    return leadService.exportLeadsCsv(query);
  }

  const overview = await getOverview();
  const columns = [
    { label: 'Sales Executive', key: 'name' },
    { label: 'Designation', key: 'designation' },
    { label: 'Territory', key: 'territory' },
    { label: 'Monthly Target ($)', key: 'monthlyTarget' },
    { label: 'Total Leads', key: 'totalLeads' },
    { label: 'Won Deals', key: 'wonLeads' },
    { label: 'Won Revenue ($)', key: 'wonRevenue' },
    { label: 'Active Pipeline ($)', key: 'pipelineValue' },
    { label: 'Target Attainment (%)', key: 'targetAttainment' },
  ];

  return toCsv(overview.topExecutives, columns);
};

module.exports = {
  getOverview,
  exportReportCsv,
};
