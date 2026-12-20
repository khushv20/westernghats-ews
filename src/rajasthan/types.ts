export type RajasthanRisk = "Low" | "Medium" | "High" | "Critical";

export interface RajasthanRecord {
  id: string;
  sources: string[];
  sourceUrls: string[];
  proposalNo: string;
  title: string;
  proponent: string;
  sector: string;
  sectorRaw: string;
  district: string;
  location: string;
  areaHa: number | null;
  areaRaw: string;
  clearanceType: "Environmental" | "Wildlife";
  status: string;
  statusRaw: string;
  dateSubmitted: string | null;
  dateUpdated: string | null;
  extra: Record<string, string>;
  riskLevel: RajasthanRisk;
  riskScore: number;
  riskReasons: string[];
}

export interface SourceMeta {
  id: string;
  name: string;
  url: string;
  fetchedAt: string | null;
  rawCount: number;
  pages: number;
  status: "ok" | "error" | "not_run";
  error?: string;
  filtersApplied?: { field: string; label: string }[];
}

export interface RajasthanDataset {
  meta: {
    mode: "demo" | "live";
    generatedAt: string;
    recordCount: number;
    note?: string;
    sources: SourceMeta[];
  };
  records: RajasthanRecord[];
}
