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

Calgary and Kelowna refresh on Thursdays at 13:15 and 13:45 UTC. D1 retains roughly one
year of flyer snapshots for those two codes only. Other codes go to Flipp on demand.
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

## Aisles and the combined catalogue

**Find groceries** searches every loaded source together: flyers, confirmed offers,
online checks, Chrome captures, shopper reports and the BC price book (loaded on open).
Use the price menu to show only flyer or only regular prices. BC shelf prices are
labelled as reference only outside BC and rank after local offers.

`shelf-prices.json` holds current online listings (Walmart, London Drugs, Well.ca,
Healthy Planet) for about 245 everyday search terms from Flipp's search feed.
Refresh it with `node backend/refresh-shelf.mjs`. The **Refresh shelf prices** GitHub Action
does this every Thursday and commits the file to main. It keeps the previous file
if the run is incomplete. **Search more stores** sends the typed words and postal
code through the Worker's POST /search to Flipp for flyer and online prices on any
product. It needs the updated Worker to be deployed. Superstore and Walmart refuse
direct automated page checks, so expect few results from the monthly link check.
Use the Chrome collector for Superstore, No Frills and Save-On-Foods shelf prices.

Each product gets one aisle and one type from its name, for example
Dairy & eggs → Cheese. The rules are `aisleRules` in index.html, first match wins.
Put a specific rule above a general one, then add the product to test/aisles.mjs.
Names that match nothing go to Other.
A search shows only the type it names, so eggs lists eggs and egg whites lists egg
whites. Photos load live from the Flipp feed while you search; their links expire, so
none are saved, and products without one show an aisle icon. A button below the results shows other products that mention the words. The copied shopping list is grouped by aisle.

## Shopping

Shop online opens a product search. Customers add products and complete
checkout on the retailer site. Copy list includes basket quantities,
unconfirmed flyers and outstanding recipe ingredients.

## Automatic price checks

On first activation the Worker attempts Calgary and Kelowna flyers, then community
reports and the product list. The minute trigger claims up to four product links
at a time in D1 and stops requesting products when the monthly list is exhausted.
A new pass begins on the first of the month at 09:00 UTC. Thursday flyer triggers
run at 13:15 UTC for Calgary and 13:45 UTC for Kelowna.

The list uses 1,896 distinct direct product links from the
[Weekday Fork product index](https://github.com/ameerhamzagh3-png/weekday-fork-prices/blob/main/muse/known-products.csv).
Search pages and duplicates are excluded. These links cover a subset of each chain.
GET /catalogue separates this month's attempts, usable prices and explicit regular
prices. Dated older prices remain visible until rechecked. A blocked or ambiguous
response counts as an attempt only. Online prices may differ from branch prices.

## Page layout

Three tabs. List opens first: type what you need, choose a kind or size, and its price at
every store appears. Browse has search, aisles and product cards. More has
nearby stores, price sources and raw flyers. The list is saved on the device.
Ended flyer deals are hidden, and the page fetches new flyers when most have ended.

## Comparing a whole list

The code between `// Basket start.` and `// Basket end.` holds brands, food preferences and
the sums. `compareLine` finds one offer per store for the amount needed. **Where to shop**
then shows the cheapest price for each item at any number of stores, or one store ranked by
how many items it has a price for, then by total.

- Sizes must match within 15%, or several smaller packs are counted. Fresh food compares per lb.
- A price with no size is marked `*` and is left out of totals when it looks like a different amount.
- Items of a different kind (margarine for butter) are listed but never counted.
- "Only this brand" starts on when a brand is typed. Off, it accepts other brands of the same food.
- Food preferences go by words in the product name and only affect foods they matter for.
- A store between flyers uses its next flyer if that starts within three days, marked "Starts".
- In Alberta, BC price book entries fill gaps as labelled estimates. A preference turns this off.

## Superstore

Superstore's website refuses automated requests, so this project does not read it. Its shelf
prices come from a workbook that the shopper collects and supplies. Convert it with:

    python3 backend/import_superstore.py prices.xlsx

That writes `superstore-prices.json`, one list per city, and leaves other cities alone. A sheet
named Calgary, Edmonton or Vancouver is read. The app shows the Alberta list in Alberta and the
BC list in BC. Until there is a BC list, BC uses the flyer, shopper reports and the price book.
Weighed food is priced per lb. Multi-buy deals and limits are applied to the quantity on the list.
The store's own category decides the aisle, and the product name picks the type within it.
Prices are a snapshot of one branch on the day shown and do not refresh by themselves.

## Price graphs

A product with two or more known prices has a **Price graph** link in Browse and in the open list
item. Each line is one store branch, because branches can charge different prices on the same day.
`price-history.json` holds the days each store was checked and the prices that moved. The scheduled
refresh and `backend/import_superstore.py` update it. A product with no entry has not changed.

**More > Import prices** also accepts a `.csv` with these columns: retailer, store_label, sku,
product_name, price and price_captured_at, plus optional brand, size, department, regular_price,
unit_price and unit_price_per. Imports stay on the device and are never published. Importing a
later file keeps the earlier prices, so those graphs grow too.

## Brand-wide sales

A flyer line that names a brand without a flavour is treated as covering its whole
line in that size. Pepsi deals also answer searches for 7UP, Mountain Dew, Crush,
Schweppes and Dr Pepper; Coca-Cola deals answer Sprite, Fanta, Canada Dry and A&W.
Chip, sports drink, ice cream and yogurt brands cover all their flavours. Cards say
"usually", because flyers rarely list every item. Edit `families` in `index.html`.

## How search works

1. Plain language is read first: "cheap", "under $5", "on sale", "without", "no gluten".
2. The words are matched, including the word still being typed, everyday names
   ("scallions", "TP") and brand-wide sales.
3. With no match, likely typos are fixed. After that, less important words are dropped,
   and the page says so.
4. Results are limited to the kind of product named. The food itself comes before
   prepared kinds and before products that only mention it. The chosen sort applies
   within each group.

## Alberta and BC coverage

- `backend/regions.mjs` lists 31 cities. `backend/refresh-flyers.mjs` gathers their
  grocery and drugstore flyers, plus Open Prices shopper reports from the past 90 days,
  into `flyer-prices.json`. It also searches the feed for about 60 common foods, because
  only search results say "per lb" or "2 for". These join flyer rows by item id, as `sold`.
- `backend/refresh-shelf.mjs` gathers online prices into `shelf-prices.json`.
- The "Refresh prices" workflow runs both on Monday, Thursday and Friday at 14:17 UTC.
- The page can show one city or a whole province. In a province view, a deal names its
  cities when it does not cover all of that store's cities.
- BC areas also load the Weekday Fork price book, with in-store prices at nine Metro
  Vancouver stores. There is no equivalent source for Alberta.

## Stores near you and the postal map

`places.json` holds 351 Alberta and BC postal areas (the first three characters) with a
centre point, and about 4,000 grocery stores, markets and drugstores. `postal-shapes.json`
holds area outlines for the map. Both come from Overture Maps places. The outlines are
inferred from business addresses, so they are approximate and not Canada Post boundaries.

To rebuild, install the Python packages `pyarrow requests shapely scipy numpy`,
create a `work` folder, update the release date in `backend/places/*.py`, and run steps
1 to 5 from the repository root.

The page works out distances on the device. Only the three-character area is remembered.
The map uses Leaflet (`vendor/`) with OpenStreetMap tiles, loaded when the map is opened.

## Page layout and loading

- **List** builds the list. **Shop** shows where to buy it and lets shoppers tick items off. **Browse** searches every price. **More** holds preferences, nearby stores and imports.
- At startup the page waits for every price source, up to 7 seconds, then builds the catalogue once (`settle`). Later sources rebuild it as they arrive.
- `sw.js` keeps the last copy of the page and prices for poor signal. The network always comes first.
- **More > Import prices** accepts a Market List export, or JSON Lines from a Superstore scraper that the shopper runs themselves. The files stay on their device. This project does not run that scraper, because the store's site refuses automated requests.

## T&T Supermarket

`tnt-prices.json` holds T&T's own online prices, from a workbook a shopper collected. To replace it:

```
python3 backend/import_tnt.py prices.xlsx
```

- T&T's site has one online price list. The Calgary and Vancouver sheets were identical, so the app shows one "Online" price and a branch may differ.
- Fresh food such as "Fresh Banana (~3lbs)" is priced per pound. The weight is only what a usual piece or bag weighs.

## Instacart

`instacart-calgary.json` and `instacart-vancouver.json` hold Instacart's prices for about 30 stores, from workbooks a shopper collected. The app loads the file for the province in use. To replace them:

```
python3 backend/import_instacart.py part1.xlsx part2.xlsx
```

- Instacart sets these prices per store. Some match the shelf (No Frills, FreshCo) and some are higher (about 11% at Safeway and Superstore, 5% at Walmart), so every one carries an Instacart badge. Preferences can turn them all off.
- Where the store's own price is known it is used instead: all of Calgary Superstore, all of T&T, and matching Walmart products.
- Instacart lists a 24-pack as "355 ml". The importer works out the pack from the unit prices at every store. When it cannot tell, the size is left out rather than guessed.
- The workbooks give no collection date, so the date is the day the workbook was made.
- The Instacart mark comes from Simple Icons (CC0). It belongs to Instacart, which does not sponsor or endorse this app.
## Store comparison

The Home tab compares 30 everyday items across every store in the chosen area. `topItems` in `index.html` lists each item with its search, amount, and the words it must and must not contain. Each store's lowest matching price counts, packs of nearly the same size are evened out to one amount, and prices far from the usual are left out as a different product. Stores are ranked by the total for the items all of them have, and a store missing too many is named but not ranked. `test/top.mjs` covers the sums.

The section also shows what Instacart adds. The first figure buys each item at its cheapest Instacart store and compares that with the cheapest price anywhere. The others compare the same brand and size at one store, on Instacart and at the store's own price. Where the app uses a store's own prices, `import_instacart.py` keeps Instacart's prices for just these items under `also`, chosen by `backend/compared-items.mjs`.

## Meal planner and pantry

`recipes.json` holds well-rated dinners from three recipe sites: title, link, rating, servings, time and each ingredient as a food and a weight in grams. The cooking steps and photos stay on the recipe's own site. `node backend/refresh-recipes.mjs` collects it, about one page a second. Budget Bytes, RecipeTin Eats and Cookie and Kate ask AI tools not to read their pages, so they are left out. `backend/foods.mjs` reads the ingredient lines. A recipe with a needed ingredient it cannot read is left out, so a meal never looks cheaper than it is.

A meal's price is the cost of the amounts used, which decides whether it is under $10, $15, $25 or $40. The week's total is for full packages, less what is in the pantry. The planner counts only what each meal adds to the bill, so meals that use up the same packages are preferred. Both are priced for the chosen number of stops, one store unless changed. `bestStops` finds the cheapest stores for 1 to 5 stops, and the Shop tab uses it too. A food those stores have no price for is estimated from the middle of the other stores and named on the page. Items added to the list keep the amount needed, and each store is matched with its nearest package size. Adding food to the pantry takes it off the shopping list if a meal plan or recipe put it there. Items typed in by hand stay. The plan and the pantry stay on the device. `test/meals.mjs` covers the sums.
