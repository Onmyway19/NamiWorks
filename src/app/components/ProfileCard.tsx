'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/messages'

type ProfileCardProps = {
  userId: string
  email: string
  initialName: string
  roleLabel: string
}

// Name editing and a shortcut to account security. Used on both dashboards.
export default function ProfileCard({
  userId,
  email,
  initialName,
  roleLabel,
}: ProfileCardProps) {
  const [name, setName] = useState(initialName)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')
    setError('')

    const cleaned = name.trim()

    if (!cleaned) {
      setError('Please enter the name you would like us to use.')
      return
    }

    setSaving(true)

    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({ full_name: cleaned })
      .eq('id', userId)
      .select('id')

    setSaving(false)

    if (updateError || !data || data.length === 0) {
      setError(
        updateError
          ? friendlyError(
              updateError,
              "We couldn't save your name just now. Please try again in a moment."
            )
          : "We couldn't save your name just now. Please try again in a moment."
      )
      return
    }

    setName(cleaned)
    setMessage('Saved. Your name is up to date.')
  }

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Your account</h2>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
          {roleLabel}
        </span>
      </div>

      <p className="mt-1 text-sm text-slate-500">{email}</p>

      <form onSubmit={handleSave} className="mt-5">
        <label className="mb-2 block text-sm font-semibold" htmlFor="full-name">
          Your name
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="full-name"
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Maria Shikongo"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="mt-3 text-sm text-green-700">
            {message}
          </p>
        )}
      </form>

      <div className="mt-6 border-t border-slate-100 pt-5">
        <h3 className="text-sm font-bold">Extra protection</h3>
        <p className="mt-1 text-sm text-slate-500">
          Two-step verification asks for a code from your phone when you log
          in. It&apos;s optional, and it keeps your account safe if someone
          learns your password.
        </p>
        <Link
          href="/mfa-setup"
          className="mt-3 inline-block text-sm font-bold text-orange-500 hover:text-orange-600"
        >
          Set up two-step verification
        </Link>
      </div>
    </div>
  )
}
