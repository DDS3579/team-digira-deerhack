# Alaichi — Public Landing Page

Standalone Next.js App Router landing page for **Alaichi**, a kiln-side temperature-monitoring and batch decision-support prototype for cardamom drying.

## Local Development

```bash
cd landing
npm install
npm run dev
```

The landing page runs on [http://localhost:3001](http://localhost:3001).

## Environment Variables

Copy `.env.example` to `.env.local` if you want to point the **Open Dashboard** CTA at a custom URL:

```env
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3000/dashboard
```

When unset, it falls back to `http://localhost:3000/dashboard`.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
