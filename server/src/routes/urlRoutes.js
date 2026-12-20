import { Router } from 'express';
import { createUrl, listUrls, getUrlById, deleteUrl } from '../controllers/urlController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// All URL management endpoints require authentication; public redirection lives in redirectRoutes.
router.use('/urls', requireAuth);

router.post('/urls', createUrl);
router.get('/urls', listUrls);
router.get('/urls/:id', getUrlById);
router.delete('/urls/:id', deleteUrl);

export default router;
