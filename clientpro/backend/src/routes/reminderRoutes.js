const express = require('express');
const reminderController = require('../controllers/reminderController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  reminderCreateValidator,
  reminderUpdateValidator,
} = require('../validators/reminderValidator');

const router = express.Router();

router.use(protect);

router.get('/', reminderController.listReminders);
router.post('/', reminderCreateValidator, validateRequest, reminderController.createReminder);
router.put('/:id', reminderUpdateValidator, validateRequest, reminderController.updateReminder);
router.patch('/:id/complete', reminderController.toggleCompleteReminder);
router.delete('/:id', reminderController.deleteReminder);

module.exports = router;
