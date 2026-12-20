const asyncHandler = require('../utils/asyncHandler');
const employeeService = require('../services/employeeService');

const listEmployees = asyncHandler(async (req, res) => {
  const data = await employeeService.listEmployees(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const getSalesExecutives = asyncHandler(async (req, res) => {
  const executives = await employeeService.getSalesExecutives();
  res.status(200).json({
    success: true,
    data: { executives },
  });
});

const getEmployeeById = asyncHandler(async (req, res) => {
  const data = await employeeService.getEmployeeById(req.params.id);
  res.status(200).json({
    success: true,
    data,
  });
});

const createEmployee = asyncHandler(async (req, res) => {
  const employee = await employeeService.createEmployee(req.body);
  res.status(201).json({
    success: true,
    message: 'Employee created successfully.',
    data: { employee },
  });
});

const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await employeeService.updateEmployee(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Employee updated successfully.',
    data: { employee },
  });
});

const deleteEmployee = asyncHandler(async (req, res) => {
  const result = await employeeService.deleteEmployee(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Employee deleted successfully.',
    data: result,
  });
});

module.exports = {
  listEmployees,
  getSalesExecutives,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
