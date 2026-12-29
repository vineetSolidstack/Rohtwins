# Rohtwins

Gym app website: members sign up, follow the owners' programs, log workouts, and get meal plans and a supplement check.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## What is in it

| Screen | What it does |
|---|---|
| Train | Serves the next day of your program, pre-fills weight and rep targets from your last session, rest timer, exercise swaps |
| Meals | Calorie and protein targets, a 7-day plan by diet, food style and budget, meal swaps, weekly grocery list |
| Progress | Strength trend per exercise, body weight, recent workouts |
| Exercises | Library with video and instructions |
| Supplements | Short quiz that only recommends well-evidenced basics |
| Manage content | Owners only: add and edit exercises, video links and programs; export and import as a file |

## Adding your own content

Open **Manage content**. Each exercise takes a name, muscle group, equipment, a video link
(YouTube or a direct video file URL) and instructions. Programs are built from those exercises.

The starter exercises and program live in `src/lib/seed.ts`.

## Accounts and database

Accounts switch on when the site has a Postgres database. Set two environment variables where
the site is hosted (or in `.env.local` for local work; see `.env.example`):

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Connection string of any Postgres database (for example Neon or Supabase) |
| `ADMIN_EMAILS` | Comma-separated emails of the owners, who can manage content |

The tables are created automatically on first use. Then:

1. Open the site and create an account with each owner email **straight away**. Emails are not
   verified yet, so the owner addresses must be registered before the site is shared.
2. Sign in as an owner and open **Manage content** to publish exercises, videos and programs.
3. Members create their own accounts. Their workouts, body weight and meal plan are saved to
   their account and follow them across devices.

Without `DATABASE_URL` the app runs in single-device mode with no sign-in, which is handy for
trying things out.

## Current limits

- No password reset or email verification yet. Both need an email-sending service.
- Videos are added by link (YouTube or a direct file URL). Uploading video files from the
  Manage content screen needs a file storage service.
- If the same account is used on two devices at once, the most recent save wins.
- Meal nutrition figures are estimates.
