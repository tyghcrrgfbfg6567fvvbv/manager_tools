import { PageHeader } from "@/components/PageHeader";
import { BarChart3 } from "lucide-react";

export default function Stats() {
  return (
    <div className="p-6 md:p-8">
      <PageHeader 
        title="Analytics" 
        description="View usage trends and tool utilization statistics."
      />
      
      <div className="flex flex-col items-center justify-center h-[50vh] text-center bg-muted/20 rounded-3xl border border-dashed border-border">
        <div className="bg-primary/10 p-4 rounded-full mb-4">
          <BarChart3 className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-2xl font-bold font-display text-foreground mb-2">Coming Soon</h3>
        <p className="text-muted-foreground max-w-md">
          Detailed analytics and charts showing tool usage frequency, peak usage days, and inventory health will be available in the next update.
        </p>
      </div>
    </div>
  );
}
