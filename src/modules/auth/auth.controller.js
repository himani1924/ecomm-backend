const config = require("../../config/env");
const authService = require("./auth.service");
const { success, failure } = require("../../shared/apiResponse");
const { setAuthCookie, clearAuthCookie } = require("../../shared/auth/jwt");
const {
  generateState,
  setOAuthStateCookie,
  clearOAuthStateCookie,
  verifyOAuthState,
} = require("../../shared/auth/oauthState");

function redirectOAuthError(res, reason) {
  const params = new URLSearchParams({ auth: "error", reason });
  return res.redirect(`${config.frontendUrl}?${params.toString()}`);
}

function setUserSession(res, user) {
  setAuthCookie(res, {
    userId: user.id,
    email: user.email,
    role: user.role,
  });
}

function googleLogin(req, res) {
  const state = generateState();
  setOAuthStateCookie(res, state);
  res.redirect(authService.getGoogleAuthUrl(state));
}

async function callback(req, res) {
  const { code, state, error } = req.query;

  if (error) {
    clearOAuthStateCookie(res);
    const reason =
      error === "access_denied" ? "access_denied" : "google_auth_error";
    return redirectOAuthError(res, reason);
  }

  if (!code || !state) {
    clearOAuthStateCookie(res);
    return redirectOAuthError(res, "missing_params");
  }

  if (!verifyOAuthState(req, state)) {
    clearOAuthStateCookie(res);
    return redirectOAuthError(res, "state_mismatch");
  }

  clearOAuthStateCookie(res);

  try {
    const user = await authService.handleGoogleCallback(code);

    setUserSession(res, user);

    return res.redirect(`${config.frontendUrl}?auth=success`);
  } catch (err) {
    if (config.nodeEnv !== "production") {
      console.error("OAuth callback error:", err.message);
    }
    return redirectOAuthError(res, "token_exchange_failed");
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

async function signup(req, res, next) {
  try {
    const user = await authService.signup(req.body);
    setUserSession(res, user);
    return success(res, user, 201);
  } catch (err) {
    if (err.status) {
      return failure(res, err.message, err.status);
    }
    return next(err);
  }
}

async function loginWithPassword(req, res, next) {
  try {
    const user = await authService.loginWithPassword(req.body);
    setUserSession(res, user);
    return success(res, user);
  } catch (err) {
    if (err.status) {
      return failure(res, err.message, err.status);
    }
    return next(err);
  }
}

module.exports = {
  googleLogin,
  callback,
  me,
  logout,
  signup,
  loginWithPassword,
};
