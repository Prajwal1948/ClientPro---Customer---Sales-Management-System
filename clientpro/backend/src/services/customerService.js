const Customer = require('../models/Customer');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const Reminder = require('../models/Reminder');
const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const { buildPaginationAndSort, escapeRegex } = require('../utils/queryHelpers');
const { toCsv } = require('../utils/csvExporter');

const buildCustomerFilter = (query) => {
  const filter = {};
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: regex },
      { email: regex },
      { company: regex },
      { phone: regex },
      { industry: regex },
    ];
  }
  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (query.industry && query.industry !== 'all') {
    filter.industry = new RegExp(`^${escapeRegex(query.industry.trim())}$`, 'i');
  }
  if (query.source && query.source !== 'all') {
    filter.source = query.source;
  }
  if (query.assignedTo && query.assignedTo !== 'all') {
    filter.assignedTo = query.assignedTo;
  }
  return filter;
};

const listCustomers = async (query) => {
  const filter = buildCustomerFilter(query);
  const { page, limit, skip, sortObj } = buildPaginationAndSort(
    query,
    ['name', 'company', 'status', 'lifetimeValue', 'createdAt', 'updatedAt'],
    '-createdAt'
  );

  const [customers, total, industries] = await Promise.all([
    Customer.find(filter)
      .populate('assignedTo', 'name email employeeCode designation avatarColor')
      .populate('createdBy', 'name email')
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean(),
    Customer.countDocuments(filter),
    Customer.distinct('industry'),
  ]);

  return {
    customers,
    industries: industries.filter(Boolean).sort(),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getCustomerById = async (id) => {
  const customer = await Customer.findById(id)
    .populate('assignedTo', 'name email phone employeeCode designation department avatarColor')
    .populate('createdBy', 'name email')
    .lean();

  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  const [leads, activities, reminders] = await Promise.all([
    Lead.find({ customer: id })
      .populate('assignedTo', 'name email avatarColor')
      .sort({ updatedAt: -1 })
      .lean(),
    Activity.find({ customer: id })
      .populate('createdBy', 'name email role')
      .sort({ interactionDate: -1, createdAt: -1 })
      .lean(),
    Reminder.find({ customer: id })
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1 })
      .lean(),
  ]);

  return {
    customer,
    leads,
    activities,
    reminders,
  };
};

const createCustomer = async (payload, userId) => {
  if (payload.assignedTo) {
    const emp = await Employee.findById(payload.assignedTo);
    if (!emp) {
      throw new AppError('Assigned sales executive not found.', 404);
    }
  } else {
    payload.assignedTo = null;
  }

  const customer = await Customer.create({
    ...payload,
    createdBy: userId,
  });

  await Activity.create({
    type: 'note',
    title: 'Customer record created',
    description: `Added ${customer.name} (${customer.company}) as a ${customer.status} customer.`,
    customer: customer._id,
    createdBy: userId,
  });

  return Customer.findById(customer._id)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('createdBy', 'name email')
    .lean();
};

const updateCustomer = async (id, payload, userId) => {
  const existing = await Customer.findById(id);
  if (!existing) {
    throw new AppError('Customer not found.', 404);
  }

  if (payload.assignedTo) {
    const emp = await Employee.findById(payload.assignedTo);
    if (!emp) {
      throw new AppError('Assigned sales executive not found.', 404);
    }
  } else if (payload.assignedTo === '') {
    payload.assignedTo = null;
  }

  const prevStatus = existing.status;
  Object.assign(existing, payload);
  await existing.save();

  if (payload.status && payload.status !== prevStatus) {
    await Activity.create({
      type: 'status_change',
      title: 'Customer status updated',
      description: `Status changed from "${prevStatus}" to "${payload.status}".`,
      customer: existing._id,
      createdBy: userId,
      metadata: { fromStatus: prevStatus, toStatus: payload.status },
    });
  }

  return Customer.findById(existing._id)
    .populate('assignedTo', 'name email employeeCode designation avatarColor')
    .populate('createdBy', 'name email')
    .lean();
};

const deleteCustomer = async (id) => {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  await Promise.all([
    Activity.deleteMany({ customer: id }),
    Reminder.deleteMany({ customer: id }),
    Lead.updateMany({ customer: id }, { $set: { customer: null } }),
    Customer.findByIdAndDelete(id),
  ]);

  return { id };
};

const exportCustomersCsv = async (query) => {
  const filter = buildCustomerFilter(query);
  const customers = await Customer.find(filter)
    .populate('assignedTo', 'name email')
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  const columns = [
    { label: 'Name', key: 'name' },
    { label: 'Email', key: 'email' },
    { label: 'Phone', key: 'phone' },
    { label: 'Company', key: 'company' },
    { label: 'Industry', key: 'industry' },
    { label: 'Status', key: 'status' },
    { label: 'Source', key: 'source' },
    { label: 'Lifetime Value ($)', key: 'lifetimeValue' },
    { label: 'City', key: 'address.city' },
    { label: 'Country', key: 'address.country' },
    { label: 'Assigned Executive', key: 'assignedTo.name' },
    {
      label: 'Created At',
      key: 'createdAt',
      transform: (val) => (val ? new Date(val).toISOString().split('T')[0] : ''),
    },
  ];

  return toCsv(customers, columns);
};

module.exports = {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  exportCustomersCsv,
};
