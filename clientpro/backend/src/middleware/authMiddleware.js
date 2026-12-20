const User = require('../models/User');
const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/tokenUtils');

/**
 * Protect routes by verifying JWT Bearer token and attaching req.user (and linked req.employee if any).
 */
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    throw new AppError('Invalid or expired authentication token.', 401);
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    throw new AppError('User account not found or deactivated.', 401);
  }

  req.user = user;
  req.employee = await Employee.findOne({ user: user._id }).lean();
  next();
});

/**
 * Role-based access control middleware.
 * @param  {...string} roles Allowed user roles ('admin', 'manager', 'sales_executive')
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }
  if (!roles.includes(req.user.role)) {
    return next(
      new AppError(`Access denied. Required role: ${roles.join(' or ')}.`, 403)
    );
  }
  return next();
};

module.exports = { protect, authorize };
