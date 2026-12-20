import { useState } from "react";
import { AlertTriangle, Clock, MapPin, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { AlertItem } from "@/types";

interface AlertsPanelProps {
  initial: AlertItem[];
  title?: string;
}

const urgencyVariant = (u: string) => (u === "high" ? "destructive" : u === "medium" ? "warning" : "secondary");

export function AlertsPanel({ initial, title = "Active Alerts" }: AlertsPanelProps) {
  const [alerts, setAlerts] = useState(initial);
  if (alerts.length === 0) return null;

  return (
    <Card className="border-l-4 border-l-warning bg-warning/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center text-lg">
          <AlertTriangle className="h-5 w-5 mr-2 text-warning" />
          {title} ({alerts.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {alerts.map((a, i) => (
            <div key={a.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={urgencyVariant(a.urgency)} className="text-xs">
                      {a.type === "new_project" ? <AlertTriangle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                      <span className="ml-1 capitalize">{a.urgency}</span>
                    </Badge>
                    <span className="text-xs text-muted-foreground">{a.timestamp}</span>
                  </div>
                  <h4 className="font-medium text-sm">{a.title}</h4>
                  <p className="text-sm text-muted-foreground">{a.message}</p>
                  <div className="flex items-center text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 mr-1" />
                    {a.location}
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setAlerts((x) => x.filter((y) => y.id !== a.id))} aria-label="Dismiss alert">
                  <X className="h-4 w-4" />
                </Button>
              </div>
              {i < alerts.length - 1 && <Separator className="mt-4" />}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
