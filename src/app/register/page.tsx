
'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { supabase } from '../lib/supabase'

type AccountRole = 'customer' | 'professional'

export default function RegisterPage() {
  const [role, setRole] = useState<AccountRole>('customer')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('')

  const turnstileRef = useRef<TurnstileInstance | null>(null)
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

  // Get selected account type from URL
  useEffect(() => {
    const selectedRole = new URLSearchParams(window.location.search).get('role')

    if (selectedRole === 'customer' || selectedRole === 'professional') {
      setRole(selectedRole)
    }
  }, [])

  // Password requirements
  const passwordChecks = {
    length: password.length >= 8,
    uppercase: (password.match(/[A-Z]/g)?.length ?? 0) >= 2,
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  }

  const passwordValid =
    passwordChecks.length &&
    passwordChecks.uppercase &&
    passwordChecks.number &&
    passwordChecks.symbol

  const requirements = [
    { valid: passwordChecks.length, label: 'At least 8 characters' },
    { valid: passwordChecks.uppercase, label: 'At least 2 uppercase letters' },
    { valid: passwordChecks.number, label: 'At least 1 number' },
    { valid: passwordChecks.symbol, label: 'At least 1 special character' },
  ]

  // Register account
  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!passwordValid) {
      setMessage('Please meet all the password requirements.')
      setMessageType('error')
      return
    }

    if (!captchaToken) {
      setMessage('Please complete the CAPTCHA verification first.')
      setMessageType('error')
      return
    }

    setLoading(true)
    setMessage('')
    setMessageType('')

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          captchaToken,
          data: {
            full_name: fullName.trim(),
            role,
          },
        },
      })

      if (error) throw error

      if (data.user) {
        setMessage(
          'Account created! Please check your email and click the confirmation link before logging in.'
        )
        setMessageType('success')
        setPassword('')
      } else {
        throw new Error('Registration could not be completed.')
      }
    } catch (error: unknown) {
      console.error('Registration error:', error)

      setMessage(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )

      setMessageType('error')
    } finally {
      setLoading(false)
      setCaptchaToken(null)
      turnstileRef.current?.reset()
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg text-slate-900">

        {/* Logo */}
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        {/* Heading */}
        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          Create your account
        </h1>

        <p className="mt-2 text-slate-600">
          Join Namibia&apos;s growing skills marketplace.
        </p>

        {/* Selected account type */}
        <div className="mt-5 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 p-3">
          <div>
            <p className="text-xs text-blue-700">
              You are joining as
            </p>

            <p className="font-semibold text-blue-900">
              {role === 'customer' ? 'Customer' : 'Professional'}
            </p>
          </div>

          <Link
            href="/choose-account"
            className="text-sm font-semibold text-blue-800 hover:underline"
          >
            Change
          </Link>
        </div>

        <form onSubmit={handleRegister} className="mt-6 space-y-5">

          {/* Full name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-800">
              Full name
            </label>

            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400"
              placeholder="Enter your full name"
            />
          </div>

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-800">
              Email address
            </label>

            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400"
              placeholder="you@example.com"
            />
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-800">
              Password
            </label>

            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400"
              placeholder="Create a strong password"
            />

            {/* Password checklist */}
            <div className="mt-3 rounded-lg bg-slate-50 p-3">
              <p className="mb-2 text-sm font-semibold text-slate-700">
                Password requirements
              </p>

              <div className="space-y-2">
                {requirements.map((item) => (
                  <div key={item.label} className="flex items-center gap-2">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                        item.valid
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {item.valid ? '✓' : '○'}
                    </span>

                    <span
                      className={`text-sm ${
                        item.valid ? 'text-green-700' : 'text-slate-500'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Cloudflare Turnstile */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-800">
              Security verification
            </label>

            {siteKey ? (
              <Turnstile
                ref={turnstileRef}
                siteKey={siteKey}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken(null)}
                onError={() => setCaptchaToken(null)}
              />
            ) : (
              <p className="text-sm text-red-600">
                CAPTCHA site key is missing. Please check your environment settings.
              </p>
            )}
          </div>

          {/* Create account button */}
          <button
            type="submit"
            disabled={loading || !captchaToken || !siteKey || !passwordValid}
            className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>

          {/* Success and error messages */}
          {message && (
            <p
              role="status"
              className={`rounded-lg p-3 text-sm ${
                messageType === 'error'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-green-50 text-green-700'
              }`}
            >
              {message}
            </p>
          )}
        </form>

        {/* Login link */}
        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-blue-800">
            Log in
          </Link>
        </p>
      </div>
    </main>
  )
}
