const { body } = require('express-validator');

const employeeCreateValidator = [
  body('employeeCode').trim().notEmpty().withMessage('Employee code is required'),
  body('name').trim().notEmpty().withMessage('Employee name is required').isLength({ max: 100 }),
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').optional().trim(),
  body('designation').optional().trim(),
  body('department')
    .optional()
    .isIn(['Sales', 'Marketing', 'Customer Success', 'Operations', 'Management'])
    .withMessage('Invalid department'),
  body('role')
    .optional()
    .isIn(['admin', 'manager', 'sales_executive', 'support'])
    .withMessage('Invalid employee role'),
  body('territory').optional().trim(),
  body('monthlyTarget').optional().isFloat({ min: 0 }).withMessage('Monthly target must be non-negative'),
  body('status').optional().isIn(['active', 'on_leave', 'inactive']).withMessage('Invalid status'),
  body('hireDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid hire date'),
  body('createUserAccount').optional().isBoolean(),
  body('password')
    .if(body('createUserAccount').equals('true'))
    .notEmpty()
    .withMessage('Password is required when creating a login account')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];

const employeeUpdateValidator = [
  body('employeeCode').optional().trim().notEmpty().withMessage('Employee code cannot be empty'),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty').isLength({ max: 100 }),
  body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').optional().trim(),
  body('designation').optional().trim(),
  body('department')
    .optional()
    .isIn(['Sales', 'Marketing', 'Customer Success', 'Operations', 'Management'])
    .withMessage('Invalid department'),
  body('role')
    .optional()
    .isIn(['admin', 'manager', 'sales_executive', 'support'])
    .withMessage('Invalid employee role'),
  body('territory').optional().trim(),
  body('monthlyTarget').optional().isFloat({ min: 0 }).withMessage('Monthly target must be non-negative'),
  body('status').optional().isIn(['active', 'on_leave', 'inactive']).withMessage('Invalid status'),
  body('hireDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid hire date'),
];

module.exports = { employeeCreateValidator, employeeUpdateValidator };
