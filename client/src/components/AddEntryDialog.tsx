import { useState, useMemo } from "react";
import { useCreateEntry } from "@/hooks/use-entries";
import { useTools } from "@/hooks/use-tools";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarPlus, Loader2, Search, Check, Tag, MapPin } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function AddEntryDialog() {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTools, setSelectedTools] = useState<Map<number, number>>(new Map());
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const createEntry = useCreateEntry();
  const { data: tools } = useTools();

  const filteredTools = useMemo(() => {
    if (!tools) return [];
    if (!searchTerm) return tools;
    const term = searchTerm.toLowerCase();
    return tools.filter(t => 
      t.name.toLowerCase().includes(term) ||
      (t.room && t.room.toLowerCase().includes(term)) ||
      (t.class && t.class.toLowerCase().includes(term))
    );
  }, [tools, searchTerm]);

  const toggleTool = (id: number, name: string) => {
    const next = new Map(selectedTools);
    if (next.has(id)) {
      next.delete(id);
    } else {
      const qtyInput = prompt(`How many "${name}" were taken out today?`, "1");
      const qty = parseInt(qtyInput || "0", 10);
      if (qty > 0) {
        next.set(id, qty);
      }
    }
    setSelectedTools(next);
  };

  const handleCreate = () => {
    const usages = tools?.map(t => ({
      toolId: t.id,
      used: selectedTools.has(t.id),
      quantity: selectedTools.get(t.id) || 0
    })) || [];

    createEntry.mutate({ date: selectedDate, usages }, {
      onSuccess: () => {
        setOpen(false);
        setSelectedTools(new Map());
        setSearchTerm("");
        setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => {
      setOpen(v);
      if (!v) {
        setSearchTerm("");
        setSelectedTools(new Map());
        setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
      }
    }}>
      <DialogTrigger asChild>
        <Button className="btn-primary gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 border-none px-6 py-6 text-lg md:text-base md:py-2.5">
          <CalendarPlus className="w-5 h-5" />
          Start New Day
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl h-[90vh] flex flex-col p-4 md:p-6">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Start New Day</DialogTitle>
          <DialogDescription>
            Select tools and date for logging workshop utilization.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row gap-4 my-4 shrink-0">
          <div className="flex-1">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">
              Logging Date
            </label>
            <Input
              type="date"
              className="bg-muted/50 border-none focus-visible:ring-1 focus-visible:ring-primary h-12 text-base"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
          <div className="flex-[2] relative">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">
              Search Tools
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Find tools to pick..."
                className="pl-10 bg-muted/50 border-none focus-visible:ring-1 focus-visible:ring-primary h-12 text-base"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 min-h-0 pr-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-4">
            {filteredTools.map((tool) => {
              const isSelected = selectedTools.has(tool.id);
              const qty = selectedTools.get(tool.id);
              return (
                <button
                  key={tool.id}
                  onClick={() => toggleTool(tool.id, tool.name)}
                  className={cn(
                    "flex flex-col items-start p-3 rounded-xl border transition-all text-left relative overflow-hidden",
                    isSelected 
                      ? "bg-primary/10 border-primary ring-1 ring-primary" 
                      : "bg-card border-border hover:border-primary/50"
                  )}
                >
                  <div className="flex w-full justify-between items-start mb-1">
                    <span className="font-semibold text-sm line-clamp-1 pr-8">{tool.name}</span>
                    <div className={cn(
                      "w-6 h-6 rounded-full border flex items-center justify-center transition-colors shrink-0",
                      isSelected ? "bg-primary border-primary text-white" : "border-muted-foreground/30"
                    )}>
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                  {isSelected && (
                    <div className="absolute top-0 right-0 bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-lg">
                      Qty: {qty}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 mt-1">
                    {tool.class && (
                      <span className="text-[10px] flex items-center gap-1 text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        <Tag className="w-2.5 h-2.5" />
                        {tool.class}
                      </span>
                    )}
                    {tool.room && (
                      <span className="text-[10px] flex items-center gap-1 text-orange-700 bg-orange-50 px-1.5 py-0.5 rounded">
                        <MapPin className="w-2.5 h-2.5" />
                        {tool.room}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {filteredTools.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">
              No tools found matching "{searchTerm}"
            </div>
          )}
        </ScrollArea>
        
        <DialogFooter className="pt-4 border-t">
          <div className="flex items-center justify-between w-full">
            <span className="text-sm text-muted-foreground font-medium">
              {selectedTools.size} tools selected
            </span>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreate}
                disabled={createEntry.isPending}
                className="bg-primary px-8"
              >
                {createEntry.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Log Usage"
                )}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
