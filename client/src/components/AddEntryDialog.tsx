import { useState } from "react";
import { useCreateEntry } from "@/hooks/use-entries";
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
import { CalendarPlus, Loader2 } from "lucide-react";

export function AddEntryDialog() {
  const [open, setOpen] = useState(false);
  const createEntry = useCreateEntry();
  
  // Default to today's date in YYYY-MM-DD
  const today = format(new Date(), 'yyyy-MM-dd');

  const handleCreate = () => {
    createEntry.mutate({ date: today }, {
      onSuccess: () => setOpen(false)
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="btn-primary gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 border-none">
          <CalendarPlus className="w-4 h-4" />
          Log Today ({today})
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Start New Day</DialogTitle>
          <DialogDescription>
            Create a new tracking sheet for today, <strong>{format(new Date(), 'MMMM d, yyyy')}</strong>.
            <br className="mb-2"/>
            This will add a new row to your tracker.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="bg-muted p-4 rounded-lg border border-border">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to start logging tools for today? 
              You can modify tool usage after creating the entry.
            </p>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleCreate}
            disabled={createEntry.isPending}
            className="bg-primary"
          >
            {createEntry.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Entry"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
