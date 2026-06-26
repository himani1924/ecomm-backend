const config = require("../../config/env");
const userRepository = require("./user.repository");
const { hashPassword, verifyPassword } = require("../../shared/auth/password");

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";

function resolveRole(email) {
  const normalizedEmail = email.toLowerCase();
  return config.adminEmails.includes(normalizedEmail) ? "ADMIN" : "USER";
}

function getGoogleAuthUrl(state) {
  const params = new URLSearchParams({
    client_id: config.googleClientId,
    redirect_uri: config.oauthCallbackUrl,
    response_type: "code",
    scope: "email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

async function exchangeCodeForTokens(code) {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.googleClientId,
      client_secret: config.googleClientSecret,
      redirect_uri: config.oauthCallbackUrl,
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      err.error_description || "Failed to exchange authorization code"
    );
  }

  return response.json();
}

async function fetchGoogleUserInfo(accessToken) {
  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch user info");
  }

  return response.json();
}

async function handleGoogleCallback(code) {
  const tokens = await exchangeCodeForTokens(code);
  const profile = await fetchGoogleUserInfo(tokens.access_token);

  if (!profile.email || !profile.id) {
    throw new Error("Google account missing required profile fields");
  }

  const role = resolveRole(profile.email);

  return userRepository.upsertByProvider({
    provider: "google",
    providerId: profile.id,
    email: profile.email,
    role,
  });
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCredentials(email, password) {
  const errors = [];

  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    errors.push("Valid email is required");
  }

  if (!password || typeof password !== "string" || password.length < 8) {
    errors.push("Password must be at least 8 characters");
  }

  return errors;
}

function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

async function signup({ email, password }) {
  const errors = validateCredentials(email, password);
  if (errors.length > 0) {
    const error = new Error(errors.join("; "));
    error.status = 400;
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await userRepository.findByEmail(normalizedEmail);

  if (existing) {
    const error = new Error("Email already registered");
    error.status = 409;
    throw error;
  }

  const passwordHash = hashPassword(password);
  const role = resolveRole(normalizedEmail);

  const user = await userRepository.createLocalUser({
    email: normalizedEmail,
    passwordHash,
    role,
  });

  return toPublicUser(user);
}

async function loginWithPassword({ email, password }) {
  const errors = validateCredentials(email, password);
  if (errors.length > 0) {
    const error = new Error(errors.join("; "));
    error.status = 400;
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findLocalByEmail(normalizedEmail);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  return toPublicUser(user);
}

module.exports = {
  getGoogleAuthUrl,
  handleGoogleCallback,
  resolveRole,
  signup,
  loginWithPassword,
  toPublicUser,
};
