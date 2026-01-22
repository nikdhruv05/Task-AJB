const { Queue } = require('bullmq');
const getRedisClient = require('./redis');

const connection = getRedisClient();

const jobQueue = new Queue('job-import-queue', {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    ...(process.env.REDIS_URL && { url: process.env.REDIS_URL }),
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600,
      count: 1000,
    },
    removeOnFail: {
      age: 86400,
    },
  },
});

module.exports = jobQueue;

