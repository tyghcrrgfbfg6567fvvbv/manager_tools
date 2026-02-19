import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type ToolResponse, type CreateToolRequest } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useTools() {
  return useQuery({
    queryKey: [api.tools.list.path],
    queryFn: async () => {
      const res = await fetch(api.tools.list.path);
      if (!res.ok) throw new Error("Failed to fetch tools");
      return api.tools.list.responses[200].parse(await res.json());
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useCreateTool() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateToolRequest) => {
      const res = await fetch(api.tools.create.path, {
        method: api.tools.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create tool");
      }
      
      return api.tools.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.tools.list.path] });
      // Invalidate entries too because adding a tool might affect grid headers eventually
      queryClient.invalidateQueries({ queryKey: [api.entries.list.path] });
      toast({
        title: "Success",
        description: "Tool added successfully",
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

export function useDeleteTool() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.tools.delete.path, { id });
      const res = await fetch(url, { method: api.tools.delete.method });
      
      if (!res.ok) {
        throw new Error("Failed to delete tool");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.tools.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.entries.list.path] });
      toast({
        title: "Success",
        description: "Tool deleted successfully",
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
