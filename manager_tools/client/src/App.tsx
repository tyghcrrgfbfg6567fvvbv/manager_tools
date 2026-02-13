import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar, MobileNav } from "@/components/Sidebar";

import Tracker from "@/pages/Tracker";
import ManageTools from "@/pages/ManageTools";
import Stats from "@/pages/Stats";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Tracker} />
      <Route path="/tools" component={ManageTools} />
      <Route path="/stats" component={Stats} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="flex min-h-screen bg-background font-sans text-foreground">
          {/* Sidebar for Desktop */}
          <Sidebar />
          
          {/* Main Content Area */}
          <main className="flex-1 md:ml-64 w-full min-h-screen bg-gray-50/50">
            <Router />
          </main>
          
          {/* Mobile Navigation */}
          <MobileNav />
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
