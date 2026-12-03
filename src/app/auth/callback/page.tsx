
'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import type { EmailOtpType } from '@supabase/supabase-js'

export default function AuthCallbackPage() {
  const [message, setMessage] = useState('Confirming your email...')
  const [error, setError] = useState(false)
  const processed = useRef(false)

  useEffect(() => {
    async function confirmEmail() {
      if (processed.current) return
      processed.current = true

      try {
        const params = new URLSearchParams(window.location.search)
        const hashParams = new URLSearchParams(
          window.location.hash.substring(1)
        )

        // Display errors returned by Supabase
        const urlError =
          hashParams.get('error_description') ||
          params.get('error_description')

        if (urlError) {
          throw new Error(urlError.replace(/\+/g, ' '))
        }

        // Confirmation using a PKCE authorization code
        const code = params.get('code')

        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code)

          if (exchangeError) throw exchangeError
        } else {
          // Confirmation using a token hash
          const tokenHash = params.get('token_hash')
          const otpType = params.get('type')

          const allowedTypes: EmailOtpType[] = [
            'signup',
            'email',
            'email_change',
          ]

          if (
            !tokenHash ||
            !otpType ||
            !allowedTypes.includes(otpType as EmailOtpType)
          ) {
            throw new Error(
              'Confirmation link is missing or invalid. Please request a new one.'
            )
          }

          const { error: verifyError } =
            await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type: otpType as EmailOtpType,
            })

          if (verifyError) throw verifyError
        }

        setMessage(
          'Your email has been successfully confirmed! You can now log in to NamiWorks.'
        )

        window.history.replaceState(
          {},
          document.title,
          '/auth/callback'
        )
      } catch (err) {
        setError(true)
        setMessage(
          err instanceof Error
            ? err.message
            : 'Email confirmation failed. Please try again.'
        )
      }
    }

    confirmEmail()
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <div className="mt-8">
          <div className="text-5xl">{error ? '⚠️' : '✉️'}</div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            {error ? 'Confirmation failed' : 'Email confirmation'}
          </h1>

          <p className="mt-3 text-slate-600">{message}</p>
        </div>

        <Link
          href="/login"
          className="mt-8 block w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800"
        >
          Go to Login
        </Link>

        <Link
          href="/"
          className="mt-4 block text-sm text-slate-500 hover:text-blue-900"
        >
          Back to Home
        </Link>
      </div>
    </main>
  )
}
