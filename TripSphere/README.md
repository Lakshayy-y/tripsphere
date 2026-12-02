# TripSphere — Smart Travel Planning & Destination Discovery

TripSphere is a responsive travel-planning web application built with React, Vite and a Cloudflare Pages-compatible project structure. It includes destination discovery, trip management, day-wise itinerary planning, budget tracking, packing checklists, a travel journal and live destination weather.

## Current implementation

- React + Vite single-page application.
- Responsive editorial-style UI with light/dark themes.
- Destination catalogue with search, category filters, sorting and favourites.
- Trip CRUD (create/delete), itinerary activity management, expense tracking, journal entries and packing checklist.
- Browser-local persistence for the interactive demo (`localStorage`). Data is specific to the browser and origin.
- Open-Meteo weather integration and OpenStreetMap destination coordinates in the catalogue.
- Cloudflare Pages Functions API starter with D1 schema for accounts, sessions, trips, expenses, activities, journal entries, packing items and favourites.

> **Important architecture note:** The current UI runs immediately in browser-demo mode and persists its workspace in localStorage. The D1 API and schema are included as a Cloudflare backend foundation, but the UI's demo data store is not yet synchronized with those API endpoints. Do not treat browser-local demo storage as secure multi-user production storage. Before real public account use, complete and test the UI-to-API integration, configure D1, review authentication/security, and add production monitoring/rate limits.

## Tech stack

- React, Vite, JavaScript ES modules
- React Router, Lucide React, Recharts, React Hot Toast
- React Leaflet / Leaflet dependencies included for map expansion
- Cloudflare Pages + Pages Functions + D1 migration starter
- Open-Meteo API for weather
- OpenStreetMap destination coordinates

## Run locally

```bash
npm install
npm run dev
```

Vite will print the local development URL.

## Production build

```bash
npm run build
```

The generated static site is in `dist/`.

## Deploy the frontend to Cloudflare Pages

1. Push this repository to your GitHub account.
2. In Cloudflare Dashboard, open **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the repository and production branch.
4. Framework preset: **Vite**.
5. Build command: `npm run build`.
6. Build output directory: `dist`.
7. Save and deploy.
8. `public/_redirects` provides SPA fallback routing.

Alternatively, install dependencies and authenticate Wrangler:

```bash
npx wrangler login
npm run build
npx wrangler pages deploy dist --project-name tripsphere
```

Create the Pages project in Cloudflare before the first CLI deployment if prompted.

## Optional Cloudflare D1 backend setup

The project includes `functions/api/[[path]].js`, `migrations/0001_initial.sql`, and `wrangler.jsonc` as a D1-backed Pages Functions foundation.

1. Create a D1 database in Cloudflare Dashboard or run:

```bash
npx wrangler d1 create tripsphere-db
```

2. Copy the returned database ID into `wrangler.jsonc` in place of `REPLACE_WITH_YOUR_D1_DATABASE_ID`.
3. Apply the migration to the remote database:

```bash
npx wrangler d1 migrations apply tripsphere-db --remote
```

4. For local development with Pages Functions and D1, use Wrangler Pages dev with a local D1 database after configuring the binding. Consult current Cloudflare Pages Functions and D1 documentation for the current local workflow.
5. Redeploy Pages after binding/configuration changes.

The API starter currently exposes:

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET|POST /api/trips`, `PUT|DELETE /api/trips/:id`
- `GET|POST /api/expenses`, `DELETE /api/expenses/:id`
- `GET|POST /api/activities`, `DELETE /api/activities/:id`
- `GET|POST /api/journal`, `DELETE /api/journal/:id`
- `GET|POST /api/packing`, `DELETE /api/packing/:id`, `PATCH /api/packing/:id`
- `GET|POST /api/favourites`, `DELETE /api/favourites/:destination_id`

## Environment and secrets

No secret API key is required for the Open-Meteo weather request used by the demo. Never commit `.dev.vars`, passwords, tokens or production secrets. Use Cloudflare secrets/bindings for any future private API credentials.

## Notes

- Weather is live data from Open-Meteo and may be unavailable temporarily.
- Destination budget figures are indicative sample estimates, not live quotes.
- Destination imagery is loaded from Unsplash image URLs; replace with licensed assets before commercial use.
- Browser-local data does not automatically sync between different browsers, devices or deployed origins.
- Authentication API starter should receive a security review and UI integration before production use.

## Suggested next development milestone

Complete frontend authentication screens and connect the existing trip, expense, itinerary, journal and packing views to the D1 API so authenticated data syncs across devices. Add automated tests and end-to-end verification before using real accounts.
