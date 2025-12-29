class JobQueue {
    constructor(maxRetries = 3) {
        this.queue = [];
        this.processing = new Map();
        this.maxRetries = maxRetries;
        this.subscribers = [];
        this.jobIdCounter = 1;
    }

    generateId() {
        return `job_${Date.now()}_${this.jobIdCounter++}`;
    }

    enqueue(jobData) {
        const jobId = this.generateId();
        const job = {
            id: jobId,
            data: jobData,
            status: 'pending',
            retries: 0,
            error: null,
            createdAt: Date.now()
        };

        this.queue.push(job);
        this._notifysubscribers();
        return jobId;
    }

    dequeue() {
        if (this.queue.length === 0) return null;
        const job = this.queue.shift();
        job.status = 'processing';
        this.processing.set(job.id, job);
        return job;
    }

    subscribe(callback) {
        this.subscribers.push(callback);
        // If there are pending items, trigger immediately
        if (this.queue.length > 0) {
            this._notifysubscribers();
        }
    }

    _notifysubscribers() {
        // Simple notification: Just trigger one subscriber if available & queue has items
        // In a real concurrent logic we might trigger multiple.
        // For simplicity, we just notify all that "something is there"
        this.subscribers.forEach(cb => cb());
    }

    // Called by worker when done
    complete(jobId, result) {
        if (this.processing.has(jobId)) {
            const job = this.processing.get(jobId);
            job.status = 'completed';
            job.result = result;
            this.processing.delete(jobId); // Remove from processing set
            return job;
        }
        return null;
    }

    // Called by worker on failure
    fail(jobId, error) {
        if (this.processing.has(jobId)) {
            const job = this.processing.get(jobId);
            if (job.retries < this.maxRetries) {
                job.retries++;
                job.status = 'pending'; // Re-queue
                job.error = error.message;
                this.processing.delete(jobId);
                this.queue.push(job); // Add back to end of queue
                this._notifysubscribers();
                console.log(`Job ${jobId} failed. Retrying (${job.retries}/${this.maxRetries})...`);
            } else {
                job.status = 'failed';
                job.error = error.message;
                this.processing.delete(jobId); // Done processing (failed)
                console.log(`Job ${jobId} failed permanently after ${this.maxRetries} retries.`);
            }
            return job;
        }
        return null;
    }

    getJob(jobId) {
        // Check processing
        if (this.processing.has(jobId)) return this.processing.get(jobId);

        // Check pending queue - O(N) scan
        const pendingJob = this.queue.find(j => j.id === jobId);
        if (pendingJob) return pendingJob;

        return null; // Job not found or already completed/archived (if custom archive implemented)
    }
    getAllJobs() {
        const jobs = [];

        // Add processing jobs
        for (const job of this.processing.values()) {
            jobs.push(job);
        }

        // Add pending jobs
        jobs.push(...this.queue);

        return jobs;
    }
}

module.exports = JobQueue;
