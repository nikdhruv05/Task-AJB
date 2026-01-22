const express = require('express');
const router = express.Router();
const {
  triggerImport,
} = require('../controllers/importController');

router.post('/trigger', triggerImport);

module.exports = router;

