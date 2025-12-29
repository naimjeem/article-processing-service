# Article Processing Service

A robust Node.js-based service for asynchronously processing and analyzing text articles. This service provides a RESTful API to submit articles for analysis (word count, unique words, paragraph count, etc.) and retrieve results, featuring a background worker system, job queue, and configurable caching strategies.

## Features

- **Asynchronous Processing**: Offloads heavy text analysis to a background worker to ensure API responsiveness.
- **Job Queue**: Manages job submission, status tracking (pending, processing, completed, failed), and retries.
- **Text Analysis**: Calculates:
    - Word Count
    - Distinct Word Count
    - Paragraph Count
    - Longest Word
- **Configurable Caching**: Supports multiple caching strategies (InMemory and FileBased) via the Strategy pattern.
- **Retry Mechanism**: Automatically retries failed jobs up to a configured limit.

## Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/naimjeem/article-processing-service.git
   cd article-processing-service
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

## Usage

### Starting the Server

Start the server using:
```bash
npm start
```
The server will start on port `3000` (default).

### Configuration

You can configure the service using environment variables:

- `PORT`: Content API port (default: `3000`)
- `CACHE_TYPE`: Cache strategy to use. Options: `memory` (default) or `file`.

Example running with file-based cache:
```bash
CACHE_TYPE=file npm start
```

### API Endpoints

#### 1. Submit Articles for Processing

**POST** `/articles`

Enqueues a list of articles for processing.

**Request Body:**
```json
{
  "articles": [
    "The quick brown fox jumps over the lazy dog.",
    {
      "id": "custom-id-1",
      "content": "Another article content here."
    }
  ]
}
```
*Note: `articles` can be an array of strings or objects with `id` and `content` properties.*

**Response (202 Accepted):**
```json
{
  "jobId": "job_1703778234567_1",
  "status": "queued"
}
```

#### 2. Get Job Status / Results

**GET** `/articles/:jobId`

Retrieves the status or results of a submitted job.

**Response (Processing/Queued):**
```json
{
  "jobId": "job_1703778234567_1",
  "status": "processing",
  "error": null
}
```

**Response (Completed):**
```json
{
  "jobId": "job_1703778234567_1",
  "status": "completed",
  "results": [
    {
      "id": null,
      "wordCount": 9,
      "distinctWordCount": 8,
      "paragraphCount": 1,
      "longestWord": "jumps"
    },
    {
      "id": "custom-id-1",
      "wordCount": 4,
      "distinctWordCount": 4,
      "paragraphCount": 1,
      "longestWord": "content"
    }
  ]
}
```

## Project Structure

- `src/app.js`: Main Express application and API route definitions.
- `src/lib/`: Core logic modules.
    - `worker.js`: Background worker that pulls jobs from queue and runs analysis.
    - `queue.js`: In-memory job queue implementation with pub/sub for worker notification.
    - `cache.js`: Caching strategies (InMemory, FileBased).
    - `analyzer.js`: Pure functions for text statistics logic.
- `tests/`: Jest test suites.

## Testing

Run the test suite using:
```bash
npm test
```
This runs unit tests for the Queue, Cache, and Analyzer modules.
