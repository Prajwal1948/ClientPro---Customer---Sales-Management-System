const { body } = require('express-validator');
const Lead = require('../models/Lead');

const leadCreateValidator = [
  body('title').trim().notEmpty().withMessage('Lead title is required').isLength({ max: 160 }),
  body('contactName').trim().notEmpty().withMessage('Contact name is required').isLength({ max: 120 }),
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('company').trim().notEmpty().withMessage('Company is required').isLength({ max: 120 }),
  body('phone').optional().trim(),
  body('value').optional().isFloat({ min: 0 }).withMessage('Deal value must be non-negative'),
  body('stage').optional().isIn(Lead.PIPELINE_STAGES).withMessage('Invalid pipeline stage'),
  body('status').optional().isIn(['open', 'in_progress', 'won', 'lost']).withMessage('Invalid lead status'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  body('source')
    .optional()
    .isIn(['website', 'referral', 'social', 'cold_call', 'email', 'event', 'other'])
    .withMessage('Invalid source'),
  body('probability').optional().isFloat({ min: 0, max: 100 }).withMessage('Probability must be between 0 and 100'),
  body('expectedCloseDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid expected close date'),
  body('assignedTo').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid employee ID'),
  body('customer').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid customer ID'),
];

const leadUpdateValidator = [
  body('title').optional().trim().notEmpty().withMessage('Lead title cannot be empty').isLength({ max: 160 }),
  body('contactName').optional().trim().notEmpty().withMessage('Contact name cannot be empty').isLength({ max: 120 }),
  body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('company').optional().trim().notEmpty().withMessage('Company cannot be empty').isLength({ max: 120 }),
  body('phone').optional().trim(),
  body('value').optional().isFloat({ min: 0 }).withMessage('Deal value must be non-negative'),
  body('stage').optional().isIn(Lead.PIPELINE_STAGES).withMessage('Invalid pipeline stage'),
  body('status').optional().isIn(['open', 'in_progress', 'won', 'lost']).withMessage('Invalid lead status'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  body('source')
    .optional()
    .isIn(['website', 'referral', 'social', 'cold_call', 'email', 'event', 'other'])
    .withMessage('Invalid source'),
  body('probability').optional().isFloat({ min: 0, max: 100 }).withMessage('Probability must be between 0 and 100'),
  body('expectedCloseDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid expected close date'),
  body('assignedTo').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid employee ID'),
  body('customer').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid customer ID'),
];

const leadStageValidator = [
  body('stage').notEmpty().withMessage('Stage is required').isIn(Lead.PIPELINE_STAGES).withMessage('Invalid pipeline stage'),
  body('position').optional().isInt({ min: 0 }).withMessage('Position must be a non-negative integer'),
  body('lostReason').optional().trim(),
];

const leadStatusValidator = [
  body('status').notEmpty().withMessage('Status is required').isIn(['open', 'in_progress', 'won', 'lost']).withMessage('Invalid status'),
  body('lostReason').optional().trim(),
];

const leadAssignValidator = [
  body('assignedTo').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Valid sales executive employee ID is required'),
];

module.exports = {
  leadCreateValidator,
  leadUpdateValidator,
  leadStageValidator,
  leadStatusValidator,
  leadAssignValidator,
};
