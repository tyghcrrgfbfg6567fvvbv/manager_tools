import { Link, useLocation } from "wouter";
import { LayoutGrid, Wrench, BarChart3, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Tracker Sheet", icon: LayoutGrid },
    { href: "/tools", label: "Manage Tools", icon: Wrench },
    { href: "/stats", label: "Analytics", icon: BarChart3 }, // Placeholder for future
  ];

  return (
    <div className="w-64 h-screen bg-white border-r border-border fixed left-0 top-0 hidden md:flex flex-col z-50 shadow-sm">
      <div className="p-8 pb-4">
        <h1 className="text-2xl font-bold font-display text-primary flex items-center gap-2">
          <Settings className="w-8 h-8 text-primary" />
          ToolBox
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Usage Management</p>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-2">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location === link.href;
          return (
            <Link key={link.href} href={link.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer group",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-white" : "text-muted-foreground group-hover:text-foreground")} />
                <span className="font-medium">{link.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-6 border-t border-border">
        <div className="bg-muted/50 rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">System Status</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-sm font-medium text-foreground">Operational</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MobileNav() {
  const [location] = useLocation();
  
  const links = [
    { href: "/", label: "Tracker", icon: LayoutGrid },
    { href: "/tools", label: "Tools", icon: Wrench },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-border p-2 z-50 flex justify-around items-center shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = location === link.href;
        return (
          <Link key={link.href} href={link.href}>
            <div className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-lg min-w-[4rem]",
              isActive ? "text-primary" : "text-muted-foreground"
            )}>
              <Icon className={cn("w-6 h-6", isActive && "fill-current/20")} />
              <span className="text-xs font-medium">{link.label}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
