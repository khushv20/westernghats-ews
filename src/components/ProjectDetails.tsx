import { AlertTriangle, Building, Clock, ExternalLink, FileText, MapPin, Shield, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Project } from "@/types";

const riskCls = (r: string) =>
  ({ Low: "bg-green-100 text-green-800 border-green-200", Medium: "bg-yellow-100 text-yellow-800 border-yellow-200", High: "bg-orange-100 text-orange-800 border-orange-200", Critical: "bg-red-100 text-red-800 border-red-200" })[r] ?? "bg-gray-100 text-gray-800 border-gray-200";

export const statusCls = (s: string) =>
  ({
    approved: "bg-green-100 text-green-800 border-green-200",
    "under review": "bg-blue-100 text-blue-800 border-blue-200",
    construction: "bg-purple-100 text-purple-800 border-purple-200",
    proposed: "bg-gray-100 text-gray-800 border-gray-200",
    pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    rejected: "bg-red-100 text-red-800 border-red-200",
    withdrawn: "bg-gray-100 text-gray-700 border-gray-200",
    returned: "bg-orange-100 text-orange-800 border-orange-200",
    closed: "bg-gray-100 text-gray-700 border-gray-200",
  })[s.toLowerCase()] ?? "bg-gray-100 text-gray-800 border-gray-200";

const clearanceCls = (s: string) =>
  ({
    approved: "bg-green-100 text-green-800 border-green-200",
    "approved with conditions": "bg-yellow-100 text-yellow-800 border-yellow-200",
    "under review": "bg-blue-100 text-blue-800 border-blue-200",
    applied: "bg-gray-100 text-gray-800 border-gray-200",
    rejected: "bg-red-100 text-red-800 border-red-200",
    "not required": "bg-gray-100 text-gray-600 border-gray-200",
  })[s.toLowerCase()] ?? "bg-gray-100 text-gray-800 border-gray-200";

export function ProjectDetails({ project, isOpen, onClose }: { project: Project | null; isOpen: boolean; onClose: () => void }) {
  if (!project) return null;
  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-foreground">{project.title}</DialogTitle>
          <DialogDescription className="text-base">Project ID: {project.id} • {project.projectType}</DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <Badge className={`${statusCls(project.status)} border`}>{project.status}</Badge>
            <Badge className={`${riskCls(project.riskLevel)} border`}>
              <AlertTriangle className="w-3 h-3 mr-1" />
              {project.riskLevel} Risk
            </Badge>
          </div>

          <Card>
            <CardHeader><h3 className="text-lg font-semibold flex items-center"><Building className="w-5 h-5 mr-2" />Project Overview</h3></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <div className="flex items-center"><Building className="w-4 h-4 mr-2 text-muted-foreground" /><span className="font-medium">Company:</span><span className="ml-2">{project.company}</span></div>
                  <div className="flex items-center"><MapPin className="w-4 h-4 mr-2 text-muted-foreground" /><span className="font-medium">Location:</span><span className="ml-2">{project.location}, {project.state}</span></div>
                  <div className="flex items-center"><span className="font-medium">Area:</span><span className="ml-2">{project.area}</span></div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center"><Clock className="w-4 h-4 mr-2 text-muted-foreground" /><span className="font-medium">Submitted:</span><span className="ml-2">{project.dateSubmitted}</span></div>
                  <div className="flex items-center"><Clock className="w-4 h-4 mr-2 text-muted-foreground" /><span className="font-medium">Last Update:</span><span className="ml-2">{project.lastUpdate}</span></div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><h3 className="text-lg font-semibold flex items-center"><FileText className="w-5 h-5 mr-2" />Project Description</h3></CardHeader>
            <CardContent><p className="text-sm leading-relaxed">{project.description}</p></CardContent>
          </Card>

          <Card>
            <CardHeader><h3 className="text-lg font-semibold flex items-center"><Shield className="w-5 h-5 mr-2" />Environmental & Forest Clearances</h3></CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between"><span className="text-sm font-medium">Environmental Clearance:</span><Badge className={`${clearanceCls(project.environmentalClearance || "Not Available")} border`}>{project.environmentalClearance || "Not Available"}</Badge></div>
              <div className="flex items-center justify-between"><span className="text-sm font-medium">Forest Clearance:</span><Badge className={`${clearanceCls(project.forestClearance || "Not Available")} border`}>{project.forestClearance || "Not Available"}</Badge></div>
            </CardContent>
          </Card>

          {project.currentStage && (
            <Card>
              <CardHeader><h3 className="text-lg font-semibold flex items-center"><TrendingUp className="w-5 h-5 mr-2" />Current Stage</h3></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between"><span className="text-sm font-medium">{project.currentStage}</span><span className="text-sm text-muted-foreground">{project.stageProgress}%</span></div>
                <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${project.stageProgress}%` }} /></div>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={onClose}>Close</Button>
            <Button asChild>
              <a href="https://parivesh.nic.in/" target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4 mr-2" />View in PARIVESH</a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
