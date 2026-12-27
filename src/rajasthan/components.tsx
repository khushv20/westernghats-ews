import { AlertTriangle, CheckCircle2, Database, ExternalLink, FileWarning, Layers, MapPin, Ruler, TreePine } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { riskVariant, statusVariant } from "@/components/ProjectCard";
import { statusCls } from "@/components/ProjectDetails";
import type { RajasthanDataset, RajasthanRecord, SourceMeta } from "./types";
import { watchlist } from "./analytics";

const fmtDate = (iso: string | null) => (iso ? new Date(iso + (iso.length === 10 ? "T00:00:00Z" : "")).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "Not published");
const fmtStamp = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "never");
export const fmtArea = (r: RajasthanRecord) => (r.areaHa != null ? `${r.areaHa.toLocaleString("en-IN")} ha` : r.areaRaw || "Not published");

export function ProvenanceBanner({ meta }: { meta: RajasthanDataset["meta"] }) {
  if (meta.mode === "demo") {
    return (
      <Alert variant="warning">
        <FileWarning className="h-4 w-4" />
        <div>
          <AlertTitle>Demo data. These are not PARIVESH records.</AlertTitle>
          <AlertDescription>
            The records below are synthetic and exist to review layout and workflow. Run <code className="rounded bg-muted px-1">npm run rajasthan:scrape</code> to load
            live records from the three PARIVESH sources, then reload this tab.
          </AlertDescription>
        </div>
      </Alert>
    );
  }
  const failed = meta.sources.filter((s) => s.status !== "ok");
  return (
    <Alert variant={failed.length ? "warning" : "default"}>
      <Database className="h-4 w-4" />
      <div>
        <AlertTitle>Live PARIVESH data, pulled {fmtStamp(meta.generatedAt)}</AlertTitle>
        <AlertDescription>
          {meta.recordCount.toLocaleString("en-IN")} proposals after merging duplicates across sources.
          {failed.length > 0 && ` ${failed.length} source${failed.length > 1 ? "s" : ""} did not load fully: ${failed.map((f) => f.name).join("; ")}.`}
        </AlertDescription>
      </div>
    </Alert>
  );
}

export function StatTile({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </Card>
  );
}

export function BarList({ title, description, data, limit = 8, total }: { title: string; description?: string; data: [string, number][]; limit?: number; total: number }) {
  const rows = data.slice(0, limit);
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No data.</p>}
        {rows.map(([label, n]) => (
          <div key={label} className="text-sm">
            <div className="flex justify-between gap-2">
              <span className="truncate">{label}</span>
              <span className="tabular-nums text-muted-foreground">{n}{total ? ` (${Math.round((n / total) * 100)}%)` : ""}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-secondary" role="img" aria-label={`${label}: ${n}`}>
              <div className="h-2 rounded-full bg-primary" style={{ width: `${(n / max) * 100}%` }} />
            </div>
          </div>
        ))}
        {data.length > limit && <p className="text-xs text-muted-foreground">Top {limit} of {data.length}</p>}
      </CardContent>
    </Card>
  );
}

export function SourcePanel({ sources, mode }: { sources: SourceMeta[]; mode: "demo" | "live" }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2"><Layers className="h-4 w-4" />Data sources</CardTitle>
        <CardDescription>Three PARIVESH pages feed this tab. Overlapping environmental proposals are merged on proposal number.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-3">
        {sources.map((s) => (
          <div key={s.id} className="rounded-md border p-3 text-sm space-y-1">
            <div className="flex items-start justify-between gap-2">
              <span className="font-medium leading-tight">{s.name}</span>
              <Badge variant={s.status === "ok" ? "success" : s.status === "error" ? "destructive" : "secondary"}>
                {s.status === "ok" ? "Loaded" : s.status === "error" ? "Failed" : mode === "demo" ? "Demo" : "Not run"}
              </Badge>
            </div>
            <p className="text-muted-foreground">{s.rawCount.toLocaleString("en-IN")} rows{s.pages ? `, ${s.pages} pages` : ""}</p>
            <p className="text-xs text-muted-foreground">Last pull: {fmtStamp(s.fetchedAt)}</p>
            {s.error && <p className="text-xs text-destructive break-words">{s.error}</p>}
            {s.filtersApplied && s.filtersApplied.length > 0 && (
              <p className="text-xs text-muted-foreground">Filters set: {s.filtersApplied.map((f) => f.label).join(", ")}</p>
            )}
            <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center text-xs text-primary hover:underline">
              Open source page <ExternalLink className="ml-1 h-3 w-3" />
            </a>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function Watchlist({ records, onOpen }: { records: RajasthanRecord[]; onOpen: (r: RajasthanRecord) => void }) {
  const items = watchlist(records);
  if (!items.length) return null;
  return (
    <Card className="border-l-4 border-l-warning bg-warning/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center text-lg"><AlertTriangle className="h-5 w-5 mr-2 text-warning" />Watchlist ({items.length})</CardTitle>
        <CardDescription>High or Critical screening risk, still open. Sorted by score. Risk is an indicative screen from the published fields, not an impact assessment.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.map((r, i) => (
          <div key={r.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={riskVariant(r.riskLevel)} className="text-xs">{r.riskLevel}</Badge>
                  <Badge variant="outline" className="text-xs">{r.clearanceType}</Badge>
                  <span className="text-xs text-muted-foreground">Submitted {fmtDate(r.dateSubmitted)}</span>
                </div>
                <h4 className="font-medium text-sm">{r.title}</h4>
                <p className="text-xs text-muted-foreground flex items-center"><MapPin className="h-3 w-3 mr-1" />{r.district || "District not published"} • {r.sector} • {fmtArea(r)}</p>
                <p className="text-xs text-muted-foreground">{r.riskReasons.join(" · ")}</p>
              </div>
              <Button variant="ghost" size="sm" className="shrink-0" onClick={() => onOpen(r)}>Details</Button>
            </div>
            {i < items.length - 1 && <Separator className="mt-4" />}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function RecordCard({ r, onOpen }: { r: RajasthanRecord; onOpen: (r: RajasthanRecord) => void }) {
  return (
    <Card className="group hover:shadow-earth transition-all duration-300 hover:-translate-y-1 border-l-4 border-l-primary/20 hover:border-l-primary">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-base leading-tight group-hover:text-primary transition-colors">{r.title}</h3>
            <p className="text-sm text-muted-foreground mt-1">{r.proponent || "Proponent not published"}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={riskVariant(r.riskLevel)}><AlertTriangle className="w-3 h-3 mr-1" />{r.riskLevel} Risk</Badge>
            <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center text-muted-foreground"><MapPin className="w-4 h-4 mr-1" />{r.district || "District not published"}</span>
          <Badge variant="outline">{r.sector}</Badge>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div><span className="font-medium">Proposal:</span> {r.proposalNo || "n/a"}</div>
          <div><span className="font-medium">Clearance:</span> {r.clearanceType}</div>
          <div><span className="font-medium">Area:</span> {fmtArea(r)}</div>
          <div><span className="font-medium">Submitted:</span> {fmtDate(r.dateSubmitted)}</div>
        </div>
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" className="h-8 px-3 text-xs" onClick={() => onOpen(r)}>Details</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function RecordTable({ records, onOpen }: { records: RajasthanRecord[]; onOpen: (r: RajasthanRecord) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            {["Proposal", "Project", "District", "Sector", "Clearance", "Area", "Status", "Submitted", "Risk"].map((h) => <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id} className="border-t hover:bg-muted/30 cursor-pointer" onClick={() => onOpen(r)}>
              <td className="px-3 py-2 whitespace-nowrap">{r.proposalNo || "n/a"}</td>
              <td className="px-3 py-2 min-w-[16rem]"><button className="text-left font-medium hover:text-primary" onClick={() => onOpen(r)}>{r.title}</button></td>
              <td className="px-3 py-2 whitespace-nowrap">{r.district || "n/a"}</td>
              <td className="px-3 py-2 whitespace-nowrap">{r.sector}</td>
              <td className="px-3 py-2 whitespace-nowrap">{r.clearanceType}</td>
              <td className="px-3 py-2 whitespace-nowrap tabular-nums">{fmtArea(r)}</td>
              <td className="px-3 py-2 whitespace-nowrap"><Badge variant={statusVariant(r.status)}>{r.status}</Badge></td>
              <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.dateSubmitted)}</td>
              <td className="px-3 py-2 whitespace-nowrap"><Badge variant={riskVariant(r.riskLevel)}>{r.riskLevel}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RecordDetails({ record, onClose, mode }: { record: RajasthanRecord | null; onClose: () => void; mode: "demo" | "live" }) {
  if (!record) return null;
  const r = record;
  const row = (k: string, v: string) => (
    <div className="flex justify-between gap-4 py-1.5 text-sm"><span className="font-medium shrink-0">{k}</span><span className="text-right break-words">{v || "Not published"}</span></div>
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold pr-6">{r.title}</DialogTitle>
          <DialogDescription>{r.proposalNo || "No proposal number"} • {r.clearanceType} clearance • {r.sector}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge className={`${statusCls(r.status)} border`}>{r.status}</Badge>
            <Badge variant={riskVariant(r.riskLevel)}><AlertTriangle className="w-3 h-3 mr-1" />{r.riskLevel} Risk (score {r.riskScore})</Badge>
            {mode === "demo" && <Badge variant="warning">Demo record</Badge>}
          </div>
          <Card><CardContent className="pt-6 divide-y">
            {row("Proponent", r.proponent)}
            {row("District", r.district)}
            {row("Location", r.location)}
            {row("Area", fmtArea(r))}
            {row("Status as published", r.statusRaw)}
            {row("Submitted", fmtDate(r.dateSubmitted))}
            {row("Last update", fmtDate(r.dateUpdated))}
            {row("Sector as published", r.sectorRaw)}
          </CardContent></Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><TreePine className="h-4 w-4" />Why this risk level</CardTitle></CardHeader>
            <CardContent>
              {r.riskReasons.length ? <ul className="list-disc pl-5 text-sm space-y-1">{r.riskReasons.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-sm text-muted-foreground">No screening factor matched.</p>}
              <p className="mt-3 text-xs text-muted-foreground flex items-start gap-1"><Ruler className="h-3 w-3 mt-0.5 shrink-0" />Indicative screen from sector, footprint, clearance route and place names. It does not replace an impact assessment.</p>
            </CardContent>
          </Card>
          {Object.keys(r.extra).length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Other published fields</CardTitle></CardHeader>
              <CardContent className="divide-y">{Object.entries(r.extra).map(([k, v]) => row(k, v))}</CardContent>
            </Card>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <span className="flex items-center text-xs text-muted-foreground"><CheckCircle2 className="h-3 w-3 mr-1" />Found in {r.sources.length} source{r.sources.length > 1 ? "s" : ""}</span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              {r.sourceUrls.slice(0, 2).map((u, i) => (
                <Button key={u} variant={i === 0 ? "default" : "outline"} asChild>
                  <a href={u} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4 mr-2" />{i === 0 ? "Open source record" : "Second source"}</a>
                </Button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
