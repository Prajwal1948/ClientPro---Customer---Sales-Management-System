const express = require('express');
const activityController = require('../controllers/activityController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  activityCreateValidator,
  activityUpdateValidator,
} = require('../validators/activityValidator');

const router = express.Router();

router.use(protect);

router.get('/', activityController.listActivities);
router.post('/', activityCreateValidator, validateRequest, activityController.createActivity);
router.put('/:id', activityUpdateValidator, validateRequest, activityController.updateActivity);
router.delete('/:id', activityController.deleteActivity);

module.exports = router;
