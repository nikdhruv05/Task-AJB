const express = require('express');
const router = express.Router();

// Import routes
const importHistoryRoutes = require('./importHistoryRoutes');
const jobRoutes = require('./jobRoutes');
const importRoutes = require('./importRoutes');

// Mount routes
router.use('/import-history', importHistoryRoutes);
router.use('/jobs', jobRoutes);
router.use('/import', importRoutes);

module.exports = router;

