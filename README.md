# B's Sweet Treats

Live at https://bssweettreats.elsomlabs.com/ on the Cloudflare Worker `bssweettreats`.
Every push to `main` redeploys it through Cloudflare Workers Builds.

- `public/`: the website (index.html, logo, images)
- `src/worker.js`: handles the order form (`POST /api/order`) and emails each request, with any
  inspiration photos attached. Replying to the email goes straight to the customer.
- `wrangler.jsonc`: Worker settings

## Where order emails go

Orders are sent from `orders@bssweettreats.elsomlabs.com` to the address in the `TO_EMAIL`
variable. Set it in the dashboard: Workers & Pages > bssweettreats > Settings > Variables and
Secrets. That address must be verified under Compute > Email Service > Email Routing >
Destination Addresses, and `bssweettreats.elsomlabs.com` must be onboarded under
Compute > Email Service > Email Sending.

Sending to a verified address is free on every Cloudflare plan.

## Spam

The form has a hidden honeypot field; bots that fill it are dropped without sending.
