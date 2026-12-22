'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import LogoutButton from '../components/LogoutButton'
import SecurityNudge from '../components/SecurityNudge'
import { friendlyError } from '../lib/messages'

type MyService = {
  id: string
  business_name: string
  service_category: string
  location: string
  price_from: number | null
  is_active: boolean
  created_at: string
}

function formatPrice(price: number | null) {
  if (price === null || price === undefined) {
    return 'Contact for a quote'
  }

  return `From N$${Number(price).toLocaleString('en-NA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const NOT_SAVED_MESSAGE =
  "We couldn't save that change. If you've turned on two-step verification, log out and back in to confirm your code, then try again."

export default function MyServicesPage() {
  const router = useRouter()

  const [checking, setChecking] = useState(true)
  const [userId, setUserId] = useState('')
  const [services, setServices] = useState<MyService[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState('')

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
        router.replace('/services')
        return
      }

      const { data, error: fetchError } = await supabase
        .from('services')
        .select(
          'id, business_name, service_category, location, price_from, is_active, created_at'
        )
        .eq('professional_id', authData.user.id)
        .order('created_at', { ascending: false })

      if (!isMounted) return

      setUserId(authData.user.id)

      if (fetchError) {
        setError(
          friendlyError(
            fetchError,
            "We couldn't load your services just now. Check your connection and give it another try."
          )
        )
      } else {
        setServices((data || []) as MyService[])
      }

      setChecking(false)
    }

    load()

    return () => {
      isMounted = false
    }
  }, [router])

  async function toggleActive(service: MyService) {
    setBusyId(service.id)
    setError('')
    setNotice('')

    const nextValue = !service.is_active

    // .select() lets us see whether the database really changed a row
    const { data, error: updateError } = await supabase
      .from('services')
      .update({ is_active: nextValue })
      .eq('id', service.id)
      .eq('professional_id', userId)
      .select('id')

    setBusyId('')

    if (updateError || !data || data.length === 0) {
      setError(
        updateError
          ? friendlyError(updateError, NOT_SAVED_MESSAGE)
          : NOT_SAVED_MESSAGE
      )
      return
    }

    setServices((current) =>
      current.map((item) =>
        item.id === service.id ? { ...item, is_active: nextValue } : item
      )
    )

    setNotice(
      nextValue
        ? `${service.business_name} is live again.`
        : `${service.business_name} is paused. Customers can't see it until you turn it back on.`
    )
  }

  async function deleteService(service: MyService) {
    setBusyId(service.id)
    setError('')
    setNotice('')

    const { data, error: deleteError } = await supabase
      .from('services')
      .delete()
      .eq('id', service.id)
      .eq('professional_id', userId)
      .select('id')

    setBusyId('')
    setConfirmDeleteId('')

    if (deleteError || !data || data.length === 0) {
      setError(
        deleteError
          ? friendlyError(deleteError, NOT_SAVED_MESSAGE)
          : NOT_SAVED_MESSAGE
      )
      return
    }

    setServices((current) => current.filter((item) => item.id !== service.id))
    setNotice(`${service.business_name} has been deleted.`)
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-600">Just a moment...</p>
      </main>
    )
  }

  const activeCount = services.filter((item) => item.is_active).length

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
              href="/dashboard"
              className="text-sm font-semibold text-slate-600 hover:text-orange-500"
            >
              Dashboard
            </Link>

            <Link
              href="/services"
              className="text-sm font-semibold text-slate-600 hover:text-orange-500"
            >
              Browse services
            </Link>

            <Link
              href="/add-service"
              className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              Publish a service
            </Link>

            <LogoutButton />
          </div>
        </div>
      </nav>

      <SecurityNudge />

      <section className="mx-auto max-w-4xl px-6 py-12">
        <span className="text-sm font-bold uppercase tracking-widest text-orange-500">
          Your dashboard
        </span>

        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          My services
        </h1>

        <p className="mt-3 text-slate-500">
          Manage what customers see. Pause a service whenever you&apos;re fully
          booked and turn it back on when you&apos;re ready.
        </p>

        {/* Summary */}
        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 text-center shadow-sm">
            <p className="text-3xl font-extrabold">{services.length}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Total
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 text-center shadow-sm">
            <p className="text-3xl font-extrabold text-green-600">
              {activeCount}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Live
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 text-center shadow-sm">
            <p className="text-3xl font-extrabold text-amber-600">
              {services.length - activeCount}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Paused
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {notice && (
          <p
            role="status"
            className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            {notice}
          </p>
        )}

        {/* List */}
        {services.length === 0 && !error ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="text-4xl">🛠️</div>
            <h2 className="mt-4 text-xl font-bold">
              You haven&apos;t published anything yet
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Your first listing takes about two minutes, and customers can
              find you straight away.
            </p>
            <Link
              href="/add-service"
              className="mt-6 inline-block rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Publish your first service
            </Link>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {services.map((service) => (
              <li
                key={service.id}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-bold">{service.business_name}</h2>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          service.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {service.is_active ? 'Live' : 'Paused'}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-orange-600">
                      {service.service_category}
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      📍 {service.location} · {formatPrice(service.price_from)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/services/${service.id}`}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-100"
                    >
                      View
                    </Link>

                    <Link
                      href={`/edit-service/${service.id}`}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-100"
                    >
                      Edit
                    </Link>

                    <button
                      type="button"
                      onClick={() => toggleActive(service)}
                      disabled={busyId === service.id}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50"
                    >
                      {service.is_active ? 'Pause' : 'Turn on'}
                    </button>

                    {confirmDeleteId === service.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => deleteService(service)}
                          disabled={busyId === service.id}
                          className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {busyId === service.id ? 'Deleting...' : 'Yes, delete'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId('')}
                          className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-slate-100"
                        >
                          Keep it
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(service.id)}
                        className="rounded-full px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                {confirmDeleteId === service.id && (
                  <p className="mt-3 text-sm text-slate-500">
                    This removes the listing for good. If you only need a
                    break, use Pause instead.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="mt-12 bg-slate-950 px-6 py-10 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} NamiWorks. Connecting Namibia, one service at a time.
      </footer>
    </main>
  )
}
