'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/messages'
import ProfileCard from '../components/ProfileCard'

type ServiceSummary = {
  id: string
  business_name: string
  service_category: string
  location: string
  price_from: number | null
}

type SavedRow = {
  created_at: string
  services: ServiceSummary | null
}

type ContactRow = {
  method: 'whatsapp' | 'call'
  created_at: string
  services: ServiceSummary | null
}

function formatPrice(price: number | null) {
  if (price === null || price === undefined) return 'Contact for a quote'

  return `From N$${Number(price).toLocaleString('en-NA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-NA', {
    day: 'numeric',
    month: 'short',
  })
}

const SERVICE_FIELDS =
  'services(id, business_name, service_category, location, price_from)'

export default function CustomerDashboard({
  userId,
  email,
  name,
}: {
  userId: string
  email: string
  name: string
}) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [saved, setSaved] = useState<SavedRow[]>([])
  const [contacts, setContacts] = useState<ContactRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function load() {
      const [savedResult, contactResult] = await Promise.all([
        supabase
          .from('saved_services')
          .select(`created_at, ${SERVICE_FIELDS}`)
          .order('created_at', { ascending: false })
          .limit(24),
        supabase
          .from('contact_events')
          .select(`method, created_at, ${SERVICE_FIELDS}`)
          .order('created_at', { ascending: false })
          .limit(20),
      ])

      if (!isMounted) return

      if (savedResult.error || contactResult.error) {
        setError(
          friendlyError(
            savedResult.error ?? contactResult.error,
            "We couldn't load your saved services just now. Check your connection and give it another try."
          )
        )
      } else {
        setSaved((savedResult.data ?? []) as unknown as SavedRow[])
        setContacts((contactResult.data ?? []) as unknown as ContactRow[])
      }

      setLoading(false)
    }

    load()

    return () => {
      isMounted = false
    }
  }, [])

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const term = search.trim()
    router.push(term ? `/services?q=${encodeURIComponent(term)}` : '/services')
  }

  async function removeSaved(serviceId: string) {
    const { error: deleteError } = await supabase
      .from('saved_services')
      .delete()
      .eq('service_id', serviceId)
      .eq('user_id', userId)

    if (deleteError) {
      setError(
        friendlyError(
          deleteError,
          "We couldn't remove that just now. Please try again in a moment."
        )
      )
      return
    }

    setError('')
    setSaved((current) =>
      current.filter((row) => row.services?.id !== serviceId)
    )
  }

  // Services that were paused or deleted come back empty. Hide them.
  const savedServices = saved.filter((row) => row.services)

  // Show each service once, newest contact first
  const recentContacts = contacts
    .filter((row) => row.services)
    .filter(
      (row, index, all) =>
        all.findIndex((other) => other.services?.id === row.services?.id) ===
        index
    )
    .slice(0, 5)

  return (
    <div className="mt-8 space-y-8">
      {/* Search */}
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold">What do you need done?</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. plumber in Windhoek"
            className="w-full rounded-full border border-slate-200 px-6 py-3 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
          <button
            type="submit"
            className="rounded-full bg-orange-500 px-8 py-3 text-sm font-bold text-white hover:bg-orange-600"
          >
            Search
          </button>
        </div>
      </form>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {/* Saved services */}
      <div>
        <h2 className="text-xl font-extrabold">Saved for later</h2>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading your saved services...</p>
        ) : savedServices.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="text-4xl">♡</div>
            <h3 className="mt-3 font-bold">Nothing saved yet</h3>
            <p className="mt-2 text-sm text-slate-500">
              Tap &quot;Save for later&quot; on any service and it will wait for you here.
            </p>
            <Link
              href="/services"
              className="mt-5 inline-block rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Browse services
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {savedServices.map((row) => {
              const service = row.services as ServiceSummary

              return (
                <article
                  key={service.id}
                  className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                >
                  <h3 className="font-bold">{service.business_name}</h3>
                  <p className="mt-1 text-sm text-orange-600">
                    {service.service_category}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    📍 {service.location} · {formatPrice(service.price_from)}
                  </p>

                  <div className="mt-4 flex items-center gap-2">
                    <Link
                      href={`/services/${service.id}`}
                      className="rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-white hover:bg-orange-600"
                    >
                      View details
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeSaved(service.id)}
                      className="rounded-full px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* Recently contacted */}
      {!loading && recentContacts.length > 0 && (
        <div>
          <h2 className="text-xl font-extrabold">Recently contacted</h2>
          <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white shadow-sm">
            {recentContacts.map((row) => {
              const service = row.services as ServiceSummary

              return (
                <li
                  key={service.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="font-semibold">{service.business_name}</p>
                    <p className="text-sm text-slate-500">
                      {row.method === 'whatsapp' ? 'WhatsApp' : 'Call'} ·{' '}
                      {formatDate(row.created_at)}
                    </p>
                  </div>
                  <Link
                    href={`/services/${service.id}`}
                    className="text-sm font-bold text-orange-500 hover:text-orange-600"
                  >
                    View
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <ProfileCard
        userId={userId}
        email={email}
        initialName={name}
        roleLabel="Customer"
      />
    </div>
  )
}
