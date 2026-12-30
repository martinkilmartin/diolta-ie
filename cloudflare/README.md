# díolta.ie on Cloudflare Pages

Plain HTML, CSS and one Pages Function. No build step and no dependencies.

Pages project settings:

- Production branch: `master`
- Root directory: `cloudflare`
- Build command: `exit 0`
- Build output directory: `public`

The contact form answers with an error until these are set as variables and
secrets in the Pages project: `SENDPULSE_ID`, `SENDPULSE_SECRET`,
`CONTACT_FROM_EMAIL`, `CONTACT_FROM_NAME`, `CONTACT_TO_EMAIL`,
`CONTACT_TO_NAME`.

The old site limited repeat requests with Upstash. Here that is a Cloudflare
rate limiting rule on `/api/contact`, set in the dashboard.

Test: `cd cloudflare && node --test`
