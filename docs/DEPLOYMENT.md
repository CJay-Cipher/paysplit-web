# Deploying to Vercel (free tier)

The live site is https://paysplit-web-app.vercel.app. To deploy your own copy: the app is a static single-page build, so deployment is: push to GitHub, import into Vercel, set two environment variables.

## Before you start

- The repository is pushed to GitHub (public).
- You have a free Vercel account (sign in with GitHub).
- Locally, these pass: `npm run lint`, `npm test`, `npm run build`.

## Steps

1. In Vercel choose **Add New... > Project** and import the `paysplit-web` repository.
2. Vercel detects **Vite**. Leave the defaults:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
3. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://paysplit-be-dev-14573850302.europe-west1.run.app` |
   | `VITE_ENABLE_DEMO` | `true` (for the assessment demo; use `false` for anything real) |

4. Click **Deploy**. When it finishes, Vercel shows the site address.
5. Every push to `main` redeploys automatically. Other branches get a preview URL.

`vercel.json` contains the rewrite that sends every path to `index.html`, so refreshing on `/transactions` or opening a deep link works.

## Check the live site

1. Open the URL, sign up with a throwaway email, and sign in.
2. Refresh on `/dashboard` and on `/transactions`. Both should load, not show a 404.
3. Open the browser dev tools Network tab. Requests should go to the API URL above and return 2xx or expected 4xx.
4. With the demo flag on, the dashboard shows **Simulate salary credit**.

## About CORS

The provided API answers requests from other websites (checked with a plain request and with an `Authorization` header from a different origin), so the Vercel URL works directly. If a future API version restricts origins, send the API owners your Vercel domain, or proxy the API through Vercel by adding this rewrite **above** the existing one in `vercel.json` and setting `VITE_API_BASE_URL` to `/`:

```json
{ "source": "/api/v1/:path*", "destination": "https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1/:path*" }
```

## Things to know

- Environment variables are baked in at build time. After changing one in Vercel, redeploy.
- Nothing secret is used. The two variables are public settings.
- The demo button calls the API's own sandbox "simulate credit" endpoint, so it only works against the sandbox.
