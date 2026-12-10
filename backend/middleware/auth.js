const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  try {
    let token = null;

    // Check for token in Authorization header or x-auth-token
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.headers['x-auth-token']) {
      token = req.headers['x-auth-token'];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided or invalid format (Bearer token required).',
      });
    }

    const secret = process.env.JWT_SECRET || 'campus_marketplace_default_secret_key';
    const decoded = jwt.verify(token, secret);

    // Attach decoded user data to req.user (supporting both .id and ._id)
    req.user = decoded;
    if (decoded.id && !decoded._id) {
      req.user._id = decoded.id;
    }

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Authentication token has expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.',
      error: error.message,
    });
  }
};

module.exports = auth;
