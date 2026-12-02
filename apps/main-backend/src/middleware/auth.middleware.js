const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

module.exports = function authMiddleware(req, _res, next) {
  const authHeader = req.header("Authorization") || req.header("authorization");

  if (!authHeader) {
    throw new AppError("Access Denied. No token provided.", 401);
  }

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) {
    throw new AppError("Access Denied. Invalid token format.", 401);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      req.tenant?.shopCode &&
      decoded.shopCode &&
      decoded.shopCode !== req.tenant.shopCode
    ) {
      throw new AppError("Token is not valid for this store.", 403);
    }

    req.user = decoded;
    next();
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(err.message || "Invalid or expired token", 401);
  }
};
