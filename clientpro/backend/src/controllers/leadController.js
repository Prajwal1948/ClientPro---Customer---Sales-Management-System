const asyncHandler = require('../utils/asyncHandler');
const leadService = require('../services/leadService');

const listLeads = asyncHandler(async (req, res) => {
  const data = await leadService.listLeads(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const getPipelineBoard = asyncHandler(async (req, res) => {
  const data = await leadService.getPipelineBoard(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const getLeadById = asyncHandler(async (req, res) => {
  const data = await leadService.getLeadById(req.params.id);
  res.status(200).json({
    success: true,
    data,
  });
});

const createLead = asyncHandler(async (req, res) => {
  const lead = await leadService.createLead(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: 'Lead created successfully.',
    data: { lead },
  });
});

const updateLead = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLead(req.params.id, req.body, req.user._id);
  res.status(200).json({
    success: true,
    message: 'Lead updated successfully.',
    data: { lead },
  });
});

const updateLeadStage = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLeadStage(req.params.id, req.body, req.user._id);
  res.status(200).json({
    success: true,
    message: 'Pipeline stage updated.',
    data: { lead },
  });
});

const updateLeadStatus = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLeadStatus(req.params.id, req.body, req.user._id);
  res.status(200).json({
    success: true,
    message: 'Lead status updated.',
    data: { lead },
  });
});

const assignLead = asyncHandler(async (req, res) => {
  const lead = await leadService.assignLead(req.params.id, req.body.assignedTo || null, req.user._id);
  res.status(200).json({
    success: true,
    message: 'Lead assignment updated.',
    data: { lead },
  });
});

const deleteLead = asyncHandler(async (req, res) => {
  const result = await leadService.deleteLead(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Lead deleted successfully.',
    data: result,
  });
});

const exportLeads = asyncHandler(async (req, res) => {
  const csv = await leadService.exportLeadsCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="clientpro-leads.csv"');
  res.status(200).send(csv);
});

module.exports = {
  listLeads,
  getPipelineBoard,
  getLeadById,
  createLead,
  updateLead,
  updateLeadStage,
  updateLeadStatus,
  assignLead,
  deleteLead,
  exportLeads,
};
