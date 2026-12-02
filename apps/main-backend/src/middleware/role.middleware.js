const AppError = require("../utils/AppError");

module.exports = function roleMiddleware(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      throw new AppError("Access Denied. User role not authenticated.", 403);
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError("Access Denied. You do not have permission for this resource.", 403);
    }

    next();
  };
};
