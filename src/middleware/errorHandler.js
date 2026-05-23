export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || 500;
  const code = err.code || 'INTERNAL';
  if (status >= 500) {
    console.error('[pholani:error]', err);
  }
  res.status(status).json({
    success: false,
    error: err.publicMessage || err.message || 'Unexpected error',
    code,
  });
}
