import type { AccountRole } from './auth-flow'

// When someone taps "Continue with Google" on the sign-up page, we remember
// which account type they picked on the previous screen, because Google
// takes them away from our site and back again.
//
// This is only a REQUEST. The database decides: it accepts just the two
// allowed account types, only once per account, and only for a signed-in
// person.

const STORAGE_KEY = 'namiworks_pending_role'
const MAX_AGE_MS = 30 * 60 * 1000 // 30 minutes

export function setPendingRole(role: AccountRole): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ role, at: Date.now() })
    )
  } catch {
    // If storage is blocked, the person simply picks their type afterwards
  }
}

export function clearPendingRole(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to do
  }
}

// Returns the remembered choice and forgets it, so it is only used once.
// Ignores anything old or unexpected.
export function takePendingRole(): AccountRole | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)

    window.localStorage.removeItem(STORAGE_KEY)

    if (!raw) return null

    const saved = JSON.parse(raw) as { role?: unknown; at?: unknown }

    const fresh =
      typeof saved.at === 'number' && Date.now() - saved.at < MAX_AGE_MS

    if (
      fresh &&
      (saved.role === 'customer' || saved.role === 'professional')
    ) {
      return saved.role
    }

    return null
  } catch {
    return null
  }
}