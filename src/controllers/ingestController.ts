import { Request, Response } from 'express';
import { ingestQueue } from '../queue/jobQueue';

export const ingestCSV = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No file uploaded' });
      return;
    }

    // Add job to queue and return IMMEDIATELY
    const job = await ingestQueue.add('process-csv', {
      fileBuffer: req.file.buffer,
      filename: req.file.originalname,
      uploadedAt: new Date().toISOString()
    });

    // Respond straight away — don't wait for ETL to finish
    res.status(202).json({
      success: true,
      message: 'File received, processing in background',
      jobId: job.id
    });

  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to queue job', error });
  }
};

// GET /ingest/jobs/:id — check job status
export const getJobStatus = async (req: Request, res: Response) => {
  try {
    const job = await ingestQueue.getJob(req.params.id.toString());

    if (!job) {
      res.status(404).json({ success: false, message: 'Job not found' });
      return;
    }

    const state = await job.getState();
    const result = job.returnvalue;

    res.json({
      success: true,
      job: {
        id: job.id,
        state,         // 'waiting', 'active', 'completed', 'failed'
        result: result || null,
        uploadedAt: job.data.uploadedAt
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching job', error });
  }
};