# Job Importer - Queue Processing System

This project fetches job listings from multiple XML APIs, queues them using Redis, processes them with worker threads, stores everything in MongoDB, and provides a dashboard to view import history.

## How It Works

The system runs on a schedule (every hour) to fetch jobs from 9 different XML API endpoints. Jobs are converted from XML to JSON, added to a Redis queue, and processed by worker threads that insert or update records in MongoDB. Every import is tracked with detailed metrics.

```
External APIs (XML) → Fetcher Service (Cron) → Redis Queue → Worker Processes → MongoDB
                                                                    ↓
                                                          Import History Logs
                                                                    ↓
                                                          Next.js Admin UI
```

## What You Need (macOS)

- Node.js v18 or higher
- MongoDB (local or Atlas)
- Redis (local or Cloud)
- Homebrew (for installing MongoDB and Redis)

## Setup

### MongoDB

**Local Setup:**
```bash
brew install mongodb-community
brew services start mongodb-community
```

MongoDB runs on `mongodb://localhost:27017` by default.

To check if it's running:
```bash
brew services list | grep mongodb
```

**Cloud Setup (MongoDB Atlas):**
1. Sign up at mongodb.com/cloud/atlas
2. Create a cluster (free tier works)
3. Create a database user
4. Whitelist your IP (or use 0.0.0.0/0 for testing)
5. Get connection string from "Connect" button
6. Format: `mongodb+srv://username:password@cluster.mongodb.net/dbname`

### Redis

**Local Setup:**
```bash
brew install redis
brew services start redis
```

Test it's running:
```bash
redis-cli ping
# Should return: PONG
```

Default connection: `redis://localhost:6379`

To check if it's running:
```bash
brew services list | grep redis
```

**Cloud Setup (Redis Cloud):**
1. Sign up at redis.com/try-free
2. Create a database
3. Copy the connection URL from dashboard
4. Format: `redis://default:password@host:port`

### Install Dependencies

```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### Environment Variables

Create `server/.env`:
```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/job_importer
REDIS_HOST=localhost
REDIS_PORT=6379
WORKER_CONCURRENCY=5
NODE_ENV=development
```

If using cloud services, replace with your connection strings:
```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/job_importer
REDIS_URL=redis://default:password@host:port
```

Create `client/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5001
```

Note: Port 5001 is used because macOS uses port 5000 for AirPlay. Change to 5000 if you disable AirPlay or use a different port.

## Running the Application

You need 3 terminal windows running simultaneously:

**Terminal 1 - Backend Server:**
```bash
cd server
npm run dev
```
Server runs on http://localhost:5001

**Terminal 2 - Worker Process:**
```bash
cd server
npm run worker
```
This processes jobs from the queue. Without this, jobs will queue but never process.

**Terminal 3 - Frontend:**
```bash
cd client
npm run dev
```
Frontend runs on http://localhost:3000

Open http://localhost:3000 in your browser to see the dashboard.

## Project Structure

```
Task-AJB/
├── client/              # Next.js frontend
│   ├── src/
│   │   ├── app/        # Pages and layout
│   │   ├── components/ # React components
│   │   └── lib/        # API client
│   └── package.json
├── server/              # Express backend
│   ├── src/
│   │   ├── config/     # DB and Redis config
│   │   ├── controllers/# API route handlers
│   │   ├── models/     # Mongoose schemas
│   │   ├── services/   # Business logic
│   │   ├── workers/    # Queue workers
│   │   └── utils/      # Helpers (XML parser)
│   ├── server.js       # Entry point
│   └── package.json
└── docs/                # Documentation
```

## Features

- Fetches from 9 different XML job APIs
- Converts XML to JSON automatically
- Queues jobs in Redis using BullMQ
- Processes jobs concurrently with workers
- Prevents duplicates using unique indexes
- Tracks every import with metrics (new/updated/failed)
- Dashboard to view import history
- Runs automatically every hour via cron
- Handles errors and retries failed jobs

## API Endpoints

- `GET /api/import-history` - List imports with pagination
- `GET /api/import-history/stats` - Get statistics
- `POST /api/import/trigger` - Manually start import
- `GET /api/jobs` - List jobs with filters

## Troubleshooting

**Port 5000 already in use:**
- macOS uses port 5000 for AirPlay. Use port 5001 or disable AirPlay in System Settings > General > AirDrop & Handoff.

**Worker not processing jobs (most common issue):**
- Jobs queue but won't process without the worker running
- Make sure you have Terminal 2 running: `cd server && npm run worker`
- You should see "Worker started with concurrency: 5" message
- Check worker terminal for error messages

**Import shows "processing" forever:**
- Worker is not running or crashed
- Restart the worker process
- Check worker logs for errors

**CORS errors:**
- Check that `NEXT_PUBLIC_API_URL` in `client/.env.local` matches your server port (5001)
- Make sure backend server is running
- Restart frontend after changing .env.local

**MongoDB connection fails:**
- Check if running: `brew services list | grep mongodb`
- Start it: `brew services start mongodb-community`
- Test connection: `mongosh` should connect
- Check connection string format in `server/.env`

**Redis connection fails:**
- Test Redis: `redis-cli ping` should return PONG
- Check if running: `brew services list | grep redis`
- Start it: `brew services start redis`
- Check Redis URL in `server/.env`

**Frontend can't connect to backend:**
- Verify backend is running on port 5001
- Check browser console (F12) for errors
- Verify `NEXT_PUBLIC_API_URL` is correct

**Jobs stuck in queue:**
- Worker is not running - start it in separate terminal
- Redis might be down - check with `redis-cli ping`
- Check worker terminal for processing errors

## How It Handles Scale

The system is built to handle large imports (1M+ records):
- Database indexes on sourceId + sourceUrl prevent duplicate lookups
- Queue decouples fetching from processing
- Workers process multiple jobs concurrently (configurable)
- Connection pooling for MongoDB and Redis
- Can scale horizontally by adding more workers

## Testing

To test the system:
1. Make sure all 3 terminals are running (server, worker, frontend)
2. Go to http://localhost:3000
3. Click "Trigger Import"
4. Watch the worker terminal for processing messages
5. Check the dashboard for import history

## Deployment

For production:
- Use MongoDB Atlas for database
- Use Redis Cloud for queue
- Deploy backend to Render/Railway/Heroku
- Deploy frontend to Vercel/Netlify
- Set environment variables in hosting platform
- Run worker as a separate process or service

See `docs/architecture.md` for more details on scaling and deployment.

