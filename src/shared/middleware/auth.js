const { verifyToken } = require("../auth/jwt");
const { failure } = require("../apiResponse");

function extractToken(req) {
  if (req.cookies.token) {
    return req.cookies.token;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return null;
}

function authenticate(req, res, next) {
  const token = extractToken(req);

  if (!token) {
    return failure(res, "Unauthorized", 401);
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      id: payload.userId,
      email: payload.email,
      role: payload.role,
    };
    return next();
  } catch (err) {
    return failure(res, "Unauthorized", 401);
  }
}

module.exports = authenticate;
