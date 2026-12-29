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
| Chat | One community room for all members. Owners can remove messages and mute members |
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

## Password reset

Members can reset a forgotten password by email once the site can send mail. Any SMTP service
works (Resend, Brevo, Postmark, Gmail and others).

| Variable | What it is |
|---|---|
| `SMTP_URL` | The mail service's SMTP address with its login, for example `smtps://user:password@smtp.example.com:465` |
| `MAIL_FROM` | The sender, for example `Rohtwins <no-reply@yourdomain.com>` |
| `APP_URL` | The site's public address, for example `https://yourdomain.com`. Reset links point here |

The link works once and expires after 1 hour. Using it signs the account out on every other
device. Without these settings the "Forgot your password?" link is hidden.

## Video upload

Owners can upload video files from **Manage content** once the site has file storage. Any
S3-compatible service works; Cloudflare R2 suits video because it does not charge for bandwidth.

| Variable | What it is |
|---|---|
| `S3_BUCKET` | Bucket name |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | An API key that can write to the bucket |
| `S3_ENDPOINT` | The service's S3 address (R2: `https://<account-id>.r2.cloudflarestorage.com`). Leave empty for AWS S3 |
| `S3_REGION` | `auto` for R2 (the default), or the AWS region |
| `S3_PUBLIC_URL` | The public address files are read from (R2: the bucket's public or custom domain) |

Two things to set on the bucket itself:

1. **Public read access**, so members can play the videos.
2. **A CORS rule** allowing `PUT` with the `Content-Type` header from your site's address, so the
   browser can upload directly to storage.

Videos can be MP4, WebM or MOV, up to 500 MB each. Without these settings the upload button is
hidden and videos are added by link.

## Current limits

- No email verification at sign-up yet.
- Chat is one room, text only, and checks for new messages every 4 seconds. There are no
  private messages, notifications or word filters.
- Replacing or deleting an exercise does not delete its old video file from storage.
- If the same account is used on two devices at once, the most recent save wins.
- Meal nutrition figures are estimates.
