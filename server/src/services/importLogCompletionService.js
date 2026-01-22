const ImportLog = require('../models/ImportLog');

const checkAndCompleteImportLogs = async () => {
  try {
    const processingLogs = await ImportLog.find({
      status: 'processing',
    });

    for (const importLog of processingLogs) {
      const totalJobs = importLog.total;
      const processedJobs = importLog.new + importLog.updated + importLog.failed;

      if (processedJobs >= totalJobs) {
        importLog.status = 'completed';
        await importLog.save();
        console.log(`Import log ${importLog._id} marked as completed`);
      }
    }
  } catch (error) {
    console.error('Error checking import log completion:', error);
  }
};

const markImportLogAsCompleted = async (importLogId) => {
  try {
    const importLog = await ImportLog.findById(importLogId);
    if (!importLog) return;

    const totalJobs = importLog.total;
    const processedJobs = importLog.new + importLog.updated + importLog.failed;

    if (processedJobs >= totalJobs && importLog.status === 'processing') {
      importLog.status = 'completed';
      await importLog.save();
      console.log(`Import log ${importLogId} marked as completed`);
    }
  } catch (error) {
    console.error('Error marking import log as completed:', error);
  }
};

module.exports = {
  checkAndCompleteImportLogs,
  markImportLogAsCompleted,
};

