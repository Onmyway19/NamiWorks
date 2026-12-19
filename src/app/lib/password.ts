// One password policy shared by registration and password reset.
// NOTE: this only guides the user in the browser. The same rules must also
// be set in Supabase (Authentication > Sign In / Providers > Password) so
// they cannot be bypassed by calling the API directly.

export type PasswordRequirement = {
  valid: boolean
  label: string
}

export function getPasswordRequirements(
  password: string
): PasswordRequirement[] {
  return [
    { valid: password.length >= 8, label: 'At least 8 characters' },
    {
      valid: (password.match(/[A-Z]/g)?.length ?? 0) >= 2,
      label: 'At least 2 uppercase letters',
    },
    { valid: /\d/.test(password), label: 'At least 1 number' },
    {
      valid: /[^A-Za-z0-9]/.test(password),
      label: 'At least 1 special character',
    },
  ]
}

export function isPasswordValid(password: string): boolean {
  return getPasswordRequirements(password).every((item) => item.valid)
}