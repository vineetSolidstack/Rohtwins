# Rohtwins

Gym app website: workout logging, programs, meal plans, a supplement check and an AI coach.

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
| Coach | AI coach chat that knows your profile and recent workouts |
| Progress | Strength trend per exercise, body weight, recent workouts |
| Exercises | Library with video and instructions |
| Supplements | Short quiz that only recommends well-evidenced basics |
| Manage content | Add and edit exercises, video links and programs; export and import as a file |

## Adding your own content

Open **Manage content**. Each exercise takes a name, muscle group, equipment, a video link
(YouTube or a direct video file URL) and instructions. Programs are built from those exercises.

The starter exercises and program live in `src/lib/seed.ts`.

## Coach setup

The coach needs a Claude API key on the server. Copy `.env.example` to `.env.local` and fill it in:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

On a host such as Vercel, add `ANTHROPIC_API_KEY` as an environment variable. Without a key the
rest of the app works and the coach shows a "not switched on" message.

## Current limits

- All data (logs, plans, content) is saved in the browser on one device. There are no accounts yet.
  `src/lib/store.ts` is the single place to connect a real database.
- `/api/coach` has no login or rate limit yet. Add both before sharing the site publicly, or anyone
  can run up API cost.
- Group chat between members needs accounts and a database, so it is not built yet.
- Meal nutrition figures are estimates.
