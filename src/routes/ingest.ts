import { Router } from 'express';
import multer from 'multer';
import { ingestCSV, getJobStatus } from '../controllers/ingestController';

const upload = multer({ storage: multer.memoryStorage() });

const router = Router();

router.post('/csv', upload.single('file'), ingestCSV);
router.get('/jobs/:id', getJobStatus);

export default router;