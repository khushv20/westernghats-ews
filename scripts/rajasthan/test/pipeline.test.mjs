import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { load, readForm, applyFilters, findSubmit, findGrids, nextPageTarget, claimedTotal, listLinks } from "../parse.mjs";
import { mapHeaders, parseDate, parseAreaHa, normalizeStatus, normalizeSector, assessRisk, toRecord, mergeRecords, SOURCES } from "../normalize.mjs";
import { start, ROWS } from "./mock-site.mjs";

test("parseDate handles the common PARIVESH-style formats", () => {
  assert.equal(parseDate("05/03/2021"), "2021-03-05");
  assert.equal(parseDate("5-Mar-2021"), "2021-03-05");
  assert.equal(parseDate("2021-03-05"), "2021-03-05");
  assert.equal(parseDate("31/02/2021"), null);
  assert.equal(parseDate(""), null);
});

test("parseAreaHa converts units to hectares", () => {
  assert.equal(parseAreaHa("12.5"), 12.5);
  assert.equal(parseAreaHa("1,200 Ha"), 1200);
  assert.equal(parseAreaHa("2 sq km"), 200);
  assert.equal(parseAreaHa("10000 sq m"), 1);
  assert.equal(parseAreaHa("n/a"), null);
});

test("status and sector normalisation", () => {
  assert.equal(normalizeStatus("EC Granted"), "Approved");
  assert.equal(normalizeStatus("Withdrawn by PP"), "Withdrawn");
  assert.equal(normalizeStatus("Under Process"), "Under Review");
  assert.equal(normalizeStatus("Rejected"), "Rejected");
  assert.equal(normalizeStatus("Recommended by committee"), "Under Review");
  assert.equal(normalizeStatus("Not recommended"), "Rejected");
  assert.equal(normalizeSector("Mining of minerals"), "Mining");
  assert.equal(normalizeSector("", "Solar PV project"), "Renewable Energy");
  assert.equal(normalizeSector("Zzz"), "Other");
});

test("mapHeaders maps aliases once and leaves unknown columns unmapped", () => {
  assert.deepEqual(mapHeaders(["Proposal No.", "Name of Project", "Remarks", "Status"]), ["proposalNo", "title", null, "status"]);
});

test("toRecord keeps unmapped columns under extra and scores risk", () => {
  const rec = toRecord(["Proposal No", "Project Name", "Area (ha)", "Remarks"], ["X/1", "Mine near Sariska sanctuary", "150", "see file"], ["http://d/1"], SOURCES["ec-state"]);
  assert.equal(rec.sector, "Mining");
  assert.equal(rec.areaHa, 150);
  assert.equal(rec.extra.Remarks, "see file");
  assert.equal(rec.riskLevel, "Critical");
  assert.ok(rec.riskReasons.some((r) => /Sariska|sariska/.test(r)));
  assert.equal(rec.sourceUrls[0], "http://d/1");
});

test("assessRisk lists overlapping place terms once", () => {
  const r = assessRisk({ sector: "Mining", clearanceType: "Environmental", areaHa: 1, title: "Mine near Desert National Park", location: "", district: "", proponent: "" });
  assert.ok(r.reasons.some((x) => x === "Mentions desert national park (+2)"), r.reasons.join("|"));
});

test("assessRisk is Low for a small unflagged project", () => {
  assert.equal(assessRisk({ sector: "Unspecified", clearanceType: "Environmental", areaHa: 2, title: "x", location: "", district: "", proponent: "" }).level, "Low");
});

test("mergeRecords joins the same proposal found in two sources", () => {
  const a = toRecord(["Proposal No", "Project Name", "Status"], ["P/1", "Road", "Under Process"], [], SOURCES["ec-state"]);
  const b = toRecord(["Proposal No", "Project Name", "District", "Status", "Date of Decision"], ["P/1", "Road", "Alwar", "EC Granted", "01/02/2022"], [], SOURCES["ec-search"]);
  const merged = mergeRecords([a, b]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].district, "Alwar");
  assert.equal(merged[0].status, "Approved");
  assert.deepEqual(merged[0].sources.sort(), ["ec-search", "ec-state"]);
});

test("a wildlife record is not merged with an EC record of the same number", () => {
  const a = toRecord(["Proposal No", "Project Name"], ["P/1", "Road"], [], SOURCES["ec-state"]);
  const b = toRecord(["Proposal No", "Project Name"], ["P/1", "Road"], [], SOURCES["fc-wildlife"]);
  assert.equal(mergeRecords([a, b]).length, 2);
});

test("parse: form fields, filters, grid and pager", () => {
  const html = `<form><input type=hidden name=__VIEWSTATE value=v><select name=ddlState><option value=0>-- Select --</option><option value=24>Rajasthan</option></select><select name=ddlYear><option value="">Select</option><option value=-1>All</option></select><input type=submit name=btn value="Search"></form>`;
  const $ = load(html);
  const f = readForm($);
  const applied = applyFilters($, f, { state: "Rajasthan" });
  assert.equal(f.ddlState, "24");
  assert.equal(f.ddlYear, "-1");
  assert.equal(applied.length, 2);
  assert.deepEqual(findSubmit($), { name: "btn", value: "Search" });
});

test("parse: grid rows exclude the pager and next page is found", () => {
  const $ = load(`<html><body>${ROWS.length ? "" : ""}<table><tr><th>Proposal No</th><th>Project Name</th></tr><tr><td><a href="/d?1">A/1</a></td><td>One</td></tr><tr><td colspan=2><table><tr><td><span>1</span></td><td><a href="javascript:__doPostBack('gv','Page$2')">2</a></td><td><a href="javascript:__doPostBack('gv','Page$11')">...</a></td></tr></table></td></tr></table></body></html>`);
  const grids = findGrids($, "http://h/p");
  assert.equal(grids[0].rows.length, 1);
  assert.equal(grids[0].rows[0].links[0], "http://h/d?1");
  assert.deepEqual(nextPageTarget($), { target: "gv", argument: "Page$2", label: "2" });
});

test("parse: on page 10 the '...' link leads to the next block", () => {
  const cells = [`<td><span>10</span></td>`, `<td><a href="javascript:__doPostBack('gv','Page$11')">...</a></td>`];
  const $ = load(`<table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr><tr><td colspan=2><table><tr>${cells.join("")}</tr></table></td></tr></table>`);
  assert.equal(nextPageTarget($).argument, "Page$11");
});

test("scrape CLI walks form + pager on a mock site and writes merged output", async () => {
  const { server, base } = await start();
  try {
    const dir = mkdtempSync(join(tmpdir(), "rj-"));
    const out = join(dir, "out.json");
    const script = fileURLToPath(new URL("../scrape.mjs", import.meta.url));
    // Async spawn: the mock server lives in this process, so the event loop must stay free.
    const r = await new Promise((resolve) => {
      const child = spawn(process.execPath, [script, "--base-url", base, "--out", out, "--delay", "0", "--source", "ec-state,fc-wildlife,ec-search"], {
        env: { ...process.env, NODE_USE_ENV_PROXY: "", HTTPS_PROXY: "", HTTP_PROXY: "", NO_PROXY: "127.0.0.1" },
      });
      let stderr = "";
      child.stderr.on("data", (d) => (stderr += d));
      child.on("close", (status) => resolve({ status, stderr }));
    });
    assert.equal(r.status, 0, r.stderr);
    const data = JSON.parse(readFileSync(out, "utf8"));
    assert.equal(data.meta.mode, "live");
    assert.equal(data.meta.sources.length, 3);
    for (const s of data.meta.sources) {
      assert.equal(s.status, "ok", JSON.stringify(s));
      assert.equal(s.rawCount, ROWS.length);
      assert.equal(s.pages, 3);
    }
    assert.deepEqual(data.meta.sources[1].filtersApplied.map((x) => x.label).sort(), ["All", "Rajasthan"]);
    // ec-state and ec-search share proposal numbers, so they merge. Wildlife stays separate.
    assert.equal(data.records.length, ROWS.length * 2);
    const merged = data.records.find((x) => x.clearanceType === "Environmental");
    assert.deepEqual(merged.sources.sort(), ["ec-search", "ec-state"]);
  } finally {
    server.close();
  }
});

test("scrape CLI retries a 503 and still finishes", async () => {
  const { server, base } = await start({ flaky: true });
  try {
    const dir = mkdtempSync(join(tmpdir(), "rj-"));
    const out = join(dir, "out.json");
    const script = fileURLToPath(new URL("../scrape.mjs", import.meta.url));
    const r = await new Promise((resolve) => {
      const child = spawn(process.execPath, [script, "--base-url", base, "--out", out, "--delay", "0", "--source", "ec-state", "--retries", "2"], {
        env: { ...process.env, NODE_USE_ENV_PROXY: "", HTTPS_PROXY: "", https_proxy: "", HTTP_PROXY: "", NO_PROXY: "127.0.0.1" },
      });
      let stderr = "";
      child.stderr.on("data", (d) => (stderr += d));
      child.on("close", (status) => resolve({ status, stderr }));
    });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /retry 1\/2/);
    assert.equal(JSON.parse(readFileSync(out, "utf8")).meta.sources[0].rawCount, ROWS.length);
  } finally {
    server.close();
  }
});

test("parse: label tables inside grid cells become columns, and the pager is followed", () => {
  const box = (pairs) => `<table>${pairs.map(([k, v]) => `<tr><td><b>${k}</b></td><td>:</td><td>${v}</td></tr>`).join("")}</table>`;
  const $ = load(`<body>2 Proposal has been Found<table><tr><td colspan=3><table><tr><td><span>1</span></td><td><a href="javascript:__doPostBack('gv','Page$2')">2</a></td></tr></table></td></tr>
    <tr><th>S.No</th><th>Proposal Details</th><th>Important Dates</th></tr>
    <tr><td>7</td><td>${box([["Proposal No", "P/7"], ["Proposal Name", "Quarry"]])}</td><td>${box([["Date of TOR Granted", "05 Aug 2021"]])}</td></tr></table></body>`);
  const grids = findGrids($, "http://h/p");
  assert.equal(grids.length, 1);
  const [row] = grids[0].rows;
  const rec = toRecord(row.headers, row.cells, row.links, SOURCES["ec-search"]);
  assert.equal(rec.proposalNo, "P/7");
  assert.equal(rec.title, "Quarry");
  assert.equal(rec.status, "Under Review"); // Terms of Reference are not a clearance
  assert.equal(rec.statusRaw, "ToR granted");
  assert.equal(rec.dateUpdated, "2021-08-05");
  assert.equal(claimedTotal($), 2);
  assert.equal(nextPageTarget($).argument, "Page$2");
});

test("parse: dashboard links with a zero count are skipped", () => {
  const $ = load(`<a href="online_track_proposal_state.aspx?a=1"><span>12</span></a><a href="online_track_proposal_state.aspx?a=2">0</a>`);
  assert.deepEqual(listLinks($, "http://h/x/y.aspx"), [{ url: "http://h/x/online_track_proposal_state.aspx?a=1", count: 12 }]);
});
