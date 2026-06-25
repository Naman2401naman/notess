# Folder Structure

```text
.
├── prisma/
│   └── schema.prisma
├── public/
│   └── sw.js
├── src/
│   ├── app/
│   │   ├── (app)/
│   │   │   ├── calendar/
│   │   │   ├── journal/
│   │   │   ├── recap/
│   │   │   ├── reminders/
│   │   │   ├── settings/
│   │   │   └── timeline/
│   │   ├── (auth)/
│   │   │   ├── sign-in/
│   │   │   └── sign-up/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/
│   │   │   ├── cron/daily-summary/
│   │   │   ├── cron/reminders/
│   │   │   └── push/subscribe/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── app/
│   │   ├── forms/
│   │   ├── motion/
│   │   └── ui/
│   ├── lib/
│   │   ├── actions/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── services/
│   │   ├── types/
│   │   └── validators/
│   ├── types/
│   ├── auth.ts
│   └── proxy.ts
├── .env.example
├── components.json
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── README.md
├── tsconfig.json
└── vercel.json
```

The app uses route groups to separate public auth pages from authenticated journal pages. Server-only code lives under `src/lib`, client forms live under `src/components/forms`, and route handlers live under `src/app/api`.
