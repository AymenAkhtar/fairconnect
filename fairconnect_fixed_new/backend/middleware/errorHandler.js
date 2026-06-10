const errorHandler = (err, req, res, next) => {
  console.error('❌', err.stack);

  let status  = err.statusCode || 500;
  let message = err.message    || 'Internal Server Error';

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    status = 400;
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    message = Object.values(err.errors).map(e => e.message).join(', ');
    status = 400;
  }

  res.status(status).json({ success: false, message });
};

// Async error wrapper
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = errorHandler;
module.exports.asyncHandler = asyncHandler;
