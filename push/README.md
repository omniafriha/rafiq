# rafiq-push

A small Cloudflare Worker that sends Rafiq's reminders as real notifications (Web Push), so they arrive on time even when the app is closed. On iPhone this works for Rafiq added to the Home Screen (iOS 16.4+).

- `worker.js`: `GET /key` (public VAPID key), `POST /save` (subscription, time zone, reminders), `POST /remove`, `POST /test`. A cron every 5 minutes sends what is due.
- `webpush.js`: VAPID + aes128gcm encryption with WebCrypto only. `schedule.js`: which reminders are due.
- Data per phone: the push subscription, the time zone and the reminder list. Nothing else. The VAPID key pair is made on first use and kept in the KV store.

## Deploy

Automatic, from `.github/workflows/deploy.yml` on every push to `main`, once the repository has the secret `CLOUDFLARE_API_TOKEN` (a Cloudflare API token from the "Edit Cloudflare Workers" template). `deploy.mjs` creates the workers.dev subdomain and the KV store if needed, deploys, and passes the worker URL to the site build as `VITE_PUSH_URL`. Without the secret it skips and the app shows that notifications are not ready yet.

Free plan limits are far above what a few phones need.
