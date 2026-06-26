const crypto = require("crypto");
const config = require("../../config/env");

const STATE_COOKIE = "oauth_state";
const STATE_MAX_AGE_MS = 10 * 60 * 1000;

function generateState() {
  return crypto.randomBytes(32).toString("hex");
}

function getStateCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: config.nodeEnv === "production",
    maxAge: STATE_MAX_AGE_MS,
  };
}

function setOAuthStateCookie(res, state) {
  res.cookie(STATE_COOKIE, state, getStateCookieOptions());
}

function clearOAuthStateCookie(res) {
  res.clearCookie(STATE_COOKIE, getStateCookieOptions());
}

function verifyOAuthState(req, state) {
  const cookieState = req.cookies[STATE_COOKIE];
  return cookieState && cookieState === state;
}

module.exports = {
  STATE_COOKIE,
  generateState,
  setOAuthStateCookie,
  clearOAuthStateCookie,
  verifyOAuthState,
};
