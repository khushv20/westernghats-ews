import { AlertTriangle, MapPin, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useProjects } from "@/context/ProjectContext";

export function Hero() {
  const { getTotalProjects } = useProjects();
  const total = getTotalProjects();
  return (
    <section className="relative">
      <div className="relative h-96 overflow-hidden rounded-xl">
        <img src="/western-ghats-hero.jpg" alt="Western Ghats - Biodiversity Hotspot" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/50 to-transparent" />
        <div className="absolute inset-0 flex items-center">
          <div className="container px-6">
            <div className="max-w-2xl space-y-6">
              <Badge variant="outline" className="bg-background/80 backdrop-blur">
                <AlertTriangle className="mr-2 h-3 w-3 text-warning" />
                Active Monitoring
              </Badge>
              <div className="space-y-4">
                <h2 className="text-4xl font-bold tracking-tight lg:text-5xl">
                  Protecting the <span className="text-gradient-earth">Western Ghats</span>
                </h2>
                <p className="text-lg text-muted-foreground">
                  Early warning system tracking infrastructure projects and environmental threats across India's most biodiverse mountain range.
                </p>
              </div>
              <div className="flex flex-wrap gap-4 pt-4">
                <Card className="px-4 py-3 bg-background/80 backdrop-blur border-primary/20">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span className="text-sm font-medium">{total} Active Projects</span>
                  </div>
                </Card>
                <Card className="px-4 py-3 bg-background/80 backdrop-blur border-primary/20">
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-destructive" />
                    <span className="text-sm font-medium">6 States Monitored</span>
                  </div>
                </Card>
                <Card className="px-4 py-3 bg-background/80 backdrop-blur border-primary/20">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-success" />
                    <span className="text-sm font-medium">Sample data</span>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
