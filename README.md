# clock

A stopwatch that logs clock-ins. Start it, and it keeps counting until you stop it, even across reloads and devices. Sessions land in a read-only history sidebar collapsed by day with daily totals, alongside a heatmap of hours clocked per day that expands to the full year. Only the password holder can start, stop, or delete clock-ins.

![clock running, with the history sidebar and activity heatmap open](docs/screenshot.png)

Expanded, the heatmap reads like a GitHub contribution graph. Hover a day for its total.

![full-year activity heatmap](docs/activity.png)

On a phone the history slides over the clock.

<p>
  <img src="docs/mobile.png" alt="clock running on a phone" width="280">
  &nbsp;
  <img src="docs/mobile-history.png" alt="history and heatmap on a phone" width="280">
</p>

<sub>Screenshots use made-up sessions.</sub>

## Stack

- [Preact](https://preactjs.com) and [Vite](https://vite.dev) for the page.
- A [Hono](https://hono.dev) Cloudflare Worker for the API, serving the built page as static assets.
- Workers KV for storage: one `active` key for the running session, one `sessions` key for the history.
- A Workers rate limit binding on the password-protected routes (20 requests per minute per IP).

## API

| Route | Auth | Does |
|---|---|---|
| `GET /api/state` | none | Returns the running session, the history, and server time |
| `POST /api/auth` | password | Returns `204` if the password is right |
| `POST /api/clock/start` | password | Starts a session, `409` if one is running |
| `POST /api/clock/stop` | password | Stops the session and adds it to the history |
| `DELETE /api/sessions/:id` | password | Deletes a recorded session, `404` if unknown |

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
