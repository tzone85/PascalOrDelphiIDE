import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config/index.js';
import { checkFpc, compileAndRun } from '../services/compiler.js';
import { compileRateLimit } from '../middleware/rateLimit.js';

const router = Router();

const CompileBody = z.object({
  code: z.string().min(1).max(config.PHOLANI_MAX_CODE_BYTES),
  filename: z.string().default('program.pas'),
  stdin: z.string().max(8192).optional().default(''),
});

router.get('/check-fpc', async (_req, res, next) => {
  try {
    res.json(await checkFpc());
  } catch (err) {
    next(err);
  }
});

router.post('/compile', compileRateLimit, async (req, res, next) => {
  try {
    const parsed = CompileBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request: ' + parsed.error.issues.map((i) => i.message).join('; '),
      });
    }
    const result = await compileAndRun(parsed.data);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;
