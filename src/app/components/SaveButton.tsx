'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/messages'

type SaveButtonProps = {
  serviceId: string
  userId: string // empty when logged out
}

// A "Save for later" button. Logged-out visitors are invited to log in.
export default function SaveButton({ serviceId, userId }: SaveButtonProps) {
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    let isMounted = true

    async function check() {
      if (!userId) return

      const { data } = await supabase
        .from('saved_services')
        .select('service_id')
        .eq('service_id', serviceId)
        .maybeSingle()

      if (isMounted) setSaved(Boolean(data))
    }

    check()

    return () => {
      isMounted = false
    }
  }, [serviceId, userId])

  async function toggle() {
    setBusy(true)
    setNote('')

    const { error } = saved
      ? await supabase
          .from('saved_services')
          .delete()
          .eq('service_id', serviceId)
          .eq('user_id', userId)
      : await supabase
          .from('saved_services')
          .insert({ service_id: serviceId, user_id: userId })

    setBusy(false)

    // 23505 means it was already saved, which is fine
    if (error && error.code !== '23505') {
      setNote(
        friendlyError(
          error,
          "We couldn't save that just now. Please try again in a moment."
        )
      )
      return
    }

    setSaved(!saved)
  }

  if (!userId) {
    return (
      <Link
        href="/login"
        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-100"
      >
        ♡ Log in to save
      </Link>
    )
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={saved}
        className={`rounded-full border px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
          saved
            ? 'border-orange-200 bg-orange-50 text-orange-600'
            : 'border-slate-200 hover:bg-slate-100'
        }`}
      >
        {saved ? '♥ Saved' : '♡ Save for later'}
      </button>

      {note && <p className="text-xs text-red-600">{note}</p>}
    </div>
  )
}
