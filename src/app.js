const express = require('express');
const bodyParser = require('body-parser');
const { InMemoryCache, FileBasedCache } = require('./lib/cache');
const JobQueue = require('./lib/queue');
const Worker = require('./lib/worker');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());

// Initialize Components
// Strategy pattern for cache: can switch between InMemory and FileBased
// Using InMemory by default as per requirements implying it, 
// but we can switch easily. Let's use FileBased for persistence demonstration if desired,
// OR stick to InMemory for speed. The prompt asked for "Supports multiple strategies".
// Let's default to InMemory but look for env var.
const cacheStrategy = process.env.CACHE_TYPE === 'file'
    ? new FileBasedCache(300) // 5 mins
    : new InMemoryCache(300);

const jobQueue = new JobQueue();
const worker = new Worker(jobQueue, cacheStrategy);

// API Endpoints

/**
 * POST /articles
 * Body: { articles: [ "text1", "text2" ] } or { articles: [ {id:1, content: "..."} ] }
 */
app.post('/articles', (req, res) => {
    const { articles } = req.body;

    if (!articles || !Array.isArray(articles)) {
        return res.status(400).json({ error: 'Invalid input. "articles" must be an array.' });
    }

    const jobId = jobQueue.enqueue(articles);
    res.status(202).json({ jobId, status: 'queued' });
});

/**
 * GET /articles
 */
app.get('/articles', (req, res) => {
    const jobs = [];

    // 1. Get completed jobs from cache
    const cachedResults = cacheStrategy.getAll();
    for (const [jobId, results] of Object.entries(cachedResults)) {
        jobs.push({
            jobId,
            status: 'completed',
            results
        });
    }

    // 2. Get active jobs from queue
    const activeJobs = jobQueue.getAllJobs();
    for (const job of activeJobs) {
        // Avoid duplicates if a job is in transition
        if (!cachedResults[job.id]) {
            jobs.push({
                jobId: job.id,
                status: job.status,
                error: job.error
            });
        }
    }

    res.json({ jobs });
});

/**
 * GET /articles/:jobId
 */
app.get('/articles/:jobId', (req, res) => {
    const { jobId } = req.params;

    // 1. Check Cache first (if completed and cached)
    const cachedResult = cacheStrategy.get(jobId);
    if (cachedResult) {
        return res.json({ jobId, status: 'completed', results: cachedResult });
    }

    // 2. Check Queue/Worker logic
    // If it's not in cache, it might be:
    // - Pending/Processing
    // - Failed
    // - Expired from cache (but maybe we don't track that history)

    // We can query the queue to see if it knows about the job
    // NOTE: InMemory Queue might lose history if we restart, but that's expected.
    // However, our Queue implementation keeps "processing" or "failed" jobs in memory 
    // but REMOVES "completed" ones from its own tracking once done (in my implementation I returned it but didn't keep it forever).
    // WAIT: In my queue.js, `complete` removes it from `processing`. It doesn't store it in `completed` permanently.
    // The WORKER stores the result in CACHE.
    // So if it's NOT in CACHE, and NOT in QUEUE, it might be unknown or expired.

    const job = jobQueue.getJob(jobId);
    if (job) {
        // It's in the queue system (pending, processing, or failed/retrying)
        return res.json({
            jobId,
            status: job.status,
            error: job.error
        });
    }

    // If neither, it's not found
    return res.status(404).json({ error: 'Job not found or results expired' });
});

// Start Server
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        console.log(`Cache Strategy: ${process.env.CACHE_TYPE || 'memory'}`);
    });
}

module.exports = app;
