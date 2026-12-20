const express = require('express');
const leadController = require('../controllers/leadController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  leadCreateValidator,
  leadUpdateValidator,
  leadStageValidator,
  leadStatusValidator,
  leadAssignValidator,
} = require('../validators/leadValidator');

const router = express.Router();

router.use(protect);

router.get('/pipeline', leadController.getPipelineBoard);
router.get('/export', leadController.exportLeads);
router.get('/', leadController.listLeads);
router.get('/:id', leadController.getLeadById);
router.post('/', leadCreateValidator, validateRequest, leadController.createLead);
router.put('/:id', leadUpdateValidator, validateRequest, leadController.updateLead);
router.patch('/:id/stage', leadStageValidator, validateRequest, leadController.updateLeadStage);
router.patch('/:id/status', leadStatusValidator, validateRequest, leadController.updateLeadStatus);
router.patch('/:id/assign', authorize('admin', 'manager'), leadAssignValidator, validateRequest, leadController.assignLead);
router.delete('/:id', authorize('admin', 'manager'), leadController.deleteLead);

module.exports = router;
