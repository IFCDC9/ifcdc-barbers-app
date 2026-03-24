import { useState } from "react";
import { useServices, useDeleteService } from "@/hooks/use-services";
import { useUser } from "@/hooks/use-auth";
import { ServiceCard } from "@/components/ServiceCard";
import { ServiceDialog } from "@/components/ServiceDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Loader2, Scissors } from "lucide-react";
import { type Service } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { motion, AnimatePresence } from "framer-motion";
import { theme } from "@/theme";

export default function ServicesPage() {
  const { data: services, isLoading, error } = useServices();
  const { data: user } = useUser();
  const { toast } = useToast();
  const deleteService = useDeleteService();

  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filteredServices = services?.filter(service => 
    service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEdit = (service: Service) => {
    setEditingService(service);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingService(null);
    setIsDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      await deleteService.mutateAsync(deleteId);
      toast({ title: "Service deleted", description: "The service has been permanently removed." });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to delete service", 
        variant: "destructive" 
      });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="min-h-screen w-full" style={{ backgroundColor: theme.colors.bgPrimary }}>
      {/* Hero Section */}
      <div className="relative w-full overflow-hidden" style={{ backgroundColor: theme.colors.bgSecondary }}>
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10 blur-3xl" 
          style={{ backgroundColor: theme.colors.gold }} 
        />
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full opacity-5 blur-2xl" 
          style={{ backgroundColor: theme.colors.gold }} 
        />

        <div className="relative z-10 container mx-auto px-4 py-16 sm:py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-3 mb-6">
              <Scissors className="w-8 h-8" style={{ color: theme.colors.gold }} />
              <span 
                className="text-sm font-semibold tracking-widest uppercase"
                style={{ color: theme.colors.gold }}
              >
                Premium Grooming
              </span>
            </div>
            <h1 
              className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 tracking-tight"
              style={{ color: theme.colors.textPrimary }}
            >
              Our <span style={{ color: theme.colors.gold }}>Services</span>
            </h1>
            <p 
              className="text-lg sm:text-xl max-w-2xl mx-auto font-light leading-relaxed"
              style={{ color: theme.colors.textSecondary }}
            >
              Expert cuts, classic shaves, and premium grooming services. 
              Experience the art of barbering at its finest.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        {/* Search & Actions Bar */}
        <div 
          className="rounded-xl p-6 mb-10 border"
          style={{ 
            backgroundColor: theme.colors.bgSecondary,
            borderColor: `${theme.colors.gold}20`
          }}
        >
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-96">
              <Search 
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" 
                style={{ color: theme.colors.muted }}
              />
              <Input
                placeholder="Search services..."
                className="pl-10 border-0"
                style={{ 
                  backgroundColor: theme.colors.bgPrimary,
                  color: theme.colors.textPrimary
                }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-services"
              />
            </div>
            
            {user && (
              <Button 
                onClick={handleCreate}
                className="w-full sm:w-auto transition-all duration-300"
                style={{ 
                  backgroundColor: theme.colors.gold,
                  color: theme.colors.bgPrimary
                }}
                data-testid="button-create-service"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Service
              </Button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 
              className="w-10 h-10 animate-spin mb-4" 
              style={{ color: theme.colors.gold }}
            />
            <p style={{ color: theme.colors.textSecondary }}>Loading services...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-20">
            <p className="text-lg font-semibold" style={{ color: theme.colors.error }}>
              Failed to load services
            </p>
            <p className="text-sm opacity-80" style={{ color: theme.colors.textSecondary }}>
              Please try again later
            </p>
          </div>
        )}

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          <AnimatePresence>
            {filteredServices?.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                isAuthenticated={!!user}
                onEdit={handleEdit}
                onDelete={setDeleteId}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Empty State */}
        {!isLoading && !error && filteredServices?.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div 
              className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
              style={{ backgroundColor: theme.colors.bgSecondary }}
            >
              <Scissors className="w-10 h-10" style={{ color: theme.colors.muted }} />
            </div>
            <h3 
              className="text-xl font-bold mb-2"
              style={{ color: theme.colors.textPrimary }}
            >
              No services found
            </h3>
            <p 
              className="max-w-sm mb-6"
              style={{ color: theme.colors.textSecondary }}
            >
              {searchQuery 
                ? "We couldn't find any services matching your search." 
                : "No services have been added yet."}
            </p>
            {user && (
              <Button 
                variant="outline" 
                onClick={handleCreate}
                style={{ 
                  borderColor: theme.colors.gold,
                  color: theme.colors.gold
                }}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add First Service
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <ServiceDialog 
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        serviceToEdit={editingService} 
      />

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the service.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteService.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
