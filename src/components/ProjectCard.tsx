import { AlertTriangle, Clock, ExternalLink, Eye, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Project } from "@/types";

export const riskVariant = (r: string) => (r === "Critical" || r === "High" ? "destructive" : r === "Medium" ? "warning" : r === "Low" ? "success" : "secondary");
export const statusVariant = (s: string) => {
  switch (s.toLowerCase()) {
    case "approved": return "success";
    case "rejected": return "destructive";
    case "under review": return "warning";
    default: return "secondary";
  }
};

export function ProjectCard({ project, onViewDetails }: { project: Project; onViewDetails: (id: string) => void }) {
  return (
    <Card className="group hover:shadow-earth transition-all duration-300 hover:-translate-y-1 border-l-4 border-l-primary/20 hover:border-l-primary">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg leading-tight group-hover:text-primary transition-colors">{project.title}</h3>
            <p className="text-sm text-muted-foreground mt-1">{project.company}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={riskVariant(project.riskLevel)}>
              <AlertTriangle className="w-3 h-3 mr-1" />
              {project.riskLevel} Risk
            </Badge>
            <Badge variant={statusVariant(project.status)}>{project.status}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center text-muted-foreground">
            <MapPin className="w-4 h-4 mr-1" />
            {project.location}, {project.state}
          </div>
          <Badge variant="outline">{project.projectType}</Badge>
        </div>
        <p className="text-sm text-foreground/80 line-clamp-2">{project.description}</p>
        <Separator />
        <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
          <div><span className="font-medium">Area:</span> {project.area}</div>
          <div><span className="font-medium">Submitted:</span> {project.dateSubmitted}</div>
          {project.environmentalClearance && (
            <div className="col-span-2"><span className="font-medium">Env. Clearance:</span> {project.environmentalClearance}</div>
          )}
        </div>
        <Separator />
        <div className="flex items-center justify-between">
          <div className="flex items-center text-xs text-muted-foreground">
            <Clock className="w-3 h-3 mr-1" />
            Updated {project.lastUpdate}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" className="h-8 px-3 text-xs" onClick={() => onViewDetails(project.id)}>
              <Eye className="w-3 h-3 mr-1" />
              Details
            </Button>
            <Button variant="ghost" size="sm" className="h-8 px-3 text-xs" asChild>
              <a href="https://parivesh.nic.in/" target="_blank" rel="noreferrer">
                <ExternalLink className="w-3 h-3 mr-1" />
                PARIVESH
              </a>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
