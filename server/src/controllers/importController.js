const { startJobFetcher } = require('../services/jobFetcherService');

const triggerImport = async (req, res) => {
  try {
    console.log('Import trigger request received');
    
    startJobFetcher()
      .then(() => {
        console.log('Import process completed successfully');
      })
      .catch(error => {
        console.error('Import process error:', error);
        console.error('Error stack:', error.stack);
      });
    
    res.json({
      success: true,
      message: 'Import process started. Check server logs for progress.',
    });
  } catch (error) {
    console.error('Error triggering import:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to trigger import',
      error: error.message,
    });
  }
};

module.exports = {
  triggerImport,
};

