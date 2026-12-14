# SISIQ authentication setup

The public site and authentication flows use a Next.js server runtime. Static
export is disabled because protected routes and Supabase cookie sessions need
server-side request handling. The configured app base path remains `/sisiq`.

## Environment

Set these variables in the deployment environment (or copy the names into a
local `.env.local` file):

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon/publishable key. Never use a
  service-role key in the browser or a `NEXT_PUBLIC_*` variable.
- `NEXT_PUBLIC_SITE_URL`: public origin, for example `http://localhost:3000`
  locally or the deployed site's origin.
- `NEXT_PUBLIC_BASE_PATH`: `/sisiq` for this deployment; use an empty value
  only if the app is served from the domain root.

The app remains usable as a public corporate site without Supabase values.
Authentication and protected dashboard routes fail closed until the public
Supabase values are configured.

## Supabase URL configuration

In Supabase Authentication > URL Configuration, set the Site URL to the site's
origin and add these Redirect URLs:

- `http://localhost:3000/sisiq/auth/callback`
- `https://YOUR_DOMAIN/sisiq/auth/callback`

Replace `YOUR_DOMAIN` with the actual production host. The same callback handles
Google OAuth, email verification, and password recovery. Supabase project
settings determine whether new accounts require email verification.

## Google OAuth

Enable Google in Supabase Authentication > Sign In / Providers and enter the
Google OAuth client ID and client secret in the Supabase dashboard. Configure
the authorized redirect URI shown by Supabase (normally
`https://<project-ref>.supabase.co/auth/v1/callback`) in Google Cloud. The
Google client secret belongs only in Google Cloud/Supabase provider settings,
not in this repository.

## Run and deploy

Run locally with `npm run dev`. Deploy using a Next.js server-compatible
platform (`npm run build` followed by `npm run start`); do not deploy this
version as a static export. Add the configured callback URLs to the Supabase
allowlist before testing OAuth or email links.
