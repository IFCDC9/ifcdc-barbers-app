import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertServiceSchema, type InsertService, type Service } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2, Upload, X, Check } from "lucide-react";
import { useCreateService, useUpdateService } from "@/hooks/use-services";
import { useToast } from "@/hooks/use-toast";

interface ServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceToEdit?: Service | null;
}

export function ServiceDialog({ open, onOpenChange, serviceToEdit }: ServiceDialogProps) {
  const { toast } = useToast();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const isEditing = !!serviceToEdit;
  const isPending = createService.isPending || updateService.isPending;

  const form = useForm<InsertService>({
    resolver: zodResolver(insertServiceSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      duration: 30,
      requiresDeposit: false,
      depositAmount: null,
      isActive: true,
      imageUrl: null,
    },
  });

  const requiresDeposit = form.watch("requiresDeposit");

  useEffect(() => {
    if (serviceToEdit) {
      form.reset({
        name: serviceToEdit.name,
        description: serviceToEdit.description || "",
        price: serviceToEdit.price,
        duration: serviceToEdit.duration,
        requiresDeposit: serviceToEdit.requiresDeposit,
        depositAmount: serviceToEdit.depositAmount,
        isActive: serviceToEdit.isActive,
        imageUrl: serviceToEdit.imageUrl,
      });
      setPreviewUrl(serviceToEdit.imageUrl || null);
      setSelectedFile(null);
    } else {
      form.reset({
        name: "",
        description: "",
        price: 0,
        duration: 30,
        requiresDeposit: false,
        depositAmount: null,
        isActive: true,
        imageUrl: null,
      });
      setPreviewUrl(null);
      setSelectedFile(null);
    }
  }, [serviceToEdit, form, open]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    form.setValue("imageUrl", null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onSubmit = async (data: InsertService) => {
    try {
      if (isEditing && serviceToEdit) {
        await updateService.mutateAsync({ 
          id: serviceToEdit.id, 
          ...data, 
          imageFile: selectedFile || undefined 
        });
        toast({ title: "Service updated", description: "Changes have been saved successfully." });
      } else {
        await createService.mutateAsync({ 
          ...data, 
          imageFile: selectedFile || undefined 
        });
        toast({ title: "Service created", description: "New service has been added to the catalog." });
      }
      onOpenChange(false);
    } catch (error) {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive" 
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] glass-panel border-0 bg-white/95 dark:bg-zinc-900/95 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display">
            {isEditing ? "Edit Service" : "Add New Service"}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Update the details for this service offering." 
              : "Create a new service offering for your clients."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-semibold text-zinc-700 dark:text-zinc-300">Service Name</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g. Classic Fade" 
                      {...field} 
                      className="bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 focus:ring-primary/20"
                      data-testid="input-service-name" 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormItem>
              <FormLabel className="font-semibold text-zinc-700 dark:text-zinc-300">Service Image</FormLabel>
              <div className="space-y-3">
                {previewUrl ? (
                  <>
                    <div className="w-full h-56 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                      <img 
                        src={previewUrl} 
                        alt="Service preview" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => fileInputRef.current?.click()}
                        data-testid="button-change-image"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Change Image
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={handleRemoveImage}
                        data-testid="button-remove-image"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Remove Image
                      </Button>
                    </div>
                  </>
                ) : (
                  <div 
                    className="w-full h-56 border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-10 h-10 text-zinc-400 mb-3" />
                    <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Click to upload image</p>
                    <p className="text-xs text-zinc-400 mt-1">JPG, PNG, GIF up to 5MB</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                  data-testid="input-service-image"
                />
              </div>
            </FormItem>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-semibold text-zinc-700 dark:text-zinc-300">Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe what's included..." 
                      className="resize-none bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 focus:ring-primary/20" 
                      rows={3} 
                      {...field} 
                      value={field.value || ""}
                      data-testid="input-service-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold text-zinc-700 dark:text-zinc-300">Price ($)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-zinc-400">$</span>
                        <Input 
                          type="number" 
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          className="pl-7 bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 focus:ring-primary/20" 
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          data-testid="input-service-price"
                        />
                      </div>
                    </FormControl>
                    <FormDescription className="text-xs">
                      Enter price in dollars (e.g. 29.99)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold text-zinc-700 dark:text-zinc-300">Duration (min)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        className="bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 focus:ring-primary/20"
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        data-testid="input-service-duration"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="requiresDeposit"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border p-4 bg-zinc-50/50 dark:bg-zinc-800/30">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base font-semibold">Require Deposit?</FormLabel>
                    <FormDescription>
                      Collect a deposit when booking this service
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-requires-deposit"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {requiresDeposit && (
              <FormField
                control={form.control}
                name="depositAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold text-zinc-700 dark:text-zinc-300">Deposit Amount ($)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-zinc-400">$</span>
                        <Input 
                          type="number" 
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          className="pl-7 bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 focus:ring-primary/20" 
                          value={field.value ?? ""}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                          data-testid="input-deposit-amount"
                        />
                      </div>
                    </FormControl>
                    <FormDescription className="text-xs">
                      Amount to collect upfront (remainder due at appointment)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="rounded-lg border p-4 bg-zinc-50/50 dark:bg-zinc-800/30">
                  <div className="flex flex-row items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base font-semibold">Service Status</FormLabel>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-is-active"
                      />
                    </FormControl>
                  </div>
                  <div className="mt-3 space-y-2 text-sm">
                    <div className={`flex items-center gap-2 ${field.value ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                      <Check className={`w-4 h-4 ${field.value ? 'opacity-100' : 'opacity-30'}`} />
                      <span className={field.value ? 'font-medium' : ''}>Active - Visible to clients</span>
                    </div>
                    <div className={`flex items-center gap-2 ${!field.value ? 'text-zinc-600 dark:text-zinc-400' : 'text-muted-foreground'}`}>
                      <X className={`w-4 h-4 ${!field.value ? 'opacity-100' : 'opacity-30'}`} />
                      <span className={!field.value ? 'font-medium' : ''}>Inactive - Hidden, not deleted</span>
                    </div>
                  </div>
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isPending}
                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
                data-testid="button-save-service"
              >
                {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {isEditing ? "Save Changes" : "Create Service"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
