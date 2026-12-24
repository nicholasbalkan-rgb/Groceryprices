# Market List

The GitHub Pages copy works on its own with two saved areas and pasted recipes.
The Cloudflare Worker serves the same page with live controls at its own root URL.

## Deploy on a separate Cloudflare Free account

Use a dedicated account with Workers Free, a workers.dev subdomain and no existing resources.
Do not attach custom domains, shared databases or paid plans. Use Node 24 and run
these commands from the repository root.

```sh
npm ci
npm test
npx wrangler login
npx wrangler whoami
npm run deploy
```

Check the selected account before deploying. Allow Wrangler to provision a new
D1 database named market-list-flyers for DB. Keep the generated database ID in
wrangler.toml for future deployments. If automatic creation is unavailable,
run `npx wrangler d1 create market-list-flyers` and add the returned database_id
under [[d1_databases]]. No API token belongs in the repository.

Open the printed Worker URL. Test **Load latest local flyers**, check the date
and stores, and try a supported public HTTPS recipe with Recipe JSON-LD.
If these work, connect GitHub Pages using the actual Worker URL.

```sh
node backend/connect.mjs https://market-list-groceries.YOUR-SUBDOMAIN.workers.dev
git diff -- index.html
git add index.html
git commit -m "Connect Market List to its Worker"
git push origin HEAD:main
```

## Local verification

Run `npm run dev` and open the printed address. Local D1 is isolated.
GET /health initializes the table. POST JSON to /market with postal, /recipe
with url, or /history with postal and optional day (YYYY-MM-DD).
Use `npx wrangler deploy --dry-run` to check bundling.

## Limits and privacy

Calgary and Kelowna refresh at 13:15 and 13:45 UTC. D1 retains roughly one
year of daily flyers for those two codes only. Other codes go to Flipp on demand.
Recipe URLs go to the selected publisher. Personal basket history stays in
browser storage. The app starts with saved data so a refresh never silently
replaces a shopping list. Fresh flyer prices require package confirmation.
The original distance directory only covers some branches.

The unofficial Flipp feed may change or block requests. Verify provider terms
and availability before public use. Each lookup samples up to 32 grocery flyers
and about 6,000 offers. Partial results and failed reads are possible. Recipe
links require supported publishers and accessible structured ingredients.
Free-tier CPU, request and storage limits apply. Check Worker logs for failed
scheduled runs. The saved areas and manual ingredient entry work offline from
the downloaded HTML.

## Regular and sale prices

Open **Check regular & sale prices** to check a public Canadian product link
or enter shelf prices. POST /price accepts JSON with a url field. The Worker
fetches the canonical product path without query parameters or store cookies.
It accepts a single CAD Product offer in JSON-LD from supported retailers.
The result is an online price, which can differ from a local shelf price.
Redirects, login walls, missing markup and ambiguous offers may prevent lookup.
A regular price must be explicitly supplied. Flyer rows keep the first six
fields unchanged and use index 6 for optional regular cents. Old snapshots
do not contain these values. Compare totals for identical quantities.
