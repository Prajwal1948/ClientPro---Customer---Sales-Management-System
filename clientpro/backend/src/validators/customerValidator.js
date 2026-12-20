const { body } = require('express-validator');

const customerCreateValidator = [
  body('name').trim().notEmpty().withMessage('Customer name is required').isLength({ max: 120 }),
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('company').trim().notEmpty().withMessage('Company is required').isLength({ max: 120 }),
  body('phone').optional().trim(),
  body('industry').optional().trim(),
  body('website').optional({ values: 'falsy' }).trim(),
  body('status').optional().isIn(['active', 'inactive', 'vip', 'churned']).withMessage('Invalid customer status'),
  body('source')
    .optional()
    .isIn(['website', 'referral', 'social', 'cold_call', 'email', 'event', 'lead_conversion', 'other'])
    .withMessage('Invalid customer source'),
  body('lifetimeValue').optional().isFloat({ min: 0 }).withMessage('Lifetime value must be a non-negative number'),
  body('assignedTo').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid employee ID'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
];

const customerUpdateValidator = [
  body('name').optional().trim().notEmpty().withMessage('Customer name cannot be empty').isLength({ max: 120 }),
  body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('company').optional().trim().notEmpty().withMessage('Company cannot be empty').isLength({ max: 120 }),
  body('phone').optional().trim(),
  body('industry').optional().trim(),
  body('website').optional({ values: 'falsy' }).trim(),
  body('status').optional().isIn(['active', 'inactive', 'vip', 'churned']).withMessage('Invalid customer status'),
  body('source')
    .optional()
    .isIn(['website', 'referral', 'social', 'cold_call', 'email', 'event', 'lead_conversion', 'other'])
    .withMessage('Invalid customer source'),
  body('lifetimeValue').optional().isFloat({ min: 0 }).withMessage('Lifetime value must be a non-negative number'),
  body('assignedTo').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid employee ID'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
];

module.exports = { customerCreateValidator, customerUpdateValidator };
