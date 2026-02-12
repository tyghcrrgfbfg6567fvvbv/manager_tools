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
    mutationFn: async ({ entryId, toolId, used }: { entryId: number; toolId: number; used: boolean }) => {
      const url = buildUrl(api.entries.updateUsage.path, { entryId, toolId });
      const res = await fetch(url, {
        method: api.entries.updateUsage.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ used }),
      });

      if (!res.ok) throw new Error("Failed to update usage");
      return api.entries.updateUsage.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      // We optimistically update usually, but invalidating ensures consistency
      queryClient.invalidateQueries({ queryKey: [api.entries.list.path] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to save change. Please try again.",
        variant: "destructive",
      });
    },
  });
}
