require('dotenv').config();
const { Worker } = require('bullmq');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const ImportLog = require('../models/ImportLog');
const getRedisClient = require('../config/redis');
const { markImportLogAsCompleted } = require('../services/importLogCompletionService');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/job_importer')
.then(() => {
  console.log('MongoDB connected in worker');
})
.catch((error) => {
  console.error('MongoDB connection error in worker:', error);
  process.exit(1);
});

const connection = getRedisClient();
const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY) || 5;

const processJob = async (jobData) => {
  const { job, importLogId } = jobData;
  
  try {
    const existingJob = await Job.findOne({
      sourceId: job.sourceId,
      sourceUrl: job.sourceUrl,
    });

    if (existingJob) {
      Object.assign(existingJob, {
        title: job.title,
        company: job.company,
        description: job.description,
        location: job.location,
        jobType: job.jobType,
        category: job.category,
        salary: job.salary,
        applyUrl: job.applyUrl,
        publishedDate: job.publishedDate,
        rawData: job.rawData,
        updatedAt: new Date(),
      });
      
      await existingJob.save();
      return { status: 'updated', jobId: existingJob._id };
    } else {
      const newJob = new Job({
        sourceId: job.sourceId,
        sourceUrl: job.sourceUrl,
        title: job.title,
        company: job.company,
        description: job.description,
        location: job.location,
        jobType: job.jobType,
        category: job.category,
        salary: job.salary,
        applyUrl: job.applyUrl,
        publishedDate: job.publishedDate,
        rawData: job.rawData,
      });
      
      await newJob.save();
      return { status: 'created', jobId: newJob._id };
    }
  } catch (error) {
    console.error('Error processing job:', error);
    throw error;
  }
};

const updateImportLog = async (importLogId, operation, error = null) => {
  try {
    const importLog = await ImportLog.findById(importLogId);
    if (!importLog) return;

    if (operation === 'created') {
      importLog.new += 1;
    } else if (operation === 'updated') {
      importLog.updated += 1;
    } else if (operation === 'failed') {
      importLog.failed += 1;
      if (error) {
        importLog.failedJobs.push({
          reason: 'Processing error',
          error: error.message || error,
        });
      }
    }

    await importLog.save();
  } catch (error) {
    console.error('Error updating import log:', error);
  }
};

const worker = new Worker(
  'job-import-queue',
  async (job) => {
    const { job: jobData, importLogId } = job.data;
    const startTime = Date.now();
    
    try {
      console.log(`Processing job: ${jobData.title || jobData.sourceId}`);
      
      const result = await processJob(job.data);
      await updateImportLog(importLogId, result.status);
      
      setTimeout(() => {
        markImportLogAsCompleted(importLogId).catch(console.error);
      }, 5000);
      
      const duration = Date.now() - startTime;
      console.log(`Job processed (${result.status}) in ${duration}ms`);
      
      return {
        success: true,
        operation: result.status,
        jobId: result.jobId,
        duration,
      };
    } catch (error) {
      console.error('Job processing failed:', error);
      await updateImportLog(importLogId, 'failed', error);
      throw error;
    }
  },
  {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      ...(process.env.REDIS_URL && { url: process.env.REDIS_URL }),
    },
    concurrency: CONCURRENCY,
    limiter: {
      max: 100,
      duration: 1000,
    },
  }
);

worker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});

worker.on('error', (err) => {
  console.error('Worker error:', err);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down worker gracefully...');
  await worker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Shutting down worker gracefully...');
  await worker.close();
  process.exit(0);
});

console.log(`Worker started with concurrency: ${CONCURRENCY}`);
console.log('Waiting for jobs...');

module.exports = worker;

