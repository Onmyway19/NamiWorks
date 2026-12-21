'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import { isPasswordValid } from '../lib/password'
import { friendlyError } from '../lib/messages'
import PasswordInput from '../components/PasswordInput'

export default function ResetPasswordPage() {
  const router = useRouter()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [validRecovery, setValidRecovery] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session) {
        setValidRecovery(true)
        setChecking(false)
      }
    })

    // If no valid recovery arrives, stop waiting and explain what to do
    const timer = window.setTimeout(() => setChecking(false), 4000)

    return () => {
      window.clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [])

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')

    if (!validRecovery) {
      setMessage(
        'This reset link is no longer valid. Request a new one and we will get you back in.'
      )
      return
    }

    if (!isPasswordValid(password)) {
      setMessage(
        'Choose a password with at least 8 characters, 2 uppercase letters, 1 number and 1 special character.'
      )
      return
    }

    if (password !== confirmPassword) {
      setMessage("Those two passwords don't match. Try typing them again.")
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setMessage(
        friendlyError(
          error,
          "We couldn't update your password just now. Please try again."
        )
      )
      setLoading(false)
      return
    }

    await supabase.auth.signOut()

    setLoading(false)
    setDone(true)

    // Give people a moment to read the good news
    window.setTimeout(() => router.replace('/login'), 1800)
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-slate-600">Checking your reset link...</p>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <h1 className="mt-8 text-2xl font-bold text-slate-900">
          Reset your password
        </h1>

        {done ? (
          <p
            role="status"
            className="mt-4 rounded-lg bg-green-50 p-4 text-sm text-green-700"
          >
            Your password is updated. Taking you to login...
          </p>
        ) : validRecovery ? (
          <>
            <p className="mt-2 text-slate-600">
              Choose a new password. Make it a good one.
            </p>

            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <PasswordInput
                autoComplete="new-password"
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />

              <PasswordInput
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Update password'}
              </button>
            </form>
          </>
        ) : (
          <div className="mt-3">
            <p className="text-red-600">
              This reset link has expired or was already used. Request a new one and we&apos;ll get you back in.
            </p>

            <Link
              href="/forgot-password"
              className="mt-4 block rounded-lg bg-blue-900 p-3 text-center font-semibold text-white hover:bg-blue-800"
            >
              Send me a new link
            </Link>
          </div>
        )}

        {message && (
          <p className="mt-4 text-center text-sm text-red-600">
            {message}
          </p>
        )}

        <Link
          href="/login"
          className="mt-6 block text-center text-sm text-slate-500 hover:text-blue-900"
        >
          Back to Login
        </Link>
      </div>
    </main>
  )
}