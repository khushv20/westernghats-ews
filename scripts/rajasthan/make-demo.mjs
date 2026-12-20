#!/usr/bin/env node
// Writes a DEMO dataset to public/data/rajasthan.json so the Rajasthan tab renders before any live pull.
// Every record is synthetic. Titles end in "(demo)" and proposal numbers start with DEMO.
// Records go through the same normalise, risk and merge code as live data.
import { writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { SOURCES, toRecord, mergeRecords } from "./normalize.mjs";

const OUT = resolve(process.argv[2] ?? "public/data/rajasthan.json");
const BASE = new Date("2026-12-01T00:00:00Z");

let seed = 20261201;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];

const districts = ["Jaisalmer", "Jodhpur", "Bikaner", "Barmer", "Udaipur", "Alwar", "Sawai Madhopur", "Chittorgarh", "Bhilwara", "Kota", "Jaipur", "Ajmer", "Pali", "Sirohi", "Churu", "Nagaur", "Bundi", "Karauli", "Rajsamand", "Banswara"];
const templates = [
  ["Mining of minerals", "Limestone mining lease"],
  ["Mining of minerals", "Sandstone quarry"],
  ["Mining of minerals", "Marble and granite mining lease"],
  ["Solar", "Solar power park"],
  ["Wind", "Wind-solar hybrid project"],
  ["Highway", "Four-lane highway upgrade"],
  ["Railways", "Rail line doubling"],
  ["Industrial", "Cement plant expansion"],
  ["Industrial", "Textile processing unit"],
  ["Irrigation", "Canal lining and lift irrigation scheme"],
  ["Thermal power", "Transmission line and substation"],
  ["Building and construction", "Township and commercial complex"],
  ["Tourism", "Heritage resort"],
  ["Waste", "Common waste treatment facility"],
];
const sensitive = ["near Ranthambore", "in the Aravalli range", "near Sariska", "adjoining Kumbhalgarh sanctuary", "near Desert National Park", "near Jawai"];
const ecStatus = ["Under Process", "EC Granted", "Appraisal pending", "Returned to proponent", "Rejected", "Withdrawn", "Submitted"];
const wlStatus = ["Under examination", "Recommended by committee", "Pending with State Wildlife Board", "Rejected", "Submitted"];

const fmt = (d) => `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
const daysAgo = (n) => new Date(BASE.getTime() - n * 86400000);

const ecHeaders = ["Proposal No", "Project Name", "Company", "Category", "District", "Area (ha)", "Status", "Date of Submission", "Last Updated"];
const wlHeaders = ["Proposal No", "Project Name", "User Agency", "Category", "District", "Area (ha)", "Current Status", "Date of Submission"];

const ec = [];
const wl = [];
for (let i = 1; i <= 46; i++) {
  const [cat, base] = pick(templates);
  const district = pick(districts);
  const flagged = rnd() < 0.3;
  const title = `${base}, ${district}${flagged ? " " + pick(sensitive) : ""} (demo)`;
  const area = Math.round((rnd() < 0.2 ? 80 + rnd() * 900 : 2 + rnd() * 70) * 10) / 10;
  const submitted = daysAgo(Math.floor(rnd() * 2200));
  const updated = new Date(Math.min(BASE.getTime(), submitted.getTime() + Math.floor(rnd() * 400) * 86400000));
  const no = `DEMO/RJ/${String(i).padStart(3, "0")}`;
  const company = `Demo Proponent ${i}`;
  if (i % 5 === 0) {
    wl.push([`DEMO/WL/${String(i).padStart(3, "0")}`, title, company, cat, district, String(area), pick(wlStatus), fmt(submitted)]);
  } else {
    ec.push([no, title, company, cat, district, String(area), pick(ecStatus), fmt(submitted), fmt(updated)]);
  }
}
// Some EC proposals appear in both EC sources, as on the real portals.
const ecSearch = ec.filter((_, i) => i % 3 === 0);

const toRecs = (src, headers, rows) => rows.map((r) => toRecord(headers, r, [], src)).filter(Boolean);
const recs = [
  ...toRecs(SOURCES["ec-state"], ecHeaders, ec),
  ...toRecs(SOURCES["ec-search"], ecHeaders, ecSearch),
  ...toRecs(SOURCES["fc-wildlife"], wlHeaders, wl),
];
const records = mergeRecords(recs);

const out = {
  meta: {
    mode: "demo",
    generatedAt: BASE.toISOString(),
    recordCount: records.length,
    note: "Synthetic records for layout and workflow review. Not PARIVESH data.",
    sources: [
      { ...pickMeta("ec-state"), rawCount: ec.length },
      { ...pickMeta("fc-wildlife"), rawCount: wl.length },
      { ...pickMeta("ec-search"), rawCount: ecSearch.length },
    ],
  },
  records,
};
function pickMeta(id) {
  const s = SOURCES[id];
  return { id, name: s.name, url: s.url, fetchedAt: null, pages: 0, status: "not_run" };
}

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(out, null, 2));
console.log(`Wrote ${records.length} demo records to ${OUT}`);
