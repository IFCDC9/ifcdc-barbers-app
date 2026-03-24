import { useState } from "react";
import { useLocations, useCreateLocation, useUpdateLocation } from "@/hooks/use-locations";
import { useUser } from "@/hooks/use-auth";
import { insertLocationSchema, type Location, type InsertLocation } from "@shared/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MapPin, Plus, Loader2, Edit2, Navigation } from "lucide-react";

function formatAddress(location: Location): string {
  const parts = [];
  if (location.streetAddress) parts.push(location.streetAddress);
  const cityStateZip = [
    location.city,
    location.state,
    location.zip
  ].filter(Boolean).join(location.state && location.zip ? " " : ", ");
  if (cityStateZip) parts.push(cityStateZip);
  return parts.length > 0 ? parts.join(", ") : "No address set - click edit to add";
}

export default function LocationsPage() {
  const { data: locations, isLoading } = useLocations();
  const { data: user } = useUser();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);

  const handleEdit = (location: Location) => {
    setSelectedLocation(location);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedLocation(null);
    setIsDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/5">
      <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <motion.h1 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight"
            >
              Our Locations
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="mt-2 text-lg text-muted-foreground max-w-2xl"
            >
              Find us in your neighborhood. We are expanding to bring our services closer to you.
            </motion.p>
          </div>

          {user && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Button 
                onClick={handleCreate} 
                className="shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
                size="lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Location
              </Button>
            </motion.div>
          )}
        </div>

        {/* Content Section */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : locations?.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-border/50 rounded-3xl bg-card/30"
          >
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <MapPin className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-foreground">No locations found</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              We haven't added any locations yet. Check back soon!
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {locations?.map((location, index) => (
                <LocationCard 
                  key={location.id} 
                  location={location} 
                  index={index} 
                  canEdit={!!user}
                  onEdit={() => handleEdit(location)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        <LocationDialog 
          open={isDialogOpen} 
          onOpenChange={setIsDialogOpen} 
          location={selectedLocation} 
        />
      </div>
    </div>
  );
}

function LocationCard({ 
  location, 
  index, 
  canEdit, 
  onEdit 
}: { 
  location: Location; 
  index: number; 
  canEdit: boolean; 
  onEdit: () => void; 
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
    >
      <Card className="h-full border border-border/50 bg-card hover:border-primary/50 hover:shadow-xl transition-all duration-300 group overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 to-primary/0 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
        
        <CardHeader>
          <div className="flex justify-between items-start">
            <div className="p-3 rounded-xl bg-primary/10 text-primary w-fit mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
              <MapPin className="w-6 h-6" />
            </div>
            {canEdit && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={onEdit} 
                className="opacity-0 group-hover:opacity-100 transition-opacity"
                data-testid={`button-edit-location-${location.id}`}
              >
                <Edit2 className="w-4 h-4 text-muted-foreground" />
              </Button>
            )}
          </div>
          <CardTitle className="text-2xl font-bold font-display">{location.name || location.label}</CardTitle>
          <CardDescription className="text-sm font-medium text-primary/80 mt-1">
            {formatAddress(location)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            {location.notes || "No notes available"}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => {
              const address = encodeURIComponent(formatAddress(location));
              window.open(`https://www.google.com/maps/dir/?api=1&destination=${address}`, '_blank');
            }}
            data-testid={`button-directions-${location.id}`}
          >
            <Navigation className="w-4 h-4 mr-2" />
            Get Directions
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function LocationDialog({ 
  open, 
  onOpenChange, 
  location 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  location: Location | null; 
}) {
  const isEditing = !!location;
  const createMutation = useCreateLocation();
  const updateMutation = useUpdateLocation();
  
  const form = useForm<InsertLocation>({
    resolver: zodResolver(insertLocationSchema),
    defaultValues: {
      label: "",
      name: "",
      streetAddress: "",
      city: "",
      state: "",
      zip: "",
      notes: "",
      isActive: true,
    },
    values: location ? {
      label: location.label,
      name: location.name,
      streetAddress: location.streetAddress,
      city: location.city,
      state: location.state,
      zip: location.zip,
      notes: location.notes,
      isActive: location.isActive,
    } : undefined
  });

  const onSubmit = async (data: InsertLocation) => {
    try {
      const submitData = {
        ...data,
        label: data.name || data.label || "Location",
      };
      if (isEditing) {
        await updateMutation.mutateAsync({ id: String(location.id), ...submitData });
      } else {
        await createMutation.mutateAsync(submitData);
      }
      onOpenChange(false);
      form.reset();
    } catch (error) {
      // handled by mutation
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const hasCoordinates = location && location.latitude && location.longitude && 
    parseFloat(location.latitude) !== 0 && parseFloat(location.longitude) !== 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] border-border/50 shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display">
            {isEditing ? "Edit Location" : "Add New Location"}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Update the details for this location." 
              : "Enter the details for the new location below."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Location Details</div>
            
            <div className="space-y-2">
              <Label htmlFor="name">Business Name</Label>
              <Input 
                id="name" 
                placeholder="e.g. IFCDC Barbers" 
                {...form.register("name")} 
                className="bg-muted/30 focus:bg-background transition-colors"
                data-testid="input-location-name"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="streetAddress">Street Address <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input 
                id="streetAddress" 
                placeholder="123 Main Street" 
                {...form.register("streetAddress")} 
                className="bg-muted/30 focus:bg-background transition-colors"
                data-testid="input-location-street"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input 
                id="city" 
                placeholder="City" 
                {...form.register("city")} 
                className="bg-muted/30 focus:bg-background transition-colors"
                data-testid="input-location-city"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input 
                  id="state" 
                  placeholder="NJ" 
                  {...form.register("state")} 
                  className="bg-muted/30 focus:bg-background transition-colors"
                  data-testid="input-location-state"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zip">ZIP</Label>
                <Input 
                  id="zip" 
                  placeholder="07001" 
                  {...form.register("zip")} 
                  className="bg-muted/30 focus:bg-background transition-colors"
                  data-testid="input-location-zip"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Location Notes</Label>
              <Textarea 
                id="notes" 
                placeholder="Hours, parking info..." 
                {...form.register("notes")} 
                className="bg-muted/30 focus:bg-background transition-colors min-h-[60px]"
                data-testid="input-location-notes"
              />
            </div>

            <Button 
              type="submit" 
              disabled={isPending}
              className="w-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-primary/30"
              data-testid="button-save-location"
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Address
            </Button>
          </form>

          <div className="space-y-4">
            <div className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Map Preview</div>
            
            <div className="relative rounded-lg overflow-hidden border border-border bg-muted/30 aspect-square">
              {hasCoordinates ? (
                <iframe
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(location.longitude!) - 0.01},${parseFloat(location.latitude!) - 0.01},${parseFloat(location.longitude!) + 0.01},${parseFloat(location.latitude!) + 0.01}&layer=mapnik&marker=${location.latitude},${location.longitude}`}
                  className="w-full h-full border-0"
                  title="Location Map Preview"
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <MapPin className="w-12 h-12 mb-2 opacity-30" />
                  <p className="text-sm text-center px-4">
                    {isEditing ? "Save address to generate map pin" : "Map will appear after saving"}
                  </p>
                </div>
              )}
            </div>

            {hasCoordinates && (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  const address = encodeURIComponent(formatAddress(location));
                  window.open(`https://www.google.com/maps/dir/?api=1&destination=${address}`, '_blank');
                }}
                data-testid="button-get-directions-dialog"
              >
                <Navigation className="w-4 h-4 mr-2" />
                Get Directions
              </Button>
            )}
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button 
            type="button" 
            variant="ghost" 
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
