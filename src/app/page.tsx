
'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const departments = [
  {
    name: 'Home Services',
    icon: '🏠',
    services: ['Plumbing', 'Cleaning', 'Electrical', 'Appliance Repair'],
  },
  {
    name: 'Construction & Renovation',
    icon: '🏗️',
    services: ['Construction', 'Painting', 'Roofing', 'Tiling', 'Carpentry'],
  },
  {
    name: 'Automotive Services',
    icon: '🚗',
    services: ['Mechanics', 'Car Wash', 'Vehicle Servicing'],
  },
  {
    name: 'Beauty & Personal Care',
    icon: '💇',
    services: ['Hair Styling', 'Makeup', 'Nail Care', 'Massage'],
  },
  {
    name: 'Technology & IT',
    icon: '💻',
    services: ['IT Support', 'Computer Repair', 'Web Design', 'Graphic Design'],
  },
  {
    name: 'Education & Training',
    icon: '📚',
    services: ['Tutoring', 'Computer Lessons', 'Language Lessons'],
  },
  {
    name: 'Events & Hospitality',
    icon: '🎉',
    services: ['Catering', 'Photography', 'Event Planning', 'DJs'],
  },
  {
    name: 'Business & Other Services',
    icon: '💼',
    services: ['Delivery', 'Moving', 'Security', 'Gardening'],
  },
]

export default function Home() {
  const [search, setSearch] = useState('')
  const router = useRouter()

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const query = search.trim()

    if (!query) return

    router.push(`/services?q=${encodeURIComponent(query)}`)
  }

  function exploreService(service: string) {
    router.push(`/services?q=${encodeURIComponent(service)}`)
  }

  return (
    <main className="min-h-screen bg-white text-gray-900">

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link href="/" className="text-2xl font-extrabold tracking-tight text-orange-500">
            Nami<span className="text-gray-900">Works.</span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#categories" className="text-sm font-medium text-gray-600 hover:text-orange-500">
              Explore services
            </a>

            <a href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-orange-500">
              How it works
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-full px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 sm:block"
            >
              Log in
            </Link>

            <Link
              href="/register"
              className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
            >
              Get started
            </Link>
          </div>

        </div>
      </nav>

      {/* HERO */}
      <section className="relative flex min-h-[570px] items-center bg-gray-900">

        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=2000&q=85')",
          }}
        />

        <div className="absolute inset-0 bg-black/65" />

        <div className="relative mx-auto w-full max-w-7xl px-6 py-24">
          <div className="max-w-3xl">

            <span className="mb-6 inline-block rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur">
              Your local services marketplace
            </span>

            <h1 className="text-4xl font-extrabold leading-tight text-white sm:text-5xl md:text-6xl">
              Find trusted help for your everyday needs.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-gray-200">
              From home repairs to professional services, discover skilled service providers across Namibia.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-10 flex max-w-2xl flex-col gap-3 rounded-2xl bg-white p-3 shadow-2xl sm:flex-row sm:rounded-full"
            >
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="What service are you looking for?"
                className="min-w-0 flex-1 rounded-full px-5 py-3 text-gray-800 outline-none"
              />

              <button
                type="submit"
                className="rounded-full bg-orange-500 px-8 py-3 font-bold text-white transition hover:bg-orange-600"
              >
                Search services
              </button>
            </form>

            <p className="mt-5 text-sm text-gray-300">
              Popular: Plumbing · Cleaning · Electrical · Photography
            </p>

          </div>
        </div>
      </section>

      {/* SERVICE DEPARTMENTS */}
      <section id="categories" className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-7xl">

          <div className="mb-12 text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-orange-500">
              Explore NamiWorks
            </span>

            <h2 className="mt-3 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Services for every need
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-gray-600">
              Find the right professionals for your home, business and everyday tasks.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

            {departments.map((department) => (
              <div
                key={department.name}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >

                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-3xl">
                  {department.icon}
                </div>

                <h3 className="text-lg font-bold text-gray-900">
                  {department.name}
                </h3>

                <div className="mt-4 flex flex-wrap gap-2">
                  {department.services.map((service) => (
                    <button
                      key={service}
                      type="button"
                      onClick={() => exploreService(service)}
                      className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-orange-100 hover:text-orange-600"
                    >
                      {service}
                    </button>
                  ))}
                </div>

              </div>
            ))}

          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section id="how-it-works" className="px-6 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">

          <div>
            <span className="text-sm font-bold uppercase tracking-widest text-orange-500">
              Simple. Convenient. Local.
            </span>

            <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
              Making it easier to find the right people for the job.
            </h2>

            <p className="mt-5 leading-relaxed text-gray-600">
              NamiWorks connects customers with service professionals in one convenient marketplace. Discover services, find the help you need and connect with people who can get the job done.
            </p>

            <div className="mt-8 space-y-4">
              {[
                'Discover services across different categories.',
                'Find professionals for your specific needs.',
                'Connect with service providers directly.',
              ].map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-600">
                    ✓
                  </span>

                  <p className="text-gray-700">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=85"
              alt="Professionals working together"
              className="h-[400px] w-full rounded-3xl object-cover shadow-xl"
            />

            <div className="absolute -bottom-6 -left-4 rounded-2xl bg-white p-5 shadow-xl sm:-left-6">
              <p className="text-sm font-semibold text-gray-500">
                Built for Namibia
              </p>

              <p className="mt-1 text-xl font-extrabold text-orange-500">
                Local talent. Local solutions.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="bg-orange-500 px-6 py-20">
        <div className="mx-auto max-w-4xl text-center">

          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Are you a service professional?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-orange-50">
            Join NamiWorks, showcase your skills and connect with customers looking for your services.
          </p>

          <Link
            href="/register"
            className="mt-8 inline-block rounded-full bg-white px-8 py-3.5 font-bold text-orange-600 transition hover:bg-gray-100"
          >
            Join as a professional
          </Link>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-950 px-6 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">

          <Link href="/" className="text-2xl font-extrabold text-orange-500">
            Nami<span className="text-white">Works.</span>
          </Link>

          <p className="text-center text-sm text-gray-400">
            Connecting Namibia, one service at a time.
          </p>

          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} NamiWorks
          </p>

        </div>
      </footer>

    </main>
  )
}
