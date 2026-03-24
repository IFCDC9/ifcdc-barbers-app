import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Check, DollarSign, Loader2, CalendarDays, User, ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { format, addDays, setHours, setMinutes, isBefore, isAfter, startOfDay } from "date-fns";
import type { Location, Availability, Service } from "@shared/schema";
import { cn } from "@/lib/utils";
import { theme } from "@/theme";

type BookingStep = "service" | "datetime" | "details" | "confirm";

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00"
];

const clientDetailsSchema = z.object({
  clientName: z.string().min(2, "Name must be at least 2 characters"),
  clientEmail: z.string().email("Please enter a valid email address"),
  clientPhone: z.string().optional().refine(
    (val) => !val || /^[\d\s\-\(\)\+]+$/.test(val),
    "Please enter a valid phone number"
  ),
  notes: z.string().optional(),
});

type ClientDetailsForm = z.infer<typeof clientDetailsSchema>;

export default function BookingPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  const [step, setStep] = useState<BookingStep>("service");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const form = useForm<ClientDetailsForm>({
    resolver: zodResolver(clientDetailsSchema),
    mode: "onChange",
    defaultValues: {
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      notes: "",
    },
  });

  const { data: services = [], isLoading: servicesLoading } = useQuery<Service[]>({
    queryKey: ["/services"],
  });

  const formatPrice = (dollars: number | string) => {
    const num = Number(dollars);
    return `$${Number.isInteger(num) ? num : num.toFixed(2)}`;
  };

  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/locations"],
  });

  const { data: availability = [], isLoading: availabilityLoading } = useQuery<Availability[]>({
    queryKey: ["/availability"],
  });

  const enabledServices = services.filter(s => s.isActive);
  const enabledLocations = locations.filter(l => l.isActive);

  const bookMutation = useMutation({
    mutationFn: async (formData: ClientDetailsForm) => {
      if (!selectedService || !selectedDate || !selectedTime) {
        throw new Error("Missing required fields");
      }

      const [hours, minutes] = selectedTime.split(":").map(Number);
      const scheduledAt = setMinutes(setHours(selectedDate, hours), minutes);

      return apiRequest("POST", "/appointments", {
        serviceId: selectedService.id,
        locationId: selectedLocation?.id || null,
        clientName: formData.clientName,
        clientEmail: formData.clientEmail,
        clientPhone: formData.clientPhone || null,
        scheduledAt: scheduledAt.toISOString(),
        notes: formData.notes || null,
        status: "pending",
      });
    },
    onSuccess: () => {
      toast({
        title: "Booking confirmed!",
        description: "We'll send you a confirmation email shortly.",
      });
      setStep("confirm");
    },
    onError: (error: Error) => {
      toast({
        title: "Booking failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const isDateDisabled = (date: Date) => {
    const today = startOfDay(new Date());
    if (isBefore(date, today)) return true;
    if (isAfter(date, addDays(today, 60))) return true;
    
    // If availability data hasn't loaded yet, allow weekdays by default
    if (availability.length === 0) {
      const dayOfWeek = date.getDay();
      // Default: allow Mon-Sat (1-6), disable Sunday (0)
      return dayOfWeek === 0;
    }
    
    const dayOfWeek = date.getDay();
    const availableDay = availability.find(a => a.dayOfWeek === dayOfWeek && a.isActive);
    return !availableDay;
  };

  const getAvailableTimeSlots = () => {
    if (!selectedDate) return [];
    
    const dayOfWeek = selectedDate.getDay();
    const dayAvailability = availability.find(a => a.dayOfWeek === dayOfWeek && a.isActive);
    
    // If availability hasn't loaded yet, show default business hours
    if (!dayAvailability && availability.length === 0) {
      // Default: 9am-5pm for weekdays, 10am-3pm for Saturday
      const defaultStart = dayOfWeek === 6 ? "10:00" : "09:00";
      const defaultEnd = dayOfWeek === 6 ? "15:00" : "17:00";
      
      return TIME_SLOTS.filter(slot => {
        const [h, m] = slot.split(":").map(Number);
        const slotMinutes = h * 60 + m;
        const [startH, startM] = defaultStart.split(":").map(Number);
        const [endH, endM] = defaultEnd.split(":").map(Number);
        return slotMinutes >= startH * 60 + startM && slotMinutes < endH * 60 + endM;
      });
    }
    
    if (!dayAvailability) return [];

    return TIME_SLOTS.filter(slot => {
      const [h, m] = slot.split(":").map(Number);
      const slotMinutes = h * 60 + m;
      
      const [startH, startM] = dayAvailability.startTime.split(":").map(Number);
      const [endH, endM] = dayAvailability.endTime.split(":").map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;
      
      return slotMinutes >= startMinutes && slotMinutes < endMinutes;
    });
  };

  const canProceed = () => {
    switch (step) {
      case "service":
        return !!selectedService;
      case "datetime":
        return !!selectedDate && !!selectedTime;
      case "details":
        return form.formState.isValid;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (step === "service") setStep("datetime");
    else if (step === "datetime") setStep("details");
  };

  const handleBack = () => {
    if (step === "datetime") setStep("service");
    else if (step === "details") setStep("datetime");
  };

  const onSubmit = (data: ClientDetailsForm) => {
    bookMutation.mutate(data);
  };

  const steps = [
    { id: "service", label: "Service", icon: Check },
    { id: "datetime", label: "Date & Time", icon: CalendarDays },
    { id: "details", label: "Your Details", icon: User },
  ];

  if (servicesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const openDirections = async () => {
    const res = await fetch('/api/location/active');
    const loc = await res.json();
    if (!loc) return alert('Location unavailable');

    const { latitude, longitude } = loc;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

    const url = isIOS
      ? `maps://?daddr=${latitude},${longitude}`
      : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

    window.location.href = url;
  };

  if (step === "confirm") {
    const formValues = form.getValues();
    return (
      <div className="container mx-auto px-4 py-12 max-w-lg">
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-6">
              <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-bold mb-2" data-testid="text-booking-success">Booking Confirmed!</h2>
            <p className="text-muted-foreground text-center mb-6">
              Thank you for booking with IFCDC Barbers. We've sent a confirmation to {formValues.clientEmail}.
            </p>
            <div className="bg-muted rounded-md p-4 w-full space-y-2 mb-6">
              <p><strong>Service:</strong> {selectedService?.name}</p>
              <p><strong>Date:</strong> {selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")}</p>
              <p><strong>Time:</strong> {selectedTime}</p>
              {selectedLocation && <p><strong>Location:</strong> {selectedLocation.name}</p>}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={openDirections} variant="outline" data-testid="button-get-directions">
                📍 Get Directions
              </Button>
              <Button onClick={() => navigate("/")} data-testid="button-back-home">
                Back to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" data-testid="text-booking-title">Book an Appointment</h1>
        <p className="text-muted-foreground">Schedule your next visit with IFCDC Barbers</p>
      </div>

      <div className="flex items-center justify-center mb-8">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <div className={cn(
              "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors",
              step === s.id ? "bg-primary border-primary text-primary-foreground" :
              steps.findIndex(x => x.id === step) > i ? "bg-primary/20 border-primary/40 text-primary" :
              "bg-muted border-muted-foreground/30 text-muted-foreground"
            )}>
              {steps.findIndex(x => x.id === step) > i ? (
                <Check className="w-5 h-5" />
              ) : (
                <span className="text-sm font-medium">{i + 1}</span>
              )}
            </div>
            <span className={cn(
              "hidden sm:block ml-2 text-sm font-medium",
              step === s.id ? "text-foreground" : "text-muted-foreground"
            )}>
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <div className={cn(
                "w-12 sm:w-20 h-0.5 mx-2 sm:mx-4",
                steps.findIndex(x => x.id === step) > i ? "bg-primary/40" : "bg-muted-foreground/30"
              )} />
            )}
          </div>
        ))}
      </div>

      {step === "service" && (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Select a Service</h2>
          
          {enabledServices.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No services available at this time.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {enabledServices.map((service) => {
                const isSelected = selectedService?.id === service.id;
                return (
                  <div
                    key={service.id}
                    onClick={() => setSelectedService(service)}
                    style={{
                      backgroundColor: isSelected 
                        ? theme.colors.gold 
                        : theme.colors.bgSecondary,
                      borderRadius: 12,
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      overflow: "hidden",
                      border: isSelected ? `2px solid ${theme.colors.gold}` : "2px solid transparent"
                    }}
                    data-testid={`card-service-${service.id}`}
                  >
                    {service.imageUrl && (
                      <div style={{ 
                        width: "100%", 
                        height: 180, 
                        overflow: "hidden",
                        backgroundColor: theme.colors.bgPrimary
                      }}>
                        <img 
                          src={service.imageUrl} 
                          alt={service.name}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover"
                          }}
                          data-testid={`img-service-${service.id}`}
                        />
                      </div>
                    )}
                    <div style={{ padding: 16 }}>
                      <p style={{
                        color: isSelected ? theme.colors.bgPrimary : theme.colors.textPrimary,
                        fontWeight: 600,
                        fontSize: theme.typography.body.fontSize,
                        marginBottom: 4
                      }}>
                        {service.name}
                      </p>
                      {service.description && (
                        <p style={{
                          color: isSelected ? theme.colors.bgPrimary : theme.colors.textSecondary,
                          fontSize: theme.typography.label.fontSize,
                          marginBottom: 8
                        }}>
                          {service.description}
                        </p>
                      )}
                      <p style={{
                        color: isSelected ? theme.colors.bgPrimary : theme.colors.gold,
                        fontWeight: 700,
                        fontSize: theme.typography.body.fontSize
                      }}>
                        {formatPrice(service.price)}
                      </p>
                      {service.requiresDeposit && service.depositAmount && (
                        <p style={{
                          color: isSelected ? theme.colors.bgPrimary : theme.colors.textSecondary,
                          fontSize: theme.typography.label.fontSize,
                          marginTop: 4
                        }}>
                          {formatPrice(service.depositAmount)} deposit required
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {enabledLocations.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Select Location (Optional)</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {enabledLocations.map((location) => {
                  const isSelected = selectedLocation?.id === location.id;
                  return (
                    <div
                      key={location.id}
                      onClick={() => setSelectedLocation(
                        selectedLocation?.id === location.id ? null : location
                      )}
                      style={{
                        backgroundColor: isSelected 
                          ? theme.colors.gold 
                          : theme.colors.bgSecondary,
                        padding: 16,
                        borderRadius: 10,
                        cursor: "pointer",
                        transition: "all 0.2s ease"
                      }}
                      data-testid={`card-location-${location.id}`}
                    >
                      <p style={{
                        color: isSelected ? theme.colors.bgPrimary : theme.colors.textPrimary,
                        fontWeight: 600,
                        marginBottom: 4
                      }}>
                        {location.name}
                      </p>
                      <p style={{
                        color: isSelected ? theme.colors.bgPrimary : theme.colors.textSecondary,
                        fontSize: theme.typography.label.fontSize
                      }}>
                        {location.address}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {step === "datetime" && (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Choose Date & Time</h2>
          
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Select Date</CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date);
                    setSelectedTime(null);
                  }}
                  disabled={isDateDisabled}
                  className="rounded-md"
                  data-testid="calendar-date-picker"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Select Time</CardTitle>
                <CardDescription>
                  {selectedDate ? format(selectedDate, "EEEE, MMMM d") : "Choose a date first"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedDate ? (
                  <div className="grid grid-cols-3 gap-2">
                    {getAvailableTimeSlots().map((slot) => {
                      const isSelected = selectedTime === slot;
                      return (
                        <Button
                          key={slot}
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedTime(slot)}
                          style={{
                            backgroundColor: isSelected 
                              ? theme.colors.gold 
                              : theme.colors.bgSecondary,
                            borderColor: isSelected ? theme.colors.gold : theme.colors.bgSecondary,
                            color: isSelected ? theme.colors.bgPrimary : theme.colors.textPrimary,
                            fontWeight: isSelected ? 600 : 400
                          }}
                          data-testid={`button-time-${slot.replace(":", "")}`}
                        >
                          {slot}
                        </Button>
                      );
                    })}
                    {getAvailableTimeSlots().length === 0 && (
                      <p className="col-span-3 text-sm text-muted-foreground py-4 text-center">
                        No time slots available for this date
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    Please select a date to see available times
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {step === "details" && (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-lg mx-auto">
            <h2 className="text-xl font-semibold">Your Details</h2>
            
            <Card>
              <CardContent className="space-y-4 pt-6">
                <FormField
                  control={form.control}
                  name="clientName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="John Smith" 
                          {...field} 
                          data-testid="input-client-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="clientEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input 
                          type="email"
                          placeholder="john@example.com" 
                          {...field} 
                          data-testid="input-client-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="clientPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          type="tel"
                          placeholder="Mobile phone" 
                          {...field} 
                          data-testid="input-client-phone"
                          className="mobile-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Special Requests (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any special requests or notes for your appointment"
                          rows={3}
                          {...field} 
                          data-testid="input-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card className="bg-muted/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Service</span>
                  <span className="font-medium">{selectedService?.name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">{selectedDate && format(selectedDate, "MMM d, yyyy")}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Time</span>
                  <span className="font-medium">{selectedTime}</span>
                </div>
                {selectedLocation && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Location</span>
                    <span className="font-medium">{selectedLocation.name}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2 pt-2 border-t">
                  <span className="font-medium">Total</span>
                  <span className="font-bold">{selectedService && formatPrice(selectedService.price)}</span>
                </div>
                {selectedService?.requiresDeposit && selectedService.depositAmount && (
                  <div className="flex justify-between gap-2 text-primary">
                    <span className="font-medium">Deposit Due Now</span>
                    <span className="font-bold">{formatPrice(selectedService.depositAmount)}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between pt-6 border-t">
              <Button type="button" variant="outline" onClick={handleBack} data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              
              <Button
                type="submit"
                disabled={!form.formState.isValid || bookMutation.isPending}
                style={{
                  backgroundColor: theme.colors.gold,
                  color: theme.colors.bgPrimary,
                  borderRadius: 8
                }}
                data-testid="button-submit-booking"
              >
                {bookMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Booking...
                  </>
                ) : (
                  <>
                    Confirm Booking
                    <Check className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      )}

      {step !== "details" && (
        <div className="flex justify-between mt-8 pt-6 border-t">
          {step !== "service" ? (
            <Button variant="outline" onClick={handleBack} data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          ) : (
            <div />
          )}
          
          <Button
            onClick={handleNext}
            disabled={!canProceed()}
            style={{
              backgroundColor: theme.colors.gold,
              color: theme.colors.bgPrimary,
              borderRadius: 8
            }}
            data-testid="button-next"
          >
            Continue
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      )}
    </div>
  );
}
