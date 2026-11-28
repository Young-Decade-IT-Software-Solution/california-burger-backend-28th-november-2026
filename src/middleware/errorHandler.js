function errorHandler(err, req, res, next) {
  console.error('[Error caught by global handler]:', err);
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error occurred.';
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
}

module.exports = errorHandler;
