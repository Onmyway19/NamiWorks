'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import LogoutButton from '../../components/LogoutButton'
import SaveButton from '../../components/SaveButton'
import { friendlyError } from '../../lib/messages'
import { formatPhone, toInternationalDigits } from '../../lib/phone'

type ServiceDetail = {
  id: string
  professional_id: string
  business_name: string
  service_category: string
  description: string
  location: string
  price_from: number | null
  is_active: boolean
  created_at: string
  phone?: string | null
}

type BusinessInfo = {
  tagline: string | null
  about: string | null
  city: string | null
  years_experience: number | null
  languages: string | null
  verification_status: 'unverified' | 'pending' | 'verified'
}

// Only ask the database about ids that look like real ids
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const PUBLIC_COLUMNS =
  'id, professional_id, business_name, service_category, description, location, price_from, is_active, created_at'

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
    return 'Contact for a quote'
  }

  return `From N$${Number(price).toLocaleString('en-NA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function ServiceDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id ?? ''

  const [service, setService] = useState<ServiceDetail | null>(null)
  const [business, setBusiness] = useState<BusinessInfo | null>(null)
  const [signedIn, setSignedIn] = useState(false)
  const [userId, setUserId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function load() {
      if (!UUID_PATTERN.test(id)) {
        setLoading(false)
        return
      }

      const { data: authData } = await supabase.auth.getUser()
      const user = authData.user

      if (!isMounted) return

      setSignedIn(Boolean(user))
      setUserId(user?.id ?? '')

      // Phone numbers are only requested for logged-in people. The database
      // refuses the column for everyone else.
      const { data, error: fetchError } = await supabase
        .from('services')
        .select(user ? `${PUBLIC_COLUMNS}, phone` : PUBLIC_COLUMNS)
        .eq('id', id)
        .maybeSingle()

      if (!isMounted) return

      if (fetchError) {
        setError(
          friendlyError(
            fetchError,
            "We couldn't load this service just now. Check your connection and give it another try."
          )
        )
      } else if (data) {
        const found = data as unknown as ServiceDetail
        setService(found)

        // The professional's public profile is a nice extra: if it can't
        // load, the service page still works.
        const { data: profileData } = await supabase
          .from('business_profiles')
          .select(
            'tagline, about, city, years_experience, languages, verification_status'
          )
          .eq('professional_id', found.professional_id)
          .maybeSingle()

        if (isMounted) setBusiness((profileData as BusinessInfo | null) ?? null)
      }

      setLoading(false)
    }

    load()

    return () => {
      isMounted = false
    }
  }, [id])

  const phoneDigits = toInternationalDigits(service?.phone)
  const isOwner = Boolean(service && userId && service.professional_id === userId)

  // Remember that this person reached out, so professionals can see how
  // many people contacted them. Failures never get in the way of the call.
  // (A second tap on the same day is ignored by the database.)
  function recordContact(method: 'whatsapp' | 'call') {
    if (!service || !userId || isOwner) return

    void supabase
      .from('contact_events')
      .insert({ service_id: service.id, customer_id: userId, method })
      .then(({ error: insertError }) => {
        if (insertError && insertError.code !== '23505') {
          console.error(insertError)
        }
      })
  }

  const whatsappLink =
    service && phoneDigits
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
          `Hi, I found ${service.business_name} on NamiWorks and I'd like to ask about your ${service.service_category} service.`
        )}`
      : null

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

            {signedIn ? (
              <LogoutButton />
            ) : (
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-slate-100"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-3xl px-6 py-10">
        <Link
          href="/services"
          className="text-sm font-semibold text-slate-500 hover:text-orange-500"
        >
          ← Back to all services
        </Link>

        {loading && (
          <div className="mt-6 rounded-2xl bg-white px-6 py-16 text-center">
            <p className="font-semibold text-slate-600">Loading service...</p>
          </div>
        )}

        {!loading && error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
            <h1 className="text-xl font-bold text-red-600">
              Hmm, that didn&apos;t load
            </h1>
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

        {!loading && !error && !service && (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="text-4xl">🔎</div>
            <h1 className="mt-4 text-xl font-bold">
              We couldn&apos;t find that service
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              It may have been paused or removed by the professional. There are
              plenty more to explore.
            </p>
            <Link
              href="/services"
              className="mt-6 inline-block rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Browse services
            </Link>
          </div>
        )}

        {!loading && !error && service && (
          <article className="mt-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-xl font-extrabold text-orange-600">
                {getInitials(service.business_name)}
              </div>

              <div>
                <h1 className="text-2xl font-extrabold sm:text-3xl">
                  {service.business_name}
                </h1>
                <p className="mt-1 text-sm font-semibold text-orange-600">
                  {service.service_category}
                </p>
                {business?.verification_status === 'verified' && (
                  <span className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                    ✓ Verified professional
                  </span>
                )}
              </div>
            </div>

            {!isOwner && (
              <div className="mt-5">
                <SaveButton serviceId={service.id} userId={userId} />
              </div>
            )}

            {!service.is_active && (
              <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                This listing is paused, so only you can see it right now.
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <span className="text-slate-500">📍 {service.location}</span>
              <span className="font-semibold text-slate-700">
                {formatPrice(service.price_from)}
              </span>
            </div>

            <h2 className="mt-8 text-sm font-bold uppercase tracking-widest text-slate-400">
              About this service
            </h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">
              {service.description}
            </p>

            {business &&
              (business.tagline ||
                business.about ||
                business.years_experience !== null ||
                business.languages) && (
                <div className="mt-8 rounded-2xl border border-slate-100 p-5">
                  <h2 className="font-bold">About the professional</h2>

                  {business.tagline && (
                    <p className="mt-2 text-sm font-semibold text-orange-600">
                      {business.tagline}
                    </p>
                  )}

                  {business.about && (
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {business.about}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                    {business.city && <span>🏙️ Based in {business.city}</span>}
                    {business.years_experience !== null && (
                      <span>
                        🛠️ {business.years_experience}{' '}
                        {business.years_experience === 1 ? 'year' : 'years'} of
                        experience
                      </span>
                    )}
                    {business.languages && <span>💬 {business.languages}</span>}
                  </div>
                </div>
              )}

            {/* Contact */}
            <div className="mt-8 rounded-2xl bg-slate-50 p-5">
              <h2 className="font-bold">Get in touch</h2>

              {isOwner && (
                <div className="mt-2 text-sm text-slate-500">
                  <p>This is your own listing, so customers see your contact buttons here.</p>
                  <Link
                    href="/my-services"
                    className="mt-3 inline-block font-bold text-orange-500 hover:text-orange-600"
                  >
                    Manage my services
                  </Link>
                </div>
              )}

              {!isOwner && !signedIn && (
                <div className="mt-2 text-sm text-slate-500">
                  <p>
                    Create a free account or log in to see this professional&apos;s
                    phone number and message them on WhatsApp.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      href="/login"
                      className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
                    >
                      Log in
                    </Link>
                    <Link
                      href="/choose-account"
                      className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold hover:bg-slate-100"
                    >
                      Create a free account
                    </Link>
                  </div>
                </div>
              )}

              {!isOwner && signedIn && phoneDigits && whatsappLink && (
                <div className="mt-2">
                  <p className="text-sm text-slate-500">
                    Call or message {formatPhone(phoneDigits)}.
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <a
                      href={whatsappLink}
                      onClick={() => recordContact('whatsapp')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700"
                    >
                      Message on WhatsApp
                    </a>

                    <a
                      href={`tel:+${phoneDigits}`}
                      onClick={() => recordContact('call')}
                      className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold hover:bg-slate-100"
                    >
                      Call
                    </a>
                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    Tip: agree on the price and what&apos;s included before any
                    work starts, and avoid paying everything up front.
                  </p>
                </div>
              )}

              {!isOwner && signedIn && !phoneDigits && (
                <p className="mt-2 text-sm text-slate-500">
                  This professional hasn&apos;t added a phone number yet. Check
                  back soon.
                </p>
              )}
            </div>
          </article>
        )}
      </section>

      <footer className="mt-12 bg-slate-950 px-6 py-10 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} NamiWorks. Connecting Namibia, one service at a time.
      </footer>
    </main>
  )
}
