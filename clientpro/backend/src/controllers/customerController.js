const asyncHandler = require('../utils/asyncHandler');
const customerService = require('../services/customerService');

const listCustomers = asyncHandler(async (req, res) => {
  const data = await customerService.listCustomers(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const getCustomerById = asyncHandler(async (req, res) => {
  const data = await customerService.getCustomerById(req.params.id);
  res.status(200).json({
    success: true,
    data,
  });
});

const createCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: 'Customer created successfully.',
    data: { customer },
  });
});

const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body, req.user._id);
  res.status(200).json({
    success: true,
    message: 'Customer updated successfully.',
    data: { customer },
  });
});

const deleteCustomer = asyncHandler(async (req, res) => {
  const result = await customerService.deleteCustomer(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Customer deleted successfully.',
    data: result,
  });
});

const exportCustomers = asyncHandler(async (req, res) => {
  const csv = await customerService.exportCustomersCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="clientpro-customers.csv"');
  res.status(200).send(csv);
});

module.exports = {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  exportCustomers,
};
