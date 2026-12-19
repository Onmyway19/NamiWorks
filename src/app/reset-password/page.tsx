'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import { isPasswordValid } from '../lib/password'

export default function ResetPasswordPage() {
  const router = useRouter()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [validRecovery, setValidRecovery] = useState(false)

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session) {
        setValidRecovery(true)
        setChecking(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')

    if (!validRecovery) {
      setMessage('Your recovery session is invalid. Request a new reset link.')
      return
    }

    if (!isPasswordValid(password)) {
      setMessage(
        'Your password must have at least 8 characters, 2 uppercase letters, 1 number and 1 special character.'
      )
      return
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setMessage(error.message)
      setLoading(false)
      return
    }

    await supabase.auth.signOut()

    setLoading(false)
    router.replace('/login')
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-slate-600">Checking your recovery link...</p>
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

        {validRecovery ? (
          <>
            <p className="mt-2 text-slate-600">
              Enter your new password below.
            </p>

            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <input
                type="password"
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />

              <input
                type="password"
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
          <p className="mt-3 text-red-600">
            Your recovery link is invalid or expired. Please request a new one.
          </p>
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