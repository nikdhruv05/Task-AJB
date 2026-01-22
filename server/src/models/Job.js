const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  // Unique identifier from the source API
  sourceId: {
    type: String,
    required: true,
    index: true,
  },
  // Source API URL to identify which API this job came from
  sourceUrl: {
    type: String,
    required: true,
    index: true,
  },
  // Job title
  title: {
    type: String,
    required: true,
  },
  // Company name
  company: {
    type: String,
    default: '',
  },
  // Job description
  description: {
    type: String,
    default: '',
  },
  // Job location
  location: {
    type: String,
    default: '',
  },
  // Job type (full-time, part-time, contract, etc.)
  jobType: {
    type: String,
    default: '',
  },
  // Job category
  category: {
    type: String,
    default: '',
  },
  // Salary information
  salary: {
    type: String,
    default: '',
  },
  // Application URL
  applyUrl: {
    type: String,
    default: '',
  },
  // Publication date
  publishedDate: {
    type: Date,
    default: Date.now,
  },
  // Raw data from API (for debugging/future use)
  rawData: {
    type: mongoose.Schema.Types.Mixed,
  },
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Compound index to ensure uniqueness per source
jobSchema.index({ sourceId: 1, sourceUrl: 1 }, { unique: true });

// Update the updatedAt field before saving
jobSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Job', jobSchema);

