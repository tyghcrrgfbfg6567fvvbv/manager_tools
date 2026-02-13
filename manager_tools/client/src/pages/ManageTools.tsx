import { useState } from "react";
import { useTools, useDeleteTool } from "@/hooks/use-tools";
import { PageHeader } from "@/components/PageHeader";
import { AddToolDialog } from "@/components/AddToolDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Trash2, Tag, MapPin, PackageOpen } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function ManageTools() {
  const { data: tools, isLoading } = useTools();
  const deleteTool = useDeleteTool();
  const [search, setSearch] = useState("");

  const filteredTools = tools?.filter(tool => 
    tool.name.toLowerCase().includes(search.toLowerCase()) ||
    tool.class?.toLowerCase().includes(search.toLowerCase()) ||
    tool.room?.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="p-8 space-y-4 animate-pulse">
        <div className="h-10 bg-muted rounded-xl w-1/3 mb-8"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-40 bg-muted rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 pb-20 md:pb-8">
      <PageHeader 
        title="Tool Inventory" 
        description="Manage your workshop inventory, categorize items, and track locations."
      >
        <AddToolDialog />
      </PageHeader>

      <div className="relative max-w-md w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, class, or room..."
          className="pl-10 bg-white rounded-xl border-2 focus:ring-primary/20"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filteredTools && filteredTools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTools.map((tool) => (
            <div 
              key={tool.id} 
              className="bg-white rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-all duration-300 group relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-primary/0 group-hover:bg-primary transition-all duration-300" />
              
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-primary/5 rounded-xl text-primary">
                  <PackageOpen className="w-6 h-6" />
                </div>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 -mr-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Tool?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete <strong>{tool.name}</strong>? 
                        This will remove it from all historical tracking records.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => deleteTool.mutate(tool.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              <h3 className="text-lg font-bold text-foreground mb-1">{tool.name}</h3>
              <p className="text-sm text-muted-foreground mb-4">ID: #{tool.id.toString().padStart(4, '0')}</p>

              <div className="flex flex-wrap gap-2 mt-auto">
                {tool.class && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-medium">
                    <Tag className="w-3 h-3" />
                    {tool.class}
                  </div>
                )}
                {tool.room && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-100 text-xs font-medium">
                    <MapPin className="w-3 h-3" />
                    {tool.room}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-muted/30 rounded-3xl border border-dashed border-border">
          <PackageOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-muted-foreground">No tools found</h3>
          <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
            {search ? "Try adjusting your search terms." : "Get started by adding your first tool to the inventory."}
          </p>
        </div>
      )}
    </div>
  );
}
