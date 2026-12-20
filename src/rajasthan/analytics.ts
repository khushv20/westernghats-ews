import type { FilterState } from "@/types";
import type { RajasthanRecord } from "./types";

export const FILTER_LABELS: Record<string, string> = {
  district: "District",
  sector: "Sector",
  clearanceType: "Clearance",
  status: "Status",
  riskLevel: "Risk",
  year: "Year submitted",
};

const RISK_ORDER = ["Low", "Medium", "High", "Critical"];
const STATUS_ORDER = ["Proposed", "Under Review", "Approved", "Returned", "Rejected", "Withdrawn", "Closed", "Other", "Unknown"];

export const yearOf = (r: RajasthanRecord) => (r.dateSubmitted ? r.dateSubmitted.slice(0, 4) : "Unknown");

const valueFor = (r: RajasthanRecord, key: string): string => {
  if (key === "year") return yearOf(r);
  const v = (r as unknown as Record<string, unknown>)[key];
  return typeof v === "string" ? v : "";
};

export function facetOptions(records: RajasthanRecord[]): Record<string, string[]> {
  const uniq = (key: string) => [...new Set(records.map((r) => valueFor(r, key)).filter(Boolean))];
  const sortAlpha = (a: string[]) => a.sort((x, y) => x.localeCompare(y));
  return {
    district: sortAlpha(uniq("district")),
    sector: sortAlpha(uniq("sector")),
    clearanceType: sortAlpha(uniq("clearanceType")),
    status: uniq("status").sort((a, b) => STATUS_ORDER.indexOf(a) - STATUS_ORDER.indexOf(b)),
    riskLevel: uniq("riskLevel").sort((a, b) => RISK_ORDER.indexOf(a) - RISK_ORDER.indexOf(b)),
    year: uniq("year").sort((a, b) => b.localeCompare(a)),
  };
}

export function filterRecords(records: RajasthanRecord[], filters: FilterState, search: string): RajasthanRecord[] {
  const q = search.trim().toLowerCase();
  return records.filter((r) => {
    for (const [key, values] of Object.entries(filters)) {
      if (values.length && !values.includes(valueFor(r, key))) return false;
    }
    if (!q) return true;
    return `${r.title} ${r.proponent} ${r.proposalNo} ${r.district} ${r.location} ${r.sector}`.toLowerCase().includes(q);
  });
}

export function countBy(records: RajasthanRecord[], key: (r: RajasthanRecord) => string): [string, number][] {
  const m = new Map<string, number>();
  for (const r of records) {
    const k = key(r) || "Unspecified";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m].sort((a, b) => b[1] - a[1]);
}

// Records that need a look: High or Critical risk and still open.
export function watchlist(records: RajasthanRecord[], limit = 6): RajasthanRecord[] {
  return records
    .filter((r) => (r.riskLevel === "High" || r.riskLevel === "Critical") && (r.status === "Proposed" || r.status === "Under Review"))
    .sort((a, b) => b.riskScore - a.riskScore || (b.dateSubmitted ?? "").localeCompare(a.dateSubmitted ?? ""))
    .slice(0, limit);
}

export function totalAreaHa(records: RajasthanRecord[]): number {
  return Math.round(records.reduce((n, r) => n + (r.areaHa ?? 0), 0));
}

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(records: RajasthanRecord[]): string {
  const cols: [string, (r: RajasthanRecord) => unknown][] = [
    ["Proposal No", (r) => r.proposalNo],
    ["Project", (r) => r.title],
    ["Proponent", (r) => r.proponent],
    ["Clearance", (r) => r.clearanceType],
    ["Sector", (r) => r.sector],
    ["District", (r) => r.district],
    ["Location", (r) => r.location],
    ["Area (ha)", (r) => r.areaHa],
    ["Status", (r) => r.status],
    ["Status (as published)", (r) => r.statusRaw],
    ["Submitted", (r) => r.dateSubmitted],
    ["Updated", (r) => r.dateUpdated],
    ["Risk", (r) => r.riskLevel],
    ["Risk reasons", (r) => r.riskReasons.join("; ")],
    ["Sources", (r) => r.sources.join(" | ")],
    ["Source link", (r) => r.sourceUrls[0]],
  ];
  return [cols.map(([h]) => csvCell(h)).join(","), ...records.map((r) => cols.map(([, f]) => csvCell(f(r))).join(","))].join("\n");
}

export function downloadText(filename: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
