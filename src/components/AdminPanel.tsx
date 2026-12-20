import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Database, Download, FileText, Globe, Play, RefreshCw, Settings, TreePine, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProjects } from "@/context/ProjectContext";
import type { Project } from "@/types";
import { SourcePanel } from "@/rajasthan/components";
import { toCsv, downloadText } from "@/rajasthan/analytics";
import { useRajasthanData } from "@/rajasthan/useRajasthanData";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The Western Ghats scraper below is a simulation, as in the original prototype.
// It adds sample rows after a timer. Only the Rajasthan pipeline reads PARIVESH.
const SIM_PORTALS = ["Parivesh Environmental Clearance", "Parivesh Forest Clearance", "Wildlife Clearance"];

function simulatedBatch(): Project[] {
  const t = Date.now();
  const mk = (i: number, p: Partial<Project>): Project => ({
    id: `sim_${t}_${i}`, company: "Sample proponent", lastUpdate: "Just now", dateSubmitted: new Date().toISOString().slice(0, 10),
    environmentalClearance: "Applied", forestClearance: "Not Required", currentStage: "Application Submitted", stageProgress: 10,
    title: "", location: "", state: "", projectType: "", status: "Pending", riskLevel: "Medium", area: "", description: "", ...p,
  });
  return [
    mk(1, { title: "Sample wind farm (simulated)", location: "Chitradurga", state: "Karnataka", projectType: "Renewable Energy", area: "200 hectares", description: "Simulated record. Not from PARIVESH." }),
    mk(2, { title: "Sample hydel scheme (simulated)", location: "Idukki", state: "Kerala", projectType: "Hydroelectric", area: "50 hectares", riskLevel: "High", description: "Simulated record. Not from PARIVESH." }),
    mk(3, { title: "Sample highway work (simulated)", location: "Sahyadri", state: "Maharashtra", projectType: "Roads & Highways", area: "75 hectares", description: "Simulated record. Not from PARIVESH." }),
  ];
}

function WesternGhatsScraper() {
  const { addProjects } = useProjects();
  const [running, setRunning] = useState(false);
  const [jobs, setJobs] = useState<{ portal: string; progress: number; done: boolean }[]>([]);

  const run = async () => {
    setRunning(true);
    setJobs(SIM_PORTALS.map((portal) => ({ portal, progress: 0, done: false })));
    for (const portal of SIM_PORTALS) {
      for (let p = 20; p <= 100; p += 20) {
        await sleep(250);
        setJobs((j) => j.map((x) => (x.portal === portal ? { ...x, progress: p, done: p === 100 } : x)));
      }
    }
    const batch = simulatedBatch();
    addProjects(batch);
    toast.success(`Simulation added ${batch.length} sample projects`);
    setRunning(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5" />Western Ghats scraper (simulation)</CardTitle>
        <CardDescription>Shows the intended workflow. It does not contact PARIVESH. Live pulls exist for the Rajasthan tab only.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={run} disabled={running}>{running ? <><Loader2 className="h-4 w-4 animate-spin" />Running</> : <><Play className="h-4 w-4" />Run simulation</>}</Button>
        {jobs.map((j) => (
          <div key={j.portal} className="space-y-2 rounded-md border p-3">
            <div className="flex items-center justify-between text-sm"><span className="font-medium">{j.portal}</span><Badge variant={j.done ? "success" : "warning"}>{j.done ? "completed" : "running"}</Badge></div>
            {!j.done && <Progress value={j.progress} className="h-2" />}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function RajasthanData() {
  const { state, reload } = useRajasthanData();
  if (state.status !== "ready") return <p className="text-sm text-muted-foreground">{state.status === "loading" ? "Loading" : `Not loaded: ${state.message}`}</p>;
  const { meta, records } = state.data;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={meta.mode === "live" ? "success" : "warning"}>{meta.mode === "live" ? "Live data" : "Demo data"}</Badge>
        <span className="text-sm text-muted-foreground">{meta.recordCount} records, generated {new Date(meta.generatedAt).toLocaleString("en-IN")}</span>
        <Button variant="outline" size="sm" onClick={() => void reload()}><RefreshCw className="h-3 w-3 mr-1" />Reload file</Button>
        <Button variant="outline" size="sm" onClick={() => downloadText(`rajasthan-all-${meta.mode}.csv`, toCsv(records))}><Download className="h-3 w-3 mr-1" />Export all</Button>
      </div>
      <SourcePanel sources={meta.sources} mode={meta.mode} />
      <Card className="p-4 space-y-2 text-sm">
        <h4 className="font-medium flex items-center gap-2"><Database className="h-4 w-4" />Refresh from PARIVESH</h4>
        <p className="text-muted-foreground">Run these on a machine that can reach the portals. The browser does not scrape. The scraper writes <code className="rounded bg-muted px-1">public/data/rajasthan.json</code>.</p>
        <pre className="overflow-x-auto rounded bg-muted p-3 text-xs">{`NODE_EXTRA_CA_CERTS=./nic-chain.pem npm run rajasthan:scrape\nnpm run build`}</pre>
        <p className="text-xs text-muted-foreground">The portals send an incomplete certificate chain, so save the missing intermediate into <code className="rounded bg-muted px-1">nic-chain.pem</code>. Do not turn TLS checks off.</p>
      </Card>
    </div>
  );
}

export function AdminPanel() {
  const { getTotalProjects } = useProjects();
  const [updated] = useState(new Date());
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" />Admin Panel</CardTitle>
            <CardDescription>Manage projects, update data, and monitor system status</CardDescription>
          </div>
          <div className="text-sm text-muted-foreground">Opened: {updated.toLocaleString()}</div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="scraping">Data Scraping</TabsTrigger>
            <TabsTrigger value="rajasthan">Rajasthan Data</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-4"><div className="flex items-center gap-2 mb-2"><FileText className="h-4 w-4" /><h3 className="font-semibold">Western Ghats projects</h3></div><div className="text-2xl font-bold">{getTotalProjects()}</div><p className="text-sm text-muted-foreground">Sample records</p></Card>
              <Card className="p-4"><div className="flex items-center gap-2 mb-2"><TreePine className="h-4 w-4" /><h3 className="font-semibold">Rajasthan</h3></div><p className="text-sm text-muted-foreground">See the Rajasthan Data tab for source status.</p></Card>
              <Card className="p-4"><div className="flex items-center gap-2 mb-2"><Clock className="h-4 w-4" /><h3 className="font-semibold">Session</h3></div><div className="text-sm font-bold">{updated.toLocaleTimeString()}</div></Card>
            </div>
            <Alert><AlertTriangle className="h-4 w-4" /><AlertDescription><strong>Demo login:</strong> this gate runs in the browser and protects nothing. Add real authentication before sharing a live link.</AlertDescription></Alert>
          </TabsContent>
          <TabsContent value="scraping" className="space-y-6"><WesternGhatsScraper /></TabsContent>
          <TabsContent value="rajasthan"><RajasthanData /></TabsContent>
          <TabsContent value="system" className="space-y-3">
            {["Environmental Portal", "Forest Clearance Portal", "Wildlife Clearance Portal"].map((n) => (
              <Card key={n} className="p-4 flex items-center justify-between"><span className="font-medium">{n}</span><Badge variant="secondary"><CheckCircle2 className="h-3 w-3 mr-1" />Not monitored in this prototype</Badge></Card>
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
