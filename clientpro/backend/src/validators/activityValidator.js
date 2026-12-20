const { body } = require('express-validator');

const activityCreateValidator = [
  body('type')
    .notEmpty()
    .withMessage('Activity type is required')
    .isIn(['note', 'call', 'email', 'meeting', 'status_change', 'assignment', 'deal_update', 'follow_up'])
    .withMessage('Invalid activity type'),
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 160 }),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 3000 }),
  body('customer').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid customer ID'),
  body('lead').optional({ nullable: true, values: 'falsy' }).isMongoId().withMessage('Invalid lead ID'),
  body('outcome').optional().trim(),
  body('durationMinutes').optional({ nullable: true, values: 'falsy' }).isInt({ min: 0 }).withMessage('Duration must be non-negative'),
  body('interactionDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid interaction date'),
];

const activityUpdateValidator = [
  body('type')
    .optional()
    .isIn(['note', 'call', 'email', 'meeting', 'status_change', 'assignment', 'deal_update', 'follow_up'])
    .withMessage('Invalid activity type'),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: 160 }),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty').isLength({ max: 3000 }),
  body('outcome').optional().trim(),
  body('durationMinutes').optional({ nullable: true, values: 'falsy' }).isInt({ min: 0 }).withMessage('Duration must be non-negative'),
  body('interactionDate').optional({ nullable: true, values: 'falsy' }).isISO8601().withMessage('Invalid interaction date'),
];

module.exports = { activityCreateValidator, activityUpdateValidator };
