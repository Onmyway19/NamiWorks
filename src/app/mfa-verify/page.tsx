'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/messages'

export default function MFAVerifyPage() {
  const router = useRouter()

  const [factorId, setFactorId] = useState('')
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Make sure the visitor is logged in and has a verified authenticator
  useEffect(() => {
    async function prepare() {
      try {
        const { data: userData } = await supabase.auth.getUser()

        if (!userData.user) {
          router.replace('/login')
          return
        }

        const { data: aal } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

        // Already verified in this session
        if (aal?.currentLevel === 'aal2') {
          await goToDestination(userData.user.id)
          return
        }

        const { data: factorData, error: factorsError } =
          await supabase.auth.mfa.listFactors()

        if (factorsError) throw factorsError

        const verified = factorData.totp.find(
          (factor) => factor.status === 'verified'
        )

        // Two-step verification is optional and not turned on for this
        // person, so there is nothing to verify: send them on their way
        if (!verified) {
          await goToDestination(userData.user.id)
          return
        }

        setFactorId(verified.id)
      } catch (err) {
        setError(
          friendlyError(
            err,
            "We couldn't get verification ready. Please log in again."
          )
        )
      } finally {
        setChecking(false)
      }
    }

    prepare()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function goToDestination(userId: string) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single()

    router.replace(
      profile?.role === 'professional' ? '/add-service' : '/services'
    )
  }

  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!factorId || !/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code shown in your authenticator app.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data: challenge, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId })

      if (challengeError) throw challengeError

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code,
      })

      if (verifyError) throw verifyError

      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) {
        router.replace('/login')
        return
      }

      await goToDestination(userData.user.id)
    } catch (err) {
      setError(
        friendlyError(
          err,
          "We couldn't verify that code. Please try again."
        )
      )
      setCode('')
    } finally {
      setLoading(false)
    }
  }

  async function handleCancel() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="font-semibold text-slate-600">Preparing verification...</p>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-slate-900 shadow-lg">
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <div className="rounded-full bg-blue-100 p-3">
            <span className="text-2xl">🔐</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold">Verify it&apos;s you</h1>
            <p className="text-sm text-slate-600">
              Two-step verification is on for your account.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="mt-8 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Enter the six-digit code from your authenticator app
            </label>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              required
              autoFocus
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              placeholder="000000"
              className="w-full rounded-lg border border-slate-300 p-3 text-center text-2xl tracking-[0.5em] text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !factorId || code.length !== 6}
            className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify and continue'}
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

        <button
          type="button"
          onClick={handleCancel}
          className="mt-6 block w-full text-center text-sm font-medium text-slate-600 hover:text-blue-900"
        >
          ← Cancel and log out
        </button>
      </div>
    </main>
  )
}