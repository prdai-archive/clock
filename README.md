# clock

A stopwatch that logs clock-ins. Start it, and it keeps counting until you stop it, even across reloads and devices. Every stopped session lands in a history sidebar that anyone can read, with a heatmap of hours clocked per day that expands to the full year. While the clock runs, a quote from your list shows under it, changing every minute. Only the password holder can start or stop the clock.

![clock with the history sidebar open](docs/screenshot.png)

## Stack

- [Preact](https://preactjs.com) and [Vite](https://vite.dev) for the page.
- A [Hono](https://hono.dev) Cloudflare Worker for the API, serving the built page as static assets.
- Workers KV for storage: one `active` key for the running session, one `sessions` key for the history, one `quotes` key for the quotes.
- A Workers rate limit binding on the password-protected routes (20 requests per minute per IP).

## API

| Route | Auth | Does |
|---|---|---|
| `GET /api/state` | none | Returns the running session, the history, the quotes, and server time |
| `POST /api/auth` | password | Returns `204` if the password is right |
| `POST /api/clock/start` | password | Starts a session, `409` if one is running |
| `POST /api/clock/stop` | password | Stops the session and adds it to the history |
| `POST /api/quotes` | password | Adds a quote, body `{ "text": "...", "author": "..." }` (author optional) |
| `DELETE /api/quotes/:id` | password | Deletes a quote |

Send the password as `Authorization: Bearer <password>`. The worker compares it in constant time against the `PASSWORD` secret.

## Run locally

```sh
npm install
echo "PASSWORD=dev" > .dev.vars
npm run dev
```

The dev server runs the worker in `workerd` with a local KV, so the whole app works at the printed URL. Run `npm test` for the unit tests.

## Deploy

```sh
npx wrangler kv namespace create CLOCK   # put the id and your account_id in wrangler.jsonc
npx wrangler secret put PASSWORD
npm run deploy
```

`wrangler.jsonc` attaches the worker to `clock.prdai.dev` as a custom domain. Change `routes` to deploy elsewhere.

## Disclaimer

Provided as is, under the [MIT license](LICENSE). No support, no guarantees, and no responsibility for lost clock-ins or anything else.
