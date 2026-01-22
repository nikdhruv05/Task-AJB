require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const cron = require('node-cron');
const { startJobFetcher } = require('./src/services/jobFetcherService');
const { checkAndCompleteImportLogs } = require('./src/services/importLogCompletionService');

const app = express();

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3001',
    ];
    
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  exposedHeaders: ['Content-Length', 'X-Foo', 'X-Bar'],
  optionsSuccessStatus: 200,
  preflightContinue: false,
};

app.use(cors(corsOptions));
app.use(express.json());
app.options('*', cors(corsOptions));
app.use('/api', require('./src/routes'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/job_importer')
.then(() => {
  console.log('MongoDB connected successfully');
})
.catch((error) => {
  console.error('MongoDB connection error:', error);
  process.exit(1);
});

cron.schedule('0 * * * *', () => {
  console.log('Running scheduled job fetch...');
  startJobFetcher();
}, {
  scheduled: true,
  timezone: "UTC"
});

cron.schedule('*/2 * * * *', () => {
  checkAndCompleteImportLogs();
}, {
  scheduled: true,
  timezone: "UTC"
});

const PORT = process.env.PORT || 5001;
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use.`);
    console.error(`Try one of these solutions:`);
    console.error(`1. Kill the process: kill -9 $(lsof -ti :${PORT})`);
    console.error(`2. Use a different port: Set PORT=5002 in your .env file`);
    process.exit(1);
  } else {
    console.error('Server error:', error);
    process.exit(1);
  }
});

module.exports = app;

