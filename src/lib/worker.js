const { analyzeArticle } = require('./analyzer');

class Worker {
    constructor(queue, cache) {
        this.queue = queue;
        this.cache = cache;
        this.isProcessing = false;

        // Subscribe to queue events
        this.queue.subscribe(() => {
            this.processNext();
        });
    }

    async processNext() {
        if (this.isProcessing) return;

        const job = this.queue.dequeue();
        if (!job) return;

        this.isProcessing = true;
        console.log(`[Worker] Starting job ${job.id}...`);

        try {
            // Simulate some async delay if needed, or just process
            // For CPU intensive tasks in real world we'd use threads, 
            // but here we just run the loop.

            const articles = job.data; // Expecting array of article objects or strings
            const results = [];

            // Artificial delay to demonstrate "processing" state availability via API
            await new Promise(resolve => setTimeout(resolve, 2000));

            for (const article of articles) {
                // Handle if article is object { id, content } or just string
                const content = typeof article === 'string' ? article : article.content || '';
                const id = article.id || null;

                const analysis = analyzeArticle(content);
                results.push({
                    id,
                    ...analysis
                });
            }

            // Job Done
            this.queue.complete(job.id, results);

            // Allow caching results by job ID for retrieval
            // The requirements say "Store results in a cache". 
            // We store the whole job result.
            this.cache.set(job.id, results);

            console.log(`[Worker] Finished job ${job.id}`);

        } catch (error) {
            console.error(`[Worker] Error processing job ${job.id}:`, error);
            this.queue.fail(job.id, error);
        } finally {
            this.isProcessing = false;
            // Check if more jobs pending
            this.processNext();
        }
    }
}

module.exports = Worker;
