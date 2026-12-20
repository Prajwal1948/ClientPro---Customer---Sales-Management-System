const Lead = require('../models/Lead');
const Customer = require('../models/Customer');
const Employee = require('../models/Employee');
const Activity = require('../models/Activity');
const Reminder = require('../models/Reminder');
const AppError = require('../utils/AppError');
const { buildPaginationAndSort, escapeRegex } = require('../utils/queryHelpers');
const { toCsv } = require('../utils/csvExporter');

const buildLeadFilter = (query) => {
  const filter = {};
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { title: regex },
      { contactName: regex },
      { email: regex },
      { company: regex },
    ];
  }
  if (query.stage && query.stage !== 'all') {
    filter.stage = query.stage;
  }
  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (query.priority && query.priority !== 'all') {
    filter.priority = query.priority;
  }
  if (query.source && query.source !== 'all') {
    filter.source = query.source;
  }
  if (query.assignedTo && query.assignedTo !== 'all') {
    filter.assignedTo = query.assignedTo;
  }
  return filter;
};

const ensureWonCustomerLink = async (lead, userId) => {
  if (lead.customer) {
    await Customer.findByIdAndUpdate(lead.customer, {
      $inc: { lifetimeValue: lead.value || 0 },
      $set: { status: 'active' },
    });
    return lead.customer;
  }

  let customer = await Customer.findOne({ email: lead.email });
  if (customer) {
    customer.lifetimeValue = (customer.lifetimeValue || 0) + (lead.value || 0);
    await customer.save();
  } else {
    customer = await Customer.create({
      name: lead.contactName,
      email: lead.email,
      phone: lead.phone || '',
      company: lead.company,
      status: 'active',
      source: 'lead_conversion',
      lifetimeValue: lead.value || 0,
      assignedTo: lead.assignedTo || null,
      createdBy: userId,
    });
  }

  lead.customer = customer._id;
  await lead.save();

  await Activity.create({
    type: 'deal_update',
    title: 'Lead converted to customer',
    description: `Won deal "${lead.title}" ($${(lead.value || 0).toLocaleString()}) linked to customer ${customer.name}.`,
    customer: customer._id,
    lead: lead._id,
    createdBy: userId,
  });

  return customer._id;
};

const listLeads = async (query) => {
  const filter = buildLeadFilter(query);
  const { page, limit, skip, sortObj } = buildPaginationAndSort(
    query,
    ['title', 'company', 'value', 'stage', 'status', 'priority', 'expectedCloseDate', 'createdAt', 'updatedAt'],
    '-createdAt'
  );

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate('assignedTo', 'name email employeeCode designation avatarColor')
      .populate('customer', 'name company email')
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(filter),
  ]);

  return {
    leads,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getPipelineBoard = async (query) => {
  const filter = buildLeadFilter(query);
  delete filter.stage;

  const leads = await Lead.find(filter)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('customer', 'name company')
    .sort({ position: 1, updatedAt: -1 })
    .lean();

  const stages = Lead.PIPELINE_STAGES.map((stageKey) => {
    const items = leads.filter((l) => l.stage === stageKey);
    const totalValue = items.reduce((sum, item) => sum + (item.value || 0), 0);
    return {
      stage: stageKey,
      count: items.length,
      totalValue,
      leads: items,
    };
  });

  return { stages };
};

const getLeadById = async (id) => {
  const lead = await Lead.findById(id)
    .populate('assignedTo', 'name email phone employeeCode designation department avatarColor')
    .populate('customer', 'name company email phone status')
    .populate('createdBy', 'name email')
    .lean();

  if (!lead) {
    throw new AppError('Lead not found.', 404);
  }

  const [activities, reminders] = await Promise.all([
    Activity.find({ lead: id })
      .populate('createdBy', 'name email role')
      .sort({ interactionDate: -1, createdAt: -1 })
      .lean(),
    Reminder.find({ lead: id })
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1 })
      .lean(),
  ]);

  return {
    lead,
    activities,
    reminders,
  };
};

const createLead = async (payload, userId) => {
  if (payload.assignedTo) {
    const emp = await Employee.findById(payload.assignedTo);
    if (!emp) {
      throw new AppError('Assigned sales executive not found.', 404);
    }
  } else {
    payload.assignedTo = null;
  }

  if (!payload.customer) {
    payload.customer = null;
  }

  const stage = payload.stage || 'new';
  const status = payload.status || Lead.STAGE_STATUS_MAP[stage] || 'open';
  const probability =
    payload.probability !== undefined ? payload.probability : Lead.STAGE_PROBABILITY_MAP[stage] ?? 15;

  const countInStage = await Lead.countDocuments({ stage });

  const lead = await Lead.create({
    ...payload,
    stage,
    status,
    probability,
    position: countInStage,
    closedAt: stage === 'won' || stage === 'lost' ? new Date() : null,
    createdBy: userId,
  });

  await Activity.create({
    type: 'deal_update',
    title: 'Lead created',
    description: `New lead "${lead.title}" for ${lead.company} created in "${lead.stage}" stage (Value: $${(lead.value || 0).toLocaleString()}).`,
    lead: lead._id,
    customer: lead.customer,
    createdBy: userId,
  });

  return Lead.findById(lead._id)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('customer', 'name company email')
    .lean();
};

const updateLead = async (id, payload, userId) => {
  const lead = await Lead.findById(id);
  if (!lead) {
    throw new AppError('Lead not found.', 404);
  }

  if (payload.assignedTo) {
    const emp = await Employee.findById(payload.assignedTo);
    if (!emp) {
      throw new AppError('Assigned sales executive not found.', 404);
    }
  } else if (payload.assignedTo === '') {
    payload.assignedTo = null;
  }

  if (payload.customer === '') {
    payload.customer = null;
  }

  const prevStage = lead.stage;
  Object.assign(lead, payload);

  if (payload.stage && payload.stage !== prevStage) {
    lead.status = payload.status || Lead.STAGE_STATUS_MAP[payload.stage];
    if (payload.probability === undefined) {
      lead.probability = Lead.STAGE_PROBABILITY_MAP[payload.stage];
    }
    lead.closedAt = payload.stage === 'won' || payload.stage === 'lost' ? new Date() : null;
  }

  await lead.save();

  if (payload.stage && payload.stage !== prevStage) {
    await Activity.create({
      type: 'status_change',
      title: 'Pipeline stage updated',
      description: `Lead moved from "${prevStage}" to "${lead.stage}".`,
      lead: lead._id,
      customer: lead.customer,
      createdBy: userId,
      metadata: { fromStage: prevStage, toStage: lead.stage },
    });

    if (lead.stage === 'won') {
      await ensureWonCustomerLink(lead, userId);
    }
  }

  return Lead.findById(lead._id)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('customer', 'name company email')
    .lean();
};

const updateLeadStage = async (id, { stage, position, lostReason }, userId) => {
  const lead = await Lead.findById(id);
  if (!lead) {
    throw new AppError('Lead not found.', 404);
  }

  const prevStage = lead.stage;
  lead.stage = stage;
  lead.status = Lead.STAGE_STATUS_MAP[stage];
  lead.probability = Lead.STAGE_PROBABILITY_MAP[stage];

  if (typeof position === 'number') {
    lead.position = position;
  }
  if (stage === 'lost' && lostReason !== undefined) {
    lead.lostReason = lostReason;
  }
  lead.closedAt = stage === 'won' || stage === 'lost' ? new Date() : null;

  await lead.save();

  if (prevStage !== stage) {
    await Activity.create({
      type: 'status_change',
      title: 'Deal moved in pipeline',
      description: `Moved "${lead.title}" from "${prevStage}" to "${stage}".`,
      lead: lead._id,
      customer: lead.customer,
      createdBy: userId,
      metadata: { fromStage: prevStage, toStage: stage },
    });

    if (stage === 'won') {
      await ensureWonCustomerLink(lead, userId);
    }
  }

  return Lead.findById(lead._id)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('customer', 'name company email')
    .lean();
};

const updateLeadStatus = async (id, { status, lostReason }, userId) => {
  const lead = await Lead.findById(id);
  if (!lead) {
    throw new AppError('Lead not found.', 404);
  }

  const prevStatus = lead.status;
  lead.status = status;

  if (status === 'won') {
    lead.stage = 'won';
    lead.probability = 100;
    lead.closedAt = new Date();
  } else if (status === 'lost') {
    lead.stage = 'lost';
    lead.probability = 0;
    lead.closedAt = new Date();
    if (lostReason !== undefined) lead.lostReason = lostReason;
  } else if (status === 'open') {
    if (lead.stage === 'won' || lead.stage === 'lost') {
      lead.stage = 'new';
      lead.probability = Lead.STAGE_PROBABILITY_MAP.new;
    }
    lead.closedAt = null;
  } else if (status === 'in_progress') {
    if (lead.stage === 'new' || lead.stage === 'won' || lead.stage === 'lost') {
      lead.stage = 'contacted';
      lead.probability = Lead.STAGE_PROBABILITY_MAP.contacted;
    }
    lead.closedAt = null;
  }

  await lead.save();

  if (prevStatus !== status) {
    await Activity.create({
      type: 'status_change',
      title: 'Lead status updated',
      description: `Status changed from "${prevStatus}" to "${status}".`,
      lead: lead._id,
      customer: lead.customer,
      createdBy: userId,
      metadata: { fromStatus: prevStatus, toStatus: status },
    });

    if (status === 'won') {
      await ensureWonCustomerLink(lead, userId);
    }
  }

  return Lead.findById(lead._id)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('customer', 'name company email')
    .lean();
};

const assignLead = async (id, assignedTo, userId) => {
  const lead = await Lead.findById(id);
  if (!lead) {
    throw new AppError('Lead not found.', 404);
  }

  let employeeName = 'Unassigned';
  if (assignedTo) {
    const employee = await Employee.findById(assignedTo);
    if (!employee) {
      throw new AppError('Sales executive not found.', 404);
    }
    employeeName = employee.name;
    lead.assignedTo = employee._id;
  } else {
    lead.assignedTo = null;
  }

  await lead.save();

  await Activity.create({
    type: 'assignment',
    title: 'Lead assignment updated',
    description: assignedTo
      ? `Lead "${lead.title}" assigned to ${employeeName}.`
      : `Lead "${lead.title}" unassigned.`,
    lead: lead._id,
    customer: lead.customer,
    createdBy: userId,
    metadata: { assignedTo, assignedToName: employeeName },
  });

  return Lead.findById(lead._id)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('customer', 'name company email')
    .lean();
};

const deleteLead = async (id) => {
  const lead = await Lead.findById(id);
  if (!lead) {
    throw new AppError('Lead not found.', 404);
  }

  await Promise.all([
    Activity.deleteMany({ lead: id }),
    Reminder.deleteMany({ lead: id }),
    Lead.findByIdAndDelete(id),
  ]);

  return { id };
};

const exportLeadsCsv = async (query) => {
  const filter = buildLeadFilter(query);
  const leads = await Lead.find(filter)
    .populate('assignedTo', 'name email')
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  const columns = [
    { label: 'Deal Title', key: 'title' },
    { label: 'Contact Name', key: 'contactName' },
    { label: 'Email', key: 'email' },
    { label: 'Phone', key: 'phone' },
    { label: 'Company', key: 'company' },
    { label: 'Value ($)', key: 'value' },
    { label: 'Stage', key: 'stage' },
    { label: 'Status', key: 'status' },
    { label: 'Priority', key: 'priority' },
    { label: 'Source', key: 'source' },
    { label: 'Probability (%)', key: 'probability' },
    { label: 'Assigned Executive', key: 'assignedTo.name' },
    {
      label: 'Expected Close Date',
      key: 'expectedCloseDate',
      transform: (val) => (val ? new Date(val).toISOString().split('T')[0] : ''),
    },
    {
      label: 'Created At',
      key: 'createdAt',
      transform: (val) => (val ? new Date(val).toISOString().split('T')[0] : ''),
    },
  ];

  return toCsv(leads, columns);
};

module.exports = {
  listLeads,
  getPipelineBoard,
  getLeadById,
  createLead,
  updateLead,
  updateLeadStage,
  updateLeadStatus,
  assignLead,
  deleteLead,
  exportLeadsCsv,
};
