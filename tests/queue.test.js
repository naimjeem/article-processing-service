const JobQueue = require('../src/lib/queue');

describe('JobQueue', () => {
    let queue;

    beforeEach(() => {
        queue = new JobQueue(3);
    });

    test('enqueues and dequeues jobs', () => {
        const jobId = queue.enqueue('task1');
        expect(jobId).toBeDefined();

        const job = queue.dequeue();
        expect(job.id).toBe(jobId);
        expect(job.data).toBe('task1');
        expect(job.status).toBe('processing');
    });

    test('returns null when empty', () => {
        expect(queue.dequeue()).toBeNull();
    });

    test('completes job', () => {
        const jobId = queue.enqueue('task1');
        queue.dequeue();

        const job = queue.complete(jobId, 'result');
        expect(job.status).toBe('completed');
        expect(job.result).toBe('result');
    });

    test('retries failed job', () => {
        const jobId = queue.enqueue('failTask');
        queue.dequeue();

        // Fail 1st time
        queue.fail(jobId, new Error('oops'));

        // Should be back in queue
        const job = queue.dequeue();
        expect(job.id).toBe(jobId);
        expect(job.retries).toBe(1);
    });

    test('fails permanently after max retries', () => {
        const jobId = queue.enqueue('hardFail');

        for (let i = 0; i < 3; i++) {
            queue.dequeue();
            queue.fail(jobId, new Error('error'));
        }

        // Now at 3 retries. Next processing should fail permanently if we follow logic, 
        // OR the `fail` method marks it failed if retries used up.
        // Let's check `fail` implementation logic:
        // if (job.retries < maxRetries) -> retry.
        // So 0, 1, 2 ok. 3rd fail -> Permanent.

        const job = queue.dequeue();
        const finalJob = queue.fail(jobId, new Error('final'));

        expect(finalJob.status).toBe('failed');
    });
});
