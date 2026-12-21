'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import LogoutButton from '../components/LogoutButton'
import SecurityNudge from '../components/SecurityNudge'
import { friendlyError } from '../lib/messages'

const categories = [
  'Plumbing',
  'Cleaning',
  'Electrical',
  'Painting',
  'Construction',
  'Carpentry',
  'Roofing',
  'Computer Repair',
  'IT Support',
  'Web Design',
  'Photography',
  'Mechanics',
  'Car Wash',
  'Hair Styling',
  'Makeup',
  'Tutoring',
  'Catering',
  'Event Planning',
  'Gardening',
  'Moving',
  'Other',
]

export default function AddServicePage() {
  const router = useRouter()

  const [checking, setChecking] = useState(true)
  const [userId, setUserId] = useState('')
  const [isProfessional, setIsProfessional] = useState(false)

  const [businessName, setBusinessName] = useState('')
  const [category, setCategory] = useState('Plumbing')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [phone, setPhone] = useState('')
  const [price, setPrice] = useState('')

  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Check whether the visitor is a logged-in professional
  useEffect(() => {
    async function checkUser() {
      const { data: authData } = await supabase.auth.getUser()

      if (!authData.user) {
        setChecking(false)
        return
      }

      setUserId(authData.user.id)

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authData.user.id)
        .single()

      if (!profileError && profile?.role === 'professional') {
        // Two-step verification is optional. Only people who turned it on
        // need to verify it before publishing (the database enforces the
        // same rule; this just sends them to the right page).
        const { data: aal } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

        if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
          router.replace('/mfa-verify')
          return
        }

        setIsProfessional(true)
      }

      setChecking(false)
    }

    checkUser()
  }, [router])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setError('')
    setMessage('')

    if (!userId || !isProfessional) {
      setError('Please log in with a professional account to publish a service.')
      return
    }

    if (price.trim() && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
      setError('Enter a starting price as a number (for example 250), or leave it blank.')
      return
    }

    setSaving(true)

    const { error: insertError } = await supabase
      .from('services')
      .insert({
        professional_id: userId,
        business_name: businessName.trim(),
        service_category: category,
        description: description.trim(),
        location: location.trim(),
        phone: phone.trim() || null,
        price_from: price.trim() ? Number(price) : null,
      })

    if (insertError) {
      setError(
        friendlyError(
          insertError,
          "We couldn't publish your service just now. Your details are still here, so please try again in a moment."
        )
      )
      setSaving(false)
      return
    }

    setMessage("You're live! Customers can find your service now. Taking you to the marketplace...")

    setSaving(false)

    setTimeout(() => {
      router.push('/services')
      router.refresh()
    }, 1200)
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-600">
          Just a moment...
        </p>
      </main>
    )
  }

  if (!userId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-extrabold">Log in to publish</h1>
          <p className="mt-3 text-slate-500">
            Log in to your professional account and share your services with customers.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-full bg-orange-500 px-6 py-3 font-bold text-white hover:bg-orange-600"
          >
            Log in
          </Link>
        </div>
      </main>
    )
  }

  if (!isProfessional) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-extrabold">This page is for professionals</h1>
          <p className="mt-3 text-slate-500">
            Publishing is available to professional accounts. Want to offer your services? Create a professional account and you&apos;re on your way.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-orange-500 px-6 py-3 font-bold text-white hover:bg-orange-600"
          >
            Back to home
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">

      {/* Navigation */}
      <nav className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-extrabold">
            <span className="text-orange-500">Nami</span>Works.
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/services"
              className="text-sm font-semibold text-slate-600 hover:text-orange-500"
            >
              Browse services
            </Link>

            <LogoutButton />
          </div>
        </div>
      </nav>

      <SecurityNudge />

      {/* Form */}
      <section className="px-6 py-12">
        <div className="mx-auto max-w-2xl">

          <div className="mb-8">
            <span className="text-sm font-bold uppercase tracking-widest text-orange-500">
              Grow your business
            </span>

            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Publish your service.
            </h1>

            <p className="mt-3 text-slate-500">
              Tell customers what you offer and help them find your business.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8"
          >

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Business name
              </label>
              <input
                required
                maxLength={100}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. John Plumbing Services"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Service category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-orange-400"
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Description
              </label>
              <textarea
                required
                minLength={10}
                maxLength={1000}
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the services you provide..."
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
              <p className="mt-1 text-xs text-slate-400">
                Explain what customers can expect from your service.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Location
              </label>
              <input
                required
                maxLength={100}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Windhoek"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Phone number
              </label>
              <input
                type="tel"
                maxLength={30}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +264 81 123 4567"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Starting price (N$)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 250"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
              <p className="mt-1 text-xs text-slate-400">
                Optional. Leave blank if you prefer customers to request a quote.
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-orange-500 px-6 py-4 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Publishing...' : 'Publish service'}
            </button>

          </form>
        </div>
      </section>

      <footer className="bg-slate-950 px-6 py-8 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} NamiWorks. Connecting Namibia, one service at a time.
      </footer>

    </main>
  )
}