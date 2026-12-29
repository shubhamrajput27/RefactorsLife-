# Refactors Life website

Booking for free 30-minute 1:1 sessions, plus videos, blog, topic voting and feedback.

## Run it on your computer

    npm install
    npm run dev

Open http://localhost:3000. The admin page is http://localhost:3000/admin, and its password is `ADMIN_PASSWORD` in `.env.local`.
The first start takes about 15 seconds while the local database is created in `.data`.

## First things to do in admin

1. **My hours:** replace the sample hours (weekdays 7-9 pm, weekends 11 am-2 pm IST).
2. **Blog:** edit or hide the starter post.

## Put it online

1. **Database:** create a project at supabase.com. Click Connect, choose Transaction pooler, copy the address and put your database password in it. This is `DATABASE_URL`. The tables are created on the first visit.
2. **Hosting:** put this folder in its own private GitHub repository and import it at vercel.com.
3. In Vercel, add the settings listed in `.env.example`. Use a new `ADMIN_PASSWORD`, long random text for `SESSION_SECRET` and `CRON_SECRET`, and your real address for `SITE_URL`.

`vercel.json` runs the reminder job every day at about 8 am IST. It emails everyone with a session in the next 24 hours.

## Turn on emails

1. Turn on 2-Step Verification for the Gmail account.
2. Create an app password at myaccount.google.com/apppasswords.
3. Set `GMAIL_USER` and `GMAIL_APP_PASSWORD`.

## Meeting links

- **Simple:** create one Google Meet link and set it as `MEET_LINK`. Every session uses that room, so admit only the person whose turn it is.
- **Automatic, one link per session:**
  1. At console.cloud.google.com, create a project and enable the Google Calendar API.
  2. Set up the OAuth consent screen and publish the app. In "Testing" mode the access stops after 7 days.
  3. Create an OAuth client of type Web application, with the redirect address `https://developers.google.com/oauthplayground`.
  4. At developers.google.com/oauthplayground, open the settings, tick "Use your own OAuth credentials" and enter the client ID and secret.
  5. Authorise `https://www.googleapis.com/auth/calendar.events` with your Google account, then exchange the code for tokens.
  6. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN`.

Session types, length, notice period and social links are in `lib/config.ts`.
