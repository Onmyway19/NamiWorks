'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../lib/supabase'
import LogoutButton from '../components/LogoutButton'
import SecurityNudge from '../components/SecurityNudge'
import CustomerDashboard from './CustomerDashboard'
import ProfessionalDashboard from './ProfessionalDashboard'

type Person = {
  id: string
  email: string
  name: string
  role: 'customer' | 'professional'
}

// One address for both kinds of account: /dashboard shows the right view.
export default function DashboardPage() {
  const router = useRouter()
  const [person, setPerson] = useState<Person | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function load() {
      const { data: authData } = await supabase.auth.getUser()

      if (!authData.user) {
        router.replace('/login')
        return
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, role_chosen, full_name')
        .eq('id', authData.user.id)
        .single()

      if (!isMounted) return

      if (profileError || !profile) {
        setError(
          "We couldn't load your account just now. Check your connection and give it another try."
        )
        return
      }

      // Google sign-ups pick their account type once, before anything else
      if (!profile.role_chosen) {
        router.replace('/choose-role')
        return
      }

      setPerson({
        id: authData.user.id,
        email: authData.user.email ?? '',
        name: profile.full_name ?? '',
        role: profile.role === 'professional' ? 'professional' : 'customer',
      })
    }

    load()

    return () => {
      isMounted = false
    }
  }, [router])

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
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
      </main>
    )
  }

  if (!person) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-600">Just a moment...</p>
      </main>
    )
  }

  const firstName = person.name.trim().split(/\s+/)[0] || ''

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

            {person.role === 'professional' && (
              <Link
                href="/add-service"
                className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
              >
                Publish a service
              </Link>
            )}

            <LogoutButton />
          </div>
        </div>
      </nav>

      <SecurityNudge />

      <section className="mx-auto max-w-5xl px-6 py-12">
        <span className="text-sm font-bold uppercase tracking-widest text-orange-500">
          {person.role === 'professional'
            ? 'Professional dashboard'
            : 'Your dashboard'}
        </span>

        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          {firstName ? `Hi ${firstName}, welcome back.` : 'Welcome back.'}
        </h1>

        {person.role === 'professional' ? (
          <ProfessionalDashboard
            userId={person.id}
            email={person.email}
            name={person.name}
          />
        ) : (
          <CustomerDashboard
            userId={person.id}
            email={person.email}
            name={person.name}
          />
        )}
      </section>

      <footer className="mt-12 bg-slate-950 px-6 py-10 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} NamiWorks. Connecting Namibia, one service at a time.
      </footer>
    </main>
  )
}
