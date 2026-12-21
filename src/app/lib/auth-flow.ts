import { supabase } from './supabase'

export type AccountRole = 'customer' | 'professional'

export type AccountStatus = {
  role: AccountRole
  // false = the person signed up with Google and has not yet picked
  // "customer" or "professional"
  roleChosen: boolean
}

// Reads the account type from the profiles table.
// Returns null when there is no profile or the role is not a known value.
export async function getAccountStatus(
  userId: string
): Promise<AccountStatus | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('role, role_chosen')
    .eq('id', userId)
    .single()

  if (error || !data) return null

  if (data.role !== 'customer' && data.role !== 'professional') return null

  return {
    role: data.role,
    roleChosen: data.role_chosen === true,
  }
}

// Decides where a user goes right after signing in.
export async function getPostLoginPath(role: AccountRole): Promise<string> {
  const { data: factorData, error } = await supabase.auth.mfa.listFactors()

  if (error) throw error

  const hasVerifiedFactor = factorData.totp.some(
    (factor) => factor.status === 'verified'
  )

  // Two-step verification is optional. People who turned it on must
  // verify it for this session; everyone else goes straight in.
  if (hasVerifiedFactor) return '/mfa-verify'

  return role === 'professional' ? '/add-service' : '/services'
}

// The one place that decides where a signed-in person should land next:
//  - no account type chosen yet (Google sign-up)  -> /choose-role
//  - two-step verification turned on              -> /mfa-verify
//  - everyone else                                -> their home page
// Returns null when the profile cannot be loaded.
export async function getNextPath(userId: string): Promise<string | null> {
  const status = await getAccountStatus(userId)

  if (!status) return null

  if (!status.roleChosen) return '/choose-role'

  return getPostLoginPath(status.role)
}