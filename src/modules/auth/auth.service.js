const config = require("../../config/env");
const userRepository = require("./user.repository");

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
    throw new Error("Failed to exchange authorization code");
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

module.exports = {
  getGoogleAuthUrl,
  handleGoogleCallback,
  resolveRole,
};
