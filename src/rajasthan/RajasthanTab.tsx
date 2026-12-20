import { useMemo, useState } from "react";
import { AlertTriangle, Download, Grid3X3, List, Loader2, MapPin, RefreshCw, Ruler, Table2, TreePine } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/FilterBar";
import type { FilterState } from "@/types";
import { toast } from "sonner";
import { FILTER_LABELS, countBy, downloadText, facetOptions, filterRecords, toCsv, totalAreaHa, yearOf } from "./analytics";
import { BarList, ProvenanceBanner, RecordCard, RecordDetails, RecordTable, SourcePanel, StatTile, Watchlist } from "./components";
import type { RajasthanRecord } from "./types";
import { useRajasthanData } from "./useRajasthanData";

const PAGE = 48;
type View = "grid" | "table";

export function RajasthanTab({ search }: { search: string }) {
  const { state, reload } = useRajasthanData();
  const [filters, setFilters] = useState<FilterState>({});
  const [view, setView] = useState<View>("grid");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<RajasthanRecord | null>(null);

  const records = state.status === "ready" ? state.data.records : [];
  const options = useMemo(() => facetOptions(records), [records]);
  const filtered = useMemo(() => filterRecords(records, filters, search), [records, filters, search]);

  if (state.status === "loading") {
    return <div className="flex items-center justify-center py-24 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" />Loading Rajasthan data</div>;
  }
  if (state.status === "error") {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <div>
          <AlertTitle>Rajasthan data did not load</AlertTitle>
          <AlertDescription>
            {state.message}. Run <code className="rounded bg-muted px-1">npm run rajasthan:demo</code> to create a demo file or <code className="rounded bg-muted px-1">npm run rajasthan:scrape</code> for live data.
            <Button variant="outline" size="sm" className="ml-3" onClick={() => void reload()}><RefreshCw className="h-3 w-3 mr-1" />Retry</Button>
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  const { meta } = state.data;
  const open_ = records.filter((r) => r.status === "Proposed" || r.status === "Under Review").length;
  const flagged = records.filter((r) => r.riskLevel === "High" || r.riskLevel === "Critical").length;
  const wildlife = records.filter((r) => r.clearanceType === "Wildlife").length;
  const withArea = records.filter((r) => r.areaHa != null).length;

  const setFilter = (k: string, v: string[]) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setShown(PAGE);
  };
  const exportCsv = () => {
    downloadText(`rajasthan-clearances-${meta.mode}.csv`, toCsv(filtered));
    toast.success(`Exported ${filtered.length} records`);
  };
  const visible = filtered.slice(0, shown);

  return (
    <div className="space-y-6">
      <ProvenanceBanner meta={meta} />

      <section className="rounded-xl border bg-gradient-forest p-6 md:p-8">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center rounded-full border bg-background/80 px-2.5 py-0.5 text-xs font-semibold backdrop-blur">
            <AlertTriangle className="mr-2 h-3 w-3 text-warning" />Rajasthan monitoring
          </div>
          <h2 className="text-3xl font-bold tracking-tight lg:text-4xl">Clearance proposals in <span className="text-gradient-earth">Rajasthan</span></h2>
          <p className="text-muted-foreground">
            Environmental and wildlife clearance proposals from PARIVESH, merged into one list. Watch mining and infrastructure near the Aravalli range and protected areas.
          </p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatTile icon={<MapPin className="h-4 w-4" />} label="Proposals" value={records.length.toLocaleString("en-IN")} />
          <StatTile icon={<RefreshCw className="h-4 w-4" />} label="Open" value={open_.toLocaleString("en-IN")} hint="Proposed or under review" />
          <StatTile icon={<AlertTriangle className="h-4 w-4 text-warning" />} label="High or Critical" value={flagged.toLocaleString("en-IN")} hint="Screening risk" />
          <StatTile icon={<TreePine className="h-4 w-4" />} label="Wildlife route" value={wildlife.toLocaleString("en-IN")} />
          <StatTile icon={<Ruler className="h-4 w-4" />} label="Area listed" value={`${totalAreaHa(records).toLocaleString("en-IN")} ha`} hint={`${withArea} of ${records.length} list an area`} />
        </div>
      </section>

      <Watchlist records={records} onOpen={setOpen} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <BarList title="By sector" data={countBy(filtered, (r) => r.sector)} total={filtered.length} />
        <BarList title="By district" data={countBy(filtered, (r) => r.district || "Not published")} total={filtered.length} />
        <BarList title="By status" data={countBy(filtered, (r) => r.status)} total={filtered.length} />
        <BarList title="By year submitted" data={countBy(filtered, yearOf).sort((a, b) => b[0].localeCompare(a[0]))} total={filtered.length} />
      </div>

      <SourcePanel sources={meta.sources} mode={meta.mode} />

      <div className="space-y-4">
        <FilterBar options={options} labels={FILTER_LABELS} activeFilters={filters} onFilterChange={setFilter} />
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">Showing {Math.min(shown, filtered.length)} of {filtered.length} matching, {records.length} total</div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={exportCsv} disabled={!filtered.length}><Download className="h-4 w-4 mr-2" />Export CSV</Button>
            <div className="flex items-center border rounded-md">
              <Button variant={view === "grid" ? "default" : "ghost"} size="sm" className="rounded-r-none" onClick={() => setView("grid")} aria-label="Card view"><Grid3X3 className="h-4 w-4" /></Button>
              <Button variant={view === "table" ? "default" : "ghost"} size="sm" className="rounded-l-none" onClick={() => setView("table")} aria-label="Table view"><Table2 className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>

        {view === "grid" ? (
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">{visible.map((r) => <RecordCard key={r.id} r={r} onOpen={setOpen} />)}</div>
        ) : (
          <RecordTable records={visible} onOpen={setOpen} />
        )}

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <div className="text-muted-foreground text-lg mb-2">No proposals found</div>
            <div className="text-sm text-muted-foreground">Try adjusting your filters or search</div>
          </div>
        )}
        {shown < filtered.length && (
          <div className="flex justify-center"><Button variant="outline" onClick={() => setShown((n) => n + PAGE)}><List className="h-4 w-4 mr-2" />Show {Math.min(PAGE, filtered.length - shown)} more</Button></div>
        )}
      </div>

      <RecordDetails record={open} onClose={() => setOpen(null)} mode={meta.mode} />
    </div>
  );
}
