// Remembers which sign-in method was used last on this device, so the
// login page can show a "Last used" badge. This is only a display hint:
// it is stored in the browser, never sent anywhere, and must never be used
// to decide what a person is allowed to do.

export type LoginMethod = 'google' | 'email'

const STORAGE_KEY = 'namiworks_last_login_method'

export function getLastLoginMethod(): LoginMethod | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === 'google' || value === 'email' ? value : null
  } catch {
    // Storage can be blocked (private mode, strict settings)
    return null
  }
}

// Lets React re-read the value if another tab changes it
export function subscribeToLastLoginMethod(
  onChange: () => void
): () => void {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

export function setLastLoginMethod(method: LoginMethod): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, method)
  } catch {
    // Not being able to remember the method is fine
  }
}