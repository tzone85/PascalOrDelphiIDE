import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config/index.js';
import { listFiles, loadFile, saveFile } from '../services/fileStore.js';

const router = Router();

const SaveBody = z.object({
  code: z.string().min(1).max(config.PHOLANI_MAX_CODE_BYTES),
  filename: z.string(),
});

const FilenameParam = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}\.pas$/);

router.post('/save', async (req, res, next) => {
  try {
    const parsed = SaveBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: parsed.error.issues[0]?.message });
    }
    const result = await saveFile(parsed.data);
    return res.json({ success: true, message: 'File saved successfully', ...result });
  } catch (err) {
    return next(err);
  }
});

router.get('/load/:filename', async (req, res, next) => {
  try {
    const parsed = FilenameParam.safeParse(req.params.filename);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: 'Invalid filename' });
    }
    const result = await loadFile(parsed.data);
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

router.get('/files', async (_req, res, next) => {
  try {
    const files = await listFiles();
    res.json({ success: true, files });
  } catch (err) {
    next(err);
  }
});

export default router;
