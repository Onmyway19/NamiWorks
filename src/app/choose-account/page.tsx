
import Link from 'next/link'

export default function ChooseAccountPage() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg text-slate-900">
        <Link href="/" className="text-2xl font-bold text-blue-900">
          NamiWorks
        </Link>

        <div className="mt-8 text-center">
          <h1 className="text-3xl font-bold text-slate-900">
            Welcome to NamiWorks
          </h1>

          <p className="mt-3 text-slate-600">
            What would you like to do?
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <Link
            href="/register?role=customer"
            className="block rounded-xl border-2 border-slate-200 p-5 transition hover:border-blue-700 hover:bg-blue-50"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-2xl">
                🔍
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  I am looking for a service
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  Discover skilled professionals and find the services you need.
                </p>

                <span className="mt-2 inline-block text-sm font-semibold text-blue-800">
                  Continue as Customer →
                </span>
              </div>
            </div>
          </Link>

          <Link
            href="/register?role=professional"
            className="block rounded-xl border-2 border-slate-200 p-5 transition hover:border-green-700 hover:bg-green-50"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 text-2xl">
                💼
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  I want to offer my services
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  Showcase your skills, connect with customers and grow your business.
                </p>

                <span className="mt-2 inline-block text-sm font-semibold text-green-800">
                  Continue as Professional →
                </span>
              </div>
            </div>
          </Link>
        </div>

        <p className="mt-8 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-blue-800">
            Log in
          </Link>
        </p>
      </div>
    </main>
  )
}
