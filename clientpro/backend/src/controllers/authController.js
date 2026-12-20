const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data,
  });
});

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const data = await authService.getProfile(req.user._id);
  res.status(200).json({
    success: true,
    data,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const data = await authService.updateProfile(req.user._id, req.body);
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.user._id, req.body);
  res.status(200).json({
    success: true,
    message: data.message,
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
};
