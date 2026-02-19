import { useMemo, useState } from "react";
import { useTools } from "@/hooks/use-tools";
import { useEntries, useUpdateUsage } from "@/hooks/use-entries";
import { PageHeader } from "@/components/PageHeader";
import { AddEntryDialog } from "@/components/AddEntryDialog";
import { format, parseISO } from "date-fns";
import { Check, X, Calendar, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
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
  const [searchTerm, setSearchTerm] = useState("");

  const isLoading = isLoadingTools || isLoadingEntries;

  const sortedEntries = useMemo(() => {
    if (!entries) return [];
    // Sort by ID descending (which correlates with date for auto-increment PK)
    return [...entries].sort((a, b) => b.id - a.id);
  }, [entries]);

  const filteredTools = useMemo(() => {
    if (!tools) return [];
    if (!searchTerm) return tools;
    
    const term = searchTerm.toLowerCase();
    return tools.filter(tool => 
      tool.name.toLowerCase().includes(term) ||
      (tool.room && tool.room.toLowerCase().includes(term)) ||
      (tool.class && tool.class.toLowerCase().includes(term))
    );
  }, [tools, searchTerm]);

  // Create a lookup map for usages: entryId -> toolId -> { used, quantity }
  const usageMap = useMemo(() => {
    const map: Record<number, Record<number, { used: boolean; quantity: number }>> = {};
    if (!entries) return map;
    
    entries.forEach(entry => {
      map[entry.id] = {};
      entry.usages.forEach(usage => {
        map[entry.id][usage.toolId] = { used: usage.used, quantity: usage.quantity };
      });
    });
    return map;
  }, [entries]);

  const handleToggle = (entryId: number, toolId: number, toolName: string) => {
    const current = usageMap[entryId]?.[toolId] ?? { used: false, quantity: 0 };
    
    if (!current.used) {
      // If marking as used, ask for quantity
      const qtyInput = prompt(`How many "${toolName}" were taken out today?`, "1");
      const qty = parseInt(qtyInput || "0", 10);
      if (qty > 0) {
        updateUsage.mutate({ entryId, toolId, used: true, quantity: qty });
      }
    } else {
      // If unmarking, set to 0 and false
      updateUsage.mutate({ entryId, toolId, used: false, quantity: 0 });
    }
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

      <div className="mb-6 flex flex-col md:flex-row gap-4 items-start md:items-center">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search tools to tick mark..."
            className="pl-10 bg-white rounded-xl border-2 focus:ring-primary/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {searchTerm && (
          <div className="text-sm text-muted-foreground animate-in fade-in slide-in-from-left-2">
            Showing <strong>{filteredTools.length}</strong> of <strong>{tools?.length || 0}</strong> tools
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-border shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1 custom-scrollbar">
          <Table>
            <TableHeader className="bg-muted sticky top-0 z-10">
              <TableRow className="hover:bg-transparent border-b border-border">
                <TableHead className="w-20 min-w-[80px] text-center font-bold text-foreground py-4 sticky left-0 z-20 bg-muted backdrop-blur-sm first:rounded-tl-2xl">
                  Serial #
                </TableHead>
                <TableHead className="min-w-[130px] font-bold text-foreground border-r border-border/50 bg-muted">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    Date
                  </div>
                </TableHead>
                {filteredTools?.map((tool) => (
                  <TableHead 
                    key={tool.id} 
                    className="min-w-[110px] text-center font-semibold text-foreground border-r border-border/50 bg-white"
                  >
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex flex-col items-center gap-1 py-3 cursor-help">
                          <span className="truncate max-w-[90px] text-sm">{tool.name}</span>
                          <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-normal px-2 py-0.5 rounded-full bg-muted">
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
                    <TableCell className="w-20 min-w-[80px] text-center font-mono text-muted-foreground font-medium sticky left-0 z-10 bg-white group-hover:bg-muted transition-colors">
                      {entry.id}
                    </TableCell>
                    <TableCell className="min-w-[130px] font-medium text-foreground border-r border-border/50 bg-white group-hover:bg-muted transition-colors">
                      {format(parseISO(entry.date), 'MMM d, yyyy')}
                      <span className="block text-[10px] text-muted-foreground font-normal">
                        {format(parseISO(entry.date), 'EEEE')}
                      </span>
                    </TableCell>
                    {filteredTools?.map((tool) => {
                      const status = usageMap[entry.id]?.[tool.id] ?? { used: false, quantity: 0 };
                      const isUsed = status.used;
                      return (
                        <TableCell 
                          key={`${entry.id}-${tool.id}`} 
                          className="text-center p-0 border-r border-border/50 last:border-r-0"
                        >
                          <button
                            onClick={() => handleToggle(entry.id, tool.id, tool.name)}
                            disabled={updateUsage.isPending}
                            className={cn(
                              "w-full h-20 md:h-16 flex items-center justify-center transition-all duration-200 outline-none focus:bg-primary/5",
                              isUsed 
                                ? "bg-emerald-50/50 hover:bg-emerald-100/50" 
                                : "hover:bg-gray-50"
                            )}
                          >
                            <div className={cn(
                              "w-12 h-10 md:w-10 md:h-8 rounded-xl md:rounded-lg flex items-center justify-center transition-all duration-300 relative",
                              isUsed 
                                ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20 scale-100" 
                                : "bg-muted text-muted-foreground/30 scale-75 group-hover:scale-90"
                            )}>
                              {isUsed ? (
                                <div className="flex flex-col items-center">
                                  <Check className="w-4 h-4 md:w-3 md:h-3 stroke-[3]" />
                                  <span className="text-[10px] md:text-[8px] font-bold leading-none">{status.quantity}</span>
                                </div>
                              ) : (
                                <X className="w-5 h-5 md:w-4 md:h-4" />
                              )}
                            </div>
                          </button>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={(filteredTools?.length || 0) + 2} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <Search className="w-10 h-10 mb-2 opacity-20" />
                      <p>No tracking entries yet.</p>
                      <p className="text-sm">Click "Start New Day" to start tracking.</p>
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
