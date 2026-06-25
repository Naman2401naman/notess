# Diary

A production-grade private diary built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Prisma, PostgreSQL, Auth.js, Zod, React Hook Form, Web Push, cron route handlers, and OpenAI-compatible AI service abstractions.

The product direction is a premium notebook-like editor: subtle paper texture, ruled page layout, soft stacked-paper shadows, ink color controls, marker controls, autosave, and calm mobile-first typography.

## Build Order

This project is organized according to the requested build order:

1. Final folder structure: [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md)
2. Package and dependency setup: [package.json](package.json)
3. Prisma schema and database configuration: [prisma/schema.prisma](prisma/schema.prisma), [src/lib/db/prisma.ts](src/lib/db/prisma.ts)
4. Auth.js authentication and protected routes: [src/auth.ts](src/auth.ts), [src/lib/auth/config.ts](src/lib/auth/config.ts), [src/proxy.ts](src/proxy.ts)
5. Main layout, theme system, notebook design system: [src/app/layout.tsx](src/app/layout.tsx), [src/app/globals.css](src/app/globals.css)
6. Diary editor with autosave, mood tags, pen colors, marker controls: [src/components/forms/journal-editor.tsx](src/components/forms/journal-editor.tsx)
7. Timeline and calendar pages: `src/app/(app)/timeline`, `src/app/(app)/calendar`
8. Reminder settings and browser permission flow: [src/components/forms/reminder-form.tsx](src/components/forms/reminder-form.tsx), [src/components/forms/push-manager.tsx](src/components/forms/push-manager.tsx)
9. Service worker and push subscription handling: [public/sw.js](public/sw.js), [src/app/api/push/subscribe/route.ts](src/app/api/push/subscribe/route.ts)
10. AI summary abstraction: [src/lib/services/ai.ts](src/lib/services/ai.ts)
11. Image generation abstraction: [src/lib/services/images.ts](src/lib/services/images.ts)
12. Daily recap page with summary and image: `src/app/(app)/recap`
13. Loading, empty, retry, and error states: `src/app/(app)/loading.tsx`, `src/app/(app)/error.tsx`, [src/components/app/empty-state.tsx](src/components/app/empty-state.tsx)
14. Animation, responsiveness, accessibility: [src/components/motion/fade-in.tsx](src/components/motion/fade-in.tsx), editor toolbar focus states, reduced motion CSS
15. Setup and deployment docs: this README

## Requirements

- Node.js 20.9 or newer
- PostgreSQL database
- npm

## Setup

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
copy .env.example .env.local
```

Set at minimum:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/diary"
AUTH_SECRET="replace-with-openssl-rand-base64-32"
AUTH_URL="http://localhost:3000"
```

Generate the Prisma client:

```bash
npm run db:generate
```

Push the schema to a development database:

```bash
npm run db:push
```

Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

`DATABASE_URL`: PostgreSQL connection string.

`AUTH_SECRET`: Auth.js secret. Generate with `openssl rand -base64 32`.

`AUTH_URL`: Base URL for Auth.js callbacks, usually `http://localhost:3000` locally.

`OPENAI_API_KEY`: Optional key for summary generation.

`OPENAI_BASE_URL`: Optional OpenAI-compatible chat completions base URL. Defaults to `https://api.openai.com/v1`.

`OPENAI_MODEL`: Optional chat model. Defaults to `gpt-4.1-mini`.

`IMAGE_API_KEY`: Optional key for image generation.

`IMAGE_BASE_URL`: Optional OpenAI-compatible image API base URL. When absent, image generation is clearly skipped.

`IMAGE_MODEL`: Optional image model. Defaults to `gpt-image-1`.

`CRON_SECRET`: Bearer token required by cron route handlers in production.

`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: Web Push VAPID configuration.

## Architecture Notes

Authenticated pages live in `src/app/(app)` and are protected by `src/proxy.ts` for early redirects. Server components and server actions still call `requireUser()` so proxy is not the only security boundary.

Diary content is sanitized in `src/lib/services/security.ts`. Server actions validate user input with Zod before writing. Diary entries are scoped by `userId` in every mutation and query.

Prisma models separate core concerns:

- `DiaryEntry` stores the private entry, plain text, mood, date, and draft state.
- `EntryTag` stores per-entry tags as indexed rows.
- `DailySummary` stores one summary per user per date.
- `GeneratedImage` stores images attached to a summary or date.
- `ReminderPreference` stores per-user reminder and recap settings.
- `PushSubscription` stores browser subscriptions per user.
- `AIJobLog` is ready for provider audit, retry tracking, and background job observability.

Service abstractions live in `src/lib/services`:

- `ai.ts`: OpenAI-compatible summary generation.
- `images.ts`: OpenAI-compatible image generation.
- `notifications.ts`: Web Push delivery.
- `scheduler.ts`: cron-safe daily summary and reminder jobs.

Placeholders are explicit:

- `rateLimitPlaceholder()` marks where a real Redis or database-backed limiter should be added.
- Image generation returns `null` and logs a skipped state when image env vars are not configured.
- `logger.ts` is a console-backed logging shim intended to be replaced by structured logging in production.

## Database

Useful scripts:

```bash
npm run db:generate
npm run db:push
npm run db:migrate
npm run db:studio
```

Use `db:push` for quick local iteration and `db:migrate` when you want checked-in migrations.

## Web Push

The browser permission flow is in the reminder settings page. The client registers `public/sw.js`, subscribes with the public VAPID key, and posts the subscription to `/api/push/subscribe`.

Generate VAPID keys with a compatible tool such as `npx web-push generate-vapid-keys`, then add them to `.env.local`.

## Cron Jobs

`vercel.json` schedules:

- `/api/cron/reminders` daily at 09:00 UTC on Vercel Hobby
- `/api/cron/daily-summary` daily after midnight

For manual local testing:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily-summary
```

## Deployment

1. Create a PostgreSQL database.
2. Add all required environment variables to Vercel.
3. Deploy the app to Vercel.
4. Run Prisma migration or push against the production database from your deployment workflow.
5. Configure VAPID keys if browser reminders should be enabled.
6. Configure AI provider keys if summaries or images should be generated.

## Verification

Run:

```bash
npm run lint
npm run build
```
