# NamiWorks

**Connecting Namibia, one service at a time.**

NamiWorks is a marketplace web app where people in Namibia find trusted local professionals (plumbers, cleaners, photographers, mechanics, tutors and more), and where professionals publish their services and get found.

> **Status:** early development, heading for launch. Features and screens are still changing.

## Two sides, one app

| Customers | Professionals |
| --- | --- |
| Browse and search services by category and location | Publish services with a description, location, price and phone number |
| Open a service to see the full details | Pause, turn back on, or delete listings from **My services** |
| Log in to see the phone number and contact on WhatsApp or by call | Get contacted directly by customers |

People choose their account type (customer or professional) when they create an account. The choice is saved once and can't be changed afterwards.

## Features

- **Sign in with Google or email**, with a "Last used" badge and a "Welcome back" greeting on returning devices
- **Email confirmation** and password reset
- **Optional two-step verification** (authenticator app) with a gentle reminder to turn it on
- **Show/hide password** on every password field
- **Bot protection** with Cloudflare Turnstile on sign-up, login and password reset
- **Phone numbers hidden** from logged-out visitors
- Friendly, plain-language messages for every error

## Tech stack

- [Next.js](https://nextjs.org) (App Router) and React
- TypeScript
- Tailwind CSS
- [Supabase](https://supabase.com): Postgres database, authentication and Row Level Security
- [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) for CAPTCHA
- Hosted on [Vercel](https://vercel.com)

## Getting started

You need Node.js 20 or newer and a Supabase project.

```bash
git clone https://github.com/Onmyway19/NamiWorks.git
cd NamiWorks
npm install
```
Then start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Important: keep secrets out of the repository

- `.env.local` must never be committed. Check that `.env*` is listed in `.gitignore`.
- Only the three public values above belong in this app. Never use a Supabase `service_role` key or a Turnstile secret key in code, and never prefix a secret with `NEXT_PUBLIC_`, because anything with that prefix is visible to every visitor.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app locally |
| `npm run build` | Builds the app for production and checks types |
| `npm run start` | Runs the production build |
| `npm run lint` | Checks the code style |

## Project structure

```
src/app/
├── page.tsx                 Home page
├── services/                Marketplace list
│   └── [id]/                Service detail page and contact buttons
├── my-services/             Professional dashboard
├── add-service/             Publish a service
├── choose-account/          Pick customer or professional
├── choose-role/             One-time account type step after Google sign-up
├── register/  login/        Create an account and log in
├── forgot-password/  reset-password/
├── mfa-setup/  mfa-verify/  Optional two-step verification
├── auth/
│   ├── callback/            Email confirmation
│   └── oauth-callback/      Return from Google
├── components/              Shared pieces (buttons, banners)
└── lib/                     Supabase client, messages, password rules, helpers
```

## Database and security

The database rules live in Supabase and are part of the product's security, not an extra:

- **Row Level Security is on** for every table.
- Customers and professionals can only read and change what belongs to them.
- Account type is saved once on the server. The browser can ask, but the database decides.
- Professionals publish only under their own account. People who turn on two-step verification must confirm their code before changing listings.
- Phone numbers are only readable by logged-in users.

If you find a security problem, please report it privately to the maintainers and don't open a public issue.

## Deployment

The app deploys to Vercel from the `main` branch. After a deploy, check these settings, because login breaks when they don't match your live address:

1. **Vercel:** the three environment variables above, enabled for Production.
2. **Supabase → Authentication → URL Configuration:** the Site URL, and Redirect URLs for `/auth/callback` and `/auth/oauth-callback`.
3. **Google Cloud (OAuth client):** the live address under Authorized JavaScript origins.
4. **Cloudflare Turnstile:** the live address in the widget's allowed hostnames.

## Working on the project

Make each change on its own branch and merge it with a pull request. Every pull request gets a Vercel preview link to test before it goes live.

```bash
git checkout -b feature/short-name
# make changes
git add .
git commit -m "Describe the change"
git push -u origin feature/short-name
```

## Roadmap

- Edit an existing listing
- Reviews and ratings
- Sign in with Apple
- Emails from our own domain
- In-app messaging
- Security settings page (turn two-step verification on or off)

## License

All rights reserved. © NamiWorks.
