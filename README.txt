EVERYONE'S MUSIC — WEBSITE STARTER

WHAT THIS PACKAGE IS
A responsive public-facing website starter for EVERYONE'S MUSIC, branded in black and green and attributed to OWNED BY RYLO23K. It includes a landing page, a basic browser audio preview studio, a $5/month EVERYONE'S MUSIC+ membership presentation, and starter privacy/terms pages.

IMPORTANT — NOT A COMPLETE PRODUCTION PLATFORM
This is the first website stage, not a BandLab replacement yet.
- Login/signup screens are placeholders. No real user accounts are created.
- Audio import/playback and microphone recording work locally in a compatible browser on HTTPS or localhost.
- The project export currently saves project metadata, not the audio tracks.
- No cloud storage, global song publishing, public user profiles, payment processing, premium entitlement, advanced autotune, professional mastering, MIDI piano roll, or live collaboration is active.
- The membership price is presented as planned only. No payments are collected.
- Privacy and Terms pages are starter drafts and must be completed/reviewed before launch.

HOW TO PREVIEW
1. Unzip this folder.
2. Open index.html in a modern browser.
3. For microphone recording, use a secure HTTPS host or localhost and allow microphone access.

HOW TO PUBLISH
You can publish the static preview on GitHub Pages:
1. Sign in to GitHub and create a new public repository named everyones-music.
2. Upload index.html, styles.css, app.js, privacy.html, terms.html.
3. Open repository Settings > Pages.
4. Under Build and deployment, select Deploy from a branch, choose main and /(root), then Save.
5. Wait for GitHub Pages to publish. Your URL will be shown in Settings > Pages.

BEFORE REAL ACCOUNTS
Create a Supabase project under your own email/account. Then configure Supabase Auth, PostgreSQL tables, Row Level Security policies, and private media storage. Never place a Supabase service-role key in frontend code. The public anon key can be used in the browser only with correctly configured RLS policies. The included schema is a starting point, not a complete production security review.

BEFORE PAYMENTS
After the site is published and has accurate owner/contact details, terms, privacy, and membership information, create your Stripe account. Use Stripe-hosted Checkout and Billing for $5/month recurring membership. The Stripe secret key and webhook secret must remain server-side (for example, in Supabase Edge Functions or another trusted backend), never in index.html or app.js. Verify Stripe webhook events server-side before granting Premium access.

OWNER CHECKLIST
- Replace YOUR_SUPPORT_EMAIL with a real support email in index.html, privacy.html, and terms.html.
- Complete privacy, terms, community rules, copyright/takedown, refund/cancellation and contact details.
- Create and control your own GitHub, hosting, Supabase and Stripe accounts.
- Do not advertise unavailable features as live.
