// One place for the wording users see when something goes wrong.
//
// Rules for every message:
//  - say what happened in plain words, never blame the person
//  - say what to do next
//  - never show raw database or server text (it confuses people and can
//    reveal how the system works). Raw errors go to the console instead.

// Throw this from our own code when the message is already written for
// people. friendlyError() passes its text through unchanged.
export class UserMessageError extends Error {}

export const messages = {
  securityCheck: 'Please complete the quick security check first.',
  somethingWrong:
    'Something went wrong on our side. Please try again in a moment.',
  offline:
    "We couldn't reach NamiWorks. Check your internet connection and try again.",
} as const

// Supabase Auth error codes and common database error codes
const messagesByCode: Record<string, string> = {
  invalid_credentials:
    "That email and password don't match. Double-check them and try again.",
  email_not_confirmed:
    "Your email isn't confirmed yet. Open the confirmation link we sent you (check spam too), then log in.",
  over_request_rate_limit:
    "You've tried a few times in a row. Please wait a minute and try again.",
  over_email_send_rate_limit:
    "We've already sent a few emails. Please wait a few minutes before asking for another.",
  weak_password:
    'That password is too easy to guess. Try a longer one that mixes letters, numbers and symbols.',
  same_password: 'Your new password has to be different from your old one.',
  user_already_exists:
    'There is already an account with that email. Try logging in instead.',
  email_exists:
    'There is already an account with that email. Try logging in instead.',
  captcha_failed:
    "We couldn't confirm you're human. Please refresh the security check and try again.",
  mfa_verification_failed:
    "That code didn't work. Wait for a fresh code in your authenticator app and try again.",
  mfa_challenge_expired: 'That code took too long. Please try again.',
  otp_expired: 'That link has expired. Please request a new one.',
  session_expired: 'Your session has ended. Please log in again.',
  session_not_found: 'Your session has ended. Please log in again.',
  signup_disabled: 'New sign-ups are paused for the moment. Please check back soon.',
  provider_disabled:
    "Google sign-in isn't available right now. You can still log in with your email.",
  // Database (Postgres) codes
  '42501':
    "You don't have permission to do that. If this seems wrong, log out, log back in and try again.",
  '23505': 'That already exists. Please check your details and try again.',
  '23514':
    "One of the details isn't in an allowed format. Please check it and try again.",
}

type ErrorLike = {
  code?: unknown
  message?: unknown
  status?: unknown
}

// Turns any error into a message that is safe and kind to show.
export function friendlyError(
  error: unknown,
  fallback: string = messages.somethingWrong
): string {
  if (error instanceof UserMessageError) {
    return error.message
  }

  // Keep the real error for us (visible in the browser console)
  console.error(error)

  if (typeof error !== 'object' || error === null) {
    return fallback
  }

  const { code, message, status } = error as ErrorLike

  if (typeof code === 'string' && messagesByCode[code]) {
    return messagesByCode[code]
  }

  if (status === 429) {
    return messagesByCode.over_request_rate_limit
  }

  if (
    typeof message === 'string' &&
    /failed to fetch|network|load failed/i.test(message)
  ) {
    return messages.offline
  }

  return fallback
}