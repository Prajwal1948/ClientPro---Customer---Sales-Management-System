const express = require('express');
const employeeController = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  employeeCreateValidator,
  employeeUpdateValidator,
} = require('../validators/employeeValidator');

const router = express.Router();

router.use(protect);

router.get('/sales-executives', employeeController.getSalesExecutives);
router.get('/', employeeController.listEmployees);
router.get('/:id', employeeController.getEmployeeById);
router.post('/', authorize('admin', 'manager'), employeeCreateValidator, validateRequest, employeeController.createEmployee);
router.put('/:id', authorize('admin', 'manager'), employeeUpdateValidator, validateRequest, employeeController.updateEmployee);
router.delete('/:id', authorize('admin'), employeeController.deleteEmployee);

module.exports = router;
