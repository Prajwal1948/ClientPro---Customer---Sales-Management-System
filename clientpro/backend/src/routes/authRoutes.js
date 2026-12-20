const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const {
  registerValidator,
  loginValidator,
  updateProfileValidator,
  changePasswordValidator,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', registerValidator, validateRequest, authController.register);
router.post('/login', loginValidator, validateRequest, authController.login);

router.use(protect);
router.get('/me', authController.getMe);
router.put('/profile', updateProfileValidator, validateRequest, authController.updateProfile);
router.put('/password', changePasswordValidator, validateRequest, authController.changePassword);

module.exports = router;
