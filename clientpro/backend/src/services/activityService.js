const Activity = require('../models/Activity');
const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const AppError = require('../utils/AppError');
const { buildPaginationAndSort } = require('../utils/queryHelpers');

const listActivities = async (query) => {
  const filter = {};
  if (query.customerId) {
    filter.customer = query.customerId;
  }
  if (query.leadId) {
    filter.lead = query.leadId;
  }
  if (query.type && query.type !== 'all') {
    filter.type = query.type;
  }

  const { page, limit, skip } = buildPaginationAndSort(query, ['interactionDate', 'createdAt'], '-interactionDate');

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .populate('createdBy', 'name email role')
      .populate('customer', 'name company')
      .populate('lead', 'title company stage')
      .sort({ interactionDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Activity.countDocuments(filter),
  ]);

  return {
    activities,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const createActivity = async (payload, userId) => {
  if (payload.customer) {
    const customerExists = await Customer.exists({ _id: payload.customer });
    if (!customerExists) {
      throw new AppError('Referenced customer not found.', 404);
    }
  } else {
    payload.customer = null;
  }

  if (payload.lead) {
    const leadExists = await Lead.exists({ _id: payload.lead });
    if (!leadExists) {
      throw new AppError('Referenced lead not found.', 404);
    }
  } else {
    payload.lead = null;
  }

  const activity = await Activity.create({
    type: payload.type,
    title: payload.title,
    description: payload.description,
    customer: payload.customer,
    lead: payload.lead,
    outcome: payload.outcome || '',
    durationMinutes: payload.durationMinutes || null,
    interactionDate: payload.interactionDate || new Date(),
    createdBy: userId,
  });

  return Activity.findById(activity._id)
    .populate('createdBy', 'name email role')
    .populate('customer', 'name company')
    .populate('lead', 'title company stage')
    .lean();
};

const updateActivity = async (id, payload, user) => {
  const activity = await Activity.findById(id);
  if (!activity) {
    throw new AppError('Activity not found.', 404);
  }

  const isOwner = String(activity.createdBy) === String(user._id);
  const isPrivileged = ['admin', 'manager'].includes(user.role);
  if (!isOwner && !isPrivileged) {
    throw new AppError('You do not have permission to edit this activity.', 403);
  }

  const allowed = ['type', 'title', 'description', 'outcome', 'durationMinutes', 'interactionDate'];
  allowed.forEach((field) => {
    if (payload[field] !== undefined) {
      activity[field] = payload[field];
    }
  });

  await activity.save();

  return Activity.findById(activity._id)
    .populate('createdBy', 'name email role')
    .populate('customer', 'name company')
    .populate('lead', 'title company stage')
    .lean();
};

const deleteActivity = async (id, user) => {
  const activity = await Activity.findById(id);
  if (!activity) {
    throw new AppError('Activity not found.', 404);
  }

  const isOwner = String(activity.createdBy) === String(user._id);
  const isPrivileged = ['admin', 'manager'].includes(user.role);
  if (!isOwner && !isPrivileged) {
    throw new AppError('You do not have permission to delete this activity.', 403);
  }

  await Activity.findByIdAndDelete(id);
  return { id };
};

module.exports = {
  listActivities,
  createActivity,
  updateActivity,
  deleteActivity,
};
