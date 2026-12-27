#!/usr/bin/env node
// Pulls Rajasthan records from the three PARIVESH sources and writes public/data/rajasthan.json.
//
//   node scripts/rajasthan/scrape.mjs [--source ec-state|fc-wildlife|ec-search|all]
//        [--max-pages 200] [--delay 800] [--timeout 60000] [--retries 4] [--out public/data/rajasthan.json]
//
// TLS: these hosts send an incomplete certificate chain. Never switch verification off.
// Save the missing intermediate certificate with the root chain to a PEM file and run with
//   NODE_EXTRA_CA_CERTS=/path/to/chain.pem
// Behind an HTTPS proxy, also set NODE_USE_ENV_PROXY=1 (Node 22.21 or newer).
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createHash } from "node:crypto";
import { fetch, Agent, EnvHttpProxyAgent } from "undici";
import { load, readForm, formAction, applyFilters, findSubmit, findGrids, nextPageTarget, claimedTotal, listLinks } from "./parse.mjs";
import { SOURCES, toRecord, mergeRecords } from "./normalize.mjs";

const args = parseArgs(process.argv.slice(2));
const OUT = resolve(args.out ?? "public/data/rajasthan.json");
const MAX_PAGES = Number(args["max-pages"] ?? 200);
const DELAY = Number(args.delay ?? 800);
const TIMEOUT = Number(args.timeout ?? 60000); // government servers are slow. Node's default connect timeout is 10 s.
const RETRIES = Number(args.retries ?? 4);
const WANT = (args.source ?? "all") === "all" ? Object.keys(SOURCES) : String(args.source).split(",");
const BASE = args["base-url"]; // test hook: point the sources at a local mock server
const UA = "westernghats-ews-research-scraper/0.2 (public records, low rate)";

function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith("--")) o[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
  return o;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const poolOptions = { connect: { timeout: TIMEOUT }, headersTimeout: TIMEOUT * 2, bodyTimeout: TIMEOUT * 2 };
const dispatcher = process.env.HTTPS_PROXY || process.env.https_proxy ? new EnvHttpProxyAgent(poolOptions) : new Agent(poolOptions);
const TRANSIENT = /UND_ERR|ECONNRESET|ETIMEDOUT|ECONNREFUSED|EAI_AGAIN|ENOTFOUND|socket|timeout/i;

class Session {
  jar = new Map();
  async request(url, init = {}) {
    await sleep(DELAY);
    const headers = { "user-agent": UA, accept: "text/html,*/*", ...(init.headers ?? {}) };
    if (this.jar.size) headers.cookie = [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
    // Retry slow or dropped connections with a growing pause. Certificate and 4xx errors fail at once.
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(url, { ...init, headers, redirect: "follow", dispatcher });
        for (const c of res.headers.getSetCookie?.() ?? []) {
          const [pair] = c.split(";");
          const i = pair.indexOf("=");
          if (i > 0) this.jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
        }
        if (res.status >= 500 && attempt <= RETRIES) throw new Error(`HTTP ${res.status}`);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
        return { html: await res.text(), url: res.url };
      } catch (e) {
        const code = e?.cause?.code ?? e?.code ?? "";
        const retryable = (TRANSIENT.test(`${code} ${e.message}`) || /^HTTP 5/.test(e.message)) && !/CERT|SIGNATURE|SELF_SIGNED/.test(String(code));
        if (!retryable || attempt > RETRIES) throw e;
        const wait = Math.min(30000, 2000 * 2 ** (attempt - 1));
        process.stderr.write(`  retry ${attempt}/${RETRIES} in ${wait / 1000}s (${code || e.message})\n`);
        await sleep(wait);
      }
    }
  }
  post(url, fields) {
    return this.request(url, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", referer: url },
      body: new URLSearchParams(fields).toString(),
    });
  }
}

// Reads every page of the grid on `page`. Fails if the page claims more rows than were read.
async function readGrid(s, source, page, rows, note) {
  let $ = load(page.html);
  if (!findGrids($, page.url).length) throw new Error("No data table found. The page layout may differ from what the parser expects.");
  const total = claimedTotal($);
  const seen = new Set();
  let read = 0;
  let more = false;
  for (let n = 1; n <= MAX_PAGES; n++) {
    const grid = findGrids($, page.url)[0];
    if (!grid) break;
    const sig = createHash("sha1").update(JSON.stringify(grid.rows.map((r) => r.cells))).digest("hex");
    if (seen.has(sig)) break;
    seen.add(sig);
    for (const r of grid.rows) {
      const rec = toRecord(r.headers ?? grid.headers, r.cells, r.links, source);
      if (rec) {
        rows.push(rec);
        read++;
      }
    }
    note.pages++;
    process.stderr.write(`  ${source.id}: page ${n}, ${read}${total ? ` of ${total}` : ""} rows\n`);
    const next = nextPageTarget($);
    more = Boolean(next);
    if (!next || n === MAX_PAGES) break;
    const fields = readForm($);
    fields.__EVENTTARGET = next.target;
    fields.__EVENTARGUMENT = next.argument;
    page = await s.post(formAction($, page.url), fields);
    $ = load(page.html);
  }
  if (!read) throw new Error("A data table loaded but no row could be read.");
  // Stopping at --max-pages is the user's choice. Any other shortfall is a fault.
  if (total && read < total && !(more && seen.size === MAX_PAGES)) throw new Error(`Read ${read} of ${total} rows.`);
}

const describe = (e) => String(e?.cause?.code ? `${e.message} (${e.cause.code})` : e.message);

async function scrapeSource(source) {
  const s = new Session();
  const note = { id: source.id, name: source.name, url: source.url, fetchedAt: null, rawCount: 0, pages: 0, status: "ok", filtersApplied: [] };
  const rows = [];
  try {
    let page = await s.request(source.url);
    let $ = load(page.html);

    // The state record page shows its counts in an iframe. Each count links to a list.
    const frame = $("iframe[src*='HomeState']").attr("src");
    if (frame) {
      page = await s.request(new URL(frame, page.url).toString());
      $ = load(page.html);
    }
    const lists = listLinks($, page.url);
    if (lists.length) {
      const failed = [];
      for (const [i, list] of lists.entries()) {
        process.stderr.write(`  ${source.id}: list ${i + 1} of ${lists.length}\n`);
        try {
          await readGrid(s, source, await s.request(list.url), rows, note);
        } catch (e) {
          failed.push(`list ${i + 1}: ${describe(e)}`);
          process.stderr.write(`  ${source.id}: list ${i + 1} FAILED ${describe(e)}\n`);
        }
      }
      if (failed.length) throw new Error(`${failed.length} of ${lists.length} lists incomplete. ${failed.join("; ")}`);
    } else {
      // Pages that need a search first (state, year). Apply filters by option text and submit.
      if (source.id !== "ec-state" || !findGrids($, page.url).length) {
        const fields = readForm($);
        const applied = applyFilters($, fields, { state: "Rajasthan" });
        const submit = findSubmit($);
        if (applied.length && submit) {
          fields[submit.name] = submit.value;
          note.filtersApplied = applied;
          page = await s.post(formAction($, page.url), fields);
        }
      }
      await readGrid(s, source, page, rows, note);
    }
    note.fetchedAt = new Date().toISOString();
  } catch (e) {
    note.status = "error";
    note.error = describe(e);
    process.stderr.write(`  ${source.id}: FAILED ${note.error}\n`);
  }
  note.rawCount = rows.length;
  return { note, rows };
}

const results = [];
for (const id of WANT) {
  if (!SOURCES[id]) throw new Error(`Unknown source ${id}`);
  process.stderr.write(`Source ${id}\n`);
  const src = BASE ? { ...SOURCES[id], url: BASE + new URL(SOURCES[id].url).pathname + new URL(SOURCES[id].url).search } : SOURCES[id];
  results.push(await scrapeSource(src));
}

const records = mergeRecords(results.flatMap((r) => r.rows));
const anyOk = results.some((r) => r.note.status === "ok" && r.note.rawCount > 0);
if (!anyOk) {
  process.stderr.write("No source returned rows. Leaving the existing data file untouched.\n");
  process.exit(1);
}
const out = { meta: { mode: "live", generatedAt: new Date().toISOString(), recordCount: records.length, sources: results.map((r) => r.note) }, records };
await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(out, null, 2));
process.stderr.write(`Wrote ${records.length} records to ${OUT}\n`);
