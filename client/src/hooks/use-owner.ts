import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertUser } from "@shared/routes";
import { z } from "zod";

// Define the partial update type based on the schema
type UpdateProfileInput = Partial<InsertUser>;

export function useOwnerProfile() {
  return useQuery({
    queryKey: [api.owner.getProfile.path],
    queryFn: async () => {
      const res = await fetch(api.owner.getProfile.path, { credentials: "include" });
      if (res.status === 401) throw new Error("Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch profile");
      return api.owner.getProfile.responses[200].parse(await res.json());
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (updates: UpdateProfileInput) => {
      const validated = api.owner.updateProfile.input.parse(updates);
      
      const res = await fetch(api.owner.updateProfile.path, {
        method: api.owner.updateProfile.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.owner.updateProfile.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        if (res.status === 401) throw new Error("Unauthorized");
        throw new Error("Failed to update profile");
      }
      
      return api.owner.updateProfile.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      // Invalidate both the owner profile and the auth check
      queryClient.invalidateQueries({ queryKey: [api.owner.getProfile.path] });
      queryClient.invalidateQueries({ queryKey: [api.auth.me.path] });
    },
  });
}
