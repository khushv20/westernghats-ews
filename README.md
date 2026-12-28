# Western Ghats Early Warning System

Rebuilt prototype of https://western-ghats-ews.vercel.app/ with a new Rajasthan tab.
Stack: Vite, React, TypeScript, Tailwind, Radix (shadcn-style components).

## Run

```sh
npm install
npm run dev
npm run build
npm test
```

## Tabs

- Western Ghats: clone of the original dashboard. Its 14 projects and 6 alerts are the original sample records. Its admin scraper is a simulation and does not contact PARIVESH.
- Rajasthan: reads `public/data/rajasthan.json`. The file holds environmental and wildlife clearance proposals merged from three PARIVESH pages.

Admin login (demo only, runs in the browser, protects nothing): `admin` / `admin123`.

## Rajasthan data

Sources:

1. https://environmentclearance.nic.in/Staterecord.aspx?State_Name=Rajasthan
2. https://forestsclearance.nic.in/Wildnew_Online_Status_New.aspx
3. https://environmentclearance.nic.in/onlinesearch_parivesh.aspx?pid=ecg&status=NA (state Rajasthan, all years)

The file in the repo is DEMO data from `npm run rajasthan:demo`. Every record is synthetic, and the tab shows a warning banner while `meta.mode` is `demo`.

Load live data:

```sh
NODE_EXTRA_CA_CERTS=./nic-chain.pem npm run rajasthan:scrape
```

Options: `--source ec-state,fc-wildlife,ec-search`, `--max-pages 200`, `--delay 800`, `--timeout 60000`, `--retries 4`, `--out path`.
Slow or dropped connections and HTTP 5xx errors retry with a growing pause. Certificate errors fail at once.
The state record page is a dashboard. The scraper opens its iframe, then every list with a count above zero. These lists are large and slow, so a full run takes a long time.
The online search covers proposals received after 04-07-2014 only, which is the page's default.
A source is marked as failed if it reads fewer rows than the page claims.
The command leaves the existing file untouched if no source returns rows.

TLS: `environmentclearance.nic.in` sends an incomplete certificate chain (the Let's Encrypt intermediate is missing). Save the intermediate and root into `nic-chain.pem`. Do not disable certificate checks. Behind an HTTPS proxy, add `NODE_USE_ENV_PROXY=1`.

Pipeline (`scripts/rajasthan/`):

- `parse.mjs`: reads ASP.NET forms, picks state and year filters by option text, finds the grid, follows the pager.
- `normalize.mjs`: maps column headers by alias, normalises status, sector, date and area (to hectares), keeps unmapped columns under `extra`, scores risk, merges duplicates across sources.
- `scrape.mjs`: CLI. `make-demo.mjs`: demo data.

## Notes

- Do not run `npm audit fix --force`. It downgrades `cheerio` to an old major version and breaks the scraper. The audit findings sit in build tooling and do not affect the scraper's use on public pages.

## Known limits

- The tests use synthetic pages. The live portals can change their layout without notice.
- State record lists hold fewer rows than the dashboard counts. Checked 28 Dec 2026: EC Granted 5546 on the dashboard, 1480 in the list. Year filters on the Withdraw list add up to the list total, not the dashboard total. Some lists return no table at all. The "upto 04-07-2014" option redirects to another page.
- No environmental record in the pull has a proposal number from after 2022. Treat recent state activity as missing.
- The online search has no status column. Status comes from the EC and ToR grant dates.
- Risk level is an indicative screen from sector, area, clearance route and protected-area place names. It is not an impact assessment. Rules are in `assessRisk` in `normalize.mjs`.
- "Recommended" by a committee maps to Under Review, since it is not the final decision.
