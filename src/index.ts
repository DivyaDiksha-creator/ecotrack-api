import express, { Request, Response } from 'express';
import sitesRouter from './routes/sites';
import ingestRouter from './routes/ingest';
import './queue/jobQueue';

const app = express();
const PORT = 3000;

app.use(express.json());

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'EcoTrack API is running 🌿' });
});

// Mount the sites router
app.use('/sites', sitesRouter);
app.use('/ingest', ingestRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});