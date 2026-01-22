const express = require('express');
const router = express.Router();
const {
  getImportHistory,
  getImportStats,
  getImportLogDetails,
} = require('../controllers/importHistoryController');

router.get('/', getImportHistory);
router.get('/stats', getImportStats);
router.get('/:id', getImportLogDetails);

module.exports = router;

