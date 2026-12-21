'use client'

import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '../lib/supabase'
import { friendlyError, UserMessageError } from '../lib/messages'

export default function MFASetupPage() {
  const [factorId, setFactorId] = useState('')
  const [qrCode, setQrCode] = useState('')
  const [secret, setSecret] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function startEnrollment() {
    setLoading(true)
    setError('')

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      if (!userData.user) {
        throw new UserMessageError(
          "Please log in first, then we'll set up two-step verification together."
        )
      }

      const { data: factorsData, error: factorsError } =
        await supabase.auth.mfa.listFactors()

      if (factorsError) throw factorsError

      const verifiedFactors = factorsData.totp.filter(
        (factor) => factor.status === 'verified'
      )

      if (verifiedFactors.length >= 5) {
        throw new UserMessageError(
          "You've already connected the maximum of five authenticators. Remove one before adding another."
        )
      }

      const { data, error: enrollError } =
        await supabase.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: 'NamiWorks Authenticator',
        })

      if (enrollError) throw enrollError

      setFactorId(data.id)
      setQrCode(data.totp.qr_code)
      setSecret(data.totp.secret)
    } catch (err) {
      setError(
        friendlyError(
          err,
          "We couldn't start the setup just now. Please try again in a moment."
        )
      )
    } finally {
      setLoading(false)
    }
  }

  async function verifyCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!factorId || !/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code shown in your authenticator app.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data: challengeData, error: challengeError } =
        await supabase.auth.mfa.challenge({
          factorId,
        })

      if (challengeError) throw challengeError

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code,
      })

      if (verifyError) throw verifyError

      setSuccess(true)
      setCode('')
    } catch (err) {
      setError(
        friendlyError(
          err,
          "We couldn't verify that code. Please try again."
        )
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg text-slate-900">

        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <div className="rounded-full bg-blue-100 p-3">
            <span className="text-2xl">🔐</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              Two-step verification
            </h1>
            <p className="text-sm text-slate-600">
              Optional, but the best way to protect your account.
            </p>
          </div>
        </div>

        {success ? (
          <div className="mt-8 rounded-xl border border-green-200 bg-green-50 p-5">
            <h2 className="text-lg font-bold text-green-800">
              Two-step verification is on
            </h2>

            <p className="mt-2 text-sm text-green-700">
              Nice work. Your authenticator app is connected, and your NamiWorks account now has an extra layer of protection.
            </p>

            <Link
              href="/"
              className="mt-5 inline-block rounded-lg bg-blue-900 px-5 py-3 font-semibold text-white hover:bg-blue-800"
            >
              Continue to NamiWorks
            </Link>
          </div>
        ) : !qrCode ? (
          <div className="mt-8">
            <h2 className="text-lg font-semibold">
              Set up your authenticator
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              Connect an authenticator app such as Google Authenticator or Microsoft Authenticator. Once it&apos;s on, you&apos;ll enter a six-digit code from the app each time you log in. Keep that phone safe, because you&apos;ll need it to get in.
            </p>

            <button
              type="button"
              onClick={startEnrollment}
              disabled={loading}
              className="mt-6 w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {loading ? 'Preparing setup...' : 'Enable two-step verification'}
            </button>
          </div>
        ) : (
          <div className="mt-8">
            <h2 className="text-lg font-semibold">
              Step 1: Scan this QR code
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Open your authenticator app and scan the QR code below.
            </p>

            <div className="mt-5 flex justify-center rounded-xl border border-slate-200 bg-white p-4">
              <img
                src={qrCode}
                alt="NamiWorks authenticator setup QR code"
                className="h-56 w-56"
              />
            </div>

            <div className="mt-5 rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-700">
                Unable to scan the QR code?
              </p>

              <p className="mt-2 break-all font-mono text-sm text-slate-600">
                {secret}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Enter this setup key manually in your authenticator app. Keep it private.
              </p>
            </div>

            <form onSubmit={verifyCode} className="mt-7 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Step 2: Enter your six-digit code
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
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
                disabled={loading || code.length !== 6}
                className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify and enable'}
              </button>
            </form>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {!success && (
          <Link
            href="/"
            className="mt-6 block text-center text-sm font-medium text-slate-600 hover:text-blue-900"
          >
            Maybe later
          </Link>
        )}
      </div>
    </main>
  )
}