const ImportLog = require('../models/ImportLog');

/**
 * Get import history with pagination and filtering
 */
const getImportHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    // Build query
    const query = {};
    
    // Filter by inputType if provided
    if (req.query.inputType) {
      query.inputType = req.query.inputType;
    }
    
    // Filter by date range if provided
    if (req.query.startDate || req.query.endDate) {
      query.importDateTime = {};
      if (req.query.startDate) {
        query.importDateTime.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        query.importDateTime.$lte = new Date(req.query.endDate);
      }
    }
    
    // Get total count
    const total = await ImportLog.countDocuments(query);
    
    // Get import logs
    const importLogs = await ImportLog.find(query)
      .sort({ importDateTime: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    // Format response
    const formattedLogs = importLogs.map(log => ({
      fileName: log.fileName,
      importDateTime: log.importDateTime,
      inputType: log.inputType,
      importId: log.importId,
      total: log.total,
      new: log.new,
      updated: log.updated,
      failed: log.failed,
      status: log.status,
    }));
    
    res.json({
      success: true,
      data: formattedLogs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching import history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch import history',
      error: error.message,
    });
  }
};

/**
 * Get import statistics
 */
const getImportStats = async (req, res) => {
  try {
    const stats = await ImportLog.aggregate([
      {
        $group: {
          _id: null,
          totalImports: { $sum: 1 },
          totalJobs: { $sum: '$total' },
          totalNew: { $sum: '$new' },
          totalUpdated: { $sum: '$updated' },
          totalFailed: { $sum: '$failed' },
        },
      },
    ]);
    
    const result = stats[0] || {
      totalImports: 0,
      totalJobs: 0,
      totalNew: 0,
      totalUpdated: 0,
      totalFailed: 0,
    };
    
    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error fetching import stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch import statistics',
      error: error.message,
    });
  }
};

/**
 * Get single import log details
 */
const getImportLogDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const importLog = await ImportLog.findById(id);
    
    if (!importLog) {
      return res.status(404).json({
        success: false,
        message: 'Import log not found',
      });
    }
    
    res.json({
      success: true,
      data: importLog,
    });
  } catch (error) {
    console.error('Error fetching import log details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch import log details',
      error: error.message,
    });
  }
};

module.exports = {
  getImportHistory,
  getImportStats,
  getImportLogDetails,
};

