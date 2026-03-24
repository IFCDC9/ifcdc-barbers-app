import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertService } from "@shared/schema";

// GET /services
export function useServices() {
  return useQuery({
    queryKey: [api.services.list.path],
    queryFn: async () => {
      const res = await fetch(api.services.list.path);
      if (!res.ok) throw new Error("Failed to fetch services");
      return api.services.list.responses[200].parse(await res.json());
    },
  });
}

// POST /services with FormData support for image upload
export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertService & { imageFile?: File }) => {
      const formData = new FormData();
      formData.append("name", data.name);
      if (data.description) formData.append("description", data.description);
      formData.append("price", String(data.price));
      formData.append("duration", String(data.duration));
      formData.append("requiresDeposit", String(data.requiresDeposit));
      if (data.depositAmount != null) formData.append("depositAmount", String(data.depositAmount));
      formData.append("isActive", String(data.isActive));
      if (data.imageUrl) formData.append("imageUrl", data.imageUrl);
      if (data.imageFile) formData.append("image", data.imageFile);
      
      const res = await fetch(api.services.create.path, {
        method: api.services.create.method,
        body: formData,
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = await res.json();
          throw new Error(error.message);
        }
        if (res.status === 401) throw new Error("Unauthorized");
        throw new Error("Failed to create service");
      }
      return api.services.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.services.list.path] }),
  });
}

// PUT /services/:id with FormData support for image upload
export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, imageFile, ...updates }: { id: string; imageFile?: File } & Partial<InsertService>) => {
      const formData = new FormData();
      if (updates.name) formData.append("name", updates.name);
      if (updates.description !== undefined) formData.append("description", updates.description || "");
      if (updates.price !== undefined) formData.append("price", String(updates.price));
      if (updates.duration !== undefined) formData.append("duration", String(updates.duration));
      if (updates.requiresDeposit !== undefined) formData.append("requiresDeposit", String(updates.requiresDeposit));
      if (updates.depositAmount !== undefined) formData.append("depositAmount", String(updates.depositAmount ?? ""));
      if (updates.isActive !== undefined) formData.append("isActive", String(updates.isActive));
      if (updates.imageUrl !== undefined) formData.append("imageUrl", updates.imageUrl || "");
      if (imageFile) formData.append("image", imageFile);

      const url = buildUrl(api.services.update.path, { id });
      
      const res = await fetch(url, {
        method: api.services.update.method,
        body: formData,
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = await res.json();
          throw new Error(error.message);
        }
        if (res.status === 404) throw new Error("Service not found");
        throw new Error("Failed to update service");
      }
      return api.services.update.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.services.list.path] }),
  });
}

// DELETE /services/:id
export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const url = buildUrl(api.services.delete.path, { id });
      const res = await fetch(url, {
        method: api.services.delete.method,
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 404) throw new Error("Service not found");
        throw new Error("Failed to delete service");
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.services.list.path] }),
  });
}
