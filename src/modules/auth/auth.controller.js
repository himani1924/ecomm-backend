const config = require("../../config/env");
const authService = require("./auth.service");
const { success } = require("../../shared/apiResponse");
const { setAuthCookie, clearAuthCookie } = require("../../shared/auth/jwt");
const {
  generateState,
  setOAuthStateCookie,
  clearOAuthStateCookie,
  verifyOAuthState,
} = require("../../shared/auth/oauthState");

function login(req, res) {
  const state = generateState();
  setOAuthStateCookie(res, state);
  res.redirect(authService.getGoogleAuthUrl(state));
}

async function callback(req, res) {
  const { code, state, error } = req.query;

  clearOAuthStateCookie(res);

  if (error || !code || !state) {
    return res.redirect(`${config.frontendUrl}?auth=error`);
  }

  if (!verifyOAuthState(req, state)) {
    return res.redirect(`${config.frontendUrl}?auth=error`);
  }

  try {
    const user = await authService.handleGoogleCallback(code);

    setAuthCookie(res, {
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return res.redirect(`${config.frontendUrl}?auth=success`);
  } catch (err) {
    if (config.nodeEnv !== "production") {
      console.error("OAuth callback error:", err.message);
    }
    return res.redirect(`${config.frontendUrl}?auth=error`);
  }
}

function me(req, res) {
  return success(res, {
    id: req.user.id,
    email: req.user.email,
    role: req.user.role,
  });
}

function logout(req, res) {
  clearAuthCookie(res);
  return success(res, { loggedOut: true });
}

module.exports = { login, callback, me, logout };
