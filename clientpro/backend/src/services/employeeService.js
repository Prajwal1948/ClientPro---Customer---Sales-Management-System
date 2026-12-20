const Employee = require('../models/Employee');
const User = require('../models/User');
const Lead = require('../models/Lead');
const Customer = require('../models/Customer');
const AppError = require('../utils/AppError');
const { buildPaginationAndSort, escapeRegex } = require('../utils/queryHelpers');

const AVATAR_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const listEmployees = async (query) => {
  const filter = {};
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: regex },
      { email: regex },
      { employeeCode: regex },
      { designation: regex },
      { territory: regex },
    ];
  }
  if (query.department && query.department !== 'all') {
    filter.department = query.department;
  }
  if (query.role && query.role !== 'all') {
    filter.role = query.role;
  }
  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  const { page, limit, skip, sortObj } = buildPaginationAndSort(
    query,
    ['name', 'employeeCode', 'department', 'monthlyTarget', 'status', 'hireDate', 'createdAt'],
    '-createdAt'
  );

  const [employees, total] = await Promise.all([
    Employee.find(filter).populate('user', 'name email role isActive').sort(sortObj).skip(skip).limit(limit).lean(),
    Employee.countDocuments(filter),
  ]);

  const employeeIds = employees.map((e) => e._id);
  const leadStats = await Lead.aggregate([
    { $match: { assignedTo: { $in: employeeIds } } },
    {
      $group: {
        _id: '$assignedTo',
        totalLeads: { $sum: 1 },
        wonLeads: { $sum: { $cond: [{ $eq: ['$stage', 'won'] }, 1, 0] } },
        wonRevenue: { $sum: { $cond: [{ $eq: ['$stage', 'won'] }, '$value', 0] } },
        activePipeline: {
          $sum: {
            $cond: [{ $not: [{ $in: ['$stage', ['won', 'lost']] }] }, '$value', 0],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(leadStats.map((s) => [String(s._id), s]));
  const enriched = employees.map((emp) => {
    const stat = statsMap.get(String(emp._id)) || {
      totalLeads: 0,
      wonLeads: 0,
      wonRevenue: 0,
      activePipeline: 0,
    };
    return {
      ...emp,
      stats: {
        totalLeads: stat.totalLeads,
        wonLeads: stat.wonLeads,
        wonRevenue: stat.wonRevenue,
        activePipeline: stat.activePipeline,
      },
    };
  });

  return {
    employees: enriched,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getSalesExecutives = async () => {
  return Employee.find({
    status: 'active',
    role: { $in: ['sales_executive', 'manager', 'admin'] },
  })
    .select('name email employeeCode designation department role territory avatarColor monthlyTarget user')
    .sort({ name: 1 })
    .lean();
};

const getEmployeeById = async (id) => {
  const employee = await Employee.findById(id).populate('user', 'name email role isActive lastLogin').lean();
  if (!employee) {
    throw new AppError('Employee not found.', 404);
  }

  const [leads, customers] = await Promise.all([
    Lead.find({ assignedTo: id }).sort({ updatedAt: -1 }).lean(),
    Customer.find({ assignedTo: id }).sort({ updatedAt: -1 }).lean(),
  ]);

  return {
    employee,
    leads,
    customers,
  };
};

const createEmployee = async (payload) => {
  const normalizedEmail = payload.email.toLowerCase().trim();
  const existingEmp = await Employee.findOne({
    $or: [{ email: normalizedEmail }, { employeeCode: payload.employeeCode.toUpperCase().trim() }],
  });
  if (existingEmp) {
    throw new AppError('An employee with this email or employee code already exists.', 409);
  }

  let linkedUserId = null;
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    linkedUserId = existingUser._id;
  } else if (payload.createUserAccount && payload.password) {
    const newUser = await User.create({
      name: payload.name,
      email: normalizedEmail,
      password: payload.password,
      role: ['admin', 'manager', 'sales_executive'].includes(payload.role)
        ? payload.role
        : 'sales_executive',
      phone: payload.phone || '',
      department: payload.department || 'Sales',
    });
    linkedUserId = newUser._id;
  }

  const color = payload.avatarColor || AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

  const employee = await Employee.create({
    user: linkedUserId,
    employeeCode: payload.employeeCode.toUpperCase().trim(),
    name: payload.name,
    email: normalizedEmail,
    phone: payload.phone || '',
    designation: payload.designation || 'Sales Executive',
    department: payload.department || 'Sales',
    role: payload.role || 'sales_executive',
    territory: payload.territory || 'North America',
    monthlyTarget: payload.monthlyTarget ?? 50000,
    status: payload.status || 'active',
    hireDate: payload.hireDate || new Date(),
    avatarColor: color,
  });

  return Employee.findById(employee._id).populate('user', 'name email role isActive').lean();
};

const updateEmployee = async (id, payload) => {
  const employee = await Employee.findById(id);
  if (!employee) {
    throw new AppError('Employee not found.', 404);
  }

  const allowed = [
    'employeeCode',
    'name',
    'email',
    'phone',
    'designation',
    'department',
    'role',
    'territory',
    'monthlyTarget',
    'status',
    'hireDate',
    'avatarColor',
  ];

  allowed.forEach((field) => {
    if (payload[field] !== undefined) {
      employee[field] = payload[field];
    }
  });

  await employee.save();

  if (employee.user) {
    const userUpdates = {
      name: employee.name,
      phone: employee.phone,
      department: employee.department,
      isActive: employee.status !== 'inactive',
    };
    if (['admin', 'manager', 'sales_executive'].includes(employee.role)) {
      userUpdates.role = employee.role;
    }
    await User.findByIdAndUpdate(employee.user, userUpdates);
  }

  return Employee.findById(employee._id).populate('user', 'name email role isActive').lean();
};

const deleteEmployee = async (id) => {
  const employee = await Employee.findById(id);
  if (!employee) {
    throw new AppError('Employee not found.', 404);
  }

  await Promise.all([
    Lead.updateMany({ assignedTo: id }, { $set: { assignedTo: null } }),
    Customer.updateMany({ assignedTo: id }, { $set: { assignedTo: null } }),
    Employee.findByIdAndDelete(id),
  ]);

  return { id };
};

module.exports = {
  listEmployees,
  getSalesExecutives,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
