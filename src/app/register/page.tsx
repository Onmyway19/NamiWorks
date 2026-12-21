'use client'

import { Suspense, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { supabase } from '../lib/supabase'
import { getPasswordRequirements, isPasswordValid } from '../lib/password'
import { friendlyError, messages, UserMessageError } from '../lib/messages'
import PasswordInput from '../components/PasswordInput'
import GoogleButton from '../components/GoogleButton'
import { clearPendingRole, setPendingRole } from '../lib/pending-role'

type AccountRole = 'customer' | 'professional'

function RegisterForm() {
  // Get selected account type from URL
  const searchParams = useSearchParams()
  const [role] = useState<AccountRole>(
    searchParams.get('role') === 'professional' ? 'professional' : 'customer'
  )

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('')

  const turnstileRef = useRef<TurnstileInstance | null>(null)
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

  // Password requirements (shared with the reset-password page)
  const requirements = getPasswordRequirements(password)
  const passwordValid = isPasswordValid(password)

  // Sign up with Google, keeping the account type chosen on the last screen
  async function handleGoogleSignUp() {
    setGoogleLoading(true)
    setMessage('')
    setMessageType('')

    // Google takes the person away from our site and back, so remember
    // their choice. The database makes the final decision.
    setPendingRole(role)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // This exact address must be in Supabase > Authentication >
        // URL Configuration > Redirect URLs
        redirectTo: `${window.location.origin}/auth/oauth-callback`,
        // Lets people pick the right Google account on shared devices
        queryParams: { prompt: 'select_account' },
      },
    })

    // On success the browser leaves for Google, so only errors land here
    if (error) {
      clearPendingRole()
      setMessage(
        friendlyError(
          error,
          "We couldn't open Google just now. Please try again, or sign up with your email."
        )
      )
      setMessageType('error')
      setGoogleLoading(false)
    }
  }

  // Register account
  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!passwordValid) {
      setMessage('Almost there! Your password needs to meet every requirement in the list below.')
      setMessageType('error')
      return
    }

    if (!captchaToken) {
      setMessage(messages.securityCheck)
      setMessageType('error')
      return
    }

    setLoading(true)
    setMessage('')
    setMessageType('')

    const cleanEmail = email.trim().toLowerCase()

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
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

      if (!data.user) {
        throw new UserMessageError(
          "We couldn't finish creating your account. Please try again."
        )
      }

      setMessage(
        `Almost there! We've sent a confirmation link to ${cleanEmail}. Open it to activate your account, then come back and log in. Can't find it? Check your spam folder.`
      )
      setMessageType('success')
      setPassword('')
    } catch (error: unknown) {
      setMessage(friendlyError(error))
      setMessageType('error')
    } finally {
      setLoading(false)
      setCaptchaToken(null)
      turnstileRef.current?.reset()
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 placeholder:text-slate-400'
  const labelClass = 'mb-2 block text-sm font-medium text-slate-800'

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg text-slate-900">
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          Create your account
        </h1>

        <p className="mt-2 text-slate-600">
          Join Namibia&apos;s growing skills marketplace.
        </p>

        {/* Selected account type */}
        <div className="mt-5 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 p-3">
          <div>
            <p className="text-xs text-blue-700">You are joining as</p>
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

        {/* Google */}
        <div className="mt-6">
          <GoogleButton
            onClick={handleGoogleSignUp}
            loading={googleLoading}
            disabled={loading}
          />
        </div>

        <div className="mt-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
            or sign up with email
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleRegister} className="mt-6 space-y-5">
          <div>
            <label className={labelClass}>Full name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className={labelClass}>Email address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className={labelClass}>Password</label>
            <PasswordInput
              required
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder="Create a strong password"
            />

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
            <label className={labelClass}>Security verification</label>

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
                Sign-up isn&apos;t available right now. Please try again shortly.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !captchaToken || !siteKey || !passwordValid}
            className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>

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

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="font-semibold text-slate-600">Loading...</p>
        </main>
      }
    >
      <RegisterForm />
    </Suspense>
  )
}