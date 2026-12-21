'use client'

import {
  useEffect,
  useState,
  useRef,
  useSyncExternalStore,
  type FormEvent,
} from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import { getNextPath } from '../lib/auth-flow'
import { clearPendingRole } from '../lib/pending-role'
import { friendlyError, messages, UserMessageError } from '../lib/messages'
import PasswordInput from '../components/PasswordInput'
import GoogleButton from '../components/GoogleButton'
import {
  getLastLoginMethod,
  setLastLoginMethod,
  subscribeToLastLoginMethod,
} from '../lib/last-used'
import {
  Turnstile,
  type TurnstileInstance,
} from '@marsidev/react-turnstile'

const turnstileSiteKey =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

function LastUsedBadge({ onDark = false }: { onDark?: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
        onDark ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-900'
      }`}
    >
      Last used
    </span>
  )
}

export default function LoginPage() {
  const router = useRouter()

  const turnstileRef = useRef<TurnstileInstance>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [checkingSession, setCheckingSession] = useState(true)

  // Someone who is already logged in does not need the login form:
  // send them straight to their home page.
  useEffect(() => {
    let active = true

    async function redirectIfLoggedIn() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (session?.user) {
          const next = await getNextPath(session.user.id)

          if (next && active) {
            router.replace(next)
            return
          }
        }
      } catch {
        // If anything goes wrong, just show the login form
      }

      if (active) setCheckingSession(false)
    }

    redirectIfLoggedIn()

    return () => {
      active = false
    }
  }, [router])

  // The remembered method lives in the browser. The server snapshot is
  // null, so the server and the first browser render match.
  const lastUsed = useSyncExternalStore(
    subscribeToLastLoginMethod,
    getLastLoginMethod,
    () => null
  )

  const returning = lastUsed !== null

  async function handleGoogleLogin() {
    setGoogleLoading(true)
    setError('')

    // Logging in is not signing up: forget any account type picked earlier
    // on the sign-up page, so a brand-new Google user is asked to choose.
    clearPendingRole()

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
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
    if (oauthError) {
      setError(
        friendlyError(
          oauthError,
          "We couldn't open Google just now. Please try again, or log in with your email."
        )
      )
      setGoogleLoading(false)
    }
  }

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Check CAPTCHA if Turnstile is configured
      if (turnstileSiteKey && !captchaToken) {
        throw new UserMessageError(messages.securityCheck)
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
        throw new UserMessageError(
          "We couldn't find your account just now. Please try again."
        )
      }

      // Work out where this person goes next (home page, two-step
      // verification, or choosing an account type)
      const next = await getNextPath(data.user.id)

      if (!next) {
        throw new UserMessageError(
          "You're signed in, but we couldn't load your profile yet. Please try again in a moment."
        )
      }

      // Only remember email as "last used" once the login worked
      setLastLoginMethod('email')

      router.push(next)
    } catch (err) {
      setError(friendlyError(err))

      setCaptchaToken('')
      turnstileRef.current?.reset()
    } finally {
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="font-semibold text-slate-600">Just a moment...</p>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <h1 className="mt-8 text-3xl font-bold text-slate-900">
          {returning ? 'Welcome back' : 'Log in to NamiWorks'}
        </h1>

        <p className="mt-2 text-slate-600">
          {returning
            ? 'Good to see you again. Log in to pick up where you left off.'
            : 'Find trusted professionals, or grow your business.'}
        </p>

        {/* Google */}
        <div className="mt-8">
          <GoogleButton
            onClick={handleGoogleLogin}
            loading={googleLoading}
            disabled={loading}
            badge={lastUsed === 'google' ? <LastUsedBadge /> : undefined}
          />
        </div>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
            or log in with email
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleLogin} className="space-y-5">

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

            <PasswordInput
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
              googleLoading ||
              (Boolean(turnstileSiteKey) && !captchaToken)
            }
            className="relative flex w-full items-center justify-center rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Logging you in...' : 'Log in'}

            {lastUsed === 'email' && (
              <span className="absolute right-3">
                <LastUsedBadge onDark />
              </span>
            )}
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
          Don&apos;t have an account?{' '}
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