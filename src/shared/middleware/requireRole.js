const { failure } = require("../apiResponse");

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    return failure(res, "Forbidden", 403);
  }
  return next();
}

function requireUser(req, res, next) {
  if (!req.user) {
    return failure(res, "Forbidden", 403);
  }
  return next();
}

module.exports = { requireAdmin, requireUser };
