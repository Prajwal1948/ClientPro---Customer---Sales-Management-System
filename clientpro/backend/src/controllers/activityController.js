const asyncHandler = require('../utils/asyncHandler');
const activityService = require('../services/activityService');

const listActivities = asyncHandler(async (req, res) => {
  const data = await activityService.listActivities(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const createActivity = asyncHandler(async (req, res) => {
  const activity = await activityService.createActivity(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: 'Activity recorded successfully.',
    data: { activity },
  });
});

const updateActivity = asyncHandler(async (req, res) => {
  const activity = await activityService.updateActivity(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Activity updated successfully.',
    data: { activity },
  });
});

const deleteActivity = asyncHandler(async (req, res) => {
  const result = await activityService.deleteActivity(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: 'Activity deleted successfully.',
    data: result,
  });
});

module.exports = {
  listActivities,
  createActivity,
  updateActivity,
  deleteActivity,
};
