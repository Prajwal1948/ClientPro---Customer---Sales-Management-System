const User = require('../models/User');
const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const { generateToken } = require('../utils/tokenUtils');

const AVATAR_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const register = async ({ name, email, password, role = 'sales_executive', phone = '', department = 'Sales' }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role,
    phone,
    department,
    lastLogin: new Date(),
  });

  // Link to an existing Employee record by email, or create one for CRM assignment tracking
  let employee = await Employee.findOne({ email: normalizedEmail });
  if (employee) {
    employee.user = user._id;
    await employee.save();
  } else {
    const codeSuffix = String(Date.now()).slice(-5);
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    employee = await Employee.create({
      user: user._id,
      employeeCode: `EMP-${codeSuffix}`,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      designation:
        role === 'admin'
          ? 'CRM Administrator'
          : role === 'manager'
          ? 'Sales Manager'
          : 'Sales Executive',
      department: ['Sales', 'Marketing', 'Customer Success', 'Operations', 'Management'].includes(department)
        ? department
        : 'Sales',
      role,
      territory: 'Global',
      monthlyTarget: role === 'sales_executive' ? 50000 : 100000,
      status: 'active',
      avatarColor: color,
    });
  }

  const token = generateToken(user._id, user.role);

  return {
    token,
    user: user.toSafeObject(),
    employee,
  };
};

const login = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const employee = await Employee.findOne({ user: user._id }).lean();
  const token = generateToken(user._id, user.role);

  return {
    token,
    user: user.toSafeObject(),
    employee,
  };
};

const getProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  const employee = await Employee.findOne({ user: user._id }).lean();
  return { user: user.toSafeObject(), employee };
};

const updateProfile = async (userId, updates) => {
  const allowedFields = ['name', 'phone', 'department', 'avatar'];
  const payload = {};
  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) payload[field] = updates[field];
  });

  const user = await User.findByIdAndUpdate(userId, payload, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  await Employee.findOneAndUpdate(
    { user: user._id },
    {
      ...(payload.name ? { name: payload.name } : {}),
      ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
    }
  );

  const employee = await Employee.findOne({ user: user._id }).lean();
  return { user: user.toSafeObject(), employee };
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  return { message: 'Password updated successfully.' };
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
};
