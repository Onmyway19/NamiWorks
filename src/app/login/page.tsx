
'use client'

import { useState, useRef, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import {
  Turnstile,
  type TurnstileInstance,
} from '@marsidev/react-turnstile'

const turnstileSiteKey =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

export default function LoginPage() {
  const router = useRouter()

  const turnstileRef = useRef<TurnstileInstance>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Check CAPTCHA if Turnstile is configured
      if (turnstileSiteKey && !captchaToken) {
        throw new Error('Please complete the security verification.')
      }

      // Sign in with Supabase
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          ...(turnstileSiteKey
            ? { options: { captchaToken } }
            : {}),
        })

      if (loginError) throw loginError

      if (!data.user) {
        throw new Error('Could not retrieve your account.')
      }

      // Retrieve the user's registered role
      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single()

      if (profileError) {
        throw new Error('Could not retrieve your account profile.')
      }

      if (
        profile.role !== 'customer' &&
        profile.role !== 'professional'
      ) {
        throw new Error('Your account has an invalid account role.')
      }

      // Check registered MFA factors
      const { data: factorData, error: factorsError } =
        await supabase.auth.mfa.listFactors()

      if (factorsError) throw factorsError

      const verifiedFactors =
        factorData.totp.filter(
          (factor) => factor.status === 'verified'
        )

      // Users with existing MFA must verify their login
      if (verifiedFactors.length > 0) {
        router.push('/mfa-verify')
        return
      }

      // Professionals must configure MFA before continuing
      if (profile.role === 'professional') {
        router.push('/mfa-setup')
        return
      }

      // Customer destination
      router.push('/services')

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )

      setCaptchaToken('')
      turnstileRef.current?.reset()

    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <h1 className="mt-8 text-3xl font-bold text-slate-900">
          Welcome back
        </h1>

        <p className="mt-2 text-slate-600">
          Log in to your NamiWorks account.
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Email address
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-blue-900"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Password
            </label>

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-blue-900"
            />
          </div>

          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-blue-900 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          {turnstileSiteKey && (
            <div className="flex justify-center">
              <Turnstile
                ref={turnstileRef}
                siteKey={turnstileSiteKey}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken('')}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={
              loading ||
              (Boolean(turnstileSiteKey) && !captchaToken)
            }
            className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Log in'}
          </button>

        </form>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <p className="mt-7 text-center text-sm text-slate-600">
          Dont have an account?{' '}
          <Link
            href="/choose-account"
            className="font-semibold text-blue-900 hover:underline"
          >
            Create an account
          </Link>
        </p>

        <Link
          href="/"
          className="mt-5 block text-center text-sm text-slate-500 hover:text-blue-900"
        >
          ← Back to Home
        </Link>

      </div>
    </main>
  )
}
