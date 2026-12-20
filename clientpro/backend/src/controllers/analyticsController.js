const asyncHandler = require('../utils/asyncHandler');
const analyticsService = require('../services/analyticsService');

const getOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getOverview(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const exportReport = asyncHandler(async (req, res) => {
  const type = req.query.type || 'sales_performance';
  const csv = await analyticsService.exportReportCsv(type, req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="clientpro-${type}-report.csv"`);
  res.status(200).send(csv);
});

module.exports = {
  getOverview,
  exportReport,
};
