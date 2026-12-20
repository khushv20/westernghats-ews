import { useMemo, useState } from "react";
import { Download, Grid3X3, List } from "lucide-react";
import { toast } from "sonner";
import { AdminPanel } from "@/components/AdminPanel";
import { AlertsPanel } from "@/components/AlertsPanel";
import { FilterBar } from "@/components/FilterBar";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectDetails } from "@/components/ProjectDetails";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProjects } from "@/context/ProjectContext";
import { westernGhatsAlerts } from "@/data/westernGhatsAlerts";
import { RajasthanTab } from "@/rajasthan/RajasthanTab";
import type { FilterState, Project } from "@/types";

const WG_OPTIONS = {
  state: ["Karnataka", "Kerala", "Tamil Nadu", "Maharashtra", "Goa", "Gujarat"],
  projectType: ["Mining", "Hydroelectric", "Roads & Highways", "Industrial", "Tourism", "Renewable Energy"],
  status: ["Proposed", "Under Review", "Approved", "Rejected", "Construction", "Operational"],
  riskLevel: ["Low", "Medium", "High", "Critical"],
};

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

function WesternGhatsTab({ search }: { search: string }) {
  const { projects } = useProjects();
  const [filters, setFilters] = useState<FilterState>({});
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      for (const [k, values] of Object.entries(filters)) {
        if (!values.length) continue;
        if (!values.includes(String(p[k as keyof Project] ?? ""))) return false;
      }
      return !q || `${p.title} ${p.company} ${p.location} ${p.state} ${p.projectType}`.toLowerCase().includes(q);
    });
  }, [projects, filters, search]);

  const exportCsv = () => {
    const head = ["Title", "Company", "Location", "State", "Type", "Status", "Risk", "Submitted", "Area"];
    const rows = filtered.map((p) => [p.title, p.company, p.location, p.state, p.projectType, p.status, String(p.riskLevel), p.dateSubmitted, p.area]);
    const blob = new Blob([[head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n")], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "western-ghats-projects.csv" });
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success(`Exported ${filtered.length} projects`);
  };

  return (
    <div className="space-y-8">
      <Hero />
      <AlertsPanel initial={westernGhatsAlerts} />
      <div className="w-full space-y-8">
        <div className="space-y-4">
          <FilterBar options={WG_OPTIONS} activeFilters={filters} onFilterChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))} />
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">Showing {filtered.length} of {projects.length} projects</div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={exportCsv}><Download className="h-4 w-4 mr-2" />Export</Button>
              <div className="flex items-center border rounded-md">
                <Button variant={layout === "grid" ? "default" : "ghost"} size="sm" className="rounded-r-none" onClick={() => setLayout("grid")} aria-label="Grid view"><Grid3X3 className="h-4 w-4" /></Button>
                <Button variant={layout === "list" ? "default" : "ghost"} size="sm" className="rounded-l-none" onClick={() => setLayout("list")} aria-label="List view"><List className="h-4 w-4" /></Button>
              </div>
            </div>
          </div>
        </div>
        <div className={`grid gap-6 ${layout === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
          {filtered.map((p) => <ProjectCard key={p.id} project={p} onViewDetails={(id) => setSelected(projects.find((x) => x.id === id) ?? null)} />)}
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <div className="text-muted-foreground text-lg mb-2">No projects found</div>
            <div className="text-sm text-muted-foreground">Try adjusting your filters to see more results</div>
          </div>
        )}
      </div>
      <ProjectDetails project={selected} isOpen={!!selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export default function Dashboard() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("western-ghats");

  return (
    <div className="min-h-screen bg-background">
      <Header isAdmin={isAdmin} setIsAdmin={setIsAdmin} search={search} onSearch={setSearch} />
      <main className="container mx-auto px-4 py-6 space-y-6">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="h-11">
            <TabsTrigger value="western-ghats" className="px-5">Western Ghats</TabsTrigger>
            <TabsTrigger value="rajasthan" className="px-5">Rajasthan</TabsTrigger>
          </TabsList>
          <TabsContent value="western-ghats" className="mt-6"><WesternGhatsTab search={search} /></TabsContent>
          <TabsContent value="rajasthan" className="mt-6"><RajasthanTab search={search} /></TabsContent>
        </Tabs>
        {isAdmin && <AdminPanel />}
      </main>
    </div>
  );
}
