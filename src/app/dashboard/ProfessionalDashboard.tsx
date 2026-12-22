'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/messages'
import ProfileCard from '../components/ProfileCard'

type Listing = {
  id: string
  business_name: string
  service_category: string
  location: string
  is_active: boolean
}

type BusinessInfo = {
  tagline: string | null
  about: string | null
  city: string | null
  verification_status: 'unverified' | 'pending' | 'verified'
}

type Stats = {
  service_id: string
  contacts_total: number
  contacts_7d: number
  saves_total: number
}

export default function ProfessionalDashboard({
  userId,
  email,
  name,
}: {
  userId: string
  email: string
  name: string
}) {
  const [listings, setListings] = useState<Listing[]>([])
  const [stats, setStats] = useState<Stats[]>([])
  const [business, setBusiness] = useState<BusinessInfo | null>(null)
  const [statsUnavailable, setStatsUnavailable] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function load() {
      const [listingResult, statsResult, businessResult] = await Promise.all([
        supabase
          .from('services')
          .select('id, business_name, service_category, location, is_active')
          .eq('professional_id', userId)
          .order('created_at', { ascending: false }),
        supabase.rpc('my_service_stats'),
        supabase
          .from('business_profiles')
          .select('tagline, about, city, verification_status')
          .eq('professional_id', userId)
          .maybeSingle(),
      ])

      if (!isMounted) return

      if (listingResult.error) {
        setError(
          friendlyError(
            listingResult.error,
            "We couldn't load your services just now. Check your connection and give it another try."
          )
        )
      } else {
        setListings((listingResult.data ?? []) as Listing[])
      }

      if (businessResult.error) {
        console.error(businessResult.error)
      } else {
        setBusiness((businessResult.data as BusinessInfo | null) ?? null)
      }

      // The numbers are a bonus: if they can't load, the rest still works
      if (statsResult.error) {
        console.error(statsResult.error)
        setStatsUnavailable(true)
      } else {
        // The database sends big counts as text sometimes, so convert them
        setStats(
          ((statsResult.data ?? []) as Stats[]).map((row) => ({
            service_id: row.service_id,
            contacts_total: Number(row.contacts_total),
            contacts_7d: Number(row.contacts_7d),
            saves_total: Number(row.saves_total),
          }))
        )
      }

      setLoading(false)
    }

    load()

    return () => {
      isMounted = false
    }
  }, [userId])

  const statsFor = (id: string) => stats.find((row) => row.service_id === id)

  const liveCount = listings.filter((item) => item.is_active).length
  const pausedCount = listings.length - liveCount
  const contacts7d = stats.reduce((sum, row) => sum + row.contacts_7d, 0)
  const contactsTotal = stats.reduce((sum, row) => sum + row.contacts_total, 0)
  const savesTotal = stats.reduce((sum, row) => sum + row.saves_total, 0)

  const verification = business?.verification_status ?? 'unverified'
  const profileSteps = [
    Boolean(business?.tagline),
    Boolean(business?.about && business.about.length >= 20),
    Boolean(business?.city),
    listings.length > 0,
  ]
  const profilePercent = Math.round(
    (profileSteps.filter(Boolean).length / profileSteps.length) * 100
  )

  const cards = [
    { label: 'Live listings', value: liveCount, tone: 'text-green-600' },
    {
      label: 'Contacts this week',
      value: statsUnavailable ? '–' : contacts7d,
      tone: 'text-orange-600',
    },
    {
      label: 'Contacts in total',
      value: statsUnavailable ? '–' : contactsTotal,
      tone: 'text-slate-900',
    },
    {
      label: 'Times saved',
      value: statsUnavailable ? '–' : savesTotal,
      tone: 'text-slate-900',
    },
  ]

  return (
    <div className="mt-8 space-y-8">
      {/* Numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-100 bg-white p-5 text-center shadow-sm"
          >
            <p className={`text-3xl font-extrabold ${card.tone}`}>
              {loading ? '…' : card.value}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {card.label}
            </p>
          </div>
        ))}
      </div>

      {statsUnavailable && !loading && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Your contact numbers aren&apos;t available right now. Your listings
          below are fine, and the numbers will come back on their own.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {pausedCount > 0 && !loading && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You have {pausedCount} paused {pausedCount === 1 ? 'listing' : 'listings'}.
          Customers can&apos;t see {pausedCount === 1 ? 'it' : 'them'} until you
          turn {pausedCount === 1 ? 'it' : 'them'} back on.{' '}
          <Link href="/my-services" className="font-bold underline">
            Manage listings
          </Link>
        </p>
      )}

      {/* Business profile and verification */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">Business profile</h2>
          <p className="mt-1 text-sm text-slate-500">
            {profilePercent === 100
              ? 'Your profile is complete. Nice work.'
              : 'A complete profile builds trust with customers.'}
          </p>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-orange-500"
              style={{ width: `${loading ? 0 : profilePercent}%` }}
            />
          </div>
          <p className="mt-2 text-xs font-semibold text-slate-400">
            {loading ? '' : `${profilePercent}% complete`}
          </p>

          <Link
            href="/business-profile"
            className="mt-4 inline-block text-sm font-bold text-orange-500 hover:text-orange-600"
          >
            {business ? 'Edit your profile' : 'Set up your profile'}
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Verification</h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                verification === 'verified'
                  ? 'bg-green-100 text-green-700'
                  : verification === 'pending'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {verification === 'verified'
                ? '✓ Verified'
                : verification === 'pending'
                  ? 'Under review'
                  : 'Not verified'}
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            {verification === 'verified'
              ? 'Customers see a verified badge on your profile.'
              : verification === 'pending'
                ? "We're reviewing your profile."
                : 'Verified professionals earn more trust. Finish your profile, then ask for a review.'}
          </p>

          {verification === 'unverified' && (
            <Link
              href="/business-profile"
              className="mt-4 inline-block text-sm font-bold text-orange-500 hover:text-orange-600"
            >
              Get verified
            </Link>
          )}
        </div>
      </div>

      {/* Listings */}
      <div>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold">Your services</h2>
          <Link
            href="/my-services"
            className="text-sm font-bold text-orange-500 hover:text-orange-600"
          >
            Manage listings
          </Link>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading your services...</p>
        ) : listings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="text-4xl">🛠️</div>
            <h3 className="mt-3 font-bold">Publish your first service</h3>
            <p className="mt-2 text-sm text-slate-500">
              It takes about two minutes, and customers can find you straight
              away.
            </p>
            <Link
              href="/add-service"
              className="mt-5 inline-block rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Publish a service
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white shadow-sm">
            {listings.map((listing) => {
              const row = statsFor(listing.id)

              return (
                <li
                  key={listing.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="font-semibold">{listing.business_name}</p>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          listing.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {listing.is_active ? 'Live' : 'Paused'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {listing.service_category} · {listing.location}
                    </p>
                  </div>

                  <div className="flex items-center gap-5 text-sm">
                    {!statsUnavailable && (
                      <>
                        <span className="text-slate-500">
                          <strong className="text-slate-900">
                            {row?.contacts_7d ?? 0}
                          </strong>{' '}
                          this week
                        </span>
                        <span className="text-slate-500">
                          <strong className="text-slate-900">
                            {row?.saves_total ?? 0}
                          </strong>{' '}
                          saved
                        </span>
                      </>
                    )}

                    <Link
                      href={`/services/${listing.id}`}
                      className="font-bold text-orange-500 hover:text-orange-600"
                    >
                      View
                    </Link>

                    <Link
                      href={`/edit-service/${listing.id}`}
                      className="font-bold text-slate-500 hover:text-orange-600"
                    >
                      Edit
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <ProfileCard
        userId={userId}
        email={email}
        initialName={name}
        roleLabel="Professional"
      />
    </div>
  )
}
