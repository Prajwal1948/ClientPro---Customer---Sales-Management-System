const asyncHandler = require('../utils/asyncHandler');
const reminderService = require('../services/reminderService');

const listReminders = asyncHandler(async (req, res) => {
  const data = await reminderService.listReminders(req.query, req.user);
  res.status(200).json({
    success: true,
    data,
  });
});

const createReminder = asyncHandler(async (req, res) => {
  const reminder = await reminderService.createReminder(req.body, req.user._id);
  res.status(201).json({
    success: true,
    message: 'Reminder created successfully.',
    data: { reminder },
  });
});

const updateReminder = asyncHandler(async (req, res) => {
  const reminder = await reminderService.updateReminder(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Reminder updated successfully.',
    data: { reminder },
  });
});

const toggleCompleteReminder = asyncHandler(async (req, res) => {
  const reminder = await reminderService.toggleCompleteReminder(req.params.id);
  res.status(200).json({
    success: true,
    message: `Reminder marked as ${reminder.status}.`,
    data: { reminder },
  });
});

const deleteReminder = asyncHandler(async (req, res) => {
  const result = await reminderService.deleteReminder(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Reminder deleted successfully.',
    data: result,
  });
});

module.exports = {
  listReminders,
  createReminder,
  updateReminder,
  toggleCompleteReminder,
  deleteReminder,
};
