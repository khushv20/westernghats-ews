import { useState } from "react";
import { Leaf, Search, MapPin, Settings, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface HeaderProps {
  isAdmin: boolean;
  setIsAdmin: (v: boolean) => void;
  search: string;
  onSearch: (v: string) => void;
}

// Demo-only gate, as in the original prototype. It runs in the browser, so it protects nothing.
// Replace with real authentication before any non-demo use.
const DEMO_USER = "admin";
const DEMO_PASS = "admin123";

export function Header({ isAdmin, setIsAdmin, search, onSearch }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const [creds, setCreds] = useState({ username: "", password: "" });

  const login = () => {
    if (creds.username === DEMO_USER && creds.password === DEMO_PASS) {
      setIsAdmin(true);
      setOpen(false);
      setCreds({ username: "", password: "" });
    } else {
      alert(`Invalid credentials. Use: ${DEMO_USER} / ${DEMO_PASS}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between gap-2 px-4">
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-earth">
            <Leaf className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-xl font-bold text-gradient-earth">Western Ghats EWS</h1>
            <p className="text-xs text-muted-foreground">Early Warning System</p>
          </div>
        </div>

        <div className="flex-1 max-w-md mx-0 sm:mx-8 min-w-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search projects, locations, companies..."
              className="pl-10 transition-all focus:ring-2 focus:ring-primary/20"
              aria-label="Search projects"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <Button variant="ghost" size="sm" aria-label="Map View">
            <MapPin className="h-4 w-4 sm:mr-2" />
            <span className="hidden md:inline">Map View</span>
          </Button>
          {isAdmin ? (
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Admin Panel</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setIsAdmin(false)}>
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          ) : (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <LogIn className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Admin Login</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Admin Login</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="username" className="text-right">Username</Label>
                    <Input id="username" value={creds.username} onChange={(e) => setCreds({ ...creds, username: e.target.value })} className="col-span-3" placeholder="admin" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="password" className="text-right">Password</Label>
                    <Input id="password" type="password" value={creds.password} onChange={(e) => setCreds({ ...creds, password: e.target.value })} className="col-span-3" placeholder="admin123" />
                  </div>
                  <Button onClick={login} className="w-full">Login</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
    </header>
  );
}
