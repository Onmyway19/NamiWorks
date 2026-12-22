'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import { getAccountStatus } from '../../lib/auth-flow'

type Service = {
  id: string
  business_name: string
  service_category: string
  location: string
  price_from: number | null
  is_active: boolean
}

export default function ProfessionalDashboard() {
  const router = useRouter()

  const [name, setName] = useState('')
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadDashboard() {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser()

        if (userError || !userData.user) {
          router.replace('/login')
          return
        }

        const user = userData.user
        const status = await getAccountStatus(user.id)

        if (!status) {
          throw new Error('Could not load your account.')
        }

        if (!status.roleChosen) {
          router.replace('/choose-role')
          return
        }

        if (status.role !== 'professional') {
          router.replace('/customer/dashboard')
          return
        }

        const { data: aal, error: aalError } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

        if (aalError) throw aalError

        if (aal?.nextLevel === 'aal2' &&
            aal.currentLevel !== 'aal2') {
          router.replace('/mfa-verify')
          return
        }

        const { data: profile, error: profileError } =
          await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .single()

        if (profileError) throw profileError

        const { data, error: servicesError } =
          await supabase
            .from('services')
            .select(
              'id, business_name, service_category, location, price_from, is_active'
            )
            .eq('professional_id', user.id)

        if (servicesError) throw servicesError

        if (!cancelled) {
          setName(profile?.full_name || 'Professional')
          setServices(data ?? [])
        }
      } catch {
        if (!cancelled) {
          setError('Could not load your dashboard. Please refresh.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      cancelled = true
    }
  }, [router])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  const activeServices = services.filter(
    (service) => service.is_active
  ).length

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-orange-50">
        <p className="font-medium text-orange-700">
          Loading your dashboard...
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white p-6">
        <p role="alert" className="text-red-700">{error}</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <div className="flex min-h-screen flex-col lg:flex-row">

        {/* Sidebar */}
        <aside className="border-b border-gray-200 bg-white p-5 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
          <Link
            href="/"
            className="text-3xl font-extrabold text-orange-600"
          >
            NamiWorks
          </Link>

          <p className="mt-1 text-sm text-gray-500">
            Professional portal
          </p>

          <nav className="mt-6 flex flex-wrap gap-2 lg:flex-col">
            <Link
              href="/professional/dashboard"
              className="rounded-xl bg-orange-100 px-4 py-3 font-semibold text-orange-700"
            >
              Overview
            </Link>

            <a
              href="#my-services"
              className="rounded-xl px-4 py-3 font-medium text-gray-700 hover:bg-orange-50"
            >
              My services
            </a>

            <Link
              href="/add-service"
              className="rounded-xl px-4 py-3 font-medium text-gray-700 hover:bg-orange-50"
            >
              Add service
            </Link>

            <Link
              href="/services"
              className="rounded-xl px-4 py-3 font-medium text-gray-700 hover:bg-orange-50"
            >
              Browse marketplace
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl px-4 py-3 text-left font-medium text-gray-700 hover:bg-orange-50"
            >
              Log out
            </button>
          </nav>
        </aside>

        {/* Main content */}
        <section className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-orange-600">
                Professional dashboard
              </p>

              <h1 className="mt-2 text-3xl font-bold md:text-4xl">
                Welcome, {name}!
              </h1>

              <p className="mt-2 text-gray-600">
                Manage your services and grow your business.
              </p>
            </div>

            <Link
              href="/add-service"
              className="rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"
            >
              + Add service
            </Link>
          </div>

          {/* Statistics */}
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-gray-500">
                Total services
              </p>
              <p className="mt-3 text-4xl font-bold text-orange-600">
                {services.length}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-gray-500">
                Active services
              </p>
              <p className="mt-3 text-4xl font-bold text-orange-600">
                {activeServices}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-gray-500">
                Inactive services
              </p>
              <p className="mt-3 text-4xl font-bold text-orange-600">
                {services.length - activeServices}
              </p>
            </div>
          </div>

          {/* Services */}
          <section
            id="my-services"
            className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">My services</h2>

              <Link
                href="/add-service"
                className="font-semibold text-orange-600 hover:underline"
              >
                + New listing
              </Link>
            </div>

            {services.length === 0 ? (
              <div className="py-12 text-center">
                <h3 className="text-lg font-semibold">
                  No services listed yet
                </h3>

                <p className="mt-2 text-gray-500">
                  Add your first service to get started.
                </p>

                <Link
                  href="/add-service"
                  className="mt-5 inline-block rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"
                >
                  Create a service
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {services.map((service) => (
                  <article
                    key={service.id}
                    className="rounded-xl border border-gray-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-bold">
                        {service.business_name}
                      </h3>

                      <span
                        className={
                          service.is_active
                            ? 'rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700'
                            : 'rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600'
                        }
                      >
                        {service.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-gray-600">
                      {service.service_category} · {service.location}
                    </p>

                    {service.price_from !== null && (
                      <p className="mt-2 font-semibold">
                        From N${Number(service.price_from).toFixed(2)}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

        </section>
      </div>
    </main>
  )
}