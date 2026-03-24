import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Clock, User, Mail, Phone, Plus, Pencil, Trash2, CalendarDays, List } from "lucide-react";
import { useUser } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState, useMemo } from "react";
import type { Appointment, Service } from "@shared/schema";
import { AppointmentCalendar } from "@/components/appointment-calendar";
import { format, isToday } from "date-fns";
import { theme } from "@/theme";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400",
  confirmed: "bg-green-500/20 text-green-600 dark:text-green-400",
  cancelled: "bg-red-500/20 text-red-600 dark:text-red-400",
  completed: "bg-blue-500/20 text-blue-600 dark:text-blue-400",
};

function formatDateTime(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

type ViewMode = "list" | "calendar";

export default function AppointmentsPage() {
  const { data: user } = useUser();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("calendar");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | null>(null);

  const { data: appointments, isLoading } = useQuery<Appointment[]>({
    queryKey: ["/appointments"],
    enabled: !!user,
  });

  const { data: services } = useQuery<Service[]>({
    queryKey: ["/services"],
  });

  const todaysAppointments = useMemo(() => {
    if (!appointments) return 0;
    return appointments.filter(apt => isToday(new Date(apt.scheduledAt))).length;
  }, [appointments]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/appointments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/appointments"] });
      setIsAddOpen(false);
      toast({ title: "Appointment created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create appointment", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return apiRequest("PUT", `/appointments/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/appointments"] });
      setEditingAppointment(null);
      toast({ title: "Appointment updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update appointment", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/appointments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/appointments"] });
      toast({ title: "Appointment deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete appointment", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      serviceId: formData.get("serviceId"),
      clientName: formData.get("clientName"),
      clientEmail: formData.get("clientEmail"),
      clientPhone: formData.get("clientPhone") || null,
      scheduledAt: new Date(formData.get("scheduledAt") as string).toISOString(),
      notes: formData.get("notes") || null,
      status: formData.get("status") || "pending",
    };

    if (editingAppointment) {
      updateMutation.mutate({ id: editingAppointment.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="glass-card max-w-md">
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">Please log in to view appointments.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading appointments...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground mb-2">
              Appointments
            </h1>
            <p className="text-muted-foreground">
              Manage your upcoming appointments.
            </p>
          </div>

          <div 
            style={{
              backgroundColor: theme.colors.bgSecondary,
              padding: 16,
              borderRadius: 10
            }}
            data-testid="card-today-bookings"
          >
            <p style={{ color: theme.colors.textPrimary, fontSize: 16, fontWeight: 500 }}>
              Today's Bookings
            </p>
            <p style={{ color: theme.colors.textSecondary, marginTop: 6 }}>
              {todaysAppointments} appointment{todaysAppointments !== 1 ? 's' : ''} scheduled
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-6">
            <div className="flex rounded-md border">
              <Button
                variant={viewMode === "calendar" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("calendar")}
                className="rounded-r-none"
                data-testid="button-view-calendar"
              >
                <CalendarDays className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="rounded-l-none"
                data-testid="button-view-list"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-appointment">
                  <Plus className="w-4 h-4 mr-2" />
                  New Appointment
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Appointment</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="serviceId">Service</Label>
                  <Select name="serviceId" required>
                    <SelectTrigger data-testid="select-service">
                      <SelectValue placeholder="Select a service" />
                    </SelectTrigger>
                    <SelectContent>
                      {services?.map((service) => (
                        <SelectItem key={service.id} value={service.id}>
                          {service.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="clientName">Client Name</Label>
                  <Input id="clientName" name="clientName" required data-testid="input-client-name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="clientEmail">Client Email</Label>
                  <Input id="clientEmail" name="clientEmail" type="email" required data-testid="input-client-email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="clientPhone">Client Phone (optional)</Label>
                  <Input id="clientPhone" name="clientPhone" data-testid="input-client-phone" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="scheduledAt">Date & Time</Label>
                  <Input 
                    id="scheduledAt" 
                    name="scheduledAt" 
                    type="datetime-local" 
                    required 
                    defaultValue={selectedCalendarDate ? format(selectedCalendarDate, "yyyy-MM-dd'T'09:00") : undefined}
                    data-testid="input-scheduled-at" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea id="notes" name="notes" data-testid="input-notes" />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-appointment">
                    {createMutation.isPending ? "Creating..." : "Create Appointment"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
            </Dialog>
          </div>

        {viewMode === "calendar" ? (
          <AppointmentCalendar
            appointments={appointments || []}
            services={services || []}
            onSelectDate={(date) => {
              setSelectedCalendarDate(date);
            }}
            onSelectAppointment={(apt) => {
              setEditingAppointment(apt);
            }}
            onCreateAppointment={(date) => {
              setSelectedCalendarDate(date);
              setIsAddOpen(true);
            }}
          />
        ) : appointments && appointments.length > 0 ? (
          <div className="grid gap-4">
            {appointments.map((appointment) => {
              const service = services?.find((s) => s.id === appointment.serviceId);
              return (
                <Card key={appointment.id} className="glass-card" data-testid={`card-appointment-${appointment.id}`}>
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-lg">{service?.name || "Unknown Service"}</h3>
                          <Badge className={STATUS_COLORS[appointment.status] || ""}>
                            {appointment.status}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDateTime(appointment.scheduledAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            {appointment.clientName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Mail className="w-4 h-4" />
                            {appointment.clientEmail}
                          </span>
                          {appointment.clientPhone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-4 h-4" />
                              {appointment.clientPhone}
                            </span>
                          )}
                        </div>
                        {appointment.notes && (
                          <p className="text-sm text-muted-foreground italic">
                            {appointment.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Dialog open={editingAppointment?.id === appointment.id} onOpenChange={(open) => !open && setEditingAppointment(null)}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="icon" onClick={() => setEditingAppointment(appointment)} data-testid={`button-edit-${appointment.id}`}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit Appointment</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleSubmit} className="space-y-4">
                              <div className="space-y-2">
                                <Label htmlFor="status">Status</Label>
                                <Select name="status" defaultValue={appointment.status}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="confirmed">Confirmed</SelectItem>
                                    <SelectItem value="cancelled">Cancelled</SelectItem>
                                    <SelectItem value="completed">Completed</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="serviceId">Service</Label>
                                <Select name="serviceId" defaultValue={appointment.serviceId}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {services?.map((service) => (
                                      <SelectItem key={service.id} value={service.id}>
                                        {service.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="clientName">Client Name</Label>
                                <Input id="clientName" name="clientName" defaultValue={appointment.clientName} required />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="clientEmail">Client Email</Label>
                                <Input id="clientEmail" name="clientEmail" type="email" defaultValue={appointment.clientEmail} required />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="clientPhone">Client Phone</Label>
                                <Input id="clientPhone" name="clientPhone" defaultValue={appointment.clientPhone || ""} />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="scheduledAt">Date & Time</Label>
                                <Input 
                                  id="scheduledAt" 
                                  name="scheduledAt" 
                                  type="datetime-local" 
                                  defaultValue={new Date(appointment.scheduledAt).toISOString().slice(0, 16)}
                                  required 
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="notes">Notes</Label>
                                <Textarea id="notes" name="notes" defaultValue={appointment.notes || ""} />
                              </div>
                              <DialogFooter>
                                <Button type="submit" disabled={updateMutation.isPending}>
                                  {updateMutation.isPending ? "Updating..." : "Update Appointment"}
                                </Button>
                              </DialogFooter>
                            </form>
                          </DialogContent>
                        </Dialog>
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={() => deleteMutation.mutate(appointment.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-${appointment.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">No appointments yet.</p>
              <Button onClick={() => setIsAddOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create your first appointment
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
