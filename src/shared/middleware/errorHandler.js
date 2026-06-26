const config = require("../../config/env");
const { failure } = require("../apiResponse");

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (config.nodeEnv !== "production") {
    console.error(err);
  }

  const message =
    config.nodeEnv === "production"
      ? "Internal server error"
      : err.message || "Internal server error";

  return failure(res, message, err.status || 500);
}

module.exports = errorHandler;
