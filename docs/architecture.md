# System Architecture Documentation

## Overview

This document describes the architecture, design decisions, and implementation details of the Scalable Job Importer system.

## System Architecture

```
┌─────────────────┐
│  External APIs  │ (XML Feeds)
│  (Job Sources)  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Fetcher Service│ (Cron Job - Every Hour)
│  (Express API)  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Redis Queue    │ (BullMQ)
│  (Job Queue)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Worker Process │ (Concurrent Processing)
│  (BullMQ Worker)│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   MongoDB       │ (Job Storage)
│   (Mongoose)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Import Logs    │ (History Tracking)
│  (MongoDB)      │
└─────────────────┘
         │
         ▼
┌─────────────────┐
│  Next.js UI     │ (Admin Dashboard)
│  (Frontend)     │
└─────────────────┘
```

## Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Mongoose** - MongoDB ODM
- **BullMQ** - Job queue management
- **Redis** - Queue storage and caching
- **node-cron** - Scheduled task execution
- **xml2js** - XML to JSON conversion
- **axios** - HTTP client for API requests

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **React** - UI library

### Database & Queue
- **MongoDB** - Primary database for jobs and import logs
- **Redis** - Queue backend for BullMQ

## Component Design

### 1. Job Fetcher Service

**Location:** `server/src/services/jobFetcherService.js`

**Responsibilities:**
- Fetch jobs from multiple XML API endpoints
- Convert XML responses to JSON
- Extract job data from various XML structures
- Create import log entries
- Enqueue jobs to Redis queue

**Key Features:**
- Handles multiple API formats (RSS feeds, custom XML)
- Error handling per API (continues if one fails)
- Rate limiting protection (delays between API calls)
- Automatic retry on failures

### 2. Redis Queue System

**Location:** `server/src/config/queue.js`

**Configuration:**
- Queue name: `job-import-queue`
- Job attempts: 3 retries
- Exponential backoff: 2 seconds base delay
- Job retention: 1 hour for completed, 24 hours for failed

**Benefits:**
- Decouples fetching from processing
- Enables horizontal scaling
- Provides job persistence
- Automatic retry mechanism

### 3. Worker Process

**Location:** `server/src/workers/jobWorker.js`

**Responsibilities:**
- Process jobs from Redis queue
- Upsert logic (insert or update)
- Update import log statistics
- Error handling and logging

**Configuration:**
- Concurrency: 5 jobs (configurable via `WORKER_CONCURRENCY`)
- Rate limiting: 100 jobs per second
- Graceful shutdown handling

**Upsert Logic:**
```javascript
1. Find job by (sourceId, sourceUrl) - unique compound index
2. If exists: Update all fields, preserve _id
3. If not exists: Create new document
4. Update import log counters (new/updated/failed)
```

### 4. MongoDB Models

#### Job Model
- **Unique Constraint:** Compound index on `(sourceId, sourceUrl)`
- **Fields:** title, company, description, location, jobType, category, salary, applyUrl, publishedDate, rawData
- **Indexes:** sourceId, sourceUrl, compound unique index

#### ImportLog Model
- **Fields:** fileName, importDateTime, inputType, importId, total, new, updated, failed, status, failedJobs
- **Indexes:** importDateTime (descending), fileName + importDateTime

### 5. API Endpoints

#### Import History
- `GET /api/import-history` - List with pagination
- `GET /api/import-history/stats` - Aggregate statistics
- `GET /api/import-history/:id` - Single log details

#### Jobs
- `GET /api/jobs` - List with pagination and filters
- `GET /api/jobs/:id` - Single job details

#### Import Control
- `POST /api/import/trigger` - Manually trigger import

### 6. Frontend Dashboard

**Location:** `client/src/app/page.tsx`

**Features:**
- Real-time import history table
- Statistics cards (total imports, jobs, new, updated, failed)
- Pagination support
- Manual import trigger
- Auto-refresh functionality
- Status badges and visual indicators

## Scalability Considerations

### Horizontal Scaling

1. **Multiple Workers:**
   - Run multiple worker processes on different machines
   - BullMQ handles job distribution automatically
   - Each worker can process jobs concurrently

2. **Database Sharding:**
   - MongoDB supports sharding for large datasets
   - Can partition by sourceUrl or date ranges

3. **Redis Cluster:**
   - Use Redis Cluster for high availability
   - Distributes queue across multiple nodes

### Performance Optimizations

1. **Indexes:**
   - Compound unique index on Job model prevents duplicates efficiently
   - Indexed fields for common queries (importDateTime, sourceUrl)

2. **Batch Processing:**
   - Workers process multiple jobs concurrently
   - Configurable concurrency level

3. **Queue Management:**
   - Automatic cleanup of old jobs
   - Configurable retention policies

4. **Connection Pooling:**
   - Mongoose connection pooling
   - Redis connection reuse

## Error Handling

### API Fetch Errors
- Individual API failures don't stop the entire process
- Failed imports are logged with error details
- Retry mechanism for transient failures

### Job Processing Errors
- Failed jobs are retried up to 3 times
- Exponential backoff prevents overwhelming the system
- Failed job details stored in import log

### Database Errors
- Connection retry logic
- Graceful degradation
- Error logging for debugging

## Data Flow

### Import Process Flow

1. **Cron Trigger (Hourly)**
   ```
   Cron → startJobFetcher()
   ```

2. **Fetch Phase**
   ```
   For each API:
     - Fetch XML
     - Parse to JSON
     - Extract jobs
     - Create ImportLog entry
     - Enqueue jobs to Redis
   ```

3. **Processing Phase**
   ```
   Worker picks job from queue:
     - Find existing job (sourceId + sourceUrl)
     - Upsert (insert or update)
     - Update ImportLog counters
     - Mark job as completed/failed
   ```

4. **Completion**
   ```
   - All jobs processed
   - ImportLog status updated to 'completed'
   - Statistics available in dashboard
   ```

## Security Considerations

1. **Environment Variables:**
   - Sensitive data (DB credentials, Redis URLs) in `.env`
   - Never commit `.env` files

2. **Input Validation:**
   - Job data validation before processing
   - Sanitization of user inputs

3. **Rate Limiting:**
   - Worker rate limiting prevents overload
   - API fetch delays prevent rate limit issues

## Deployment

### Local Development
1. Start MongoDB locally
2. Start Redis locally
3. Run `npm install` in server and client
4. Start server: `npm run dev`
5. Start worker: `npm run worker` (separate terminal)
6. Start client: `npm run dev`

### Production Deployment

#### Option 1: Render/Vercel
- **Backend:** Deploy to Render (Node.js service)
- **Frontend:** Deploy to Vercel (Next.js)
- **MongoDB:** MongoDB Atlas
- **Redis:** Redis Cloud

#### Option 2: Docker
```dockerfile
# Docker Compose can orchestrate:
# - MongoDB container
# - Redis container
# - Backend container
# - Worker container(s)
# - Frontend container
```

### Environment Variables

**Backend (.env):**
```env
PORT=5000
MONGODB_URI=mongodb+srv://...
REDIS_HOST=...
REDIS_PORT=...
WORKER_CONCURRENCY=5
NODE_ENV=production
```

**Frontend (.env.local):**
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

## Monitoring & Logging

### Logging
- Console logging for development
- Structured logging recommended for production
- Import logs stored in MongoDB for audit trail

### Monitoring Points
- Queue length (Redis)
- Worker processing rate
- Database connection health
- API fetch success rate
- Import completion times

## Future Enhancements

1. **Real-time Updates:**
   - Socket.IO or Server-Sent Events for live dashboard updates

2. **Advanced Filtering:**
   - Date range filters
   - Status filters
   - Source filters

3. **Export Functionality:**
   - Export import history to CSV/Excel
   - Export job data

4. **Analytics:**
   - Import trends over time
   - Success rate analytics
   - Performance metrics

5. **Microservices:**
   - Separate fetcher service
   - Separate worker service
   - API gateway

## Assumptions

1. **API Availability:**
   - APIs may have rate limits
   - Some APIs may be temporarily unavailable
   - XML structure may vary between APIs

2. **Data Volume:**
   - System designed to handle 1M+ records
   - Batch processing optimizes performance
   - Indexes ensure fast queries

3. **Infrastructure:**
   - MongoDB and Redis are stable and accessible
   - Network connectivity is reliable
   - Sufficient resources for concurrent processing

## Testing Strategy

1. **Unit Tests:**
   - Service functions
   - Utility functions
   - Model methods

2. **Integration Tests:**
   - API endpoints
   - Queue processing
   - Database operations

3. **E2E Tests:**
   - Full import flow
   - Dashboard functionality

## Conclusion

This architecture provides a scalable, maintainable solution for importing and processing jobs from multiple sources. The queue-based approach ensures reliability and enables horizontal scaling, while the modular design allows for future enhancements and microservices migration.

