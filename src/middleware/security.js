import helmet from 'helmet';
import cors from 'cors';
import { corsOriginList } from '../config/index.js';

export function securityMiddleware(app) {
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'", 'https://cdnjs.cloudflare.com'],
          'style-src': ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
          'img-src': ["'self'", 'data:', 'https:'],
          'connect-src': ["'self'"],
        },
      },
    }),
  );
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (corsOriginList.includes(origin) || corsOriginList.includes('*')) return cb(null, true);
        return cb(new Error(`CORS origin not allowed: ${origin}`));
      },
    }),
  );
}
