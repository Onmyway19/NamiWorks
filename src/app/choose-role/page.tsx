'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import { getAccountStatus, getNextPath, type AccountRole } from '../lib/auth-flow'
import { friendlyError } from '../lib/messages'

// Shown once to people who signed up with Google, because Google does not
// tell us whether they are a customer or a professional. The database saves
// the answer a single time (see the choose_my_role function).
export default function ChooseRolePage() {
  const router = useRouter()

  const [checking, setChecking] = useState(true)
  const [saving, setSaving] = useState<AccountRole | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function check() {
      try {
        const { data } = await supabase.auth.getUser()

        if (!data.user) {
          router.replace('/login')
          return
        }

        const status = await getAccountStatus(data.user.id)

        // Already chose before: nothing to do here
        if (status?.roleChosen) {
          const next = await getNextPath(data.user.id)
          router.replace(next ?? '/dashboard')
          return
        }
      } catch {
        // Show the choice if anything unexpected happens
      }

      if (active) setChecking(false)
    }

    check()

    return () => {
      active = false
    }
  }, [router])

  async function choose(role: AccountRole) {
    setSaving(role)
    setError('')

    try {
      const { error: rpcError } = await supabase.rpc('choose_my_role', {
        new_role: role,
      })

      if (rpcError) throw rpcError

      const { data } = await supabase.auth.getUser()

      const next = data.user ? await getNextPath(data.user.id) : null

      router.replace(next ?? '/dashboard')
    } catch (err) {
      setError(
        friendlyError(
          err,
          "We couldn't save your choice just now. Please try again in a moment."
        )
      )
      setSaving(null)
    }
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="font-semibold text-slate-600">Just a moment...</p>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-slate-900 shadow-lg">
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <div className="mt-8 text-center">
          <h1 className="text-3xl font-bold">One last step</h1>

          <p className="mt-3 text-slate-600">
            How will you use NamiWorks? You can&apos;t change this later, so
            pick the one that fits you best.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <button
            type="button"
            onClick={() => choose('customer')}
            disabled={saving !== null}
            className="block w-full rounded-xl border-2 border-slate-200 p-5 text-left transition hover:border-blue-700 hover:bg-blue-50 disabled:opacity-60"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-2xl">
                🔍
              </div>

              <div>
                <h2 className="text-lg font-bold">I am looking for a service</h2>

                <p className="mt-1 text-sm text-slate-600">
                  Discover skilled professionals and find the services you
                  need.
                </p>

                <span className="mt-2 inline-block text-sm font-semibold text-blue-800">
                  {saving === 'customer'
                    ? 'Saving...'
                    : 'Continue as Customer →'}
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => choose('professional')}
            disabled={saving !== null}
            className="block w-full rounded-xl border-2 border-slate-200 p-5 text-left transition hover:border-green-700 hover:bg-green-50 disabled:opacity-60"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 text-2xl">
                💼
              </div>

              <div>
                <h2 className="text-lg font-bold">
                  I want to offer my services
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  Showcase your skills, connect with customers and grow your
                  business.
                </p>

                <span className="mt-2 inline-block text-sm font-semibold text-green-800">
                  {saving === 'professional'
                    ? 'Saving...'
                    : 'Continue as Professional →'}
                </span>
              </div>
            </div>
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </div>
    </main>
  )
}