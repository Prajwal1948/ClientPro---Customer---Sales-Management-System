const { body } = require('express-validator');

const reminderCreateValidator = [
  body('title').trim().notEmpty().withMessage('Reminder title is required').isLength({ max: 160 }),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('dueDate').notEmpty().withMessage('Due date is required').isISO8601().withMessage('Valid ISO due date is required'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority'),
  body('type').optional().isIn(['call', 'email', 'meeting', 'follow_up', 'demo']).withMessage('Invalid reminder type'),
  body('customer').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid customer ID'),
  body('lead').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid lead ID'),
  body('assignedTo').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid user ID'),
];

const reminderUpdateValidator = [
  body('title').optional().trim().notEmpty().withMessage('Reminder title cannot be empty').isLength({ max: 160 }),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('dueDate').optional().isISO8601().withMessage('Valid ISO due date is required'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority'),
  body('status').optional().isIn(['pending', 'completed', 'cancelled']).withMessage('Invalid status'),
  body('type').optional().isIn(['call', 'email', 'meeting', 'follow_up', 'demo']).withMessage('Invalid reminder type'),
  body('customer').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid customer ID'),
  body('lead').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid lead ID'),
  body('assignedTo').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid user ID'),
];

module.exports = { reminderCreateValidator, reminderUpdateValidator };
