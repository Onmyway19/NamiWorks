'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../lib/supabase'

const DISMISS_KEY = 'namiworks_mfa_nudge_hidden_until'
const HIDE_FOR_DAYS = 14

// A friendly, dismissible suggestion to turn on two-step verification.
// It is optional: it only appears for logged-in people who have not set it
// up, and "Maybe later" hides it for two weeks on this device.
export default function SecurityNudge() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    let active = true

    async function check() {
      try {
        const hiddenUntil = Number(
          window.localStorage.getItem(DISMISS_KEY) ?? 0
        )

        if (hiddenUntil > Date.now()) return
      } catch {
        // Storage can be blocked; just carry on and show the suggestion
      }

      const { data: userData } = await supabase.auth.getUser()

      if (!userData.user) return

      const { data, error } = await supabase.auth.mfa.listFactors()

      if (error || !data) return

      const alreadyOn = data.totp.some(
        (factor) => factor.status === 'verified'
      )

      if (active && !alreadyOn) setShow(true)
    }

    check()

    return () => {
      active = false
    }
  }, [])

  function hideForNow() {
    try {
      window.localStorage.setItem(
        DISMISS_KEY,
        String(Date.now() + HIDE_FOR_DAYS * 24 * 60 * 60 * 1000)
      )
    } catch {
      // Not being able to remember this is fine
    }

    setShow(false)
  }

  if (!show) return null

  return (
    <section
      aria-label="Account security suggestion"
      className="mx-auto max-w-7xl px-6 pt-6"
    >
      <div className="flex flex-col gap-4 rounded-xl border border-blue-200 bg-blue-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="text-2xl" aria-hidden="true">
            🔐
          </span>

          <div>
            <p className="font-semibold text-blue-900">
              Add an extra lock to your account
            </p>

            <p className="mt-1 text-sm text-slate-600">
              Two-step verification takes about a minute and keeps your
              account safe even if your password leaks. It&apos;s optional,
              but we recommend it.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/mfa-setup"
            className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Set it up
          </Link>

          <button
            type="button"
            onClick={hideForNow}
            className="text-sm font-medium text-slate-600 hover:text-blue-900"
          >
            Maybe later
          </button>
        </div>
      </div>
    </section>
  )
}