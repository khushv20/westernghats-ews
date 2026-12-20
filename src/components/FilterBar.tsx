import { ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { FilterState } from "@/types";

interface FilterBarProps {
  options: Record<string, string[]>;
  labels?: Record<string, string>;
  activeFilters: FilterState;
  onFilterChange: (key: string, values: string[]) => void;
}

const defaultLabel = (k: string) => k.charAt(0).toUpperCase() + k.slice(1).replace(/([A-Z])/g, " $1");

export function FilterBar({ options, labels = {}, activeFilters, onFilterChange }: FilterBarProps) {
  const count = (k: string) => activeFilters[k]?.length || 0;
  const total = Object.values(activeFilters).reduce((n, v) => n + v.length, 0);

  const toggle = (k: string, value: string) => {
    const cur = activeFilters[k] || [];
    onFilterChange(k, cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-muted/30 rounded-lg border">
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(options).map(([key, values]) => {
          const n = count(key);
          const label = labels[key] ?? defaultLabel(key);
          return (
            <DropdownMenu key={key}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className={`relative ${n > 0 ? "border-primary bg-primary/5" : ""}`}>
                  {label}
                  {n > 0 && <Badge variant="secondary" className="ml-2 h-4 px-1 text-xs">{n}</Badge>}
                  <ChevronDown className="ml-2 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuLabel className="flex items-center justify-between">
                  {label}
                  {n > 0 && (
                    <Button variant="ghost" size="sm" className="h-auto p-1" onClick={() => onFilterChange(key, [])} aria-label={`Clear ${label}`}>
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {values.map((v) => {
                  const on = activeFilters[key]?.includes(v);
                  return (
                    <DropdownMenuItem key={v} className={`cursor-pointer ${on ? "bg-primary/10 text-primary" : ""}`} onSelect={(e) => { e.preventDefault(); toggle(key, v); }}>
                      <div className="flex items-center justify-between w-full">
                        {v}
                        {on && <div className="h-2 w-2 rounded-full bg-primary" />}
                      </div>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
      </div>
      {total > 0 && (
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-muted-foreground">{total} filter{total > 1 ? "s" : ""} applied</span>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => Object.keys(options).forEach((k) => onFilterChange(k, []))}>
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}
