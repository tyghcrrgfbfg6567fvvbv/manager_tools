import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type EntryListResponse, type CreateEntryRequest } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useEntries() {
  return useQuery({
    queryKey: [api.entries.list.path],
    queryFn: async () => {
      const res = await fetch(api.entries.list.path);
      if (!res.ok) throw new Error("Failed to fetch entries");
      return api.entries.list.responses[200].parse(await res.json());
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useCreateEntry() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateEntryRequest) => {
      const res = await fetch(api.entries.create.path, {
        method: api.entries.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        if (res.status === 409) {
          throw new Error("An entry for this date already exists");
        }
        const error = await res.json();
        throw new Error(error.message || "Failed to create entry");
      }

      return api.entries.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.entries.list.path] });
      toast({
        title: "Success",
        description: "New entry created for today",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateUsage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ entryId, toolId, used, quantity }: { entryId: number; toolId: number; used: boolean; quantity?: number }) => {
      const url = buildUrl(api.entries.updateUsage.path, { entryId, toolId });
      const res = await fetch(url, {
        method: api.entries.updateUsage.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ used, quantity }),
      });

      if (!res.ok) throw new Error("Failed to update usage");
      return api.entries.updateUsage.responses[200].parse(await res.json());
    },
    onMutate: async ({ entryId, toolId, used, quantity }) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: [api.entries.list.path] });

      // Snapshot the previous value
      const previousEntries = queryClient.getQueryData<EntryListResponse>([api.entries.list.path]);

      // Optimistically update to the new value
      queryClient.setQueryData<EntryListResponse>([api.entries.list.path], (old) => {
        if (!old) return [];
        return old.map((entry) => {
          if (entry.id !== entryId) return entry;
          
          const otherUsages = entry.usages.filter((u) => u.toolId !== toolId);
          const existingUsage = entry.usages.find((u) => u.toolId === toolId);
          
          return {
            ...entry,
            usages: [...otherUsages, { 
              toolId, 
              used, 
              quantity: quantity !== undefined ? quantity : (existingUsage?.quantity ?? 0) 
            }],
          };
        });
      });

      // Return a context object with the snapshotted value
      return { previousEntries };
    },
    onError: (error, __, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousEntries) {
        queryClient.setQueryData([api.entries.list.path], context.previousEntries);
      }
      toast({
        title: "Error",
        description: "Failed to save change. Please try again.",
        variant: "destructive",
      });
    },
  });
}
