// The last email used to sign in, kept in plain localStorage to prefill the sign-in form.
// Passwords are never stored: the Supabase session (with its refresh token) keeps you signed in.

const LAST_EMAIL_KEY = "portfolio_studio_last_email";

export function getLastEmail(): string {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

export function saveLastEmail(email: string) {
  try {
    localStorage.setItem(LAST_EMAIL_KEY, email.trim());
  } catch {
    // storage unavailable: prefill is only a convenience
  }
}
