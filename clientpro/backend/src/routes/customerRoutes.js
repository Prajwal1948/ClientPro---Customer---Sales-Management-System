const express = require('express');
const customerController = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  customerCreateValidator,
  customerUpdateValidator,
} = require('../validators/customerValidator');

const router = express.Router();

router.use(protect);

router.get('/export', customerController.exportCustomers);
router.get('/', customerController.listCustomers);
router.get('/:id', customerController.getCustomerById);
router.post('/', customerCreateValidator, validateRequest, customerController.createCustomer);
router.put('/:id', customerUpdateValidator, validateRequest, customerController.updateCustomer);
router.delete('/:id', authorize('admin', 'manager'), customerController.deleteCustomer);

module.exports = router;
