# Cloudflare Pages deployment checklist

## Frontend-only demo deployment

- [ ] Push the `TripSphere` folder to a GitHub repository.
- [ ] Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
- [ ] Choose the repository and branch.
- [ ] Framework preset: Vite.
- [ ] Build command: `npm run build`.
- [ ] Build output directory: `dist`.
- [ ] Deploy and test direct refresh on `/app/explore`, `/app/trips`, `/app/budget`, etc.

## D1 Pages Functions setup (backend foundation)

- [ ] Create D1 database `tripsphere-db`.
- [ ] Replace the placeholder `database_id` in `wrangler.jsonc` with the real ID.
- [ ] Ensure the Pages project has the D1 binding named `DB` pointing to `tripsphere-db`.
- [ ] Apply `migrations/0001_initial.sql` to the remote D1 database.
- [ ] Deploy again and test `GET /api/health`.
- [ ] Test auth and CRUD endpoints with a REST client.
- [ ] Complete UI-to-API integration and security review before enabling real user accounts.

Do not commit Cloudflare tokens, session secrets or `.dev.vars`.
