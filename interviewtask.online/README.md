# Interview Task Portal

One-time intern interview platform built with Next.js 14 App Router, MongoDB (Mongoose), and Tailwind CSS.

Domain target: [https://interviewtask.online](https://interviewtask.online)

## Features

- Public landing page with CTA and branded experience
- Intern login with one-time credentials and expiry enforcement
- HR login and dashboard to generate intern credentials instantly
- Auto-generated intern credentials:
  - Intern ID format: `IT_[firstname][4digits]`
  - Password format: `[firstname]@[6digits]`
- 72-hour credential validity window
- 4-hour countdown timer after intern acceptance
- Full submission system:
  - Poster confirmation
  - Facebook accounts (2)
  - Instagram pages (2)
  - Quora links (4)
  - Reddit links (4)
  - Facebook group links (10)
  - Optional promo link + platform
- Auto-save system (local + server draft save)
- Toast notifications
- Completion celebration screen
- Role checks for all sensitive routes
- API rate limiting
- Hourly credential cleanup endpoint for Vercel cron

## Tech Stack

- Next.js 14 (App Router)
- React 18
- MongoDB + Mongoose
- Tailwind CSS + custom CSS animations
- Cookie session auth signed with `NEXTAUTH_SECRET`

## Routes

### Pages

- `/` -> Landing page
- `/login` -> Intern login
- `/interview` -> Intern dashboard (protected)
- `/hr/login` -> HR login
- `/hr/dashboard` -> HR dashboard (protected)

### API

- `/api/auth/login` (POST)
- `/api/auth/logout` (POST)
- `/api/auth/session` (GET)
- `/api/hr/add-intern` (POST)
- `/api/hr/interns` (GET)
- `/api/intern/start-timer` (POST)
- `/api/intern/autosave` (POST)
- `/api/intern/submit` (POST)
- `/api/cron/cleanup` (GET)

## Environment Variables

Create `.env.local`:

```bash
MONGODB_URI=mongodb+srv://<username>:<url_encoded_password>@cluster0.meghmzk.mongodb.net/interviewtask?retryWrites=true&w=majority&appName=Cluster0
NEXTAUTH_SECRET=your_long_random_secret
NEXTAUTH_URL=https://interviewtask.online
HR_EMAIL=hrinterviewtask@1234
HR_PASSWORD=hrinterviewtask@7392
```

Note: `#` in MongoDB passwords must be URL-encoded as `%23` in `MONGODB_URI`.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Data Model

`models/Intern.js` includes:

- Identity: `name`, `email`, `phone`
- Credentials: `internId`, `password`, `credentialsActive`
- Timing: `createdAt`, `credentialExpiresAt`, `timerStartedAt`, `timerExpiresAt`
- Status: `hasAccepted`, `submittedAt`, `isCompleted`
- Submission payload object with all required task link fields

## HR Credential Copy Format

Generated in dashboard exactly as:

```text
Your Interview Task Portal Login
ID: [internId]
Password: [password]
Login at: https://interviewtask.online/login
Valid for: 72 hours from now
```

## Optional Promo Message

Use:

```text
check out https://interviewtask.online
```

## Vercel Deployment

1. Push this repository to GitHub.
2. Import project in Vercel.
3. In project settings, keep:
   - Framework Preset: `Next.js`
   - Root Directory: project root (`.`)
   - Build Command: `next build` (default)
4. Set env vars in Vercel Project Settings:
   - `MONGODB_URI`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL`
   - `HR_EMAIL`
   - `HR_PASSWORD`
5. Deploy.

`vercel.json` includes hourly cron setup for cleanup:

```json
{
  "crons": [
    {
      "path": "/api/cron/cleanup",
      "schedule": "0 * * * *"
    }
  ]
}
```

## Security Notes

- Route-level role checks for intern and HR APIs
- Rate limiting per endpoint/IP
- Credential and timer expiry enforcement
- Cleanup endpoint can use optional `CRON_SECRET` bearer token for protection

## Upload Note

For GitHub drag-upload, upload these top-level items directly:

- `app`
- `components`
- `lib`
- `models`
- `public`
- `.env.example`
- `.gitignore`
- `README.md`
- `index.html`
- `jsconfig.json`
- `next.config.mjs`
- `package.json`
- `postcss.config.js`
- `tailwind.config.js`
- `vercel.json`

Do not upload `.env.local`.
