const jwt = require("jsonwebtoken");
const config = require("../../config/env");

const TOKEN_COOKIE = "token";

function signToken(payload) {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: config.nodeEnv === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function setAuthCookie(res, payload) {
  const token = signToken(payload);
  res.cookie(TOKEN_COOKIE, token, getCookieOptions());
}

function clearAuthCookie(res) {
  res.clearCookie(TOKEN_COOKIE, getCookieOptions());
}

module.exports = {
  TOKEN_COOKIE,
  signToken,
  verifyToken,
  setAuthCookie,
  clearAuthCookie,
};
