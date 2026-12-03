
'use client'

import { useState, useRef, type FormEvent } from 'react'
import Link from 'next/link'
import { supabase } from '../lib/supabase'
import {
  Turnstile,
  type TurnstileInstance,
} from '@marsidev/react-turnstile'

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

export default function ForgotPasswordPage() {
  const turnstileRef = useRef<TurnstileInstance>(null)

  const [email, setEmail] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    try {
      if (siteKey && !captchaToken) {
        throw new Error('Please complete the security verification.')
      }

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/reset-password`,
            ...(siteKey ? { captchaToken } : {}),
          }
        )

      if (resetError) throw resetError

      setMessage(
        'If an account exists with that email, a password reset link will be sent.'
      )

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send reset email. Please try again.'
      )
    } finally {
      setLoading(false)
      setCaptchaToken('')
      turnstileRef.current?.reset()
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <h1 className="mt-8 text-3xl font-bold text-slate-900">
          Forgot password?
        </h1>

        <p className="mt-2 text-slate-600">
          Enter your email address and well send you a password reset link.
        </p>

        <form onSubmit={handleReset} className="mt-8 space-y-5">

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
              className="w-full rounded-lg border border-slate-300 p-3 text-slate-900 outline-none focus:border-blue-900"
            />
          </div>

          {siteKey && (
            <div className="flex justify-center">
              <Turnstile
                ref={turnstileRef}
                siteKey={siteKey}
                onSuccess={setCaptchaToken}
                onExpire={() => setCaptchaToken('')}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (Boolean(siteKey) && !captchaToken)}
            className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send reset link'}
          </button>

        </form>

        {message && (
          <p className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <Link
          href="/login"
          className="mt-7 block text-center text-sm font-semibold text-blue-900 hover:underline"
        >
          ← Back to Login
        </Link>

      </div>
    </main>
  )
}
