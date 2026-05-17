import { Router } from 'express';
import { getAllSites, getSiteById, createSite, deleteSite } from '../controllers/sitesController';

const router = Router();

router.get('/', getAllSites);
router.get('/:id', getSiteById);
router.post('/', createSite);
router.delete('/:id', deleteSite);

export default router;