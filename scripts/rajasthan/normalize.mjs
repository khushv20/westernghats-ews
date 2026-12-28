// Turns raw table rows from the three PARIVESH sources into one record shape.
// Pure functions only. No network, so everything here is unit tested.

export const SOURCES = {
  "ec-state": {
    id: "ec-state",
    name: "Environmental Clearance: State record",
    url: "https://environmentclearance.nic.in/Staterecord.aspx?State_Name=Rajasthan",
    clearanceType: "Environmental",
  },
  "fc-wildlife": {
    id: "fc-wildlife",
    name: "Wildlife Clearance: Online status",
    url: "https://forestsclearance.nic.in/Wildnew_Online_Status_New.aspx",
    clearanceType: "Wildlife",
  },
  "ec-search": {
    id: "ec-search",
    name: "Environmental Clearance: Online search (all years)",
    url: "https://environmentclearance.nic.in/onlinesearch_parivesh.aspx?pid=ecg&status=NA",
    clearanceType: "Environmental",
  },
};

// Column header (lowercased, letters and digits only) -> field name.
const HEADER_ALIASES = {
  proposalNo: ["proposalno", "proposalnumber", "proposalid", "fileno", "filenumber", "proposal", "prnumber", "applicationno", "srno"],
  title: ["projectname", "nameofproject", "nameoftheproject", "proposalname", "project", "title", "nameofproposal", "projecttitle"],
  proponent: ["company", "companyname", "proponent", "projectproponent", "companyproponent", "nameofproponent", "applicant", "nameofuseragency", "useragency", "agency", "nameofcompany"],
  sector: ["category", "sector", "projectcategory", "projecttype", "activity", "sectorname", "projectsector"],
  district: ["district", "districtname"],
  location: ["location", "village", "site", "projectlocation", "placeofproject", "tehsil", "address"],
  area: ["area", "projectarea", "arealha", "areainha", "areaha", "totalarea", "forestlandha", "landrequirement", "areahectare", "areaofproject"],
  status: ["status", "currentstatus", "proposalstatus", "applicationstatus", "stage", "currentstage"],
  dateSubmitted: ["dateofsubmission", "submissiondate", "dateofapplication", "applieddate", "dateofproposal", "proposaldate", "date", "dateofreceipt", "receiveddate"],
  dateUpdated: ["lastupdated", "updateddate", "dateofupdate", "lastactiondate", "dateofdecision", "decisiondate", "dateofgrant", "dateofclearance", "ecdate"],
};

const headerKey = (h) => String(h ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

export function mapHeaders(headers) {
  const lookup = new Map();
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) for (const a of aliases) lookup.set(a, field);
  const used = new Set();
  return headers.map((h) => {
    const field = lookup.get(headerKey(h));
    if (field && !used.has(field)) {
      used.add(field);
      return field;
    }
    return null; // unmapped: kept under `extra`
  });
}

export function parseDate(raw) {
  const s = clean(raw);
  if (!s) return null;
  let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
  if (m) return iso(+m[3], +m[2], +m[1]);
  m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[\s\-]([A-Za-z]{3})[a-z]*[\s\-,]+(\d{4})/);
  if (m) {
    const mon = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(m[2].toLowerCase());
    if (mon >= 0) return iso(+m[3], mon + 1, +m[1]);
  }
  return null;
}

function iso(y, mo, d) {
  if (y < 1990 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1) return null;
  return dt.toISOString().slice(0, 10);
}

// Returns hectares or null. Plain numbers are read as hectares.
export function parseAreaHa(raw) {
  const s = clean(raw).toLowerCase().replace(/,/g, "");
  const m = s.match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n)) return null;
  if (/sq\.?\s?km|km2|square k/.test(s)) return round(n * 100);
  if (/sq\.?\s?m\b|sqm|m2|square met/.test(s)) return round(n / 10000);
  if (/acre/.test(s)) return round(n * 0.404686);
  return round(n);
}
const round = (n) => Math.round(n * 100) / 100;

export function normalizeStatus(raw) {
  const s = clean(raw).toLowerCase();
  if (!s) return "Unknown";
  if (/withdraw/.test(s)) return "Withdrawn";
  if (/reject|refus|denied|not recommend/.test(s)) return "Rejected";
  if (/return|revert/.test(s)) return "Returned";
  if (/clos|lapse|terminat|expired/.test(s)) return "Closed";
  if (/recommend/.test(s)) return "Under Review"; // a committee recommendation is not the final decision
  if (/grant|approv|accord|issued/.test(s)) return "Approved";
  if (/pending|process|apprais|review|examin|under|scrutin|eds|deferred|\btor\b|hearing|committee|meeting|verification/.test(s)) return "Under Review";
  if (/submit|new|draft|propos|fresh|appli|received/.test(s)) return "Proposed";
  return "Other";
}

const SECTOR_RULES = [
  ["Mining", /mining|\bmine\b|\bmines\b|quarr|minor mineral|mineral|\blease\b|limestone|marble|granite|sandstone|\bsand\b|bajri|gypsum|\bstone\b|\bore\b|lignite|\bcoal\b/],
  ["Roads & Highways", /road|highway|expressway|bypass|flyover|\bnh[-\s]?\d|bridge/],
  ["Railways", /rail|metro/],
  ["Irrigation & Hydro", /irrigation|\bdam\b|canal|hydro|reservoir|barrage|river valley|water supply|lift/],
  ["Renewable Energy", /solar|wind|renewable|\bpv\b|green hydrogen|pumped storage/],
  ["Thermal & Power", /thermal|power plant|power project|transmission|substation|sub-station|gas based|\bgrid\b/],
  ["Industrial", /industr|cement|chemical|steel|distiller|sugar|textile|pharma|refiner|fertili|brick|\bmill\b|factory|manufactur|petrochem|\bunit\b/],
  ["Tourism", /tourism|resort|\bhotel\b|eco-?tour|heritage/],
  ["Buildings & Townships", /building|construction|township|housing|real estate|\bmall\b|commercial|campus|institution|hospital|\bcity\b/],
  ["Waste & Sanitation", /waste|sewage|\bstp\b|landfill|effluent|recycl/],
];

export function normalizeSector(raw, title = "") {
  const hay = `${clean(raw)} ${clean(title)}`.toLowerCase();
  for (const [name, re] of SECTOR_RULES) if (re.test(hay)) return name;
  return clean(raw) ? "Other" : "Unspecified";
}

// Protected areas and landscapes in Rajasthan, used only to flag text matches.
export const SENSITIVE_TERMS = [
  "aravalli", "aravali", "ranthambore", "ranthambhore", "sariska", "keoladeo", "desert national park",
  "mukundra", "ramgarh vishdhari", "kumbhalgarh", "jawai", "tal chhapar", "bassi", "sita mata",
  "bhensrodgarh", "jaisamand", "mount abu", "kailadevi", "dholpur", "national chambal", "chambal",
  "eco-sensitive", "eco sensitive", "sanctuary", "national park", "tiger reserve", "conservation reserve",
  "wildlife", "reserve forest", "protected forest", "esz",
];

const SECTOR_POINTS = {
  Mining: 3, "Thermal & Power": 3, Industrial: 2, "Roads & Highways": 2, Railways: 2, "Irrigation & Hydro": 2,
  "Renewable Energy": 1, "Buildings & Townships": 1, Tourism: 1, "Waste & Sanitation": 1,
};

// Indicative screening score. It reads only the fields in the record.
// It is not an impact assessment and does not replace one.
export function assessRisk(rec) {
  const reasons = [];
  let score = 0;
  const sp = SECTOR_POINTS[rec.sector] ?? 0;
  if (sp) {
    score += sp;
    reasons.push(`${rec.sector} sector (+${sp})`);
  }
  if (rec.clearanceType === "Wildlife") {
    score += 2;
    reasons.push("Wildlife clearance route, so protected area involved (+2)");
  }
  if (rec.areaHa != null) {
    if (rec.areaHa >= 100) {
      score += 2;
      reasons.push(`Large footprint, ${rec.areaHa} ha (+2)`);
    } else if (rec.areaHa >= 25) {
      score += 1;
      reasons.push(`Medium footprint, ${rec.areaHa} ha (+1)`);
    }
  }
  const text = `${rec.title} ${rec.location} ${rec.district} ${rec.proponent}`.toLowerCase();
  const found = SENSITIVE_TERMS.filter((t) => text.includes(t));
  // Drop terms contained in a longer match, such as "national park" inside "desert national park".
  const hits = found.filter((t) => !found.some((o) => o !== t && o.includes(t)));
  if (hits.length) {
    score += 2;
    reasons.push(`Mentions ${hits.slice(0, 3).join(", ")} (+2)`);
  }
  const level = score >= 6 ? "Critical" : score >= 4 ? "High" : score >= 2 ? "Medium" : "Low";
  return { level, score, reasons };
}

export function toRecord(headers, cells, links, source) {
  const fields = mapHeaders(headers);
  const mapped = {};
  const extra = {};
  fields.forEach((f, i) => {
    const v = clean(cells[i]);
    if (!v) return;
    if (f) mapped[f] = v;
    else if (headers[i]) extra[clean(headers[i])] = v;
  });
  if (!mapped.title && !mapped.proposalNo) return null;

  // PARIVESH lists carry one date per step instead of a single submitted or updated column.
  const step = (label) => parseDate(extra[label]);
  const ecGranted = step("Date of EC Granted");
  const torGranted = step("Date of TOR Granted");
  const submitted = step("Date of Submission for EC") ?? step("Date of Submission for TOR") ?? parseDate(mapped.dateSubmitted);
  const updated = [parseDate(mapped.dateUpdated), ecGranted, torGranted, step("Proposal Accepted by MS")].filter(Boolean).sort().pop() ?? null;
  // The online search has no status column, so read it from the grant dates.
  const statusRaw = mapped.status || (ecGranted ? "EC granted" : torGranted ? "ToR granted" : "");
  // Terms of Reference are an early step, not the clearance.
  const status = !mapped.status && !ecGranted && torGranted ? "Under Review" : normalizeStatus(statusRaw);

  const title = mapped.title || mapped.proposalNo;
  const sector = normalizeSector(mapped.sector, title);
  const rec = {
    id: "",
    sources: [source.id],
    sourceUrls: [links?.[0] || source.url],
    proposalNo: mapped.proposalNo || "",
    title,
    proponent: mapped.proponent || "",
    sector,
    sectorRaw: mapped.sector || "",
    district: mapped.district || "",
    location: mapped.location || "",
    areaHa: parseAreaHa(mapped.area),
    areaRaw: mapped.area || "",
    clearanceType: source.clearanceType,
    status,
    statusRaw,
    dateSubmitted: submitted,
    dateUpdated: updated,
    extra,
  };
  const risk = assessRisk(rec);
  rec.riskLevel = risk.level;
  rec.riskScore = risk.score;
  rec.riskReasons = risk.reasons;
  rec.id = makeId(rec);
  return rec;
}

export function makeId(rec) {
  const base = rec.proposalNo || `${rec.title}|${rec.location}|${rec.dateSubmitted ?? ""}`;
  return `${rec.clearanceType === "Wildlife" ? "wl" : "ec"}-${slug(base)}`;
}
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

// The two EC sources overlap. Merge on clearance type + proposal number.
export function mergeRecords(records) {
  const byKey = new Map();
  for (const r of records) {
    const key = r.proposalNo ? `${r.clearanceType}|${slug(r.proposalNo)}` : `${r.id}`;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, { ...r });
      continue;
    }
    for (const k of ["proponent", "district", "location", "areaRaw", "sectorRaw", "statusRaw"]) if (!prev[k] && r[k]) prev[k] = r[k];
    if (prev.areaHa == null && r.areaHa != null) prev.areaHa = r.areaHa;
    if (!prev.dateSubmitted && r.dateSubmitted) prev.dateSubmitted = r.dateSubmitted;
    if (r.dateUpdated && (!prev.dateUpdated || r.dateUpdated > prev.dateUpdated)) {
      prev.dateUpdated = r.dateUpdated;
      prev.status = r.status;
      prev.statusRaw = r.statusRaw;
    }
    prev.sources = [...new Set([...prev.sources, ...r.sources])];
    prev.sourceUrls = [...new Set([...prev.sourceUrls, ...r.sourceUrls])];
    prev.extra = { ...r.extra, ...prev.extra };
    const risk = assessRisk(prev);
    prev.riskLevel = risk.level;
    prev.riskScore = risk.score;
    prev.riskReasons = risk.reasons;
  }
  return [...byKey.values()].sort((a, b) => (b.dateSubmitted ?? "").localeCompare(a.dateSubmitted ?? ""));
}
