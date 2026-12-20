const express = require('express');
const authRoutes = require('./authRoutes');
const customerRoutes = require('./customerRoutes');
const leadRoutes = require('./leadRoutes');
const employeeRoutes = require('./employeeRoutes');
const activityRoutes = require('./activityRoutes');
const reminderRoutes = require('./reminderRoutes');
const analyticsRoutes = require('./analyticsRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ClientPro API is healthy',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/customers', customerRoutes);
router.use('/leads', leadRoutes);
router.use('/employees', employeeRoutes);
router.use('/activities', activityRoutes);
router.use('/reminders', reminderRoutes);
router.use('/analytics', analyticsRoutes);

module.exports = router;
