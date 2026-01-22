const mongoose = require('mongoose');

const importLogSchema = new mongoose.Schema({
  // File name or URL identifier
  fileName: {
    type: String,
    required: true,
    index: true,
  },
  // Import date and time
  importDateTime: {
    type: Date,
    required: true,
    default: Date.now,
    index: true,
  },
  // Input type (jp1, jp2, etc. - identifier for the API source)
  inputType: {
    type: String,
    required: true,
  },
  // Import ID (version or identifier)
  importId: {
    type: String,
    default: '',
  },
  // Total jobs fetched
  total: {
    type: Number,
    required: true,
    default: 0,
  },
  // New jobs created
  new: {
    type: Number,
    required: true,
    default: 0,
  },
  // Jobs updated
  updated: {
    type: Number,
    required: true,
    default: 0,
  },
  // Jobs failed
  failed: {
    type: Number,
    required: true,
    default: 0,
  },
  // Failed job details (for debugging)
  failedJobs: [{
    jobId: String,
    reason: String,
    error: String,
  }],
  // Status of the import
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
  },
  // Processing duration in milliseconds
  duration: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Index for efficient querying
importLogSchema.index({ importDateTime: -1 });
importLogSchema.index({ fileName: 1, importDateTime: -1 });

module.exports = mongoose.model('ImportLog', importLogSchema);

