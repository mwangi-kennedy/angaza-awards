// server/src/middleware/requireAdmin.js
//
// Must run AFTER your existing auth middleware (the one that sets req.user).
// Blocks any request whose authenticated user is not role === 'admin'.

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      status: 401,
      message: 'Authentication required',
    });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      status: 403,
      message: 'Admin access required',
    });
  }

  next();
};

export default requireAdmin;
