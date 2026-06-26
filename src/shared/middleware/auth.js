const { verifyToken } = require("../auth/jwt");
const { failure } = require("../apiResponse");

function authenticate(req, res, next) {
  const token = req.cookies.token;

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
