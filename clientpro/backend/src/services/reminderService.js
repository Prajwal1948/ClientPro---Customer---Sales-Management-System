const Reminder = require('../models/Reminder');
const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const AppError = require('../utils/AppError');
const { buildPaginationAndSort, escapeRegex } = require('../utils/queryHelpers');

const listReminders = async (query, currentUser) => {
  const filter = {};
  const now = new Date();

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }
  if (query.customerId) filter.customer = query.customerId;
  if (query.leadId) filter.lead = query.leadId;
  if (query.priority && query.priority !== 'all') filter.priority = query.priority;
  if (query.type && query.type !== 'all') filter.type = query.type;

  if (query.assignedTo && query.assignedTo !== 'all') {
    filter.assignedTo = query.assignedTo === 'me' ? currentUser._id : query.assignedTo;
  }

  if (query.scope === 'overdue') {
    filter.status = 'pending';
    filter.dueDate = { $lt: now };
  } else if (query.scope === 'upcoming') {
    filter.status = 'pending';
    filter.dueDate = { $gte: now };
  } else if (query.scope === 'completed') {
    filter.status = 'completed';
  } else if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  const { page, limit, skip } = buildPaginationAndSort(query, ['dueDate', 'priority', 'createdAt'], 'dueDate');

  const [reminders, total, overdueCount, pendingCount] = await Promise.all([
    Reminder.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .populate('customer', 'name company')
      .populate('lead', 'title company stage')
      .sort({ status: 1, dueDate: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Reminder.countDocuments(filter),
    Reminder.countDocuments({ status: 'pending', dueDate: { $lt: now } }),
    Reminder.countDocuments({ status: 'pending' }),
  ]);

  return {
    reminders,
    summary: {
      overdueCount,
      pendingCount,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const createReminder = async (payload, userId) => {
  if (payload.customer) {
    const exists = await Customer.exists({ _id: payload.customer });
    if (!exists) throw new AppError('Referenced customer not found.', 404);
  } else {
    payload.customer = null;
  }

  if (payload.lead) {
    const exists = await Lead.exists({ _id: payload.lead });
    if (!exists) throw new AppError('Referenced lead not found.', 404);
  } else {
    payload.lead = null;
  }

  const reminder = await Reminder.create({
    title: payload.title,
    description: payload.description || '',
    dueDate: payload.dueDate,
    priority: payload.priority || 'medium',
    type: payload.type || 'follow_up',
    customer: payload.customer,
    lead: payload.lead,
    assignedTo: payload.assignedTo || userId,
    createdBy: userId,
  });

  if (payload.customer || payload.lead) {
    await Activity.create({
      type: 'follow_up',
      title: 'Follow-up reminder scheduled',
      description: `Scheduled "${reminder.title}" for ${new Date(reminder.dueDate).toLocaleDateString()}.`,
      customer: reminder.customer,
      lead: reminder.lead,
      createdBy: userId,
    });
  }

  return Reminder.findById(reminder._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email')
    .populate('customer', 'name company')
    .populate('lead', 'title company stage')
    .lean();
};

const updateReminder = async (id, payload) => {
  const reminder = await Reminder.findById(id);
  if (!reminder) {
    throw new AppError('Reminder not found.', 404);
  }

  const allowed = ['title', 'description', 'dueDate', 'priority', 'status', 'type', 'customer', 'lead', 'assignedTo'];
  allowed.forEach((field) => {
    if (payload[field] !== undefined) {
      reminder[field] = payload[field] === '' ? null : payload[field];
    }
  });

  if (payload.status === 'completed' && !reminder.completedAt) {
    reminder.completedAt = new Date();
  } else if (payload.status && payload.status !== 'completed') {
    reminder.completedAt = null;
  }

  await reminder.save();

  return Reminder.findById(reminder._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email')
    .populate('customer', 'name company')
    .populate('lead', 'title company stage')
    .lean();
};

const toggleCompleteReminder = async (id) => {
  const reminder = await Reminder.findById(id);
  if (!reminder) {
    throw new AppError('Reminder not found.', 404);
  }

  if (reminder.status === 'completed') {
    reminder.status = 'pending';
    reminder.completedAt = null;
  } else {
    reminder.status = 'completed';
    reminder.completedAt = new Date();
  }

  await reminder.save();

  return Reminder.findById(reminder._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email')
    .populate('customer', 'name company')
    .populate('lead', 'title company stage')
    .lean();
};

const deleteReminder = async (id) => {
  const reminder = await Reminder.findByIdAndDelete(id);
  if (!reminder) {
    throw new AppError('Reminder not found.', 404);
  }
  return { id };
};

module.exports = {
  listReminders,
  createReminder,
  updateReminder,
  toggleCompleteReminder,
  deleteReminder,
};
