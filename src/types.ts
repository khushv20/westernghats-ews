export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export interface Project {
  id: string;
  title: string;
  company: string;
  location: string;
  state: string;
  projectType: string;
  status: string;
  riskLevel: RiskLevel | string;
  dateSubmitted: string;
  lastUpdate: string;
  area: string;
  description: string;
  environmentalClearance?: string;
  forestClearance?: string;
  currentStage?: string;
  stageProgress?: number;
}

export interface AlertItem {
  id: string;
  type: "new_project" | "status_change" | "deadline_approaching";
  title: string;
  message: string;
  timestamp: string;
  location: string;
  urgency: "high" | "medium" | "low";
  projectId: string;
}

export type FilterState = Record<string, string[]>;
