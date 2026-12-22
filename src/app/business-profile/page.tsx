'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import LogoutButton from '../components/LogoutButton'
import SecurityNudge from '../components/SecurityNudge'
import { friendlyError } from '../lib/messages'

type VerificationStatus = 'unverified' | 'pending' | 'verified'

const NOT_SAVED_MESSAGE =
  "We couldn't save your profile. If you've turned on two-step verification, log out and back in to confirm your code, then try again."

export default function BusinessProfilePage() {
  const router = useRouter()

  const [checking, setChecking] = useState(true)
  const [userId, setUserId] = useState('')
  const [exists, setExists] = useState(false)
  const [status, setStatus] = useState<VerificationStatus>('unverified')

  const [tagline, setTagline] = useState('')
  const [about, setAbout] = useState('')
  const [city, setCity] = useState('')
  const [years, setYears] = useState('')
  const [languages, setLanguages] = useState('')

  const [saving, setSaving] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function load() {
      const { data: authData } = await supabase.auth.getUser()

      if (!authData.user) {
        router.replace('/login')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authData.user.id)
        .single()

      if (profile?.role !== 'professional') {
        router.replace('/dashboard')
        return
      }

      const { data, error: fetchError } = await supabase
        .from('business_profiles')
        .select(
          'tagline, about, city, years_experience, languages, verification_status'
        )
        .eq('professional_id', authData.user.id)
        .maybeSingle()

      if (!isMounted) return

      setUserId(authData.user.id)

      if (fetchError) {
        setLoadError(
          friendlyError(
            fetchError,
            "We couldn't load your profile just now. Check your connection and give it another try."
          )
        )
      } else if (data) {
        setExists(true)
        setTagline(data.tagline ?? '')
        setAbout(data.about ?? '')
        setCity(data.city ?? '')
        setYears(
          data.years_experience === null || data.years_experience === undefined
            ? ''
            : String(data.years_experience)
        )
        setLanguages(data.languages ?? '')
        setStatus(data.verification_status as VerificationStatus)
      }

      setChecking(false)
    }

    load()

    return () => {
      isMounted = false
    }
  }, [router])

  const readyForReview = about.trim().length >= 20 && city.trim().length > 0

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessage('')

    const yearsNumber = years.trim() ? Number(years) : null

    if (
      yearsNumber !== null &&
      (!Number.isInteger(yearsNumber) || yearsNumber < 0 || yearsNumber > 80)
    ) {
      setError('Enter your years of experience as a whole number, like 5.')
      return
    }

    const fields = {
      tagline: tagline.trim() || null,
      about: about.trim() || null,
      city: city.trim() || null,
      years_experience: yearsNumber,
      languages: languages.trim() || null,
    }

    setSaving(true)

    const result = exists
      ? await supabase
          .from('business_profiles')
          .update(fields)
          .eq('professional_id', userId)
          .select('professional_id')
      : await supabase
          .from('business_profiles')
          .insert({ professional_id: userId, ...fields })
          .select('professional_id')

    setSaving(false)

    if (result.error || !result.data || result.data.length === 0) {
      setError(
        result.error
          ? friendlyError(result.error, NOT_SAVED_MESSAGE)
          : NOT_SAVED_MESSAGE
      )
      return
    }

    setExists(true)
    setMessage('Saved. Customers will see your updated profile.')
  }

  async function handleRequestVerification() {
    setError('')
    setMessage('')
    setRequesting(true)

    const { error: rpcError } = await supabase.rpc('request_verification')

    setRequesting(false)

    if (rpcError) {
      setError(
        rpcError.message === 'complete_profile_first'
          ? 'Save your profile first, with a city and a short description of at least 20 characters. Then ask again.'
          : friendlyError(
              rpcError,
              "We couldn't send your request just now. Please try again in a moment."
            )
      )
      return
    }

    setStatus('pending')
    setMessage("Request sent. We'll review your profile and be in touch.")
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-600">Just a moment...</p>
      </main>
    )
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100'

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-extrabold">
            <span className="text-orange-500">Nami</span>Works.
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-slate-600 hover:text-orange-500"
            >
              Dashboard
            </Link>
            <LogoutButton />
          </div>
        </div>
      </nav>

      <SecurityNudge />

      <section className="px-6 py-12">
        <div className="mx-auto max-w-2xl">
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-slate-500 hover:text-orange-500"
          >
            ← Back to dashboard
          </Link>

          <span className="mt-6 block text-sm font-bold uppercase tracking-widest text-orange-500">
            Build trust
          </span>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Your business profile
          </h1>

          <p className="mt-3 text-slate-500">
            Customers see this on each of your service pages. A friendly,
            complete profile gets more replies.
          </p>

          {loadError ? (
            <div className="mt-6 rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
              <h2 className="text-xl font-bold text-red-600">
                Hmm, that didn&apos;t load
              </h2>
              <p className="mt-2 text-sm text-slate-500">{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 font-bold text-orange-500 hover:text-orange-600"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              {/* Verification */}
              <div className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">Verification</h2>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      status === 'verified'
                        ? 'bg-green-100 text-green-700'
                        : status === 'pending'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {status === 'verified'
                      ? '✓ Verified'
                      : status === 'pending'
                        ? 'Under review'
                        : 'Not verified'}
                  </span>
                </div>

                {status === 'verified' && (
                  <p className="mt-3 text-sm text-slate-500">
                    Customers see a verified badge on your profile. Thank you
                    for helping keep NamiWorks trustworthy.
                  </p>
                )}

                {status === 'pending' && (
                  <p className="mt-3 text-sm text-slate-500">
                    We&apos;re reviewing your profile. We&apos;ll be in touch
                    if we need anything else from you.
                  </p>
                )}

                {status === 'unverified' && (
                  <>
                    <p className="mt-3 text-sm text-slate-500">
                      A verified badge tells customers we&apos;ve checked your
                      business. Complete your profile, then ask for a review.
                    </p>

                    <button
                      type="button"
                      onClick={handleRequestVerification}
                      disabled={requesting || !exists || !readyForReview}
                      className="mt-4 rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-40"
                    >
                      {requesting ? 'Sending...' : 'Ask to be verified'}
                    </button>

                    {(!exists || !readyForReview) && (
                      <p className="mt-2 text-xs text-slate-400">
                        Save a city and a description of at least 20
                        characters first.
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Profile form */}
              <form
                onSubmit={handleSave}
                className="mt-6 space-y-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8"
              >
                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="tagline">
                    Tagline
                  </label>
                  <input
                    id="tagline"
                    maxLength={120}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Fast, tidy plumbing across Windhoek"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="about">
                    About you and your business
                  </label>
                  <textarea
                    id="about"
                    rows={5}
                    maxLength={1000}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    placeholder="Tell customers who you are, what you're proud of and how you like to work."
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    {about.trim().length}/1000
                  </p>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold" htmlFor="city">
                      Town or city
                    </label>
                    <input
                      id="city"
                      maxLength={100}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Windhoek"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold" htmlFor="years">
                      Years of experience
                    </label>
                    <input
                      id="years"
                      type="number"
                      min="0"
                      max="80"
                      step="1"
                      value={years}
                      onChange={(e) => setYears(e.target.value)}
                      placeholder="e.g. 5"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="languages">
                    Languages you speak
                  </label>
                  <input
                    id="languages"
                    maxLength={100}
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    placeholder="e.g. English, Afrikaans, Oshiwambo"
                    className={inputClass}
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </p>
                )}

                {message && (
                  <p
                    role="status"
                    className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                  >
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-orange-500 px-8 py-3 font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save profile'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
