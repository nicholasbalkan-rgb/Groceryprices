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

## Free non-flyer sources

Open **Regular prices · Import prices or browse BC**. Load BC prices fetches
[Weekday Fork's public v2 book](https://github.com/ameerhamzagh3-png/weekday-fork-prices)
and store and ingredient metadata on demand. These are third-party reference
prices from specific cities. Per-weight entries may use estimated quantities.
Nearby prices queries [Open Prices](https://prices.openfoodfacts.org/) (ODbL)
for up to 100 recent non-discounted CAD reports within 25 km of either city
centre. Coverage depends on community contributions. Review dates and units.

## Chrome collector 2.0

Unzip market-list-chrome.zip and load the folder from chrome://extensions
with Developer mode enabled. To update an unpacked copy replace its files in
place and press Reload. Reload any open Market List tabs. Rebuild the archive
with `zip -j market-list-chrome.zip extension/*` after editing the source.

Choose your Canadian store on the retailer website and open the extension
on a search, category or product page. Walmart.ca, Superstore, Save-On-Foods
and No Frills start on open. The default label is Online Canada. Stop, set
the branch label and restart for local prices. On other HTTPS stores first
confirm CAD and the store name. Collection watches the current document for
30 minutes or until navigation, tab close or Stop. Reopen on the next page.
Product card layouts vary. Verify names, quantities and prices. Only explicitly
marked regular prices are recorded as regular. The extension does not crawl
the whole site, use account credentials or place orders.

Market List reads local rows directly from the extension on the production
GitHub Pages and Worker pages in the same Chrome profile. Open Regular prices.
No upload is required. Local rows persist until cleared. The optional JSON
export and the manually published market-list-prices.json still work.

## Optional public sync

In Cloudflare open market-list-groceries → Settings → Variables and Secrets.
Create a Secret named MARKET_LIST_PUBLISH_KEY using a unique random password
of at least 32 characters, then deploy. In the extension open Publish
automatically for everyone and enter the same key. Never put this secret in
Git, chat, or the website. The extension keeps it in local Chrome storage
restricted to trusted extension contexts. Disable public sync to remove the
local key. Rotate or remove the Worker secret to revoke access.

Only enable publishing for data you may share. Starting public sync captures
the active page again. New name, SKU, price, regular price, store, branch label
and timestamp records are public. Use a public store label, never a home
address. Old private captures are not bulk uploaded. Failed uploads stay
pending for retry. Disabling sync clears pending uploads. Already published
records remain in D1. GET /collected returns up to 5,000 observations from
the past 90 days. Refresh Market List on other devices to pick up changes.

## Shopping

Shop online opens a product search. Customers add products and complete
checkout on the retailer site. Copy list includes basket quantities,
unconfirmed flyers and outstanding recipe ingredients.

## Automatic price checks

The Worker checks one of 96 public Canadian product links every 15 minutes
at minutes 07, 22, 37 and 52 UTC. Each day covers 24 staple categories at
Walmart, Superstore, No Frills and Save-On-Foods. Product URLs were selected
from [Weekday Fork's product index](https://github.com/ameerhamzagh3-png/weekday-fork-prices/blob/main/muse/known-products.csv).
To replace a discontinued product, update its entry in backend/staples.json,
keeping 96 slots and one chain per quarter-hour within each group.

Open Prices checks Calgary at 11:10 UTC and Kelowna at 12:10 UTC. The existing
flyer schedules run at 13:15 and 13:45 UTC. All four schedules use the existing
Market List D1 binding. No extension or publishing key is needed for these jobs.
D1 keeps roughly 90 days of results. GET /catalogue exposes the past 24 hours.
Regular prices shows the number checked and the number of usable CAD prices.
A scheduled attempt can fail because a retailer blocks access, requires a
chosen branch, redirects, or omits structured prices. Online prices do not
establish local shelf prices. The BC price book loads independently when
Regular prices opens. Its dates and locations refer to the source observations.
