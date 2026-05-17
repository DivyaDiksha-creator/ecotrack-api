import { Queue, Worker, Job } from 'bullmq';
import { processObservationsCSV } from '../services/etlService';

const connection = { host: 'localhost', port: 6379 };

// The queue — jobs get added here
export const ingestQueue = new Queue('ingest', { connection });

// The worker — processes jobs from the queue in the background
const worker = new Worker('ingest', async (job: Job) => {
  console.log(`Processing job ${job.id}...`);

  const fileBuffer = Buffer.from(job.data.fileBuffer);
  const result = await processObservationsCSV(fileBuffer);

  console.log(`Job ${job.id} complete:`, result);
  return result;
}, { connection });

worker.on('completed', (job) => {
  console.log(`✅ Job ${job.id} completed successfully`);
});

worker.on('failed', (job, error) => {
  console.log(`❌ Job ${job?.id} failed:`, error.message);
});