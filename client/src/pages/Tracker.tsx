import { useMemo } from "react";
import { useTools } from "@/hooks/use-tools";
import { useEntries, useUpdateUsage } from "@/hooks/use-entries";
import { PageHeader } from "@/components/PageHeader";
import { AddEntryDialog } from "@/components/AddEntryDialog";
import { format, parseISO } from "date-fns";
import { Check, X, Calendar, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function Tracker() {
  const { data: tools, isLoading: isLoadingTools } = useTools();
  const { data: entries, isLoading: isLoadingEntries } = useEntries();
  const updateUsage = useUpdateUsage();

  const isLoading = isLoadingTools || isLoadingEntries;

  const sortedEntries = useMemo(() => {
    if (!entries) return [];
    // Sort by ID descending (which correlates with date for auto-increment PK)
    return [...entries].sort((a, b) => b.id - a.id);
  }, [entries]);

  // Create a lookup map for usages: entryId -> toolId -> boolean
  const usageMap = useMemo(() => {
    const map: Record<number, Record<number, boolean>> = {};
    if (!entries) return map;
    
    entries.forEach(entry => {
      map[entry.id] = {};
      entry.usages.forEach(usage => {
        map[entry.id][usage.toolId] = usage.used;
      });
    });
    return map;
  }, [entries]);

  const handleToggle = (entryId: number, toolId: number) => {
    const currentStatus = usageMap[entryId]?.[toolId] ?? false;
    updateUsage.mutate({ entryId, toolId, used: !currentStatus });
  };

  if (isLoading) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-12 bg-muted rounded-xl w-1/4 animate-pulse mb-8"></div>
        <div className="w-full h-96 bg-muted rounded-2xl animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 h-full flex flex-col pb-20 md:pb-8">
      <PageHeader 
        title="Usage Tracker" 
        description="Monitor daily tool utilization across the workshop."
      >
        <AddEntryDialog />
      </PageHeader>

      <div className="bg-white rounded-2xl border border-border shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1 custom-scrollbar">
          <Table>
            <TableHeader className="bg-muted/30 sticky top-0 z-10 backdrop-blur-sm">
              <TableRow className="hover:bg-transparent border-b border-border">
                <TableHead className="w-24 text-center font-bold text-foreground py-4 first:rounded-tl-2xl">
                  Serial #
                </TableHead>
                <TableHead className="min-w-[160px] font-bold text-foreground border-r border-border/50">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    Date
                  </div>
                </TableHead>
                {tools?.map((tool) => (
                  <TableHead 
                    key={tool.id} 
                    className="min-w-[120px] text-center font-semibold text-foreground border-r border-border/50 bg-white/50"
                  >
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex flex-col items-center gap-1 py-2 cursor-help">
                          <span className="truncate max-w-[100px]">{tool.name}</span>
                          <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-normal px-2 py-0.5 rounded-full bg-muted">
                            {tool.room || "No Loc"}
                          </span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="font-bold">{tool.name}</p>
                        <p className="text-xs text-muted-foreground">{tool.class || "Uncategorized"} • {tool.room || "No Room"}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedEntries.length > 0 ? (
                sortedEntries.map((entry) => (
                  <TableRow key={entry.id} className="group hover:bg-muted/30 transition-colors">
                    <TableCell className="text-center font-mono text-muted-foreground font-medium">
                      {entry.id}
                    </TableCell>
                    <TableCell className="font-medium text-foreground border-r border-border/50 bg-white group-hover:bg-muted/30 sticky left-0 z-0">
                      {format(parseISO(entry.date), 'MMM d, yyyy')}
                      <span className="block text-xs text-muted-foreground font-normal">
                        {format(parseISO(entry.date), 'EEEE')}
                      </span>
                    </TableCell>
                    {tools?.map((tool) => {
                      const isUsed = usageMap[entry.id]?.[tool.id] ?? false;
                      return (
                        <TableCell 
                          key={`${entry.id}-${tool.id}`} 
                          className="text-center p-0 border-r border-border/50 last:border-r-0"
                        >
                          <button
                            onClick={() => handleToggle(entry.id, tool.id)}
                            disabled={updateUsage.isPending}
                            className={cn(
                              "w-full h-16 flex items-center justify-center transition-all duration-200 outline-none focus:bg-primary/5",
                              isUsed 
                                ? "bg-emerald-50/50 hover:bg-emerald-100/50" 
                                : "hover:bg-gray-50"
                            )}
                          >
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300",
                              isUsed 
                                ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20 scale-100" 
                                : "bg-muted text-muted-foreground/30 scale-75 group-hover:scale-90"
                            )}>
                              {isUsed ? <Check className="w-5 h-5 stroke-[3]" /> : <X className="w-4 h-4" />}
                            </div>
                          </button>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={(tools?.length || 0) + 2} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <Search className="w-10 h-10 mb-2 opacity-20" />
                      <p>No tracking entries yet.</p>
                      <p className="text-sm">Click "Log Today" to start tracking.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
