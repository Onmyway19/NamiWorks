'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import { getAccountStatus, getNextPath } from '../../lib/auth-flow'
import { setLastLoginMethod } from '../../lib/last-used'
import { takePendingRole } from '../../lib/pending-role'
import { friendlyError, UserMessageError } from '../../lib/messages'

// Google sends people back to this page after they approve the sign-in.
export default function OAuthCallbackPage() {
  const router = useRouter()
  const processed = useRef(false)

  const [message, setMessage] = useState('Signing you in with Google...')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    async function finishSignIn() {
      if (processed.current) return
      processed.current = true

      try {
        const params = new URLSearchParams(window.location.search)
        const hashParams = new URLSearchParams(
          window.location.hash.substring(1)
        )

        // Show errors returned by Google or Supabase
        const urlError =
          params.get('error_description') ||
          hashParams.get('error_description')

        if (urlError) {
          throw new UserMessageError(
            "Google sign-in didn't go through. Please try again, or log in with your email."
          )
        }

        // PKCE flow: exchange the one-time code for a session
        const code = params.get('code')

        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code)

          if (exchangeError) throw exchangeError
        }

        // (With the implicit flow, supabase-js reads the session from the
        // URL by itself, so getSession below covers both cases.)
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.user) {
          throw new UserMessageError(
            "Google sign-in didn't complete. Please try again, or log in with your email."
          )
        }

        // Read (and forget) the account type picked on the sign-up page.
        // Always do this, so an old choice can never be used later.
        const pendingRole = takePendingRole()

        const status = await getAccountStatus(session.user.id)

        if (!status) {
          await supabase.auth.signOut()
          throw new UserMessageError(
            "We couldn't load your NamiWorks profile just now. Please try again in a moment."
          )
        }

        // A brand-new Google user who picked an account type on the
        // sign-up page: ask the database to save it (it only accepts this
        // once, and only for customer or professional).
        if (!status.roleChosen && pendingRole) {
          const { error: roleError } = await supabase.rpc('choose_my_role', {
            new_role: pendingRole,
          })

          if (roleError) throw roleError
        }

        // Only remember Google as "last used" once the sign-in worked
        setLastLoginMethod('google')

        // Remove the code from the address bar
        window.history.replaceState({}, document.title, '/auth/oauth-callback')

        // Sends people who still need to choose an account type to
        // /choose-role, and everyone else to their home page
        const next = await getNextPath(session.user.id)

        router.replace(next ?? '/dashboard')
      } catch (err) {
        setFailed(true)
        setMessage(
          friendlyError(
            err,
            "Google sign-in didn't complete. Please try again, or log in with your email."
          )
        )
      }
    }

    finishSignIn()
  }, [router])

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <div className="mt-8">
          <h1 className="text-2xl font-bold text-slate-900">
            {failed ? "We couldn't sign you in" : 'Just a moment'}
          </h1>

          <p
            role={failed ? 'alert' : 'status'}
            className="mt-3 text-slate-600"
          >
            {message}
          </p>
        </div>

        {failed && (
          <div className="mt-8 space-y-3">
            <Link
              href="/login"
              className="block w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800"
            >
              Back to login
            </Link>

            <Link
              href="/choose-account"
              className="block w-full rounded-lg border border-slate-300 p-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Create an account
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}