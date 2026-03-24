import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon,
  Clock,
  User,
  Plus
} from "lucide-react";
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  isToday,
  parseISO
} from "date-fns";
import type { Appointment, Service } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/30",
  confirmed: "bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/30",
  cancelled: "bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30",
  completed: "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30",
};

const STATUS_DOT_COLORS: Record<string, string> = {
  pending: "bg-yellow-500",
  confirmed: "bg-green-500",
  cancelled: "bg-red-500",
  completed: "bg-blue-500",
};

interface AppointmentCalendarProps {
  appointments: Appointment[];
  services: Service[];
  onSelectDate?: (date: Date) => void;
  onSelectAppointment?: (appointment: Appointment) => void;
  onCreateAppointment?: (date: Date) => void;
}

export function AppointmentCalendar({
  appointments,
  services,
  onSelectDate,
  onSelectAppointment,
  onCreateAppointment,
}: AppointmentCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    appointments.forEach((apt) => {
      const dateKey = format(new Date(apt.scheduledAt), "yyyy-MM-dd");
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)!.push(apt);
    });
    return map;
  }, [appointments]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const goToToday = () => setCurrentMonth(new Date());

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    onSelectDate?.(date);
  };

  const handleAppointmentClick = (apt: Appointment, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedAppointment(apt);
    onSelectAppointment?.(apt);
  };

  const getServiceName = (serviceId: string) => {
    return services.find((s) => s.id === serviceId)?.name || "Unknown Service";
  };

  const dayAppointments = selectedDate
    ? appointmentsByDate.get(format(selectedDate, "yyyy-MM-dd")) || []
    : [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              {format(currentMonth, "MMMM yyyy")}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                data-testid="button-calendar-today"
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={prevMonth}
                data-testid="button-calendar-prev"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={nextMonth}
                data-testid="button-calendar-next"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="text-center text-sm font-medium text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day) => {
              const dateKey = format(day, "yyyy-MM-dd");
              const dayApts = appointmentsByDate.get(dateKey) || [];
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const isTodayDate = isToday(day);

              return (
                <button
                  key={dateKey}
                  onClick={() => handleDateClick(day)}
                  className={`
                    relative min-h-[80px] p-1 rounded-md border transition-colors
                    hover-elevate
                    ${isCurrentMonth ? "bg-background" : "bg-muted/30"}
                    ${isSelected ? "border-primary ring-1 ring-primary" : "border-border/50"}
                    ${!isCurrentMonth && "opacity-50"}
                  `}
                  data-testid={`calendar-day-${dateKey}`}
                >
                  <div
                    className={`
                      text-sm font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full
                      ${isTodayDate ? "bg-primary text-primary-foreground" : ""}
                    `}
                  >
                    {format(day, "d")}
                  </div>
                  <div className="space-y-0.5 overflow-hidden">
                    {dayApts.slice(0, 3).map((apt) => (
                      <div
                        key={apt.id}
                        onClick={(e) => handleAppointmentClick(apt, e)}
                        className={`
                          text-xs px-1 py-0.5 rounded truncate cursor-pointer
                          ${STATUS_COLORS[apt.status] || "bg-muted"}
                        `}
                        data-testid={`calendar-apt-${apt.id}`}
                      >
                        {format(new Date(apt.scheduledAt), "h:mm a")}
                      </div>
                    ))}
                    {dayApts.length > 3 && (
                      <div className="text-xs text-muted-foreground px-1">
                        +{dayApts.length - 3} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {selectedDate && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CardTitle className="text-lg">
                {format(selectedDate, "EEEE, MMMM d, yyyy")}
              </CardTitle>
              {onCreateAppointment && (
                <Button 
                  size="sm" 
                  onClick={() => onCreateAppointment(selectedDate)}
                  data-testid="button-calendar-create"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {dayAppointments.length > 0 ? (
              <div className="space-y-2">
                {dayAppointments
                  .sort(
                    (a, b) =>
                      new Date(a.scheduledAt).getTime() -
                      new Date(b.scheduledAt).getTime()
                  )
                  .map((apt) => (
                    <div
                      key={apt.id}
                      onClick={() => {
                        setSelectedAppointment(apt);
                        onSelectAppointment?.(apt);
                      }}
                      className="flex items-center gap-3 p-3 rounded-md border hover-elevate cursor-pointer"
                      data-testid={`day-apt-${apt.id}`}
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${STATUS_DOT_COLORS[apt.status]}`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">
                            {getServiceName(apt.serviceId)}
                          </span>
                          <Badge
                            variant="outline"
                            className={STATUS_COLORS[apt.status]}
                          >
                            {apt.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {format(new Date(apt.scheduledAt), "h:mm a")}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {apt.clientName}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                No appointments scheduled for this day.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog
        open={!!selectedAppointment}
        onOpenChange={(open) => !open && setSelectedAppointment(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
          </DialogHeader>
          {selectedAppointment && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-lg">
                  {getServiceName(selectedAppointment.serviceId)}
                </h3>
                <Badge className={STATUS_COLORS[selectedAppointment.status]}>
                  {selectedAppointment.status}
                </Badge>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                  <span>
                    {format(
                      new Date(selectedAppointment.scheduledAt),
                      "EEEE, MMMM d, yyyy 'at' h:mm a"
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span>{selectedAppointment.clientName}</span>
                </div>
                {selectedAppointment.clientEmail && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Email:</span>
                    <span>{selectedAppointment.clientEmail}</span>
                  </div>
                )}
                {selectedAppointment.clientPhone && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Phone:</span>
                    <span>{selectedAppointment.clientPhone}</span>
                  </div>
                )}
                {selectedAppointment.notes && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-muted-foreground text-xs mb-1">Notes:</p>
                    <p className="italic">{selectedAppointment.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
