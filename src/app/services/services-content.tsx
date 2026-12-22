'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { supabase } from '../lib/supabase'
import LogoutButton from '../components/LogoutButton'
import SecurityNudge from '../components/SecurityNudge'

type Service = {
  id: string
  professional_id: string
  business_name: string
  service_category: string
  description: string
  location: string
  price_from: number | null
  is_active: boolean
  created_at: string
}

const defaultCategories = [
  'Plumbing',
  'Cleaning',
  'Electrical',
  'Painting',
  'Computer Repair',
  'Photography',
  'Mechanics',
  'Hair Styling',
]

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

function formatPrice(price: number | null) {
  if (price === null || price === undefined) {
    return 'Contact for quote'
  }

  return `From N$${Number(price).toLocaleString('en-NA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function ServicesPage() {
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') || ''

  const [services, setServices] = useState<Service[]>([])
  const [search, setSearch] = useState(initialQuery)
  const [category, setCategory] = useState('All services')
  const [location, setLocation] = useState('All locations')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [signedIn, setSignedIn] = useState(false)
  const [isProfessional, setIsProfessional] = useState(false)

  // Find out whether a user is logged in so the navigation can adapt
  useEffect(() => {
    let isMounted = true

    async function checkUser() {
      const { data } = await supabase.auth.getUser()

      if (!isMounted || !data.user) return

      setSignedIn(true)

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      if (isMounted && profile?.role === 'professional') {
        setIsProfessional(true)
      }
    }

    checkUser()

    return () => {
      isMounted = false
    }
  }, [])

  // Fetch active services from Supabase
  useEffect(() => {
    let isMounted = true

    async function fetchServices() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('services')
        // Name the columns instead of using *: phone numbers are not
        // available to people who are not logged in.
        .select(
          'id, professional_id, business_name, service_category, description, location, price_from, is_active, created_at'
        )
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (!isMounted) return

      if (error) {
        console.error('Error fetching services:', error.message)
        setError(
          "We couldn't load the services just now. Check your connection and give it another try."
        )
      } else {
        setServices((data || []) as Service[])
      }

      setLoading(false)
    }

    fetchServices()

    return () => {
      isMounted = false
    }
  }, [])

  // Keep the search field in sync with the URL
// Keep the search field in sync with the URL
const [previousQuery, setPreviousQuery] = useState(initialQuery)

if (initialQuery !== previousQuery) {
  setPreviousQuery(initialQuery)
  setSearch(initialQuery)
}

  // Build category and location filters from database records
  const categories = useMemo(() => {
    return [
      'All services',
      ...new Set([
        ...defaultCategories,
        ...services.map((service) => service.service_category),
      ]),
    ]
  }, [services])

  const locations = useMemo(() => {
    return [
      'All locations',
      ...new Set(services.map((service) => service.location)),
    ]
  }, [services])

  // Filter services
  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const searchTerm = search.trim().toLowerCase()

      const matchesSearch =
        !searchTerm ||
        service.business_name.toLowerCase().includes(searchTerm) ||
        service.service_category.toLowerCase().includes(searchTerm) ||
        service.description.toLowerCase().includes(searchTerm) ||
        service.location.toLowerCase().includes(searchTerm)

      const matchesCategory =
        category === 'All services' ||
        service.service_category === category

      const matchesLocation =
        location === 'All locations' ||
        service.location === location

      return matchesSearch && matchesCategory && matchesLocation
    })
  }, [services, search, category, location])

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
              href="/"
              className="text-sm font-medium text-slate-600 hover:text-orange-500"
            >
              Home
            </Link>

            {signedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-slate-600 hover:text-orange-500"
                >
                  Dashboard
                </Link>

                {isProfessional && (
                  <>
                    <Link
                      href="/add-service"
                      className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
                    >
                      Publish a service
                    </Link>
                  </>
                )}

                <LogoutButton />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-slate-100"
                >
                  Log in
                </Link>

                <Link
                  href="/choose-account"
                  className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {signedIn && <SecurityNudge />}

      {/* Hero */}
      <section className="bg-white px-6 py-14">
        <div className="mx-auto max-w-5xl text-center">
          <span className="text-sm font-bold uppercase tracking-widest text-orange-500">
            Discover local talent
          </span>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            Find the right professional.
          </h1>

          <p className="mt-4 text-slate-500">
            Explore services and professionals available across Namibia.
          </p>

          <div className="mx-auto mt-8 max-w-2xl">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for a service or professional..."
              className="w-full rounded-full border border-slate-200 bg-white px-6 py-4 shadow-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-6 py-12">

        {/* Categories */}
        <div className="mb-8">
          <h2 className="text-xl font-bold">Browse categories</h2>

          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  category === item
                    ? 'bg-orange-500 text-white'
                    : 'bg-white text-slate-600 hover:bg-orange-50 hover:text-orange-600'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Results heading and location filter */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-extrabold">
              Available professionals
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? 'Loading services...'
                : `${filteredServices.length} results found`}
            </p>
          </div>

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-orange-400"
          >
            {locations.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl bg-white px-6 py-16 text-center">
            <p className="font-semibold text-slate-600">
              Loading available services...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
            <h3 className="text-xl font-bold text-red-600">
              Hmm, that didn&apos;t load
            </h3>

            <p className="mt-2 text-sm text-slate-500">{error}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 font-bold text-orange-500 hover:text-orange-600"
            >
              Try again
            </button>
          </div>
        )}

        {/* Service cards */}
        {!loading && !error && filteredServices.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-lg font-extrabold text-orange-600">
                    {getInitials(service.business_name)}
                  </div>

                  <div>
                    <h3 className="font-bold">
                      {service.business_name}
                    </h3>

                    <p className="mt-1 text-sm text-orange-600">
                      {service.service_category}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-slate-500">
                  {service.description}
                </p>

                <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">
                    📍 {service.location}
                  </span>

                  <span className="text-sm font-semibold text-slate-700">
                    {formatPrice(service.price_from)}
                  </span>
                </div>

                <Link
                  href={`/services/${service.id}`}
                  className="mt-5 block rounded-full bg-orange-500 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-orange-600"
                >
                  View details
                </Link>
              </article>
            ))}
          </div>
        )}

        {/* Empty results */}
        {!loading && !error && filteredServices.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="text-4xl">🔎</div>

            <h3 className="mt-4 text-xl font-bold">
              No professionals found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {services.length === 0
                ? 'There are no active services listed yet. Check back soon!'
                : 'Try another search term or change your filters.'}
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch('')
                setCategory('All services')
                setLocation('All locations')
              }}
              className="mt-5 font-bold text-orange-500 hover:text-orange-600"
            >
              Clear filters
            </button>
          </div>
        )}

      </section>

      {/* Footer */}
      <footer className="mt-12 bg-slate-950 px-6 py-10 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} NamiWorks. Connecting Namibia, one service at a time.
      </footer>

    </main>
  )
}