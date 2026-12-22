'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import LogoutButton from '../../components/LogoutButton'
import SecurityNudge from '../../components/SecurityNudge'
import { friendlyError } from '../../lib/messages'
import { serviceCategories } from '../../lib/categories'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const NOT_SAVED_MESSAGE =
  "We couldn't save your changes. If you've turned on two-step verification, log out and back in to confirm your code, then try again."

export default function EditServicePage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const id = params?.id ?? ''

  const [checking, setChecking] = useState(true)
  const [userId, setUserId] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [businessName, setBusinessName] = useState('')
  const [category, setCategory] = useState('Plumbing')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [phone, setPhone] = useState('')
  const [price, setPrice] = useState('')
  const [isActive, setIsActive] = useState(true)

  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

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

      // People who turned on two-step verification confirm it before editing
      const { data: aal } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

      if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
        router.replace('/mfa-verify')
        return
      }

      if (!UUID_PATTERN.test(id)) {
        if (isMounted) {
          setNotFound(true)
          setChecking(false)
        }
        return
      }

      // Only the owner's own listings come back
      const { data, error: fetchError } = await supabase
        .from('services')
        .select(
          'business_name, service_category, description, location, phone, price_from, is_active'
        )
        .eq('id', id)
        .eq('professional_id', authData.user.id)
        .maybeSingle()

      if (!isMounted) return

      setUserId(authData.user.id)

      if (fetchError) {
        setLoadError(
          friendlyError(
            fetchError,
            "We couldn't load this service just now. Check your connection and give it another try."
          )
        )
      } else if (!data) {
        setNotFound(true)
      } else {
        setBusinessName(data.business_name)
        setCategory(data.service_category)
        setDescription(data.description)
        setLocation(data.location)
        setPhone(data.phone ?? '')
        setPrice(
          data.price_from === null || data.price_from === undefined
            ? ''
            : String(data.price_from)
        )
        setIsActive(data.is_active)
      }

      setChecking(false)
    }

    load()

    return () => {
      isMounted = false
    }
  }, [id, router])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (price.trim() && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
      setError('Enter a starting price as a number (for example 250), or leave it blank.')
      return
    }

    setSaving(true)

    const { data, error: updateError } = await supabase
      .from('services')
      .update({
        business_name: businessName.trim(),
        service_category: category,
        description: description.trim(),
        location: location.trim(),
        phone: phone.trim() || null,
        price_from: price.trim() ? Number(price) : null,
        is_active: isActive,
      })
      .eq('id', id)
      .eq('professional_id', userId)
      .select('id')

    setSaving(false)

    if (updateError || !data || data.length === 0) {
      setError(
        updateError
          ? friendlyError(updateError, NOT_SAVED_MESSAGE)
          : NOT_SAVED_MESSAGE
      )
      return
    }

    setMessage('Saved. Your changes are live.')

    setTimeout(() => {
      router.push('/my-services')
      router.refresh()
    }, 900)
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
            href="/my-services"
            className="text-sm font-semibold text-slate-500 hover:text-orange-500"
          >
            ← Back to my services
          </Link>

          {loadError && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
              <h1 className="text-xl font-bold text-red-600">
                Hmm, that didn&apos;t load
              </h1>
              <p className="mt-2 text-sm text-slate-500">{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 font-bold text-orange-500 hover:text-orange-600"
              >
                Try again
              </button>
            </div>
          )}

          {!loadError && notFound && (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <h1 className="text-xl font-bold">We couldn&apos;t find that service</h1>
              <p className="mt-2 text-sm text-slate-500">
                It may have been deleted, or it may belong to another account.
              </p>
              <Link
                href="/my-services"
                className="mt-6 inline-block rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
              >
                Back to my services
              </Link>
            </div>
          )}

          {!loadError && !notFound && (
            <>
              <h1 className="mt-6 text-3xl font-extrabold sm:text-4xl">
                Edit your service
              </h1>
              <p className="mt-3 text-slate-500">
                Update the details customers see. Changes go live as soon as
                you save.
              </p>

              <form
                onSubmit={handleSubmit}
                className="mt-8 space-y-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8"
              >
                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="business-name">
                    Business name
                  </label>
                  <input
                    id="business-name"
                    required
                    maxLength={100}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="category">
                    Service category
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`${inputClass} bg-white`}
                  >
                    {/* Keep an older custom category selectable */}
                    {[...new Set([category, ...serviceCategories])].map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="description">
                    Description
                  </label>
                  <textarea
                    id="description"
                    required
                    minLength={10}
                    maxLength={1000}
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="location">
                    Location
                  </label>
                  <input
                    id="location"
                    required
                    maxLength={100}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="phone">
                    Phone number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +264 81 123 4567"
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Only logged-in customers can see this.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold" htmlFor="price">
                    Starting price (N$)
                  </label>
                  <input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 250"
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Leave blank to show &quot;Contact for a quote&quot;.
                  </p>
                </div>

                <label className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-orange-500"
                  />
                  <span className="text-sm">
                    <span className="font-semibold">Show this service to customers</span>
                    <span className="block text-slate-500">
                      Untick to pause it without deleting anything.
                    </span>
                  </span>
                </label>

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

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-orange-500 px-8 py-3 font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save changes'}
                  </button>

                  <Link
                    href="/my-services"
                    className="rounded-full px-8 py-3 text-center font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </Link>
                </div>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
