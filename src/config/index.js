import { z } from 'zod';

const Env = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PHOLANI_TEMP_DIR: z.string().default('./temp'),
  PHOLANI_FPC_BIN: z.string().default('fpc'),
  PHOLANI_CORS_ORIGINS: z.string().default('http://localhost:3000'),
  PHOLANI_MAX_CODE_BYTES: z.coerce.number().int().positive().default(100_000),
  PHOLANI_COMPILE_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  PHOLANI_RUN_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  PHOLANI_RUN_OUTPUT_BYTES: z.coerce.number().int().positive().default(64 * 1024),
  PHOLANI_RATE_COMPILE_PER_MIN: z.coerce.number().int().positive().default(30),
  PHOLANI_RATE_REQUEST_PER_MIN: z.coerce.number().int().positive().default(120),
});

export const config = Env.parse(process.env);

export const corsOriginList = config.PHOLANI_CORS_ORIGINS.split(',')
  .map((s) => s.trim())
  .filter(Boolean);
